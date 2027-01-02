/**
 * Stable full-screen viewport height captured by the inline script in
 * `index.html` (`--vh100`). On touch devices it only updates when the width
 * changes, so mobile browser toolbars hiding/showing cannot resize sections
 * or shift scroll targets mid-scroll.
 */
export function stableViewportHeight(): number {
  if (typeof document !== 'undefined') {
    const value = parseFloat(
      document.documentElement.style.getPropertyValue('--vh100'),
    );
    if (Number.isFinite(value) && value > 0) return value;
  }
  return typeof window !== 'undefined' ? window.innerHeight : 0;
}
