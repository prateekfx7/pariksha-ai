'use client';
import { useRouter } from 'next/navigation';
import { LogOut, Menu, Moon, Search, Sun } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function Header() {
  const {
    currentUser, officers, currentUserIndex, switchOfficer, isDemo,
    searchQuery, setSearchQuery, theme, toggleTheme, toggleMobileSidebar, logout,
  } = useApp();
  const router = useRouter();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className="header">
      <button type="button" className="mobile-menu-btn" onClick={toggleMobileSidebar} aria-label="Open menu"><Menu size={20} /></button>

      <form className="header-search" role="search" onSubmit={(e) => { e.preventDefault(); router.push('/quiz'); }}>
        <Search size={17} aria-hidden="true" />
        <input type="search" placeholder="Search tests" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search tests" />
      </form>

      <div className="header-actions">
        {isDemo ? (
          <select className="officer-select" value={currentUserIndex} onChange={(e) => switchOfficer(Number(e.target.value))} aria-label="Demo officer">
            {officers.slice(0, 8).map((o, i) => <option key={o.id} value={i}>{o.name}</option>)}
            {currentUserIndex >= 8 && <option value={currentUserIndex}>{currentUser.name}</option>}
          </select>
        ) : (
          <div className="who">{currentUser.name}<span>{currentUser.role}</span></div>
        )}
        <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={`Use ${nextTheme} theme`} title={`Use ${nextTheme} theme`}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button type="button" className="icon-btn" onClick={() => logout().catch((err) => alert(err.message))} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
      </div>
    </header>
  );
}
