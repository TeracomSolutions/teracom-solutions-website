import Link from 'next/link';
import SocialLinks from './SocialLinks';
import PaymentBadges from './PaymentBadges';
import FooterLogo from './FooterLogo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <FooterLogo />
        <p className="footer-tagline">Hydration, beautifully made.</p>
        <ul className="footer-links">
          <li><Link href="/shop">SHOP</Link></li>
          <li><Link href="/our-design">DESIGN</Link></li>
          <li><Link href="/journal">JOURNAL</Link></li>
          <li><Link href="/contact">CONTACT</Link></li>
        </ul>
        <SocialLinks />
        <PaymentBadges />
        <p className="footer-gst-note">All prices displayed include GST.</p>
        <p className="copyright">© 2026 LUNÉVA</p>
      </div>
    </footer>
  );
}
