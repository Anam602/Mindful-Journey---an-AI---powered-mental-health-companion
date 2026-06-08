import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { supabase } from '../lib/supabase';

const EMOTION_COLORS = {
  joy: '#d28f54',
  sadness: '#4a6fa5',
  anger: '#a83c3c',
  fear: '#7d6ba8',
  surprise: '#5b9a8b',
  disgust: '#6e6e3d',
  neutral: '#9aa39a',
};

const EMOTION_ORDER = ['joy', 'surprise', 'neutral', 'sadness', 'fear', 'anger', 'disgust'];

export default function MoodTracker() {
  const [range, setRange] = useState('week'); // 'week' | 'month'
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const since = new Date();
      since.setDate(since.getDate() - (range === 'week' ? 7 : 30));

      const { data, error } = await supabase
        .from('journal_entries')
        .select('id, entry_type, sentiment_label, sentiment_score, sentiment_scores, created_at')
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: true });

      if (!error) setEntries(data || []);
      setLoading(false);
    })();
  }, [range]);

  // Aggregate per day
  const dailyData = useMemo(() => {
    const map = new Map();
    for (const e of entries) {
      const day = new Date(e.created_at).toISOString().slice(0, 10);
      if (!map.has(day)) {
        map.set(day, { day, ...Object.fromEntries(EMOTION_ORDER.map((k) => [k, 0])), count: 0 });
      }
      const row = map.get(day);
      const scores = e.sentiment_scores || {};
      for (const k of EMOTION_ORDER) {
        if (scores[k] != null) row[k] += scores[k];
      }
      row.count += 1;
    }
    // Average per day so days with more entries don't dominate
    const arr = Array.from(map.values()).map((r) => {
      const out = { day: r.day.slice(5) };
      for (const k of EMOTION_ORDER) out[k] = +(r[k] / Math.max(r.count, 1)).toFixed(3);
      return out;
    });
    return arr;
  }, [entries]);

  // Pie of dominant emotion frequencies
  const pieData = useMemo(() => {
    const counts = Object.fromEntries(EMOTION_ORDER.map((k) => [k, 0]));
    for (const e of entries) {
      if (e.sentiment_label && counts[e.sentiment_label] != null) {
        counts[e.sentiment_label] += 1;
      }
    }
    return EMOTION_ORDER
      .map((k) => ({ name: k, value: counts[k] }))
      .filter((d) => d.value > 0);
  }, [entries]);

  // Widget stats
  const stats = useMemo(() => {
    const total = entries.length;
    const counts = pieData.reduce((acc, d) => ((acc[d.name] = d.value), acc), {});
    const dominant = pieData.sort((a, b) => b.value - a.value)[0];
    const byType = entries.reduce((acc, e) => {
      acc[e.entry_type] = (acc[e.entry_type] || 0) + 1;
      return acc;
    }, {});
    return { total, dominant: dominant?.name, dominantCount: dominant?.value || 0, counts, byType };
  }, [entries, pieData]);

  return (
    <div>
      <div className="flex items-end justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-4xl text-sage-900">Mood Tracker</h1>
          <p className="text-sage-700">The shape of how you've been.</p>
        </div>
        <div className="flex gap-2">
          {['week', 'month'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                range === r ? 'bg-sage-700 text-cream' : 'bg-white/60 text-sage-800'
              }`}
            >
              {r === 'week' ? 'Last 7 days' : 'Last 30 days'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card">Loading…</div>
      ) : entries.length === 0 ? (
        <div className="card text-center py-12">
          <p className="font-display text-2xl text-sage-900 mb-2">No data yet</p>
          <p className="text-sage-700">Write a journal entry and your mood will appear here.</p>
        </div>
      ) : (
        <>
          {/* Widgets row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Widget label="Total entries" value={stats.total} />
            <Widget
              label="Most common"
              value={stats.dominant || '—'}
              accent={EMOTION_COLORS[stats.dominant]}
            />
            <Widget label="Text" value={stats.byType.text || 0} />
            <Widget label="Audio / Video" value={(stats.byType.audio || 0) + (stats.byType.video || 0)} />
          </div>

          {/* Stacked bar chart per day */}
          <div className="card mb-6">
            <h2 className="font-display text-2xl text-sage-900 mb-4">Emotion intensity per day</h2>
            <div style={{ width: '100%', height: 320 }}>
              <ResponsiveContainer>
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e3ede3" />
                  <XAxis dataKey="day" stroke="#385838" />
                  <YAxis stroke="#385838" />
                  <Tooltip />
                  <Legend />
                  {EMOTION_ORDER.map((emo) => (
                    <Bar key={emo} dataKey={emo} stackId="a" fill={EMOTION_COLORS[emo]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {/* Line chart of dominant trend */}
            <div className="card">
              <h2 className="font-display text-2xl text-sage-900 mb-4">Positive vs negative trend</h2>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <LineChart
                    data={dailyData.map((d) => ({
                      day: d.day,
                      positive: +(d.joy + d.surprise).toFixed(3),
                      negative: +(d.sadness + d.anger + d.fear + d.disgust).toFixed(3),
                      neutral: d.neutral,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3ede3" />
                    <XAxis dataKey="day" stroke="#385838" />
                    <YAxis stroke="#385838" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="positive" stroke="#d28f54" strokeWidth={2} />
                    <Line type="monotone" dataKey="negative" stroke="#a83c3c" strokeWidth={2} />
                    <Line type="monotone" dataKey="neutral" stroke="#9aa39a" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie of dominant emotion frequencies */}
            <div className="card">
              <h2 className="font-display text-2xl text-sage-900 mb-4">Emotion distribution</h2>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={100}
                      paddingAngle={2}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={EMOTION_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Widget({ label, value, accent }) {
  return (
    <div className="card !p-4">
      <div className="text-xs uppercase tracking-wider text-sage-700">{label}</div>
      <div
        className="font-display text-3xl mt-1 capitalize"
        style={{ color: accent || '#1f311f' }}
      >
        {value}
      </div>
    </div>
  );
}
