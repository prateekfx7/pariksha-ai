'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import LoginPage from '@/components/LoginPage';
import MobileBottomNav from '@/components/MobileBottomNav';

export default function AppShell({ children }) {
  const { ready, isLoggedIn, isDemo, logout, mobileSidebarOpen, toggleMobileSidebar } = useApp();
  const pathname = usePathname();

  useEffect(() => {
    const handleGlobalKeys = (e) => {
      if (
        (e.key === '/' || ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey))) &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      ) {
        e.preventDefault();
        const searchInput = document.querySelector('.header-search input');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
      if (e.key === 'Escape' && mobileSidebarOpen) {
        toggleMobileSidebar();
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [mobileSidebarOpen, toggleMobileSidebar]);

  const isPublicRoute = pathname === '/landing' || pathname === '/';

  if (isPublicRoute) return <div className="public-layout">{children}</div>;
  if (!ready) return <div className="boot" role="status">Loading…</div>;
  if (!isLoggedIn) return <LoginPage />;

  return (
    <div className="app-layout">
      {mobileSidebarOpen && <div className="mobile-overlay" onClick={toggleMobileSidebar} />}
      <Sidebar />
      <div className="main-content">
        <Header />
        {isDemo && (
          <div className="demo-bar">
            You are using the demo. Work is saved only in this browser. <button type="button" onClick={logout}>Leave demo</button>
          </div>
        )}
        <main className="page-content">{children}</main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
