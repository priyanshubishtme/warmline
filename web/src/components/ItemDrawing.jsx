// Shared ink-and-paper illustrations for the board, composer and handovers.
const wool = '#f6e8ca';
const rust = '#c45b43';
const moss = '#739484';
const blue = '#8da6bb';

const items = {
  blanket: <>
    <path fill={blue} d="M12 64Q8 75 19 80H82Q94 75 86 64L65 49H28Z"/>
    <path fill={wool} d="M16 61H80Q87 68 79 74H17Q10 68 16 61Z"/>
    <path fill={rust} d="M10 45L30 24Q33 21 41 21H82Q90 21 90 28V51Q90 61 80 64H21Q5 64 10 45Z"/>
    <path fill={wool} d="M18 44H76Q71 52 76 59H18Q9 52 18 44Z"/>
    <path fill="none" d="M20 51H64M20 68H77M75 44L89 26"/>
    <path fill={wool} d="M33 43L51 21H62L44 43V65L38 61L33 65Z"/>
    <path fill="none" stroke={wool} d="M25 39H76M33 30H80M68 25L57 39"/>
  </>,
  'hot-water-bag': <g transform="rotate(10 50 50)">
    <path fill={wool} d="M42 9H58V23H42Z"/>
    <path fill={rust} d="M35 16H65L60 28Q78 31 77 45V74Q77 87 64 87H36Q23 87 23 74V45Q22 31 40 28Z"/>
    <path fill="none" d="M40 28H60M31 42Q31 35 42 35H58Q69 35 69 44V73Q69 80 60 80H40Q31 80 31 73Z"/>
    <path fill={wool} d="M50 69L38 56C29 44 45 40 50 49C56 40 71 44 62 56Z"/>
  </g>,
  'room-heater': <>
    <path fill={moss} d="M20 72V84H30V72M70 72V84H80V72"/>
    <rect x="9" y="27" width="82" height="50" rx="9" fill={wool}/>
    <rect x="16" y="35" width="52" height="34" rx="5" fill="#553c34"/>
    <path stroke="#ffac62" strokeWidth="4" d="M23 43H61M23 52H61M23 61H61"/>
    <circle cx="79" cy="44" r="6" fill={rust}/><circle cx="79" cy="61" r="5" fill={moss}/>
    <path fill="none" stroke={rust} d="M28 21Q22 17 29 11M46 21Q40 16 47 8M64 21Q58 17 65 11"/>
  </>,
  jacket: <>
    <path fill={moss} d="M35 20Q50 4 65 20L81 30L93 68L80 74L69 49V85H31V49L20 74L7 68L19 30Z"/>
    <path fill={wool} d="M35 18L50 27L65 18L69 25L58 38L50 29L42 38L31 25Z"/>
    <path fill="none" d="M50 28V85M31 45H69M31 56H69M31 77H69M13 55L25 61M75 61L87 55M35 71L44 62M56 62L65 71"/>
    <path fill={rust} d="M8 68L20 74L17 80L5 74ZM80 74L92 68L95 74L83 80Z"/>
  </>,
  thermals: <>
    <path fill={blue} d="M51 31H83L90 84H74L66 53L63 84H48Z"/>
    <path fill="none" d="M50 77H63M74 77H88M53 38H83"/>
    <path fill={wool} d="M23 17L34 14Q40 26 47 14L60 18L76 53L65 59L56 40V70H23V40L15 58L4 53Z"/>
    <path fill="none" stroke={rust} strokeWidth="4" d="M32 18Q40 32 49 18M27 63H52M10 50L15 52M65 51L70 49"/>
    <path d="M40 28V39M26 45H53M26 52H53" opacity=".5"/>
  </>,
  gloves: <>{[0,1].map(i=><g key={i} transform={i ? 'translate(100 5) scale(-1 1) rotate(-14 28 50)' : 'rotate(-14 28 50)'}>
    <path fill={i ? moss : rust} d="M12 69L10 35C9 8 41 9 40 34V44Q52 31 52 45Q52 51 39 69Z"/>
    <path fill={wool} d="M12 68H40V82H12Z"/>
    <path d="M18 72V79M25 72V79M32 72V79"/>
    <path fill="none" stroke={wool} d="M25 30V52M16 36L34 46M16 46L34 36"/>
  </g>)}</>,
  socks: <>{[0,1].map(i=><g key={i} transform={i ? 'translate(39 7)' : 'translate(0 -2)'}>
    <path fill={i ? rust : blue} d="M25 19H51V58Q51 67 44 72L23 83Q10 86 6 75Q3 66 12 60L25 53Z"/>
    <path fill={wool} d="M24 16H52V29H24ZM12 61L24 82Q9 87 6 74Q4 66 12 61ZM51 53Q36 55 40 74Q53 70 51 53Z"/>
    <path fill="none" stroke={wool} strokeWidth="3" d="M29 37H47M29 45H47"/>
  </g>)}</>
};

export default function ItemDrawing({ item, className = '' }) {
  return <svg viewBox="0 0 100 100" className={'block h-full w-full ' + className} aria-hidden="true">
    <ellipse cx="50" cy="86" rx="36" ry="5" fill="currentColor" opacity=".1"/>
    <g stroke="#382c25" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
      {items[item] || items.blanket}
    </g>
  </svg>;
}
