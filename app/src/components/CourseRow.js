import { ArrowUpRight, Bookmark } from 'lucide-react';
import { formatMinutes } from '@/data/courses';

export default function CourseRow({ course, note, saved, onSave }) {
  return (
    <li className="row">
      <div>
        <strong>{course.title}</strong>
        <span>{[note, course.provider, formatMinutes(course.minutes), course.level].filter(Boolean).join(' · ')}</span>
      </div>
      {onSave && (
        <button type="button" className="icon-btn" aria-pressed={saved} aria-label={`${saved ? 'Remove' : 'Save'} ${course.title}`} onClick={() => onSave(course.id, !saved)}>
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
      )}
      <a className="btn btn-light btn-sm" href={course.url} target="_blank" rel="noopener noreferrer">Open on iGOT<ArrowUpRight size={15} aria-hidden="true" /></a>
    </li>
  );
}
