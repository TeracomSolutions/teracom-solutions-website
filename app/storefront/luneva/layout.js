import { notFound } from 'next/navigation';
import { Cormorant_Garamond, Manrope } from 'next/font/google';

import './luneva.css';
import { STOREFRONT } from '@/lib/storefront';
import { CartProvider } from '@/components/storefronts/luneva/cart-context';
import AnnouncementBar from '@/components/storefronts/luneva/AnnouncementBar';
import Header from '@/components/storefronts/luneva/Header';
import Footer from '@/components/storefronts/luneva/Footer';

// LUNÉVA's shop on the shared website code (13 December 2026). Served only by a copy built with
// NEXT_PUBLIC_STOREFRONT=luneva; on Teracom's site these addresses do not exist. luneva.css is
// Sharon's original stylesheet with every rule scoped under .luneva-site.

const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-cormorant' });
const manrope = Manrope({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-manrope' });

export default function LunevaLayout({ children }) {
  if (STOREFRONT !== 'luneva') notFound();
  return (
    <div className={`luneva-site ${cormorant.variable} ${manrope.variable}`}>
      <CartProvider>
        <AnnouncementBar />
        <Header />
        <div id="main-content">{children}</div>
        <Footer />
      </CartProvider>
    </div>
  );
}
