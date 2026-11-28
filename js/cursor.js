/**
 * PixelForge Custom Cursor (Landing Page Desktop Only)
 * - Gold dot + lerp follow ring (gsap.quickTo)
 * - Grows + shows label ("Start"/"View") on interactive targets
 * - Click ripple
 * - Ring hidden inside hero section (so 3D TubesCursor shines cleanly)
 * - Disabled on touch devices, prefers-reduced-motion, and editor/collage routes
 */

let cursorCleanups = [];

export function initLandingCursor(heroSelector = '#pf-hero-section') {
  destroyLandingCursor();

  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && window.innerWidth < 1024;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isTouch || reduced || !window.gsap) return;

  const dot = document.getElementById('pf-cursor-dot');
  const ring = document.getElementById('pf-cursor-ring');
  const labelEl = document.getElementById('pf-cursor-label');
  if (!dot || !ring || !labelEl) return;

  document.body.classList.add('landing-cursor-active');
  dot.style.opacity = '1';
  ring.style.opacity = '1';

  const dotX = window.gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
  const dotY = window.gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });
  const ringX = window.gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3.out' });
  const ringY = window.gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3.out' });

  const heroEl = document.querySelector(heroSelector);

  const onMove = e => {
    dotX(e.clientX);
    dotY(e.clientY);
    ringX(e.clientX);
    ringY(e.clientY);

    if (heroEl) {
      const rect = heroEl.getBoundingClientRect();
      const inHero = e.clientY >= rect.top && e.clientY <= rect.bottom;
      ring.classList.toggle('is-hidden-ring', inHero);
    }

    const target = e.target.closest('a, button, [data-cursor-label], .glass-card');
    if (target) {
      const lbl = target.getAttribute('data-cursor-label') || (target.tagName === 'A' ? 'View' : 'Start');
      labelEl.textContent = lbl;
      ring.classList.add('is-hover');
    } else {
      ring.classList.remove('is-hover');
    }
  };

  const onDown = e => {
    const rip = document.createElement('div');
    rip.className = 'cursor-ripple';
    rip.style.left = `${e.clientX}px`;
    rip.style.top = `${e.clientY}px`;
    document.body.appendChild(rip);
    setTimeout(() => rip.remove(), 580);
  };

  const onLeave = () => {
    dot.style.opacity = '0';
    ring.style.opacity = '0';
  };
  const onEnter = () => {
    dot.style.opacity = '1';
    ring.style.opacity = '1';
  };

  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('mousedown', onDown);
  document.addEventListener('mouseleave', onLeave);
  document.addEventListener('mouseenter', onEnter);

  cursorCleanups.push(() => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mousedown', onDown);
    document.removeEventListener('mouseleave', onLeave);
    document.removeEventListener('mouseenter', onEnter);
  });
}

export function destroyLandingCursor() {
  cursorCleanups.forEach(fn => { try { fn(); } catch {} });
  cursorCleanups = [];
  document.body.classList.remove('landing-cursor-active');
  const dot = document.getElementById('pf-cursor-dot');
  const ring = document.getElementById('pf-cursor-ring');
  if (dot) dot.style.opacity = '0';
  if (ring) {
    ring.style.opacity = '0';
    ring.classList.remove('is-hover', 'is-hidden-ring');
  }
}
