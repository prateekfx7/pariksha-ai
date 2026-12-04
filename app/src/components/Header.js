'use client';
import { Menu, Search, Sun, Moon, LogOut, Zap } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function Header() {
  const {
    currentUser,
    officers,
    currentUserIndex,
    switchOfficer,
    searchQuery,
    setSearchQuery,
    theme,
    toggleTheme,
    toggleMobileSidebar,
    logout,
  } = useApp();

  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={toggleMobileSidebar}
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>

        <div className="header-search" style={{ maxWidth: 360, width: '100%' }}>
          <Search size={16} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search courses, quizzes, skills... ( / )"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search"
          />
        </div>
      </div>

      <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="xp-pill" title="Officer XP">
          <Zap size={14} />
          <span>{currentUser.xp || 0} XP</span>
        </div>

        <select
          className="officer-select"
          value={currentUserIndex}
          onChange={(e) => switchOfficer(Number(e.target.value))}
          aria-label="Switch demo officer"
          title="Switch demo officer profile"
        >
          {officers.slice(0, 8).map((o, idx) => (
            <option key={o.id} value={idx}>
              {o.name} ({o.cadre})
            </option>
          ))}
        </select>

        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="user-avatar" title={`${currentUser.name} — ${currentUser.role}`}>
          {currentUser.avatar || 'SO'}
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={logout}
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
