/**
 * Loading screen controller. The overlay is in index.html so it paints before
 * any JavaScript runs. It stays for at least BOOT_MIN_MS so the brand moment
 * is not a flicker, then lifts away once the first view has rendered.
 */
const BOOT_MIN_MS = 1100;
const startedAt = performance.now();
let finished = false;

export function finishBoot() {
  if (finished) return;
  finished = true;
  const boot = document.getElementById('boot');
  if (!boot) return;
  const wait = Math.max(0, BOOT_MIN_MS - (performance.now() - startedAt));
  setTimeout(() => {
    boot.classList.add('is-leaving');
    document.documentElement.classList.add('is-booted');
    // Fallback in case no transition runs (reduced motion, background tabs).
    setTimeout(() => boot.remove(), 900);
    boot.addEventListener('transitionend', () => boot.remove(), { once: true });
  }, wait);
}
