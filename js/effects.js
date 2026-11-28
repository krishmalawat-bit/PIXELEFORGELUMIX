/**
 * PixelForge GSAP Motion & Magnetic Button Effects
 * - Magnetic CTA + navbar buttons
 * - Hero "reveal-y" mask slide (expo.out, stagger)
 * - ScrollTrigger fade-up cards (start "top bottom-=100", reverse)
 * - Scroll SVG line draw for How It Works
 */

export function initMagneticButtons(container = document) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
  if (reduced || isMobile) return () => {};

  const btns = Array.from(container.querySelectorAll('.magnetic-btn'));
  const cleanups = [];

  btns.forEach(btn => {
    const onMove = e => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.24;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.24;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    };
    const onLeave = () => {
      btn.style.transform = '';
    };
    btn.addEventListener('mousemove', onMove);
    btn.addEventListener('mouseleave', onLeave);
    cleanups.push(() => {
      btn.removeEventListener('mousemove', onMove);
      btn.removeEventListener('mouseleave', onLeave);
      btn.style.transform = '';
    });
  });

  return () => cleanups.forEach(fn => fn());
}

export function initLandingEffects(root) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !window.gsap) return () => {};

  const gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  const ctx = gsap.context(() => {
    // Hero reveal-y mask slide
    const reveals = root.querySelectorAll('.reveal-y-inner');
    if (reveals.length) {
      gsap.fromTo(
        reveals,
        { yPercent: 115, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.95, stagger: 0.1, ease: 'expo.out' }
      );
    }

    // Scroll fade-up cards
    if (window.ScrollTrigger) {
      root.querySelectorAll('.fade-up-card').forEach(el => {
        gsap.fromTo(
          el,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom-=100',
              toggleActions: 'play none none reverse'
            }
          }
        );
      });

      // How it works line draw
      const path = root.querySelector('#how-step-line');
      if (path) {
        const len = path.getTotalLength ? path.getTotalLength() : 600;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.3,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: path,
            start: 'top bottom-=100',
            toggleActions: 'play none none reverse'
          }
        });
      }
    }
  }, root);

  return () => ctx.revert();
}
