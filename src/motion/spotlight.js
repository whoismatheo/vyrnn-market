/**
 * Glass spotlight: panels and stat cards carry a soft light that follows the
 * pointer. It is written to two CSS custom properties; the look lives in motion.css.
 */
export function initSpotlight() {
  if (window.matchMedia('(hover: none)').matches) return;
  document.addEventListener(
    'pointermove',
    (event) => {
      const card = event.target.closest?.('.panel, .stat');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    },
    { passive: true },
  );
}
