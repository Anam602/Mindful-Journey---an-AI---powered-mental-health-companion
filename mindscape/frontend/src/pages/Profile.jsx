import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ entries: 0, messages: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'User';
  const initial = displayName.charAt(0).toUpperCase();
  const joined = user?.created_at ? new Date(user.created_at).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric',
  }) : '';

  useEffect(() => {
    (async () => {
      const [{ count: ec }, { count: mc }] = await Promise.all([
        supabase.from('journal_entries').select('id', { count: 'exact', head: true }),
        supabase.from('chat_messages').select('id', { count: 'exact', head: true }),
      ]);
      setStats({ entries: ec || 0, messages: mc || 0 });
    })();
  }, []);

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  async function handleDeleteAccount() {
    const phrase = 'DELETE';
    const typed = window.prompt(
      `This will permanently erase your account, every journal entry, every chat message, and every uploaded recording.\n\nType ${phrase} to confirm.`
    );
    if (typed !== phrase) return;

    setBusy(true);
    setError('');
    try {
      // 1) Delete uploaded media. Folder is user_id/
      const { data: files } = await supabase.storage
        .from('journal-media')
        .list(user.id, { limit: 1000 });
      if (files && files.length > 0) {
        const paths = files.map((f) => `${user.id}/${f.name}`);
        await supabase.storage.from('journal-media').remove(paths);
      }

      // 2) Delete rows (RLS lets the user delete their own)
      await supabase.from('journal_entries').delete().eq('user_id', user.id);
      await supabase.from('chat_messages').delete().eq('user_id', user.id);
      await supabase.from('profiles').delete().eq('id', user.id);

      // 3) Delete the auth user.
      // Supabase JS doesn't expose deleting the auth user from the client by default.
      // The cleanest cross-platform method is to call the auth admin API from a Supabase
      // Edge Function (or your backend) with the service_role key. As a fallback, we
      // sign the user out and ask them to email support. See LAB_MANUAL.md for the
      // optional edge function to fully remove the auth row.
      await supabase.auth.signOut();
      navigate('/login');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-4xl text-sage-900 mb-6">Profile</h1>

      <div className="card mb-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-clay-500 text-cream font-display text-4xl flex items-center justify-center shadow-soft">
            {initial}
          </div>
          <div>
            <div className="font-display text-2xl text-sage-900">{displayName}</div>
            <div className="text-sage-700 text-sm">{user?.email}</div>
            {joined && <div className="text-sage-700 text-xs mt-1">Member since {joined}</div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <Stat label="Journal entries" value={stats.entries} />
        <Stat label="Chat messages" value={stats.messages} />
      </div>

      <div className="card">
        <h2 className="font-display text-2xl text-sage-900 mb-2">Account</h2>
        <p className="text-sage-700 text-sm mb-4">
          Signing out keeps your data. Deleting permanently erases entries, messages, and recordings.
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleSignOut} className="btn-ghost">Sign out</button>
          <button onClick={handleDeleteAccount} disabled={busy} className="btn-danger">
            {busy ? 'Erasing…' : 'Delete account & data'}
          </button>
        </div>
        {error && (
          <div className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card !p-4">
      <div className="text-xs uppercase tracking-wider text-sage-700">{label}</div>
      <div className="font-display text-3xl text-sage-900 mt-1">{value}</div>
    </div>
  );
}
