'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  BrainCircuit,
  Sparkles,
  BarChart3,
  Settings as SettingsIcon,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/recommendations', label: 'Courses', icon: BookOpen },
  { href: '/quiz-generator', label: 'Quiz Generator', icon: Sparkles },
  { href: '/quiz', label: 'Quizzes', icon: BrainCircuit },
  { href: '/admin', label: 'Analytics', icon: BarChart3 },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { mobileSidebarOpen, toggleMobileSidebar } = useApp();

  const handleNavClick = () => {
    if (mobileSidebarOpen) toggleMobileSidebar();
  };

  const isNavActive = (href) => {
    if (href === '/quiz') return pathname === '/quiz' || pathname.startsWith('/quiz/');
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <aside className={`sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href="/dashboard" style={{ textDecoration: 'none' }} onClick={handleNavClick}>
          <div className="sidebar-logo" style={{ borderBottom: 'none', padding: '0 0 20px', margin: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: '#fff', overflow: 'hidden', flexShrink: 0 }}>
              <img src="/logo.png" alt="Pariksha AI" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1 }}>
              Pariksha <span style={{ color: 'var(--primary)' }}>AI</span>
            </div>
          </div>
        </Link>
        {mobileSidebarOpen && (
          <button
            type="button"
            onClick={toggleMobileSidebar}
            style={{ color: 'var(--text-tertiary)', padding: 8, cursor: 'pointer', background: 'none', border: 'none' }}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`nav-item ${isNavActive(href) ? 'active' : ''}`}
            onClick={handleNavClick}
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-spacer" />

      <div className="sidebar-footer">
        <Link
          href="/settings"
          className={`nav-item ${pathname === '/settings' ? 'active' : ''}`}
          onClick={handleNavClick}
        >
          <SettingsIcon size={18} />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
