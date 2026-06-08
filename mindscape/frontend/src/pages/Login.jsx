import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError(error.message);
    else navigate('/');
  }

  return (
    <div className="min-h-screen flex">
      {/* Left: brand panel */}
      <div className="hidden md:flex w-1/2 bg-sage-800 text-cream flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-clay-500/20 blur-3xl" />
        <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-sage-400/20 blur-3xl" />
        <div className="relative">
          <div className="font-display text-3xl">MindScape</div>
          <div className="text-cream/70 text-sm mt-1">A quieter place to think</div>
        </div>
        <div className="relative">
          <p className="font-display text-4xl leading-tight">
            Notice what you feel.<br />
            <span className="text-clay-200 italic">Examine it gently.</span>
          </p>
          <p className="text-cream/70 mt-4 text-sm max-w-md">
            Journal in writing, voice, or video. Watch patterns emerge.
            Talk with a companion trained in evidence-based techniques.
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl text-sage-900 mb-2">Welcome back</h1>
          <p className="text-sage-700 mb-8">Sign in to continue your practice.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-sm text-sage-700">
            New here?{' '}
            <Link to="/signup" className="text-clay-600 font-medium underline-offset-2 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
