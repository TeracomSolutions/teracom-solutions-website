import JournalGridSection from '@/components/storefronts/luneva/JournalGridSection';
import BrandStorySection from '@/components/storefronts/luneva/BrandStorySection';
import CallToActionSection from '@/components/storefronts/luneva/CallToActionSection';

// The menu has always linked here; built on 13 December 2026 from the journal wording already on the home page.
export const metadata = { title: 'Journal — LUNÉVA' };

export default function JournalPage() {
  return (
    <main>
      <JournalGridSection />
      <BrandStorySection />
      <CallToActionSection />
    </main>
  );
}
