import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);
// Keep to real time. On a slow device GSAP then skips frames instead of holding content back.
gsap.ticker.lagSmoothing(0);
gsap.defaults({ ease: 'power3.out', duration: 0.6 });

// Every animation runs inside this query, so people who ask for less motion get a still page.
export const MOTION = '(prefers-reduced-motion: no-preference)';
export { gsap, useGSAP };
