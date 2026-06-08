import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const cards = [
  {
    to: '/journal',
    title: 'Journal',
    blurb: 'Capture thoughts in text, voice, or video. We transcribe what you say.',
    accent: 'bg-sage-700',
    glyph: '✎',
  },
  {
    to: '/mood',
    title: 'Mood Tracker',
    blurb: 'See the shape of your week. Sentiment patterns from every entry.',
    accent: 'bg-clay-500',
    glyph: '◐',
  },
  {
    to: '/chat',
    title: 'Chatbot',
    blurb: 'Talk with a CBT-informed companion. Honest, not validating.',
    accent: 'bg-sage-600',
    glyph: '✺',
  },
  {
    to: '/profile',
    title: 'Profile',
    blurb: 'Your account, your data. Sign out or erase everything in two clicks.',
    accent: 'bg-clay-700',
    glyph: '◯',
  },
];

export default function Home() {
  const { user } = useAuth();
  const name = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Still up,' : hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';

  return (
    <div>
      <div className="mb-10">
        <p className="text-sage-700 text-sm uppercase tracking-widest">{greeting}</p>
        <h1 className="font-display text-5xl md:text-6xl text-sage-900 mt-1">
          {name}.
        </h1>
        <p className="font-display italic text-2xl text-clay-600 mt-2">
          What does today need from you?
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="group card hover:-translate-y-1 transition-transform"
          >
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-xl ${c.accent} text-cream flex items-center justify-center text-2xl shadow-soft`}>
                {c.glyph}
              </div>
              <div className="flex-1">
                <h2 className="font-display text-2xl text-sage-900">{c.title}</h2>
                <p className="text-sage-700 mt-1 text-sm leading-relaxed">{c.blurb}</p>
                <span className="text-clay-600 text-sm font-medium mt-3 inline-block group-hover:translate-x-1 transition">
                  Open →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
