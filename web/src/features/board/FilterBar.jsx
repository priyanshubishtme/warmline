import { Search, X } from 'lucide-react';
import { Segmented, Select, TextInput } from '../../components/ui.jsx';
import ItemPicker from '../../components/ItemPicker.jsx';

export default function FilterBar({ meta, filters, onChange, onReset, dirty, count }) {
  if (!meta) return null;

  const kindOptions = [
    { value: 'all', label: 'Everything' },
    { value: 'offer', label: 'Offers' },
    { value: 'request', label: 'Requests' }
  ];

  return (
    <div className="border-y hairline py-6">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented options={kindOptions} value={filters.kind} onChange={(kind) => kind === 'all' ? onReset() : onChange({ kind })} />

        <div className="relative ml-auto w-full sm:w-[340px]">
          <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <TextInput
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            placeholder="Search items, zones or names…"
            className="!h-11 !pl-10 !pr-9 text-[13px]"
            aria-label="Search the board"
          />
          {filters.q ? (
            <button
              onClick={() => onChange({ q: '' })}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <X size={13} />
            </button>
          ) : null}
        </div>
      </div>

      <p className="mt-4 text-[13px] leading-6 text-ink-2">
        <strong>Everything</strong> resets filters and shows both types. <strong className="text-pine">Offers</strong> are items you can claim.
        {' '}<strong className="text-ember">Requests</strong> are items students need.
      </p>
      <div className="mt-5">
        <ItemPicker all items={meta.items} value={filters.item} onChange={item => item === 'all' ? onChange({ item, q: '', customOnly: false, landmark: '', radiusKm: 3.5 }) : onChange({ item })} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted">{filters.customOnly ? 'Location' : 'From'}</span>
          <Select
            value={filters.customOnly ? 'other' : filters.zone}
            onChange={e => onChange(e.target.value === 'other'
              ? { customOnly: true, radiusKm: 3.5 }
              : { customOnly: false, landmark: '', zone: e.target.value })}
            className="!h-10 !w-auto !appearance-auto !py-0 pr-7 text-[13px]"
            aria-label="Your zone"
          >
            {meta.zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.label}
              </option>
            ))}
            <option value="other">Others</option>
          </Select>
        </div>

        {filters.customOnly ? <div className="w-full sm:w-72">
          <TextInput aria-label="Filter by landmark" placeholder="Enter a public landmark" maxLength={60}
            value={filters.landmark} onChange={e => onChange({ landmark: e.target.value })} />
        </div> : <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted">Radius</span>
          <input
            type="range"
            min="0.5"
            max="3.5"
            step="0.5"
            value={filters.radiusKm}
            onChange={(e) => onChange({ radiusKm: Number(e.target.value) })}
            className="h-1 w-32 cursor-pointer appearance-none rounded-full bg-line accent-[var(--ember)]"
            aria-label="Radius in kilometres"
          />
          <span className="w-12 tabular-nums text-[12px] text-ink-2">{filters.radiusKm.toFixed(1)} km</span>
        </div>}

        <span aria-live="polite" className="ml-auto text-[12px] tabular-nums text-muted">{count} in view</span>

        {dirty ? (
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ember hover:underline"
          >
            <X size={11} /> Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}
