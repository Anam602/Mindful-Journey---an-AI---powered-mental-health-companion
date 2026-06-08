import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { sendChat } from '../lib/api';

export default function Chatbot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    // Scroll to bottom when messages change
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function loadHistory() {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(50);
    if (!error && data) {
      setMessages(data.map((m) => ({ role: m.role, content: m.content })));
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    setError('');

    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);

    // Persist user message
    await supabase.from('chat_messages').insert({
      user_id: user.id,
      role: 'user',
      content: text,
    });

    setBusy(true);
    try {
      // Only send last 20 turns to keep prompt small
      const trimmed = newMessages.slice(-20);
      const { reply } = await sendChat(trimmed);
      const aiMsg = { role: 'assistant', content: reply };
      setMessages([...newMessages, aiMsg]);

      await supabase.from('chat_messages').insert({
        user_id: user.id,
        role: 'assistant',
        content: reply,
      });
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function clearHistory() {
    if (!window.confirm('Erase the full chat history? This cannot be undone.')) return;
    await supabase.from('chat_messages').delete().eq('user_id', user.id);
    setMessages([]);
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div>
      <div className="flex items-end justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-4xl text-sage-900">Companion</h1>
          <p className="text-sage-700">Trained in CBT. Direct, not flattering. Not a therapist.</p>
        </div>
        {messages.length > 0 && (
          <button onClick={clearHistory} className="btn-ghost text-sm">Clear history</button>
        )}
      </div>

      <div className="card !p-0 overflow-hidden flex flex-col h-[70vh]">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-sage-700 mt-12">
              <p className="font-display text-2xl text-sage-900 mb-2">A clean slate.</p>
              <p className="text-sage-700">Try: <em>"I keep ruminating about a comment my boss made today."</em></p>
            </div>
          )}
          {messages.map((m, i) => (
            <Bubble key={i} role={m.role} content={m.content} />
          ))}
          {busy && (
            <Bubble role="assistant" content="…" pulsing />
          )}
        </div>

        {error && (
          <div className="px-6 py-2 text-sm text-red-700 bg-red-50 border-t border-red-200">
            {error}
          </div>
        )}

        <div className="border-t border-sage-100 p-4 bg-white/50">
          <div className="flex gap-2 items-end">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Type what you're thinking. Enter to send, Shift+Enter for newline."
              className="input resize-none flex-1"
              disabled={busy}
            />
            <button onClick={send} disabled={busy || !input.trim()} className="btn-primary">
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Bubble({ role, content, pulsing }) {
  const isUser = role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-soft ${
          isUser ? 'bg-sage-700 text-cream rounded-br-md' : 'bg-white text-ink rounded-bl-md border border-sage-100'
        } ${pulsing ? 'animate-pulse' : ''}`}
      >
        <div className="whitespace-pre-wrap text-sm leading-relaxed">{content}</div>
      </div>
    </div>
  );
}
