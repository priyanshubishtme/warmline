/**
 * Item drawings: silhouette first, so each reads at 40px, plus one detail that
 * says what the object is. Same warm ink line as the hero.
 */
const INK = 'currentColor';
const FILL = 'var(--art-fill, #ece1cb)';

function Svg({ children }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <g fill={FILL} stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

const DRAWINGS = {
  // folded blanket: a stack with a turned-back corner and one stripe
  blanket: (
    <Svg>
      <path d="M16 46h68c3 0 5 2 5 5v20c0 3-2 5-5 5H16c-3 0-5-2-5-5V51c0-3 2-5 5-5z" />
      <path d="M14 46c8-8 20-11 36-11s28 3 36 11" fill="none" />
      <path d="M32 46c0 8-2 16-4 24" fill="none" strokeWidth="2.4" opacity="0.6" />
      <path d="M16 58h68" fill="none" strokeWidth="2.4" opacity="0.55" />
    </Svg>
  ),
  // hot water bag: flask body, screw cap, ribbed seam
  'hot-water-bag': (
    <Svg>
      <path d="M30 34c0-5 4-8 9-8h22c5 0 9 3 9 8v38c0 6-5 10-11 10H41c-6 0-11-4-11-10z" />
      <path d="M43 26v-8h14v8" />
      <path d="M50 18v-6" fill="none" />
      <path d="M36 52h28" fill="none" strokeWidth="2.6" opacity="0.65" />
      <path d="M36 60h28" fill="none" strokeWidth="2.6" opacity="0.65" />
    </Svg>
  ),
  // room heater: boxy body, three vents, feet, dial
  'room-heater': (
    <Svg>
      <path d="M20 30h60c3 0 5 2 5 5v34c0 3-2 5-5 5H20c-3 0-5-2-5-5V35c0-3 2-5 5-5z" />
      <path d="M28 42h44M28 52h44M28 62h44" fill="none" strokeWidth="4.2" opacity="0.55" />
      <path d="M24 80v6M76 80v6" fill="none" strokeWidth="4" />
      <circle cx="68" cy="26" r="4.5" fill="none" strokeWidth="2.6" />
    </Svg>
  ),
  // jacket: long coat, open front, collar, cuffs
  jacket: (
    <Svg>
      <path d="M36 24l14 7 14-7 14 10-7 15-5-3v38H34V46l-5 3-7-15z" />
      <path d="M50 31v50" fill="none" strokeWidth="2.6" opacity="0.75" />
      <path d="M36 24c4 6 9 9 14 9s10-3 14-9" fill="none" strokeWidth="2.6" />
      <circle cx="50" cy="48" r="2.6" fill={INK} stroke="none" />
      <circle cx="50" cy="60" r="2.6" fill={INK} stroke="none" />
    </Svg>
  ),
  // thermals: long-sleeve top and leggings
  thermals: (
    <Svg>
      <path d="M34 20h32l-3 16-5 1v18H42V37l-5-1z" />
      <path d="M42 20c2 4 5 6 8 6s6-2 8-6" fill="none" strokeWidth="2.4" />
      <path d="M38 58h24v10l-4 16h-6l-2-14-2 14h-6l-4-16z" />
    </Svg>
  ),
  // gloves: a pair of mittens with cuffs
  gloves: (
    <Svg>
      <path d="M24 46c0-6 3-9 7-9s7 3 7 9V30c0-5 3-8 6-8s6 3 6 8v10c0-5 3-8 6-8s6 3 6 8v22c0 8-6 14-14 14h-4c-8 0-14-6-14-14z" />
      <path d="M24 74h34" fill="none" strokeWidth="3" opacity="0.7" />
      <path d="M58 44c6-2 10 1 10 6s-4 8-10 8" />
    </Svg>
  ),
  // socks: a pair with heel and ribbed cuff
  socks: (
    <Svg>
      <path d="M30 22h20v30c0 9-6 15-15 15S20 61 20 52c0-5 3-9 6-12 3-3 4-6 4-11z" />
      <path d="M62 34h16v26c0 8-5 13-12 13s-12-5-12-13c0-4 2-7 5-10 2-2 3-5 3-8z" />
      <path d="M30 28h20M62 40h16" fill="none" strokeWidth="2.6" opacity="0.65" />
    </Svg>
  )
};

export default function ItemDrawing({ item, className = '' }) {
  const drawing = DRAWINGS[item] || DRAWINGS.blanket;
  return <span className={`block h-full w-full ${className}`}>{drawing}</span>;
}
