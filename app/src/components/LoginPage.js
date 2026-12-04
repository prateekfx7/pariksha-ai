'use client';
import { useState } from 'react';
import { Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
import { signInWithSupabase, signUpWithSupabase } from '@/lib/supabaseService';
import { isSupabaseConfigured } from '@/lib/supabaseClient';

const DEPARTMENTS = [
  'Census Operations',
  'National Sample Survey',
  'Economic Statistics',
  'Agricultural Statistics',
  'Industrial Statistics',
  'Social Statistics',
];

export default function LoginPage({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    if (isSignup && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        if (isSignup) {
          await signUpWithSupabase(email, password, { name, department });
        } else {
          await signInWithSupabase(email, password);
        }
      }
      onLogin({
        name: name.trim() || email.split('@')[0],
        email: email.trim(),
        department,
        role: 'Statistical Officer',
        cadre: 'SSS',
        isNewSignup: isSignup,
      });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    onLogin({
      name: 'Rajesh Kumar Sharma',
      email: 'rajesh.sharma@mospi.gov.in',
      department: 'Census Operations',
      role: 'Deputy Director',
      cadre: 'ISS',
      avatar: 'RS',
      xp: 2450,
      streak: 12,
    });
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      background: 'var(--bg-primary)',
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <img src="/logo.png" alt="Pariksha AI" style={{ width: 36, height: 36, borderRadius: 8, background: '#fff' }} />
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Pariksha <span style={{ color: 'var(--primary)' }}>AI</span>
            </h1>
            <p style={{ fontSize: 12, color: 'var(--text-tertiary)', margin: 0 }}>
              Competency Diagnostics for Official Statistics
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isSignup && (
            <>
              <div>
                <label className="form-label">Full Name</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Dr. Priya Nair"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Department</label>
                <select
                  className="form-input"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="form-label">Official Email</label>
            <input
              className="form-input"
              type="email"
              placeholder="officer@mospi.gov.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-tertiary)',
                  cursor: 'pointer',
                }}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div style={{ fontSize: 13, color: '#ef4444', background: 'rgba(239,68,68,0.1)', padding: '8px 12px', borderRadius: 8 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
            {isSignup ? <UserPlus size={16} /> : <LogIn size={16} />}
            {loading ? 'Please wait...' : isSignup ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ margin: '16px 0', textAlign: 'center', fontSize: 12, color: 'var(--text-tertiary)' }}>
          or
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={handleDemoLogin}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          Continue with Demo Officer
        </button>

        <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
          {isSignup ? 'Already registered?' : 'New officer?'}{' '}
          <button
            type="button"
            onClick={() => { setIsSignup((v) => !v); setError(''); }}
            style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}
          >
            {isSignup ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </div>
    </div>
  );
}
