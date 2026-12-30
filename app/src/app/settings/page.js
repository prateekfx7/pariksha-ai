'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { departments, requiredLevels } from '@/data/mockData';

export default function SettingsPage() {
  const { currentUser, updateUserProfile, apiKey, saveApiKey, serverKey, resetToZero } = useApp();
  const [message, setMessage] = useState(null);

  const run = async (action, success) => {
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: success });
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    }
  };

  const save = (e) => {
    e.preventDefault();
    const { geminiKey, ...profile } = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => { await updateUserProfile(profile); saveApiKey(geminiKey.trim()); }, 'Your changes are saved.');
  };

  const reset = () => {
    if (window.confirm('Delete your results, skill levels and course list? This cannot be undone. Your saved tests stay.')) {
      run(resetToZero, 'Your results are cleared.');
    }
  };

  return (
    <div style={{ maxWidth: 640, display: 'grid', gap: 20 }}>
      <h1 className="page-title">Settings</h1>
      {message && <p className={`notice ${message.ok ? 'notice-info' : 'notice-error'}`} role="status">{message.text}</p>}
      <form key={currentUser.id} onSubmit={save} className="panel" style={{ display: 'grid', gap: 16 }}>
        <div>
          <label className="form-label" htmlFor="s-name">Name</label>
          <input id="s-name" name="name" className="form-input" defaultValue={currentUser.name} required maxLength={120} />
        </div>
        <div>
          <label className="form-label" htmlFor="s-role">Role (sets your target levels)</label>
          <select id="s-role" name="role" className="form-input" defaultValue={currentUser.role}>{Object.keys(requiredLevels).map((r) => <option key={r}>{r}</option>)}</select>
        </div>
        <div>
          <label className="form-label" htmlFor="s-dept">Department</label>
          <select id="s-dept" name="department" className="form-input" defaultValue={currentUser.department}>{departments.map((d) => <option key={d}>{d}</option>)}</select>
        </div>
        <div>
          <label className="form-label" htmlFor="s-key">Your Gemini API key (optional)</label>
          <input id="s-key" name="geminiKey" type="password" className="form-input" autoComplete="off" defaultValue={apiKey} />
          <p className="panel-sub">
            Saved in this browser only, so do not add it on a shared computer.{serverKey && ' Signed-in officers can also use the shared key without adding one.'}
          </p>
        </div>
        <button type="submit" className="btn-primary">Save changes</button>
      </form>
      <section className="panel">
        <h2>Clear results</h2>
        <p className="panel-sub">Deletes your scores, skill levels and course list. Your saved tests stay.</p>
        <button type="button" className="btn-secondary" style={{ marginTop: 14 }} onClick={reset}>Clear my results</button>
      </section>
    </div>
  );
}
