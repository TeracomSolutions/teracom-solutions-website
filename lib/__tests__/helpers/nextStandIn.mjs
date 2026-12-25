// next/link, next/image, next/script and next/navigation need a running Next.js. These say the same on
// the page; a script's address or code is shown as text, never run.
import { createElement } from 'react';

export default function NextStandIn({ href, src, alt, className, strategy, children }) {
  if (strategy) return createElement('pre', null, src || children);
  return href ? createElement('a', { href, className }, children) : createElement('img', { src: String(src?.src || src), alt, className });
}

export const usePathname = () => globalThis.location.pathname;
