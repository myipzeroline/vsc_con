/** Progressive enhancement: never hide content in CSS or depend on JS to reveal it. */
export function setupScrollReveal(root: ParentNode, browser: typeof window = window): () => void {
  if (!browser.IntersectionObserver || !browser.matchMedia) return () => {};
  const preference = browser.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return () => {};
  const seen = new WeakSet<Element>();
  const animations = new Set<Animation>();
  let stopped = false;
  const observer = new browser.IntersectionObserver(entries => {
    if (stopped || preference.matches) return;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || seen.has(target)) continue;
      seen.add(target);
      observer.unobserve(target);
      if (typeof target.animate !== 'function') continue;
      const animation = target.animate([
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' });
      animations.add(animation);
      animation.addEventListener('finish', () => animations.delete(animation), { once: true });
    }
  }, { threshold: 0.12 });
  const stop = () => {
    stopped = true;
    observer.disconnect();
    animations.forEach(animation => animation.cancel());
    animations.clear();
  };
  const onPreferenceChange = () => { if (preference.matches) stop(); };
  preference.addEventListener('change', onPreferenceChange);
  root.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
  return () => { stop(); preference.removeEventListener('change', onPreferenceChange); };
}
