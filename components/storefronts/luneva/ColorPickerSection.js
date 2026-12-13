import AddToCartButton from './AddToCartButton';

const colors = [
  { key: 'cloud', label: 'Cloud', productId: 'luneva-cloud' },
  { key: 'oat', label: 'Oat', productId: 'luneva-oat' },
  { key: 'noir', label: 'Noir', productId: 'luneva-noir' },
];

export default function ColorPickerSection() {
  return (
    <section className="lv-color-picker lv-section">
      <div className="lv-container lv-color-picker-container">
        {colors.map((c) => (
          <div className="lv-color-swatch-card" key={c.key}>
            <div className={`lv-color-swatch lv-${c.key}`}></div>
            <p className="lv-color-name">{c.label}</p>
            <p className="lv-color-finish">MATTE FINISH</p>
            <AddToCartButton productId={c.productId} label="CHOOSE" />
          </div>
        ))}
      </div>
    </section>
  );
}
