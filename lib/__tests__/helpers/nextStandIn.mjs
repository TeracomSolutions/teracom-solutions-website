// next/link and next/image need a running Next.js; a plain link or picture says the same on the page.
import { createElement } from 'react';

export default function NextStandIn({ href, src, alt, className, children }) {
  return href ? createElement('a', { href, className }, children) : createElement('img', { src: String(src?.src || src), alt, className });
}
