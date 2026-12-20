import { SectionMark, WeatherMark } from '../../components/Ornaments.jsx';

export function LiveStrip({ live, stats, filtered, className = '' }) {
  const weather = live?.now;
  const cells = [
    ['Offers', stats.offers, filtered ? 'in view' : 'available', SectionMark, 'yours'],
    ['Requests', stats.requests, filtered ? 'in view' : 'open', SectionMark, 'match'],
    ['Outside now', weather ? Math.round(weather.tempC) + '°C' : '—',
      weather ? (live.stale ? 'cached' : weather.text) : 'no reading', WeatherMark, 'snow'],
    ['Forecast low', live?.tonight ? Math.round(live.tonight.tempC) + '°C' : '—',
      live?.tonight ? 'next 20 hours' : 'unavailable', WeatherMark, 'night']
  ];

  return (
    <div className={`grid grid-cols-2 border-y hairline md:grid-cols-4 ${className}`}>
      {cells.map(([label, value, detail, Mark, kind], i) => (
        <div key={label} className={`my-3 flex items-center gap-3 border-line pl-3 sm:pl-6 md:my-5 ${i % 2 ? 'border-l' : ''} ${i === 2 ? 'md:border-l' : ''}`}>
          <Mark kind={kind} className="hidden h-8 w-8 shrink-0 text-ember sm:block" />
          <div>
            <p className="eyebrow">{label}</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-[26px] leading-tight tabular-nums">{value}</span>
              <span className="text-xs text-muted">{detail}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
