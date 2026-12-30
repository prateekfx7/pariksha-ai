'use client';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { leftLabel } from '@/lib/schedule';

// Trainer messages, tests due within three days and skills to test again within a week.
export default function Notices({ items }) {
  const { quizzes } = useApp();
  const reminded = quizzes.filter((q) => q.assigned && !q.done && q.reminder);
  const soon = items.filter((i) => (i.tag === 'Trainer test' && i.left <= 3 && !reminded.some((q) => q.id === i.id)) || (i.tag === 'Test again by' && i.left <= 7));
  if (!reminded.length && !soon.length) return null;
  return (
    <ul className="notices">
      {reminded.map((q) => <li key={q.id}><Bell size={18} aria-hidden="true" /><p><strong>{q.trainer}</strong> {q.reminder}</p><Link href={`/quiz/${q.id}`}>Open test</Link></li>)}
      {soon.map((i) => <li key={i.id}><Bell size={18} aria-hidden="true" /><p><strong>{i.title}</strong> {i.tag === 'Trainer test' ? 'Due' : 'Test again'}: {leftLabel(i.left).toLowerCase()}</p><Link href={i.href}>{i.tag === 'Trainer test' ? 'Open test' : 'Make a test'}</Link></li>)}
    </ul>
  );
}
