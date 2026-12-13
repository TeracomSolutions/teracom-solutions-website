import HeroSection from '@/components/storefronts/luneva/HeroSection';
import BrandStorySection from '@/components/storefronts/luneva/BrandStorySection';
import ColorPickerSection from '@/components/storefronts/luneva/ColorPickerSection';
import FeaturesSection from '@/components/storefronts/luneva/FeaturesSection';
import ProductDetailSection from '@/components/storefronts/luneva/ProductDetailSection';
import WhyWeMadeItSection from '@/components/storefronts/luneva/WhyWeMadeItSection';
import JournalGridSection from '@/components/storefronts/luneva/JournalGridSection';
import CallToActionSection from '@/components/storefronts/luneva/CallToActionSection';

export default function Home() {
  return (
    <main>
      <HeroSection />
      <BrandStorySection />
      <ColorPickerSection />
      <FeaturesSection />
      <ProductDetailSection />
      <WhyWeMadeItSection />
      <JournalGridSection />
      <CallToActionSection />
    </main>
  );
}
