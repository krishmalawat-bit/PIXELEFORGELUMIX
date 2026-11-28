/**
 * PixelForge Page Transitions
 * Uses View Transitions API when supported, falling back to a ~0.7s GSAP gold->purple gradient wipe.
 * Locks scroll during transition, resets scroll to top, and staggers incoming elements.
 */

export function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export async function runPageTransition(swapDomCallback) {
  const root = document.getElementById('app-root');
  const wipe = document.getElementById('pf-transition-wipe');
  const reduced = prefersReducedMotion();

  document.body.classList.add('scroll-locked');

  const finalize = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.remove('scroll-locked');

    // Stagger entrance of new page elements
    if (!reduced && window.gsap && root) {
      const items = root.querySelectorAll('.stagger-in, .mini-hero, .studio-stage, .studio-panel');
      if (items.length) {
        window.gsap.fromTo(
          items,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.48, stagger: 0.055, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }
  };

  if (reduced) {
    if (root) root.style.opacity = '0';
    await swapDomCallback();
    window.scrollTo(0, 0);
    if (root) {
      root.style.transition = 'opacity 0.2s ease';
      root.style.opacity = '1';
    }
    document.body.classList.remove('scroll-locked');
    return;
  }

  // Prefer View Transitions API on non-reduced desktop if available, else GSAP gold->purple wipe
  if (typeof document.startViewTransition === 'function' && !window.__PF_FORCE_GSAP_WIPE) {
    try {
      const vt = document.startViewTransition(async () => {
        await swapDomCallback();
        window.scrollTo(0, 0);
      });
      await vt.finished;
      finalize();
      return;
    } catch {
      // Fallback to GSAP wipe below
    }
  }

  if (window.gsap && wipe) {
    const tl = window.gsap.timeline();
    await new Promise(resolve => {
      tl.set(wipe, { yPercent: 105 })
        .to(wipe, { yPercent: 0, duration: 0.34, ease: 'power3.inOut' })
        .add(async () => {
          await swapDomCallback();
          window.scrollTo(0, 0);
        })
        .to(wipe, { yPercent: -105, duration: 0.36, delay: 0.04, ease: 'power3.inOut', onComplete: resolve });
    });
    finalize();
  } else {
    await swapDomCallback();
    finalize();
  }
}
