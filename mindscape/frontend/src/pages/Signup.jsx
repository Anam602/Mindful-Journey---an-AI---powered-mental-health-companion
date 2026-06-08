import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    });
    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    // If email confirmation is OFF (recommended for local dev) the user is logged in immediately.
    // If it's ON, session will be null and they need to verify via the email link.
    if (data.session) {
      navigate('/');
    } else {
      setInfo(
        "Account created. Check your email to confirm (or disable email confirmation in Supabase → Authentication → Sign In/Up → 'Confirm email' for local development)."
      );
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden md:flex w-1/2 bg-sage-800 text-cream flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-clay-500/20 blur-3xl" />
        <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-sage-400/20 blur-3xl" />
        <div className="relative">
          <div className="font-display text-3xl">MindScape</div>
          <div className="text-cream/70 text-sm mt-1">Begin your practice</div>
        </div>
        <div className="relative">
          <p className="font-display text-4xl leading-tight">
            Your data, <span className="italic text-clay-200">yours alone.</span>
          </p>
          <p className="text-cream/70 mt-4 text-sm max-w-md">
            End-to-end Row-Level Security means only your account can read or write your entries.
            Delete it all anytime from the profile tab.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl text-sage-900 mb-2">Create your account</h1>
          <p className="text-sage-700 mb-8">It takes about 20 seconds.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-sage-800 mb-1">Display name</label>
              <input
                type="text"
                required
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sage-800 mb-1">Email</label>
              <input
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sage-800 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <p className="text-xs text-sage-700 mt-1">At least 6 characters.</p>
            </div>

            {error && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
            {info && (
              <div className="text-sm text-sage-800 bg-sage-50 border border-sage-200 rounded-lg px-3 py-2">
                {info}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? 'Creating…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-sm text-sage-700">
            Already have one?{' '}
            <Link to="/login" className="text-clay-600 font-medium underline-offset-2 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
