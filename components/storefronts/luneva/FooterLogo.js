"use client";

import { ADMIN_URL } from '@/lib/storefronts/luneva';

// The footer name opens the Luneva admin console on a double-click (protected by Cloudflare Access and the
// console sign-in). It looks and behaves like plain text for everyone else.

export default function FooterLogo() {
  return (
    <p className="lv-footer-logo" onDoubleClick={() => { window.location.href = ADMIN_URL; }}>
      LUNÉVA
    </p>
  );
}
