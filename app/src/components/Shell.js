'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, BookOpen, Building2, ClipboardCheck, FilePlus2, House, Lock, Settings } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { gsap, MOTION, useGSAP } from '@/lib/motion';
import { Mark } from './Logo';
import LoginPage from './LoginPage';
import { initials } from './IdCard';

const HOME = { href: '/dashboard', label: 'Home', icon: House };
const TESTS = { href: '/quiz', label: 'Tests', icon: ClipboardCheck };
const MAKE = { href: '/quiz-generator', label: 'Make a test', short: 'Make', icon: FilePlus2 };
const LINKS = {
  officer: [HOME, { href: '/courses', label: 'Courses', icon: BookOpen, locked: true }, TESTS, MAKE, { href: '/analytics', label: 'Analytics', icon: BarChart3 }],
  trainer: [HOME, MAKE, TESTS, { href: '/departments', label: 'Departments', short: 'Depts', icon: Building2 }],
};
const OFFICER_ONLY = ['/courses', '/analytics', '/diagnostic'];

export default function Shell({ children }) {
  const { ready, user, logout } = useApp();
  const path = usePathname();
  const menu = useRef(null);
  const main = useRef(null);

  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);

  // Each page arrives once. Boxes below the fold are left alone, and a running test does not move.
  useGSAP(() => {
    if (!main.current || main.current.querySelector('.exam')) return;
    const near = (list) => [...main.current.querySelectorAll(list)].filter((el) => el.getBoundingClientRect().top < window.innerHeight);
    gsap.matchMedia().add(MOTION, () => {
      const parts = near('.hello, .lead, .greet .muted, .card, .tile, .notices li, .cal, .ask');
      if (parts.length) gsap.from(parts, { y: 16, opacity: 0, duration: 0.5, stagger: { amount: 0.35 }, clearProps: 'transform,opacity' });
      const bars = near('.meter i, .bars-track i');
      if (bars.length) gsap.from(bars, { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, delay: 0.25, stagger: { amount: 0.3 }, clearProps: 'transform' });
    });
  }, { dependencies: [path, ready, user?.id], revertOnUpdate: true });

  if (path === '/' || path === '/login') return children;
  if (!ready) return <div className="boot" role="status">Loading…</div>;
  if (!user) return <LoginPage />;

  const trainer = user.accountType === 'trainer';
  const list = LINKS[trainer ? 'trainer' : 'officer'];
  const active = (href) => path === href || path.startsWith(`${href}/`) || (href === '/dashboard' && path === '/diagnostic');
  const link = (l) => (
    <Link key={l.href} href={l.href} aria-current={active(l.href) ? 'page' : undefined}>
      <span className="nav-icon"><l.icon size={20} aria-hidden="true" />{l.locked && !user.diagnosticAt && <Lock size={11} aria-label="opens after the competency test" />}</span>
      {l.short || l.label}
    </Link>
  );
  const here = [...list, { href: '/settings', label: 'Settings' }, { href: '/departments', label: 'Departments' }].find((l) => active(l.href));

  return (
    <div className="app">
      <nav className="rail" aria-label="Main">
        <Link href="/dashboard" className="rail-logo" aria-label="Pariksha AI home"><Mark size={30} /></Link>
        {list.map(link)}
        <span className="rail-gap" />
        {link({ href: '/settings', label: 'Settings', icon: Settings })}
      </nav>
      <div className="sheet">
        <header className="sheet-head">
          <p><span>{trainer ? 'Trainer' : 'Officer'}</span><i aria-hidden="true">/</i><strong>{here?.label || 'Home'}</strong></p>
          <details className="menu" ref={menu}>
            <summary aria-label="Your account"><span className="avatar">{initials(user.name)}</span></summary>
            <div className="menu-pop">
              <strong>{user.name}</strong>
              <span>Pariksha ID {user.parikshaId}</span>
              <Link href="/settings">Settings</Link>
              <button type="button" onClick={logout}>Sign out</button>
            </div>
          </details>
        </header>
        <main ref={main} className={path === '/dashboard' ? 'page page-wide' : 'page'}>
          {trainer && OFFICER_ONLY.includes(path)
            ? <section className="card start"><h1>This page is for officers</h1><p>Your trainer account makes tests and shows results.</p><Link href="/dashboard" className="btn btn-dark">Go to home</Link></section>
            : children}
        </main>
      </div>
      <nav className="bottomnav" aria-label="Main">{list.map(link)}</nav>
    </div>
  );
}
