import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase/config';
import { useHospitality } from '../store/HospitalityStore';
import { Button, Input } from '../components/ui';

export const LoginScreen: React.FC = () => {
  const { state, login } = useHospitality();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    setNotice('');
    try {
      if (resetMode) {
        await sendPasswordResetEmail(auth, username.trim());
        setNotice('If this staff email is registered, check your inbox for a password reset link.');
        setResetMode(false);
      } else {
        const res = await login(username, password, remember);
        if (!res.ok && res.error) setError(res.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(30,58,138,0.12)]">
        <div className="px-6 pb-5 pt-8 text-center">
          <div className="mx-auto inline-flex flex-col rounded-xl bg-[#1e3a8a] px-6 py-3 text-white shadow-md">
            <span className="text-3xl font-bold tracking-tight">RestoOS</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">Restaurant Operations</span>
          </div>
          <h1 className="mt-5 text-lg font-bold text-slate-900">{state.property.name}</h1>
          <p className="mt-1 text-xs text-slate-500">Secure POS and restaurant operations portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-7">
          <Input
            label="Email or staff login ID" type="text"
            placeholder="Enter email or staff login ID"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError('');
            }}
            autoFocus
            required
          />

          {!resetMode && <div className="flex flex-col gap-1">
            <label htmlFor="login-password" className="text-xs font-medium text-[var(--color-text-muted)]">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                required
                className="w-full h-9 pl-3 pr-10 text-sm bg-[var(--color-bg)] text-[var(--color-text)] border rounded-[8px] border-[var(--color-border-input)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>}

          <div className="flex items-center justify-between text-xs">
            {!resetMode && <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--color-text-muted)]">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember session on this terminal
            </label>}
            <button type="button" disabled={pending} onClick={() => {
              setResetMode(!resetMode);
              setError('');
              setNotice('');
              setPassword('');
            }}>{resetMode ? 'Back to sign in' : 'Forgot password?'}</button>
          </div>

          {error && (
            <div role="alert" className="p-2.5 rounded-lg bg-[#fee2e2] text-[#991b1b] text-xs font-medium">
              {error}
            </div>
          )}

          {notice && <p role="status" className="text-xs">{notice}</p>}
          <Button type="submit" disabled={pending} size="lg" className="w-full bg-[#1e3a8a] hover:bg-[#172d6e]">
            {resetMode ? <KeyRound className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {pending ? 'Please wait...' : resetMode ? 'Send reset link' : 'Sign In'}
          </Button>

          <p className="text-xs text-slate-500">Platform administrators: use your Firebase administrator email and password.</p>
        </form>
      </div>
    </div>
  );
};

