import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import CountUp from './CountUp';

export function Greeting({ name, children }) {
  const hour = new Date().getHours();
  return (
    <div className="greet">
      <h1 className="hello">Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, {name}</h1>
      <p className="muted">{children}</p>
    </div>
  );
}

export function StatCard({ title, href, link, label, value, part }) {
  return (
    <section className="card stat">
      <div className="card-head"><h2>{title}</h2><Link href={href}>{link}</Link></div>
      <p><span>{label}</span><strong><CountUp value={value} /></strong></p>
      <span className="meter meter-big"><i style={{ width: `${Math.min(1, part) * 100}%` }} /></span>
    </section>
  );
}

export function Tile({ icon: Icon, value, label, href }) {
  return (
    <Link href={href} className="tile">
      <span className="tile-icon"><Icon size={18} aria-hidden="true" /></span>
      <span><strong><CountUp value={value} /></strong><span>{label}</span></span>
      <ChevronRight size={16} aria-hidden="true" />
    </Link>
  );
}
