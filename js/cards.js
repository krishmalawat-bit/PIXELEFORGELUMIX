/**
 * PixelForge Interactive Cards
 * - Subtle 3D tilt + lift + gold radial glow following cursor + click press scale + icon hover pulse
 * - Disabled on touch/mobile & prefers-reduced-motion
 */

export function initInteractiveCards(container = document) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
  const cards = Array.from(container.querySelectorAll('.glass-card.tilt-card'));
  const cleanups = [];

  cards.forEach(card => {
    const onMove = e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);

      if (!reduced && !isMobile) {
        const rx = ((y / rect.height) - 0.5) * -7;
        const ry = ((x / rect.width) - 0.5) * 7;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      }
    };

    const onLeave = () => {
      card.style.transform = '';
    };

    const onDown = () => {
      if (!reduced) card.style.transform = 'scale(0.985)';
    };

    const onUp = () => {
      if (!reduced) card.style.transform = '';
    };

    card.addEventListener('mousemove', onMove);
    card.addEventListener('mouseleave', onLeave);
    card.addEventListener('mousedown', onDown);
    card.addEventListener('mouseup', onUp);

    cleanups.push(() => {
      card.removeEventListener('mousemove', onMove);
      card.removeEventListener('mouseleave', onLeave);
      card.removeEventListener('mousedown', onDown);
      card.removeEventListener('mouseup', onUp);
      card.style.transform = '';
    });
  });

  return () => cleanups.forEach(fn => fn());
}
