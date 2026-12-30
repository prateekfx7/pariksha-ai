'use client';
import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { gsap, MOTION, useGSAP } from '@/lib/motion';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Shown while questions are being written. The drawing is only a drawing; the number, bar and question are real.
export default function GenLoading({ done, count, latest }) {
  const root = useRef(null);
  const number = useRef(null);
  const shown = useRef(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    root.current.scrollIntoView({ block: 'nearest' });
    const from = Date.now();
    const timer = setInterval(() => setSeconds(Math.round((Date.now() - from) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  // A page is read line by line, then a question card is written, answered and put on the pile.
  useGSAP(() => {
    gsap.matchMedia().add(MOTION, () => {
      gsap.from(root.current, { y: 20, opacity: 0, clearProps: 'transform,opacity' });
      gsap.timeline({ repeat: -1, repeatDelay: 0.25, defaults: { duration: 0.35 } })
        .fromTo('.gl-beam', { y: 0, opacity: 0 }, { y: 104, duration: 1.5, ease: 'sine.inOut' }, 0)
        .to('.gl-beam', { opacity: 1, duration: 0.2 }, 0)
        .to('.gl-beam', { opacity: 0, duration: 0.2 }, 1.35)
        .fromTo('.gl-page i', { backgroundColor: '#eadfd5' }, { backgroundColor: '#ff9a5a', stagger: 0.17, duration: 0.2 }, 0.15)
        .fromTo('.gl-dots b', { x: -16, opacity: 0 }, { keyframes: [{ x: 0, opacity: 1 }, { x: 16, opacity: 0 }], stagger: 0.12, duration: 0.7, ease: 'none' }, 0.8)
        .fromTo('.gl-card', { y: 14, opacity: 0, rotate: 0, scale: 1 }, { y: 0, opacity: 1 }, 1.1)
        .fromTo('.gl-card > i', { scaleX: 0 }, { scaleX: 1, stagger: 0.16, transformOrigin: '0 50%' }, 1.3)
        .fromTo('.gl-card li', { x: -10, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.09 }, 1.65)
        .fromTo('.gl-tick', { scale: 0 }, { scale: 1, ease: 'back.out(3)' }, 2.3)
        .to('.gl-page i', { backgroundColor: '#eadfd5', duration: 0.4 }, 2.4)
        .to('.gl-card', { x: 9, y: 9, rotate: 3, scale: 0.97, opacity: 0, ease: 'power2.in' }, 2.95)
        .set('.gl-card', { x: 0 });
    });
  }, { scope: root });

  useGSAP(() => {
    const from = shown.current;
    shown.current = done;
    if (done === from) return;
    gsap.matchMedia().add(MOTION, () => {
      const at = { n: from };
      gsap.to(at, { n: done, duration: 0.9, onUpdate: () => { number.current.textContent = Math.round(at.n); } });
      gsap.from('.gl-latest', { y: 12, opacity: 0 });
    });
  }, { scope: root, dependencies: [done] });

  return (
    <div className="card gl" ref={root}>
      <div className="gl-scene" aria-hidden="true">
        <div className="gl-page">{[90, 100, 74, 96, 100, 58, 84].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}<span className="gl-beam" /></div>
        <div className="gl-dots"><b /><b /><b /></div>
        <div className="gl-pile">
          <div className="gl-card">
            <i /><i />
            <ul>{[0, 1, 2, 3].map((n) => <li key={n}><span>{n === 2 && <em className="gl-tick"><Check size={9} strokeWidth={4} /></em>}</span></li>)}</ul>
          </div>
        </div>
      </div>
      <div className="gl-info">
        <p className="gl-count" aria-hidden="true"><strong ref={number}>{done}</strong> of {count} questions ready</p>
        <p className="sr-only" role="status">{done ? `${done} of ${count} questions ready` : 'Writing questions'}</p>
        <div className="exam-bar gl-bar"><i style={{ width: `${(done / count) * 100}%` }} /></div>
        {latest
          ? <p className="gl-latest"><span>Just written</span>{latest}</p>
          : <p className="muted">Reading your material and writing the first questions. This can take a minute or two.</p>}
        <p className="gl-time">{clock(seconds)} so far. Keep this page open.</p>
      </div>
    </div>
  );
}
