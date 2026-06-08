import { useEffect, useMemo, useRef, useState } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { transcribeMedia, analyseSentiment } from '../lib/api';

const TYPES = [
  { id: 'text', label: 'Text', icon: '✎' },
  { id: 'audio', label: 'Audio', icon: '🎙' },
  { id: 'video', label: 'Video', icon: '🎥' },
];

export default function Journal() {
  const { user } = useAuth();
  const [activeType, setActiveType] = useState('text');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [transcript, setTranscript] = useState('');

  // Recording state
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [previewURL, setPreviewURL] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const videoRef = useRef(null);
  const [recordedBlob, setRecordedBlob] = useState(null);

  // Past entries
  const [entries, setEntries] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());

  useEffect(() => {
    loadEntries();
    // cleanup on unmount
    return () => stopStream();
    // eslint-disable-next-line
  }, []);

  async function loadEntries() {
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error(error);
    } else {
      setEntries(data || []);
    }
  }

  // ============ Recording helpers ============
  async function startRecording() {
    setStatus('');
    setTranscript('');
    setRecordedBlob(null);
    setPreviewURL(null);

    try {
      const constraints =
        activeType === 'video'
          ? { audio: true, video: { width: 640, height: 480 } }
          : { audio: true };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (activeType === 'video' && videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }

      const mime = activeType === 'video' ? 'video/webm' : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        setRecordedBlob(blob);
        setPreviewURL(URL.createObjectURL(blob));
        stopStream();
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setPaused(false);
    } catch (e) {
      setStatus(`Permission denied or device unavailable: ${e.message}`);
    }
  }

  function pauseRecording() {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause();
      setPaused(true);
    } else if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
      setPaused(false);
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
    setPaused(false);
  }

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  // ============ Save flows ============
  async function saveTextEntry() {
    if (!text.trim()) {
      setStatus('Write something first.');
      return;
    }
    setBusy(true);
    setStatus('Analysing sentiment…');
    try {
      const sent = await analyseSentiment(text);
      setStatus('Saving…');
      const { error } = await supabase.from('journal_entries').insert({
        user_id: user.id,
        entry_type: 'text',
        content: text,
        sentiment_label: sent.label,
        sentiment_score: sent.score,
        sentiment_scores: sent.scores,
      });
      if (error) throw error;
      setText('');
      setStatus('Saved.');
      await loadEntries();
    } catch (e) {
      setStatus(`Failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function saveMediaEntry() {
    if (!recordedBlob) {
      setStatus('Record something first.');
      return;
    }
    setBusy(true);
    try {
      // 1) Upload media to Supabase Storage (folder = user.id for RLS)
      setStatus('Uploading media…');
      const ext = activeType === 'video' ? 'webm' : 'webm';
      const filename = `${user.id}/${activeType}-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('journal-media')
        .upload(filename, recordedBlob, {
          contentType: recordedBlob.type,
          upsert: false,
        });
      if (upErr) throw upErr;

      // 2) Transcribe via FastAPI backend
      setStatus('Transcribing… (this can take 10–30 seconds the first time)');
      const { transcript: trans } = await transcribeMedia(recordedBlob, `entry.${ext}`);
      setTranscript(trans);

      // 3) Sentiment on the transcript
      setStatus('Reading the emotional tone…');
      const sent = await analyseSentiment(trans || ' ');

      // 4) Persist row
      setStatus('Saving…');
      const { error: insErr } = await supabase.from('journal_entries').insert({
        user_id: user.id,
        entry_type: activeType,
        content: trans,
        media_url: filename,
        sentiment_label: sent.label,
        sentiment_score: sent.score,
        sentiment_scores: sent.scores,
      });
      if (insErr) throw insErr;

      setStatus('Saved.');
      setRecordedBlob(null);
      setPreviewURL(null);
      await loadEntries();
    } catch (e) {
      setStatus(`Failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  // Entries for the selected date
  const entriesByDay = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      const key = new Date(e.created_at).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    }
    return map;
  }, [entries]);

  const todays = entriesByDay.get(selectedDate.toDateString()) || [];

  function tileClassName({ date, view }) {
    if (view !== 'month') return null;
    return entriesByDay.has(date.toDateString()) ? 'has-entry' : null;
  }

  return (
    <div>
      <h1 className="font-display text-4xl text-sage-900 mb-2">Journal</h1>
      <p className="text-sage-700 mb-6">Write it down. Say it out loud. Look at yourself saying it.</p>

      {/* Type tabs */}
      <div className="card mb-6">
        <div className="flex gap-2 mb-5">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                stopRecording();
                stopStream();
                setRecordedBlob(null);
                setPreviewURL(null);
                setTranscript('');
                setStatus('');
                setActiveType(t.id);
              }}
              className={`px-4 py-2 rounded-xl font-medium text-sm transition ${
                activeType === t.id
                  ? 'bg-sage-700 text-cream'
                  : 'bg-white/60 text-sage-800 hover:bg-white'
              }`}
            >
              <span className="mr-2">{t.icon}</span>{t.label}
            </button>
          ))}
        </div>

        {activeType === 'text' && (
          <div>
            <textarea
              rows={8}
              className="input resize-none"
              placeholder="What's on your mind right now? No one will read this but you."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex items-center justify-between mt-4">
              <span className="text-sm text-sage-700">{text.length} characters</span>
              <button onClick={saveTextEntry} disabled={busy} className="btn-primary">
                {busy ? 'Saving…' : 'Save entry'}
              </button>
            </div>
          </div>
        )}

        {activeType !== 'text' && (
          <div>
            {activeType === 'video' && (
              <div className="aspect-video bg-ink rounded-xl overflow-hidden mb-4 max-w-lg">
                {previewURL && !recording ? (
                  <video src={previewURL} controls className="w-full h-full" />
                ) : (
                  <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
                )}
              </div>
            )}
            {activeType === 'audio' && previewURL && !recording && (
              <audio src={previewURL} controls className="w-full mb-4" />
            )}

            <div className="flex flex-wrap gap-2">
              {!recording && (
                <button onClick={startRecording} disabled={busy} className="btn-primary">
                  ● Start recording
                </button>
              )}
              {recording && (
                <>
                  <button onClick={pauseRecording} className="btn-ghost">
                    {paused ? '▶ Resume' : '❚❚ Pause'}
                  </button>
                  <button onClick={stopRecording} className="btn-primary">
                    ■ Stop
                  </button>
                </>
              )}
              {recordedBlob && !recording && (
                <button onClick={saveMediaEntry} disabled={busy} className="btn-primary">
                  {busy ? 'Processing…' : '⬆ Upload & transcribe'}
                </button>
              )}
            </div>

            {transcript && (
              <div className="mt-5 p-4 bg-sage-50 rounded-xl border border-sage-100">
                <div className="text-xs font-medium text-sage-700 uppercase tracking-wider mb-2">Transcript</div>
                <p className="text-sage-900 leading-relaxed">{transcript}</p>
              </div>
            )}
          </div>
        )}

        {status && (
          <div className="mt-4 text-sm text-sage-700">{status}</div>
        )}
      </div>

      {/* Calendar + past entries */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-display text-2xl text-sage-900 mb-3">Past entries</h2>
          <Calendar
            onChange={setSelectedDate}
            value={selectedDate}
            tileClassName={tileClassName}
          />
        </div>
        <div className="card">
          <h2 className="font-display text-2xl text-sage-900 mb-3">
            {selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </h2>
          {todays.length === 0 && (
            <p className="text-sage-700 italic">No entries on this day.</p>
          )}
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {todays.map((e) => (
              <EntryCard key={e.id} entry={e} onChange={loadEntries} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EntryCard({ entry, onChange }) {
  const [mediaURL, setMediaURL] = useState(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function getURL() {
      if (entry.media_url) {
        const { data, error } = await supabase.storage
          .from('journal-media')
          .createSignedUrl(entry.media_url, 3600);
        if (!cancelled && !error) setMediaURL(data.signedUrl);
      }
    }
    getURL();
    return () => { cancelled = true; };
  }, [entry.media_url]);

  async function deleteEntry() {
    if (!window.confirm('Delete this entry permanently?')) return;
    if (entry.media_url) {
      await supabase.storage.from('journal-media').remove([entry.media_url]);
    }
    await supabase.from('journal_entries').delete().eq('id', entry.id);
    onChange();
  }

  return (
    <div className="p-3 bg-white/60 rounded-xl border border-sage-100">
      <div className="flex items-center justify-between mb-2">
        <span className="pill bg-sage-100 text-sage-800">{entry.entry_type}</span>
        <span className="text-xs text-sage-700">
          {new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      {entry.sentiment_label && (
        <span className="pill bg-clay-100 text-clay-700 mb-2">
          {entry.sentiment_label}
        </span>
      )}
      <p className={`text-sage-900 text-sm leading-relaxed ${expanded ? '' : 'line-clamp-3'}`}>
        {entry.content || <em className="text-sage-700">(empty)</em>}
      </p>
      {entry.content && entry.content.length > 150 && (
        <button onClick={() => setExpanded((v) => !v)} className="text-xs text-clay-600 mt-1">
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}
      {mediaURL && entry.entry_type === 'audio' && (
        <audio src={mediaURL} controls className="w-full mt-2" />
      )}
      {mediaURL && entry.entry_type === 'video' && (
        <video src={mediaURL} controls className="w-full mt-2 rounded-lg" />
      )}
      <button onClick={deleteEntry} className="text-xs text-red-700 mt-2 hover:underline">
        Delete
      </button>
    </div>
  );
}
