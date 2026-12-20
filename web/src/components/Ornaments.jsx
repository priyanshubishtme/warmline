/**
 * Drawn furniture for the page: section marks, weather marks, dividers, the
 * footer horizon, empty states, sheet heads and waiting states.
 *
 * One hand for all of it: the same warm ink line as the hero and the item
 * drawings, open shapes, no gradients, no fills except snow and paper.
 *
 * Stroke weight is set once on the <svg> and inherited, so a mark drawn for
 * 20px keeps the same visual weight as one drawn for 120px.
 */

import { motion } from 'framer-motion';

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
};

const solid = {
  fill: 'var(--art-fill, #ece1cb)',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
};

function Mark({ children, viewBox = '0 0 100 100', sw = 3.2, className = '', style }) {
  return (
    <svg
      viewBox={viewBox}
      className={className}
      style={style}
      strokeWidth={sw}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Marks beside section headings                                       */
/* ------------------------------------------------------------------ */

const MARKS = {
  // a notice board with two pinned notes
  board: (
    <g {...line}>
      <rect x="13" y="16" width="74" height="58" rx="6" />
      <path d="M13 29h74" />
      <rect x="24" y="38" width="22" height="16" rx="2.5" />
      <rect x="53" y="45" width="22" height="16" rx="2.5" />
      <path d="M31 84h38" />
    </g>
  ),
  // two circles meeting: the match
  match: (
    <g {...line}>
      <circle cx="38" cy="52" r="20" />
      <circle cx="62" cy="52" r="20" />
      <path d="M50 46v12M44 52h12" />
    </g>
  ),
  // a paper bag with handles
  yours: (
    <g {...line}>
      <path d="M26 40h48l-4.5 37a6 6 0 0 1-6 5.2H36.5a6 6 0 0 1-6-5.2z" />
      <path d="M38 40v-8a12 12 0 0 1 24 0v8" />
      <path d="M41 58h18" />
    </g>
  ),
  // a thermometer
  live: (
    <g {...line}>
      <path d="M42 24a8 8 0 0 1 16 0v33a14 14 0 1 1-16 0z" />
      <circle cx="50" cy="70" r="7" fill="currentColor" stroke="none" />
      <path d="M64 34h9M64 44h9M64 54h9" />
    </g>
  ),
  // a cairn: three stones stacked
  how: (
    <g {...line}>
      <path d="M22 76c0-7 12-12 28-12s28 5 28 12-12 11-28 11-28-4-28-11z" />
      <path d="M31 56c0-5 8-9 19-9s19 4 19 9-8 9-19 9-19-4-19-9z" />
      <path d="M41 38c0-4 4-6 9-6s9 2 9 6-4 7-9 7-9-3-9-7z" />
    </g>
  )
};

export function SectionMark({ kind = 'board', className = '' }) {
  return (
    <Mark className={className} sw={8.5}>
      <g transform="translate(50 50) scale(1.3) translate(-50 -50)">{MARKS[kind] || MARKS.board}</g>
    </Mark>
  );
}

/* ------------------------------------------------------------------ */
/* Weather marks: the live conditions row                              */
/* ------------------------------------------------------------------ */

const WEATHER = {
  // thermometer with a filled column
  temp: (
    <g {...line}>
      <path d="M40 22a10 10 0 0 1 20 0v32a16 16 0 1 1-20 0z" />
      <path d="M50 38v24" strokeWidth="7" />
      <circle cx="50" cy="72" r="8" fill="currentColor" stroke="none" />
    </g>
  ),
  // wind, two curling lines
  wind: (
    <g {...line}>
      <path d="M14 38h44a10 10 0 1 0-10-10" />
      <path d="M14 56h56a11 11 0 1 1-11 11" />
      <path d="M14 74h26" />
    </g>
  ),
  // snow cloud
  snow: (
    <g {...line}>
      <path d="M28 58a14 14 0 0 1 2-27.8 19 19 0 0 1 35.5-2.6A15 15 0 0 1 72 58z" />
      <path d="M34 72v9M50 74v10M66 72v9" />
    </g>
  ),
  // crescent and one star: tonight
  night: (
    <g {...line}>
      <path d="M60 22a30 30 0 1 0 0 56 34 34 0 0 1 0-56z" />
      <path d="M74 24v12M68 30h12" />
    </g>
  )
};

export function WeatherMark({ kind = 'temp', className = '' }) {
  return (
    <Mark className={className} sw={7}>
      <g transform="translate(50 50) scale(1.24) translate(-50 -50)">{WEATHER[kind] || WEATHER.temp}</g>
    </Mark>
  );
}

/* ------------------------------------------------------------------ */
/* A drawn band where sections meet                                    */
/* ------------------------------------------------------------------ */

function Conifer({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...line}>
      <path d="M0 8l17 26h-34z" />
      <path d="M0 26l22 34h-44z" />
      <path d="M0 46v12" />
    </g>
  );
}

export function SnowRidge({ className = '', flip = false }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <Mark
        viewBox="0 0 1200 64"
        sw={2.2}
        className="snow-ridge h-auto w-full"
        style={{ transform: flip ? 'scaleY(-1)' : undefined, opacity: 'var(--ridge-opacity, 0.5)' }}
      >
        <g {...line}>
          {/* a fine ridge line, broken by small drawn motifs */}
          <path d="M0 34c58-6 96 5 150 2s70-12 126-9 74 12 132 9 80-12 138-9 76 12 134 9 78-12 136-9 78 12 136 9 76-12 128-6" />
          <path d="M0 46c70 5 118-4 184 1s96 7 168 2 100-7 176-1 108 5 182 1 96-5 168-1 82 5 150 1" opacity="0.5" />
          <Conifer x={128} y={16} s={0.46} />
          <Conifer x={166} y={24} s={0.32} />
          <Conifer x={588} y={18} s={0.4} />
          <Conifer x={1024} y={14} s={0.5} />
          {/* fence run */}
          <path d="M320 46V32M344 46V32M368 46V32M392 46V32" strokeWidth="1.9" />
          <path d="M316 37h82M316 43h82" strokeWidth="1.6" />
          {/* a small cabin in the distance */}
          <g transform="translate(760 26) scale(0.42)">
            <path d="M0 40l26-18 26 18v22H0z" />
            <rect x="10" y="46" width="10" height="9" rx="1.5" strokeWidth="2.6" />
            <path d="M34 22v-8h6v12" strokeWidth="2.6" />
          </g>
          <path d="M196 54c18-5 38-5 56 0" strokeWidth="1.7" />
          <path d="M880 52c20-5 42-5 62 0" strokeWidth="1.7" />
        </g>
      </Mark>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The footer horizon                                                  */
/* ------------------------------------------------------------------ */

export function FooterScene({ className = '' }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <Mark viewBox="0 0 1200 170" sw={2.4} className="mx-auto h-auto w-full max-w-[1100px]">
        <g {...line}>
          {/* far hills */}
          <path d="M0 96c90-14 150 6 240 0s130-18 220-9 130 18 220 9 140-19 230-9 150 16 250 5" opacity="0.35" />
          {/* ground */}
          <path d="M0 124c80-8 140 4 220 0s120-12 200-6 120 10 200 4 130-10 210-3 130 9 210 1" />
          {/* cabin left */}
          <g>
            <path d="M96 96l44-30 44 30v34H96z" />
            <path d="M88 98l52-36 52 36" />
            <rect x="114" y="108" width="17" height="15" rx="2" fill="var(--art-fill, #ece1cb)" />
            <path d="M142 123v11h-11v-11" />
            <path d="M120 66v-11h7v14" />
          </g>
          {/* cabin right */}
          <g transform="translate(892 20) scale(0.78)">
            <path d="M96 96l44-30 44 30v34H96z" />
            <path d="M88 98l52-36 52 36" />
            <rect x="114" y="108" width="17" height="15" rx="2" fill="var(--art-fill, #ece1cb)" />
            <path d="M142 123v11h-11v-11" />
          </g>
          {/* conifers */}
          <Conifer x={300} y={56} s={0.95} />
          <Conifer x={352} y={74} s={0.66} />
          <Conifer x={730} y={62} s={0.8} />
          <Conifer x={1046} y={78} s={0.6} />
          {/* fence */}
          <path d="M486 136v-22M514 136v-22M542 136v-22M570 136v-22" strokeWidth="2" />
          <path d="M482 120h92M482 130h92" strokeWidth="1.7" />
          {/* snowman */}
          <g transform="translate(646 82)">
            <circle cx="0" cy="38" r="15" fill="var(--art-fill, #ece1cb)" />
            <circle cx="0" cy="16" r="10.5" fill="var(--art-fill, #ece1cb)" />
            <circle cx="0" cy="0" r="7" fill="var(--art-fill, #ece1cb)" />
            <path d="M-4 -7l-9-6M4 -7l9-6" strokeWidth="2" />
            <path d="M0 -1h8" strokeWidth="2" />
            <path d="M-11 16l-12-6M11 16l12-6" strokeWidth="2" />
            <circle cx="-2.4" cy="-2" r="1.3" fill="currentColor" stroke="none" />
            <circle cx="2.4" cy="-2" r="1.3" fill="currentColor" stroke="none" />
          </g>
        </g>
      </Mark>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty states                                                        */
/* ------------------------------------------------------------------ */

const EMPTY = {
  // an empty notice board, one note left hanging
  board: (
    <g {...line}>
      <rect x="18" y="18" width="64" height="52" rx="6" />
      <path d="M18 30h64" />
      <g transform="rotate(-7 46 50)">
        <rect x="33" y="36" width="26" height="26" rx="2.5" fill="var(--art-fill, #ece1cb)" />
        <circle cx="46" cy="36" r="3" />
      </g>
      <path d="M63 46v5M63 57v3" strokeWidth="2.4" opacity="0.55" />
      <path d="M32 84h36" strokeWidth="2.6" opacity="0.6" />
      <path d="M42 93h16" strokeWidth="2.6" opacity="0.35" />
    </g>
  ),
  // a magnifier over snow, footprints leading nowhere
  search: (
    <g {...line}>
      <circle cx="43" cy="41" r="20" />
      <path d="M58 56l20 21" strokeWidth="4.6" />
      <path d="M28 86c7-4 14-4 21 0" strokeWidth="2.6" opacity="0.5" />
      <path d="M62 90c7-4 14-4 21 0" strokeWidth="2.6" opacity="0.5" />
      <path d="M37 33c4-3 10-3 14 0" strokeWidth="2.4" opacity="0.55" />
    </g>
  ),
  // an open box with the lid folded back
  yours: (
    <g {...line}>
      <path d="M24 46h52v34a7 7 0 0 1-7 7H31a7 7 0 0 1-7-7z" />
      <path d="M18 36h64v10H18z" fill="var(--art-fill, #ece1cb)" />
      <path d="M18 36l-10-14M82 36l10-14" />
      <path d="M32 36v-8h36v8" opacity="0.5" strokeWidth="2.6" />
      <path d="M46 22V12M34 18l-5-7M58 18l5-7" strokeWidth="2.4" opacity="0.7" />
    </g>
  ),
  // a doorway with a lit transom
  requests: (
    <g {...line}>
      <path d="M30 84V36a20 20 0 0 1 40 0v48" />
      <path d="M22 84h56" />
      <rect x="40" y="26" width="20" height="13" rx="2" fill="var(--art-fill, #ece1cb)" />
      <circle cx="62" cy="58" r="2.8" fill="currentColor" stroke="none" />
      <path d="M30 84c8-5 32-5 40 0" strokeWidth="2.4" opacity="0.5" />
      <path d="M14 92h72" strokeWidth="2.6" opacity="0.35" />
    </g>
  )
};

export function EmptyArt({ kind = 'board', className = '', size = 88 }) {
  return (
    <Mark className={className} sw={3.2} style={{ width: size, height: size, color: 'var(--ink)' }}>
      {EMPTY[kind] || EMPTY.board}
    </Mark>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet heads: one drawing per step of the post sheet                 */
/* ------------------------------------------------------------------ */

const SHEET = {
  // a parcel: a folded blanket tied with string
  1: (
    <g {...line}>
      <rect x="16" y="36" width="68" height="46" rx="5" fill="var(--art-fill, #ece1cb)" />
      <path d="M16 58h68" />
      <path d="M50 36v46" />
      <path d="M50 36c-6-11-21-13-21-2s15 9 21 2z" />
      <path d="M50 36c6-11 21-13 21-2s-15 9-21 2z" />
      <path d="M50 82c-5 9-15 9-15 0" />
      <path d="M50 82c5 9 15 9 15 0" />
    </g>
  ),
  // a doorway with a pin above it: where, and who
  2: (
    <g {...line}>
      <path d="M30 86V40a20 20 0 0 1 40 0v46" />
      <path d="M22 86h56" />
      <path d="M50 18c-7 0-13 5-13 12 0 8 13 18 13 18s13-10 13-18c0-7-6-12-13-12z" fill="var(--art-fill, #ece1cb)" />
      <circle cx="50" cy="30" r="3.6" fill="currentColor" stroke="none" />
      <path d="M30 86c8-5 32-5 40 0" strokeWidth="2.4" opacity="0.5" />
    </g>
  )
};

export function SheetHead({ step = 1, className = '' }) {
  return (
    <Mark className={className} sw={4.6} style={{ width: 44, height: 44, color: 'var(--ink)' }}>
      {SHEET[step] || SHEET[1]}
    </Mark>
  );
}

/* ------------------------------------------------------------------ */
/* Waiting states: drawn, moving, no spinner                           */
/* ------------------------------------------------------------------ */

export function WaitingArt({ kind = 'snow', className = '' }) {
  if (kind === 'steam') {
    return (
      <Mark className={className} sw={4} style={{ width: 56, height: 56, color: 'var(--ink)' }}>
        <g {...line}>
          <path d="M34 44h32l-4 34a6 6 0 0 1-6 5H44a6 6 0 0 1-6-5z" fill="var(--art-fill, #ece1cb)" />
          <path d="M40 44v-6h20v6" />
          <path className="wl-steam wl-steam-a" d="M42 32c-4-6 4-8 0-14" strokeWidth="2.6" />
          <path className="wl-steam wl-steam-b" d="M50 30c-4-7 4-9 0-16" strokeWidth="2.6" />
          <path className="wl-steam wl-steam-c" d="M58 32c-4-6 4-8 0-14" strokeWidth="2.6" />
        </g>
      </Mark>
    );
  }
  return (
    <Mark className={className} sw={4} style={{ width: 56, height: 56, color: 'var(--ink)' }}>
      <g {...line}>
        <path className="wl-flake" d="M50 22v56M26 36l48 28M74 36L26 64" strokeWidth="3" />
        <path className="wl-flake wl-flake-2" d="M50 22l-6 8M50 22l6 8M50 78l-6-8M50 78l6-8" strokeWidth="2.4" />
        <circle className="wl-dot" cx="50" cy="50" r="3.4" fill="currentColor" stroke="none" />
      </g>
    </Mark>
  );
}

/* ------------------------------------------------------------------ */
/* Very low contrast drawing at the page edges                         */
/* ------------------------------------------------------------------ */

export function EdgeScene({ side = 'left', className = '' }) {
  const flip = side === 'right';
  return (
    <div
      className={`pointer-events-none fixed inset-y-0 hidden w-[150px] select-none lg:block ${className}`}
      style={{ [side]: 0 }}
      aria-hidden="true"
    >
      <Mark
        viewBox="0 0 150 900"
        sw={3}
        className="h-full w-full"
        style={{ transform: flip ? 'scaleX(-1)' : undefined, color: 'var(--ink)', opacity: 0.06 }}
      >
        <g fill="currentColor" stroke="none">
          <path d="M16 128l26 42H-10zM16 162l34 56H-18z" />
          <path d="M6 462l22 36H-16zM6 494l30 50H-24z" />
          <path d="M22 742l24 40H-2zM22 778l32 54H-10z" />
          <path d="M0 604c30-9 60-9 90 0v10c-30-7-60-7-90 0z" opacity="0.6" />
          <path d="M0 826c32-8 64-8 96 0v10c-32-6-64-6-96 0z" opacity="0.6" />
        </g>
      </Mark>
    </div>
  );
}

/* A tick that draws itself: the moment a claim lands. */
export function DrawnTick({ size = 46, className = '' }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} className={className} fill="none" aria-hidden="true">
      <motion.circle
        cx="30"
        cy="30"
        r="26"
        stroke="currentColor"
        strokeWidth="2.6"
        initial={{ pathLength: 0, opacity: 0.2 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M18 31l8.5 8.5L43 23"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}
