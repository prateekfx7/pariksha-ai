'use client';
import { useState } from 'react';
import { Save, RotateCcw, Sun, Moon, Key } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { requiredLevels } from '@/data/mockData';

export default function SettingsPage() {
  const { currentUser, updateUserProfile, apiKey, saveApiKey, theme, toggleTheme, resetToZero } = useApp();

  const [name, setName] = useState(currentUser.name || '');
  const [role, setRole] = useState(currentUser.role || 'Statistical Officer');
  const [department, setDepartment] = useState(currentUser.department || 'Census Operations');
  const [geminiKey, setGeminiKey] = useState(apiKey || '');
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    updateUserProfile({ name, role, department });
    saveApiKey(geminiKey.trim());
    setSavedMsg('Settings saved.');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 4px' }}>Settings</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
          Manage your officer profile, API key, and appearance.
        </p>
      </div>

      <form onSubmit={handleSave} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="form-label">Officer Name</label>
          <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <label className="form-label">Designation / Benchmark Role</label>
          <select className="form-input" value={role} onChange={(e) => setRole(e.target.value)}>
            {Object.keys(requiredLevels).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">Department</label>
          <input className="form-input" value={department} onChange={(e) => setDepartment(e.target.value)} />
        </div>

        <div>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Key size={14} /> Gemini API Key (optional, for live quiz generation)
          </label>
          <input
            className="form-input"
            type="password"
            placeholder="AIza..."
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn-primary">
            <Save size={15} /> Save Changes
          </button>
          {savedMsg && <span style={{ fontSize: 13, color: '#22c55e' }}>{savedMsg}</span>}
        </div>
      </form>

      <div className="card" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Theme</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Currently using {theme} mode
          </div>
        </div>
        <button type="button" className="btn-secondary" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          Switch to {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="card" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Reset Demo Baseline</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Clear quiz history, enrolled courses, and reset skills to 0.
          </div>
        </div>
        <button type="button" className="btn-secondary" onClick={resetToZero}>
          <RotateCcw size={15} /> Reset Data
        </button>
      </div>
    </div>
  );
}
