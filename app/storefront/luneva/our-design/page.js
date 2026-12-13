import FeaturesSection from '@/components/storefronts/luneva/FeaturesSection';
import ProductDetailSection from '@/components/storefronts/luneva/ProductDetailSection';
import WhyWeMadeItSection from '@/components/storefronts/luneva/WhyWeMadeItSection';
import ColorPickerSection from '@/components/storefronts/luneva/ColorPickerSection';

// The menu has always linked here; built on 13 December 2026 from the design wording already on the home page.
export const metadata = { title: 'Our Design — LUNÉVA' };

export default function OurDesignPage() {
  return (
    <main>
      <section className="lv-section">
        <div className="lv-container">
          <p className="lv-eyebrow lv-text-center">OUR DESIGN</p>
          <h1 className="lv-text-center">Considered in every detail.</h1>
        </div>
      </section>
      <ProductDetailSection />
      <FeaturesSection />
      <WhyWeMadeItSection />
      <ColorPickerSection />
    </main>
  );
}
