import { memo } from 'react';

// Lanterns on both sides of the street, from near to far: x, y, size
const LANTERNS = [
  [48, 128, 1.5], [90, 156, 1], [116, 173, 0.68], [133, 184, 0.46],
  [272, 128, 1.5], [230, 156, 1], [204, 173, 0.68], [187, 184, 0.46],
];
/** Even but not regular: a small fixed scatter, so the rain looks the same on every visit. */
const scatter = (i, step, size) => (i * step) % size;
const RAIN = Array.from({ length: 70 }, (_, i) => [scatter(i, 210.1, 340), scatter(i, 317, 420) - 20, 14 + scatter(i, 7, 18)]);
const DROPS = Array.from({ length: 16 }, (_, i) => [scatter(i, 185.4, 300) + 10, 312 + scatter(i, 51.9, 82)]);

function House({ side }) {
  return (
    <g transform={side === 'right' ? 'translate(320 0) scale(-1 1)' : undefined}>
      <path d="M0 0h28v340H0z" fill="#17132a" />
      <path d="M0 96l74 58v106L0 344z" fill="#251c38" />
      <path d="M74 154l36 26v62l-36 18z" fill="#33243f" />
      <path d="M110 180l24 15v36l-24 11z" fill="#472d46" />
      <path d="M0 84l96 72-4 6L0 104zM70 146l54 38-3 5-51-32zM108 176l34 20-2 4-32-17z" fill="#0f0d1f" />
      <path d="M0 24l60 50-5 7L0 46z" fill="#0f0d1f" />
      <path d="M8 178l22 12v76l-22 14zM38 194l22 11v44l-22 13z" fill="#ffb45e" opacity="0.9" />
      <path d="M8 178l22 12v76l-22 14zM19 184v89M8 212l22 4M8 246l22-5M38 194l22 11v44l-22 13zM49 200v56M38 217l22 5M38 240l22-4" fill="none" stroke="#2a1a2c" strokeWidth="2.4" />
      <path d="M82 192l18 8v32l-18 8zM115 203l12 6v18l-12 5z" fill="#ffa552" opacity="0.75" />
      <path d="M91 196v40M82 214h18" stroke="#33243f" strokeWidth="1.6" />
    </g>
  );
}

/** A narrow street of lanterns, someone walking home under an umbrella. */
function RainPicture() {
  return (
    <svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id="rain-sky" x2="0" y2="1">
        <stop offset="0" stopColor="#182040" />
        <stop offset="0.35" stopColor="#4a3560" />
        <stop offset="0.58" stopColor="#d9745a" />
      </linearGradient>
      <radialGradient id="rain-glow">
        <stop offset="0" stopColor="#ffc271" stopOpacity="0.85" />
        <stop offset="0.35" stopColor="#ff8a4a" stopOpacity="0.32" />
        <stop offset="1" stopColor="#ff6a3a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="rain-street" x2="0" y2="1">
        <stop offset="0" stopColor="#d5785a" />
        <stop offset="0.25" stopColor="#6b3f5c" />
        <stop offset="1" stopColor="#171630" />
      </linearGradient>
      <radialGradient id="rain-shine">
        <stop offset="0" stopColor="#ffbf70" stopOpacity="0.75" />
        <stop offset="0.5" stopColor="#ff8a4a" stopOpacity="0.32" />
        <stop offset="1" stopColor="#ff7a45" stopOpacity="0" />
      </radialGradient>

      <rect width="320" height="400" fill="url(#rain-sky)" />
      <circle cx="160" cy="212" r="90" fill="url(#rain-glow)" />
      <path d="M134 232h52l134 100v68H0v-68z" fill="url(#rain-street)" />
      <House side="left" />
      <House side="right" />

      {LANTERNS.map(([x, y, s]) => (
        <g key={x}>
          <ellipse cx={x + (160 - x) * 0.16} cy={262 + 66 * (s - 0.4)} rx={13 * s} ry={52 * s} fill="url(#rain-shine)" opacity="0.8" />
          <circle cx={x} cy={y} r={46 * s} fill="url(#rain-glow)" />
          <g transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0-24v10" stroke="#0f0d1f" strokeWidth="1.5" />
            <rect x="-6" y="-16" width="12" height="4" fill="#1b1428" />
            <path d="M-6-12H6c7 4 9 8 9 13S13 11 6 15H-6c-7-4-9-8-9-14s2-9 9-13z" fill="#ee4f34" />
            <path d="M-4-12h8c4 8 4 19 0 27h-8c-4-8-4-19 0-27z" fill="#ffc06a" />
            <path d="M-12-6h24M-14.5 1h29M-12 8h24" stroke="#a82f26" strokeWidth="1" opacity="0.7" />
            <rect x="-6" y="15" width="12" height="4" fill="#1b1428" />
          </g>
        </g>
      ))}

      <path d="M136 330c8-3 42-3 50 0l-8 58h-34z" fill="#120f22" opacity="0.45" />
      <path d="M145 262c4-7 28-7 32 0l12 36-11 6 4 21c-10 5-32 5-42 0l4-21-11-6z" fill="#1d2a52" />
      <path d="M145 286h33l1 9h-35z" fill="#e7b45c" />
      <path d="M150 324h8v7h-9zM165 324h8l1 7h-9z" fill="#120f22" />
      <path d="M161 214v62" stroke="#2a1a2c" strokeWidth="2.5" />
      <path d="M112 252c6-28 26-42 49-42s43 14 49 42c-8-5-13-5-19-1-6-5-14-5-20 0-6-4-14-4-20 0-6-5-14-5-20 0-6-4-12-4-19 1z" fill="#c93a35" />
      <path d="M161 210c-16 8-26 24-30 40M161 210c-6 12-9 26-10 41M161 210c6 12 9 26 10 41M161 210c16 8 26 24 30 40" fill="none" stroke="#7e1f27" strokeWidth="1.4" />
      <path d="M124 230c18-6 56-6 74 0" fill="none" stroke="#f8dcc0" strokeWidth="3" opacity="0.85" />
      <path d="M161 204v7" stroke="#f8dcc0" strokeWidth="3" strokeLinecap="round" />

      {DROPS.map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="7" ry="1.8" fill="none" stroke="#ffd9b5" opacity="0.35" />
      ))}
      <path d={RAIN.map(([x, y, l]) => `M${x} ${y}l${-l * 0.18} ${l}`).join('')} stroke="#dfe6ff" strokeWidth="1" opacity="0.4" strokeLinecap="round" />
    </svg>
  );
}

export default memo(RainPicture);
