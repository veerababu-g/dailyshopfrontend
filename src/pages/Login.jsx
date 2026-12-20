import { tr } from '../lib/i18n.jsx';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { errMsg } from '../lib/api.js';
import { LanguageSelect } from '../lib/i18n.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await login(userId, password); } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-3 flex justify-end"><LanguageSelect className="rounded-lg border border-slate-300 px-2 py-1 text-sm" /></div>
        <h1 className="text-2xl font-bold text-ink">{tr('Dairy Shop Manager')}</h1>
        <p className="mb-5 text-sm text-slate-500">{tr('Sign in with your user ID and password.')}</p>
        {error && <div role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
        <label className="label" htmlFor="uid">{tr('User ID')}</label>
        <input id="uid" className="input mb-3" value={userId} onChange={(e) => setUserId(e.target.value)} autoFocus autoComplete="username" required />
        <label className="label" htmlFor="pw">{tr('Password')}</label>
        <input id="pw" type="password" className="input mb-5" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        <button className="btn-primary w-full" disabled={busy}>{busy ? tr('Signing in…') : tr('Sign in')}</button>
      </form>
    </div>
  );
}
