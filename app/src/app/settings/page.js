'use client';
import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { departments, requiredLevels } from '@/data/skills';
import IdCard from '@/components/IdCard';

export default function SettingsPage() {
  const { user, updateProfile, clearResults, logout } = useApp();
  const [message, setMessage] = useState('');
  const trainer = user.accountType === 'trainer';

  const save = async (e) => {
    e.preventDefault();
    const profile = Object.fromEntries(new FormData(e.currentTarget));
    try {
      await updateProfile({ role: user.role, ...profile, name: profile.name.trim() });
      setMessage('Changes saved.');
    } catch (err) { setMessage(err.message); }
  };
  const clear = async () => {
    if (!window.confirm('Delete all your scores, skill levels and saved courses? This cannot be undone.')) return;
    try { await clearResults(); setMessage('Your results are deleted. You can take the competency test again.'); } catch (err) { setMessage(err.message); }
  };

  return (
    <>
      <h1 className="hello">Settings</h1>
      <IdCard name={user.name} role={trainer ? 'Trainer' : user.role} department={user.department} id={user.parikshaId} />
      {message && <p className="notice" role="status">{message}</p>}
      <form className="card stack" onSubmit={save}>
        <h2>Your details</h2>
        <p className="muted">Signed in as {user.email}</p>
        <label>Name<input name="name" required maxLength={120} defaultValue={user.name} /></label>
        <div className="two">
          {!trainer && <label>Role<select name="role" defaultValue={user.role}>{Object.keys(requiredLevels).map((r) => <option key={r}>{r}</option>)}</select></label>}
          <label>Department<select name="department" defaultValue={user.department}>{departments.map((d) => <option key={d}>{d}</option>)}</select></label>
        </div>
        <button type="submit" className="btn btn-dark">Save changes</button>
      </form>
      {!trainer && <section className="card next">
        <div><h2>Delete results</h2><p className="muted">Removes your scores, levels and saved courses. Tests you made and results you gave to a trainer stay.</p></div>
        <button type="button" className="btn btn-light" onClick={clear}>Delete results</button>
      </section>}
      <button type="button" className="btn btn-light" onClick={logout}>Sign out</button>
    </>
  );
}
