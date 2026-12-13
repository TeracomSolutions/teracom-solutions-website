import Image from 'next/image';

export default function BrandStorySection() {
  return (
    <section className="lv-brand-story lv-section">
      <div className="lv-container">
        <p className="lv-eyebrow lv-text-center">ONE BOTTLE. EVERY PART OF YOUR DAY.</p>
        <h2 className="lv-text-center">Made for the rhythm of real life.</h2>
        <p className="lv-text-center">LUNÉVA began with a simple idea: the object you reach for all day should feel considered. From its easy-carry handle to its quietly sculpted profile, every detail is shaped around the way you actually move.</p>
      </div>

      <div className="lv-lifestyle-triptych">
        <div className="lv-triptych-item">
          <Image
            src="/storefronts/luneva/images/luneva-held-white.jpg"
            alt="Cloud LUNÉVA bottle in use"
            fill
            style={{ objectFit: 'cover' }}
          />
        </div>
        <div className="lv-triptych-item">
          <Image
            src="/storefronts/luneva/images/luneva-rock-oat.jpg"
            alt="Oat LUNÉVA bottle in use"
            fill
            style={{ objectFit: 'cover' }}
          />
        </div>
        <div className="lv-triptych-item">
          <Image
            src="/storefronts/luneva/images/luneva-gym-black.jpg"
            alt="Noir LUNÉVA bottle in use"
            fill
            style={{ objectFit: 'cover' }}
          />
        </div>
      </div>
    </section>
  );
}
