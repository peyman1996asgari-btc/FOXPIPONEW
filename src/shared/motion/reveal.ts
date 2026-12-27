/** Reveals elements marked data-reveal as they scroll into view. Returns a cleanup function. */
export function startReveal(root: ParentNode & Node = document.body): () => void {
  if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }
  const motionOff = () => document.documentElement.getAttribute('data-motion') === 'off';
  const seen = new WeakSet<Element>();
  const view = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-reveal', 'shown');
        view.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -24px 0px' },
  );
  const scan = () => {
    if (motionOff()) return;
    for (const el of root.querySelectorAll('[data-reveal=""]')) {
      if (seen.has(el)) continue;
      seen.add(el);
      el.setAttribute('data-reveal', 'pending');
      view.observe(el);
    }
  };
  const changes = new MutationObserver(scan);
  changes.observe(root, { childList: true, subtree: true });
  scan();
  return () => {
    changes.disconnect();
    view.disconnect();
  };
}
