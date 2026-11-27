'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, MapPin, Phone, User } from 'lucide-react';

type Mode = 'login' | 'register';

export default function AuthForm({ next, initialMode }: { next: string; initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const router = useRouter();
  const isRegister = mode === 'register';

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(isRegister ? '/api/register' : '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Something went wrong. Please try again.');
      setBusy(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
  }

  return (
    <div className="panel auth-card">
      <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted" style={{ margin: 0 }}>
        {isRegister ? 'It takes 30 seconds. Then post your first item.' : 'Log in to post and manage your products.'}
      </p>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? 'active' : ''} onClick={() => switchMode('login')}>
          Log in
        </button>
        <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? 'active' : ''} onClick={() => switchMode('register')}>
          Create account
        </button>
      </div>

      <form className="form" onSubmit={onSubmit} noValidate>
        {error && <div className="alert error show" role="alert">{error}</div>}

        {isRegister && (
          <div className="field">
            <label htmlFor="name">Full name</label>
            <div className="input-icon">
              <User size={18} />
              <input className="input" id="name" name="name" autoComplete="name" placeholder="e.g. Aline Uwase" />
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="phone">WhatsApp number</label>
          <div className="input-icon">
            <Phone size={18} />
            <input className="input" id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+250 788 123 456" />
          </div>
          {isRegister && <span className="hint">Buyers will contact you on this number via WhatsApp.</span>}
        </div>

        {isRegister && (
          <div className="field">
            <label htmlFor="location">Your location</label>
            <div className="input-icon">
              <MapPin size={18} />
              <input className="input" id="location" name="location" autoComplete="address-level2" placeholder="e.g. Kigali, Kicukiro" />
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="input-icon password-wrap">
            <Lock size={18} />
            <input
              className="input"
              id="password"
              name="password"
              type={showPw ? 'text' : 'password'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder="At least 6 characters"
            />
            <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button className="btn btn-primary btn-block" type="submit" disabled={busy} style={{ height: 50 }}>
          {busy ? <Loader2 size={20} className="spin" /> : isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>
    </div>
  );
}
