/**
 * "Decode" effect for figures: random glyphs settle left to right into the
 * final text. Skipped entirely when reduced motion is requested.
 */
const GLYPHS = '0123456789+-.$%#×/';
const DURATION_MS = 820;

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function scramble(node, finalText) {
  if (prefersReducedMotion() || !finalText) {
    node.textContent = finalText;
    return;
  }
  const chars = [...finalText];
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / DURATION_MS);
    const settled = Math.floor(progress * chars.length * 1.2);
    node.textContent = chars
      .map((ch, i) => (i < settled || ch === ' ' || ch === ',' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join('');
    if (progress < 1) requestAnimationFrame(tick);
    else node.textContent = finalText;
  };
  requestAnimationFrame(tick);
}

/**
 * Watches the view outlet and decodes every element marked [data-scramble]
 * once, including figures that arrive later from the API.
 */
export function initScrambleObserver(root) {
  const decode = (node) => {
    if (node.dataset.scrambled !== undefined) return;
    node.dataset.scrambled = '';
    scramble(node, node.textContent);
  };
  const scan = (node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches('[data-scramble]')) decode(node);
    node.querySelectorAll('[data-scramble]').forEach(decode);
  };
  new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(scan);
  }).observe(root, { childList: true, subtree: true });
  scan(root);
}
