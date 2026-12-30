'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { gsap, MOTION, useGSAP } from '@/lib/motion';
import IdCard from './IdCard';
import Logo from './Logo';
import { SegmentedControl } from './vendor/SegmentedControl';

const ERRORS = {
  google_setup: 'Google sign-in is not switched on for this site yet.',
  google_cancelled: 'Google sign-in was cancelled. Try again when you are ready.',
  google_expired: 'That Google sign-in took too long. Try again.',
  google_failed: 'Google sign-in did not work. Try again.',
  use_officer: 'This Google account has an officer Pariksha ID. Choose Officer and sign in again.',
  use_trainer: 'This Google account has a trainer Pariksha ID. Choose Trainer and sign in again.',
  database: 'The database is not set up yet, so nobody can sign in.',
};

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function LoginPage({ errorCode }) {
  const { login, signup, dbConfigured, googleReady, offline } = useApp();
  const [mode, setMode] = useState('in');
  const [type, setType] = useState(errorCode === 'use_trainer' ? 'trainer' : 'officer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(ERRORS[errorCode] || '');
  const creating = mode === 'up';
  const blocked = offline ? 'The server did not answer. Reload the page to try again.' : !dbConfigured ? ERRORS.database : '';

  // The ID card drops in, then tilts a little towards the pointer.
  const art = useRef(null);
  useGSAP((_, contextSafe) => {
    const card = art.current.querySelector('.idcard');
    const box = art.current;
    gsap.matchMedia().add(`${MOTION} and (min-width: 860px) and (hover: hover)`, () => {
      gsap.set(card, { transformPerspective: 900 });
      gsap.from(card, { y: -90, rotate: -10, opacity: 0, duration: 1.1, ease: 'back.out(1.3)' });
      gsap.from(box.querySelector(':scope > p'), { y: 16, opacity: 0, delay: 0.5 });
      const tiltX = gsap.quickTo(card, 'rotationX', { duration: 0.6 });
      const tiltY = gsap.quickTo(card, 'rotationY', { duration: 0.6 });
      const move = contextSafe((e) => {
        const r = box.getBoundingClientRect();
        tiltY(((e.clientX - r.left) / r.width - 0.5) * 18);
        tiltX((0.5 - (e.clientY - r.top) / r.height) * 14);
      });
      const leave = contextSafe(() => { tiltX(0); tiltY(0); });
      box.addEventListener('pointermove', move);
      box.addEventListener('pointerleave', leave);
      return () => { box.removeEventListener('pointermove', move); box.removeEventListener('pointerleave', leave); };
    });
  }, { scope: art });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await (creating ? signup : login)({ ...Object.fromEntries(new FormData(e.currentTarget)), accountType: type });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login-form">
        <Link href="/" aria-label="Pariksha AI home"><Logo /></Link>
        <div className="login-body">
          <h1>{creating ? `Create ${type === 'trainer' ? 'a trainer' : 'an officer'} ID` : `${type === 'trainer' ? 'Trainer' : 'Officer'} sign-in`}</h1>
          <SegmentedControl
            variant="tray" aria-label="Who is signing in" value={type} onChange={(v) => { setType(v); setError(''); }}
            options={[{ value: 'officer', label: 'Officer' }, { value: 'trainer', label: 'Trainer' }]}
          />
          <p className="muted">{type === 'trainer'
            ? 'Make tests from PDFs and papers, share them with a code and see how officers did.'
            : 'Take tests, see your skill gaps and get iGOT Karmayogi courses. This is separate from your iGOT login.'}</p>
          {(error || blocked) && <p className="notice" role="alert">{blocked || error}</p>}

          {googleReady
            ? <a className="btn btn-google" href={`/api/auth/google?as=${type}`}><GoogleG />Continue with Google</a>
            : <button type="button" className="btn btn-google" disabled><GoogleG />Continue with Google</button>}
          {!googleReady && !blocked && <p className="hint">Google sign-in starts working once the site owner adds a Google client ID. Until then, use your email.</p>}

          <div className="or"><span>or use your email</span></div>
          <form onSubmit={submit} className="stack">
            {creating && <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>}
            <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label>Password<input name="password" type="password" autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 8 : undefined} maxLength={200} />
              {creating && <span className="hint">At least 8 characters</span>}
            </label>
            <button type="submit" className="btn btn-dark" disabled={busy || Boolean(blocked)}>{busy ? 'One moment…' : creating ? 'Create Pariksha ID' : 'Sign in'}</button>
          </form>
          <p className="muted">
            {creating ? 'Already have a Pariksha ID? ' : 'New here? '}
            <button type="button" className="link" onClick={() => { setMode(creating ? 'in' : 'up'); setError(''); }}>{creating ? 'Sign in' : 'Create a Pariksha ID'}</button>
          </p>
        </div>
      </div>
      <div className="login-art" aria-hidden="true" ref={art}>
        <IdCard name="Your name" role="Your role" department="Your department" id="PAR-XXXXXXXX" />
        <p>One ID for your tests, gaps and courses.</p>
      </div>
    </div>
  );
}
