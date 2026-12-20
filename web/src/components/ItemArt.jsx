import ItemDrawing from './ItemDrawing.jsx';


const TONES = {
  bedding: { bg: 'var(--art-bedding)', ink: 'var(--art-bedding-ink)', fill: '#ddc9a3', label: 'Bedding' },
  heating: { bg: 'var(--art-heating)', ink: 'var(--art-heating-ink)', fill: '#e9b997', label: 'Heating' },
  clothing: { bg: 'var(--art-clothing)', ink: 'var(--art-clothing-ink)', fill: '#b9d0c3', label: 'Clothing' }
};

export function itemTone(category) {
  return TONES[category] || TONES.bedding;
}

/**
 * The visual for an item: a tinted still-life panel carrying the item's line
 * icon. Three sizes: a full card header, a list thumb, and a picker tile.
 */
export default function ItemArt({ item, category, label, size = 'card', align = 'right', className = '' }) {
  const tone = itemTone(category);

  if (size === 'thumb') {
    return (
      <span
        className={`art-panel grid h-11 w-11 shrink-0 place-items-center rounded-[13px] border border-line/60 ${className}`}
        data-art={category}
        style={{ background: tone.bg, color: 'var(--ink)', '--art-fill': tone.fill }}
        aria-hidden="true"
      >
        <span className="h-8 w-8" style={{ color: 'var(--art-line, currentColor)' }}><ItemDrawing item={item} /></span>
      </span>
    );
  }

  if (size === 'tile') {
    return (
      <span
        className={`art-panel relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line/60 ${className}`}
        data-art={category}
        style={{ background: tone.bg, color: 'var(--ink)', '--art-fill': tone.fill }}
        aria-hidden="true"
      >
        <span className="h-12 w-12" style={{ color: 'var(--art-line, currentColor)' }}><ItemDrawing item={item} /></span>
      </span>
    );
  }

  return (
    <div className={`art-panel relative overflow-hidden ${className}`} data-art={category} style={{ background: tone.bg, color: 'var(--ink)', '--art-fill': tone.fill }} aria-hidden="true">
      <span
        className={
          align === 'center'
            ? 'absolute left-1/2 top-1/2 h-28 w-28 md:h-36 md:w-36 -translate-x-1/2 -translate-y-1/2 opacity-95 transition-transform duration-700 group-hover:scale-[1.04]'
            : 'absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 opacity-90 transition-transform duration-500 group-hover:scale-[1.06]'
        }
        style={{ color: 'var(--art-line, currentColor)' }}
      >
        <ItemDrawing item={item} />
      </span>
      <span
        className="absolute bottom-3 left-4 text-[9.5px] font-semibold uppercase tracking-[0.18em] opacity-60"
        style={{ color: 'currentColor' }}
      >
        {tone.label}
      </span>
    </div>
  );
}
