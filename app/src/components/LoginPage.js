'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { departments } from '@/data/mockData';
import OmrSheet from '@/components/OmrSheet';

export default function LoginPage() {
  const { login, signup, startDemo, dbConfigured } = useApp();
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await (creating ? signup : login)(Object.fromEntries(new FormData(e.currentTarget)));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-sheet"><OmrSheet rows={50} animate /></div>
      <div className="auth-form">
        <div>
          <Link href="/" className="brand"><img src="/logo.png" alt="" />Pariksha AI</Link>
          <h1>{creating ? 'Create your account' : 'Sign in'}</h1>
          {!dbConfigured && <p className="notice notice-info" style={{ marginBottom: 16 }}>Accounts are off because no database is connected. The demo still works.</p>}
          <form onSubmit={submit}>
            {creating && (
              <>
                <div>
                  <label className="form-label" htmlFor="name">Full name</label>
                  <input id="name" name="name" className="form-input" autoComplete="name" required maxLength={120} />
                </div>
                <div>
                  <label className="form-label" htmlFor="department">Department</label>
                  <select id="department" name="department" className="form-input">{departments.map((d) => <option key={d}>{d}</option>)}</select>
                </div>
              </>
            )}
            <div>
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" className="form-input" autoComplete="email" required />
            </div>
            <div>
              <label className="form-label" htmlFor="password">Password{creating && ' (8 characters or more)'}</label>
              <div className="pw">
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} className="form-input" autoComplete={creating ? 'new-password' : 'current-password'} minLength={creating ? 8 : undefined} required />
                <button type="button" className="icon-btn" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {error && <p className="notice notice-error" role="alert">{error}</p>}
            <button type="submit" className="btn-primary" disabled={busy || !dbConfigured}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
            <button type="button" className="btn-secondary" onClick={startDemo}>Open the demo</button>
          </form>
          <p style={{ marginTop: 18 }}>
            {creating ? 'Already have an account? ' : 'New here? '}
            <button type="button" className="link-btn" onClick={() => { setCreating((v) => !v); setError(''); }}>{creating ? 'Sign in' : 'Create an account'}</button>
          </p>
        </div>
      </div>
    </main>
  );
}
