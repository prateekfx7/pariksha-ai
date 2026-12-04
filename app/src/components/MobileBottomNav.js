'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BookOpen, Sparkles, BrainCircuit, BarChart3 } from 'lucide-react';

const NAV_TABS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/recommendations', label: 'Courses', icon: BookOpen },
  { href: '/quiz-generator', label: 'Generate', icon: Sparkles },
  { href: '/quiz', label: 'Quizzes', icon: BrainCircuit },
  { href: '/admin', label: 'Analytics', icon: BarChart3 },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  const isTabActive = (href) => {
    if (href === '/quiz') return pathname === '/quiz' || pathname.startsWith('/quiz/');
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      {NAV_TABS.map(({ href, label, icon: Icon }) => {
        const active = isTabActive(href);
        return (
          <Link key={href} href={href} className={`mobile-nav-item ${active ? 'active' : ''}`}>
            <div className="mobile-nav-icon-wrap">
              <Icon size={19} />
              {active && <span className="mobile-nav-indicator" />}
            </div>
            <span className="mobile-nav-label" style={{ fontSize: 10 }}>
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
