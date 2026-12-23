'use client';

import Script from 'next/script';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { GA_MEASUREMENT_ID } from '@/lib/analytics';
import { isAdminPath } from '@/lib/adminIndexing';
import { gaInitScript, isStopEmailsPath } from '@/lib/gaInit';

// Staff pages are not counted (Robert, 2026-10-12)
export default function GoogleAnalytics() {
  const pathname = usePathname();
  const admin = isAdminPath(pathname || '');

  useEffect(() => {
    if (GA_MEASUREMENT_ID) {
      window['ga-disable-' + GA_MEASUREMENT_ID] = admin;
    }
  }, [admin]);

  if (!GA_MEASUREMENT_ID || admin || isStopEmailsPath(pathname)) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {gaInitScript(GA_MEASUREMENT_ID)}
      </Script>
    </>
  );
}