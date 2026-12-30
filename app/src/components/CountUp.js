'use client';
import { useRef } from 'react';
import { gsap, MOTION, useGSAP } from '@/lib/motion';

// Counts the first number in a text such as "18%" or "0 of 6" up from zero. Other text is shown as it is.
export default function CountUp({ value, delay = 0 }) {
  const ref = useRef(null);
  const text = String(value);
  useGSAP(() => {
    const [found] = text.match(/\d[\d,]*/) || [];
    const end = Number(found?.replaceAll(',', ''));
    if (!end) return;
    gsap.matchMedia().add(MOTION, () => {
      const el = ref.current;
      const at = { n: 0 };
      const show = () => { el.textContent = text.replace(found, Math.round(at.n).toLocaleString('en-IN', { useGrouping: found.includes(',') })); };
      gsap.to(at, { n: end, duration: 1, delay, ease: 'power2.out', onStart: show, onUpdate: show, onComplete: () => { el.textContent = text; } });
      return () => { el.textContent = text; };
    });
  }, { dependencies: [text] });
  return <span ref={ref}>{text}</span>;
}
