import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { gsap, MOTION } from '@/lib/motion';

gsap.registerPlugin(ScrollTrigger, SplitText);

// Text and boxes start visible in the HTML. GSAP hides them only when it is ready to bring them in,
// so the page still reads normally if scripts are slow or blocked.
export function animateLanding(root) {
  const $ = gsap.utils.selector(root);
  const mm = gsap.matchMedia(root);

  mm.add({ motion: MOTION, wide: `${MOTION} and (min-width: 800px)` }, ({ conditions }) => {
    if (!conditions.motion) return;
    const enter = (targets, trigger, vars = {}, start = 'top 82%') => gsap.from(targets, { y: 28, opacity: 0, stagger: 0.08, duration: 0.8, ...vars, scrollTrigger: { trigger, start, once: true } });

    // Hero. CSS holds it back for a moment; if it is already showing, leave it alone.
    const intro = $('.l-intro');
    if (getComputedStyle(intro[0]).opacity === '0') {
      const title = SplitText.create($('.l-hero h1'), { type: 'words' });
      gsap.set(intro, { opacity: 1, animation: 'none' });
      gsap.timeline()
        .from($('.l-nav'), { y: -70, opacity: 0, duration: 0.7, clearProps: 'transform' })
        .from($('.l-pill'), { y: 18, opacity: 0 }, 0.1)
        .from(title.words, { yPercent: 70, opacity: 0, rotateX: -50, transformOrigin: '50% 100%', stagger: 0.06, duration: 0.9, onComplete: () => title.revert() }, 0.18)
        .from($('.l-hero-top > p, .l-cta > *'), { y: 22, opacity: 0, stagger: 0.09 }, 0.55)
        .from($('.l-tabs'), { y: 22, opacity: 0 }, 0.85)
        .from($('.l-stage'), { y: 130, opacity: 0, duration: 1.2 }, 0.5);
    }

    if (conditions.wide) {
      gsap.fromTo($('.l-window'), { rotateX: 16, scale: 0.97 }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: root, start: 0, end: 420, scrub: 0.4 } });
      gsap.to($('.l-hero-top > .l-pill, .l-hero-top > h1, .l-hero-top > p'), { yPercent: 0, y: 60, ease: 'none', immediateRender: false, scrollTrigger: { trigger: root, start: 80, end: 700, scrub: true } });
    }

    // The problem statement lights up word by word as it is read.
    const statement = SplitText.create($('.l-board > p'), { type: 'words' });
    gsap.from(statement.words, { opacity: 0.18, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: $('.l-board')[0], start: 'top 78%', end: 'top 28%', scrub: 0.5 } });
    enter($('.l-board li > *'), $('.l-board ul')[0], { stagger: 0.06 });
    gsap.from($('.l-hang'), { yPercent: -100, opacity: 0, scrollTrigger: { trigger: $('.l-hang')[0], start: 'top 92%', once: true } });

    $('.l-features > .l-h2, .l-compare > .l-h2, .l-faq > .l-h2').forEach((h) => enter(h, h, {}, 'top 88%'));

    // Each step: the card arrives, then what is inside it happens.
    $('.l-feature').forEach((card) => {
      const q = gsap.utils.selector(card);
      gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 74%', once: true } })
        .from(card, { y: 60, opacity: 0, duration: 0.9 })
        .from(q('.l-mini'), { y: 50, rotate: card.classList.contains('flip') ? 4 : -4, opacity: 0, duration: 0.9 }, 0.2)
        .from(q('.l-ticks li, .l-list li, .l-file, .l-file ~ p'), { x: -16, opacity: 0, stagger: 0.09, duration: 0.5 }, 0.55)
        .from(q('.l-ticks svg'), { scale: 0, stagger: 0.09, duration: 0.5, ease: 'back.out(2.5)' }, 0.65)
        .from(q('.bars-track i'), { scaleX: 0, transformOrigin: '0 50%', stagger: 0.09, duration: 0.9 }, 0.55)
        .from(q('.l-copy > *'), { y: 22, opacity: 0, stagger: 0.1 }, 0.35);
    });

    // One question splits into two paths.
    const compare = $('.l-compare')[0];
    gsap.timeline({ scrollTrigger: { trigger: $('.l-prompt')[0], start: 'top 76%', once: true } })
      .from($('.l-prompt'), { y: 24, opacity: 0 })
      .from($('.l-lines'), { clipPath: 'inset(0 50% 100% 50%)', duration: 0.7, ease: 'power2.inOut' }, 0.35)
      .from(compare.querySelectorAll('.l-two > div'), { y: 40, opacity: 0, stagger: 0.18, duration: 0.8 }, 0.8)
      .from(compare.querySelectorAll('.l-two > div:first-child li'), { opacity: 0, x: -12, stagger: 0.07, duration: 0.45 }, 1.05)
      .from(compare.querySelectorAll('.with li'), { opacity: 0, x: 12, stagger: 0.1, duration: 0.45 }, 1.3)
      .from(compare.querySelectorAll('.with li svg'), { scale: 0, stagger: 0.1, ease: 'back.out(2.5)', duration: 0.5 }, 1.35);

    enter($('.l-show-head > *'), $('.l-show')[0], {}, 'top 70%');
    gsap.from($('.l-show-window'), { y: 140, ease: 'none', scrollTrigger: { trigger: $('.l-show')[0], start: 'top 85%', end: 'top 25%', scrub: 0.5 } });
    enter($('.l-show tbody tr'), $('.l-show-window')[0], { y: 14, duration: 0.5 }, 'top 72%');
    enter($('.l-faq dl > div > *'), $('.l-faq dl')[0], { y: 16, stagger: 0.04, duration: 0.6 });

    const word = SplitText.create($('.l-word-text'), { type: 'chars' });
    gsap.from(word.chars, { yPercent: 105, stagger: 0.06, ease: 'none', scrollTrigger: { trigger: $('.l-foot')[0], start: 'top 45%', end: 'bottom bottom', scrub: 0.6 } });
    enter($('.l-foot-top > *'), $('.l-foot')[0], {}, 'top 75%');
  });
}

// What the preview window shows when it opens and each time a tab is chosen.
export function animatePreview(root, first) {
  const $ = gsap.utils.selector(root);
  gsap.matchMedia().add(MOTION, () => {
    const delay = first ? 1.1 : 0;
    if (!first) gsap.from($('.l-window-bar ~ div'), { opacity: 0, y: 16, duration: 0.45 });
    const bars = $('.bars-track i');
    if (bars.length) {
      gsap.from(bars, { scaleX: 0, transformOrigin: '0 50%', stagger: 0.08, duration: 1, delay });
      gsap.from($('.bars-track b'), { scaleY: 0, stagger: 0.08, duration: 0.4, delay: delay + 0.3 });
    }
    const rows = $('.l-window-test li, .l-window-courses .row');
    if (rows.length) gsap.from(rows, { opacity: 0, x: -18, stagger: 0.07, duration: 0.5, delay: 0.1 });
    const choice = $('.l-window-test li.on');
    if (choice.length) gsap.fromTo(choice, { boxShadow: 'inset 0 0 0 0px #1a0e08', borderColor: '#e8ddd4' }, { boxShadow: 'inset 0 0 0 1px #1a0e08', borderColor: '#1a0e08', delay: 0.8, duration: 0.3, clearProps: 'boxShadow,borderColor' });
  });
}
