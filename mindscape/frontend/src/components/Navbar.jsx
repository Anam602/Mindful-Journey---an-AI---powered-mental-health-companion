import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const tabs = [
  { to: '/', label: 'Home', end: true },
  { to: '/journal', label: 'Journal' },
  { to: '/mood', label: 'Mood Tracker' },
  { to: '/chat', label: 'Chatbot' },
  { to: '/profile', label: 'Profile' },
];

export default function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const initial = (user?.user_metadata?.display_name || user?.email || '?')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 backdrop-blur bg-cream/70 border-b border-sage-100">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <button
          onClick={() => navigate('/')}
          className="font-display text-2xl tracking-tight text-sage-800"
        >
          MindScape <span className="text-clay-500">·</span>
        </button>
        <nav className="hidden md:flex gap-1">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `px-4 py-2 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-sage-700 text-cream'
                    : 'text-sage-800 hover:bg-sage-100'
                }`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => navigate('/profile')}
          className="w-10 h-10 rounded-full bg-clay-500 text-cream font-display text-lg
                     flex items-center justify-center shadow-soft hover:bg-clay-600 transition"
          title="Profile"
        >
          {initial}
        </button>
      </div>

      {/* Mobile tab strip */}
      <nav className="md:hidden flex gap-1 px-4 pb-3 overflow-x-auto">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                isActive ? 'bg-sage-700 text-cream' : 'bg-white/60 text-sage-800'
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
