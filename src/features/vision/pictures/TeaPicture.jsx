import { memo } from 'react';

const STALKS = [[58, 9], [84, 6], [118, 11], [150, 6], [186, 9], [214, 6], [246, 11]];
const LEAF = 'M0 0c3-7 8-10 14-11-1 6-4 11-14 11zM0 0c-6-3-12-3-17 1 6 4 12 4 17-1zM0 0c0 7 2 12 7 16 2-6 0-12-7-16zM0 0c-5 3-8 8-8 14 6-2 9-7 8-14z';
const LEAVES = [[70, 74, 1, 10], [96, 62, 0.8, 70], [112, 88, 0.95, 130], [140, 70, 0.7, 30], [58, 104, 0.75, 200], [160, 92, 0.6, 90]];

/** A mended tea bowl on a table by a garden window. */
function TeaPicture() {
  return (
    <svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id="tea-wall" x2="1" y2="1">
        <stop offset="0" stopColor="#d9c4a0" />
        <stop offset="1" stopColor="#b99a72" />
      </linearGradient>
      <linearGradient id="tea-garden" x2="0" y2="1">
        <stop offset="0" stopColor="#f3f1cd" />
        <stop offset="0.6" stopColor="#c0d6a0" />
        <stop offset="1" stopColor="#7ea57c" />
      </linearGradient>
      <linearGradient id="tea-table" x2="0" y2="1">
        <stop offset="0" stopColor="#a5693f" />
        <stop offset="1" stopColor="#6d3f27" />
      </linearGradient>
      <linearGradient id="tea-bowl" x2="1" y2="0.3">
        <stop offset="0" stopColor="#5b8a8c" />
        <stop offset="0.4" stopColor="#2f5960" />
        <stop offset="1" stopColor="#16323b" />
      </linearGradient>
      <linearGradient id="tea-steam" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.75" />
      </linearGradient>
      <clipPath id="tea-window">
        <rect x="34" y="26" width="252" height="222" />
      </clipPath>

      <rect width="320" height="400" fill="url(#tea-wall)" />
      <g clipPath="url(#tea-window)">
        <rect x="34" y="26" width="252" height="222" fill="url(#tea-garden)" />
        <circle cx="222" cy="78" r="30" fill="#fffbe3" opacity="0.85" />
        <path d="M20 190c40-40 80-44 122-20s90 4 160-22v110H20z" fill="#94b98a" opacity="0.7" />
        {STALKS.map(([x, w]) => (
          <g key={x} opacity="0.55">
            <rect x={x} y="20" width={w} height="230" fill="#5f8f66" />
            <path d={`M${x} 82h${w}M${x} 140h${w}M${x} 198h${w}`} stroke="#d9e8b8" strokeWidth="2" />
          </g>
        ))}
        <path d="M20 222c50-22 96-18 140-6s88 2 140-10v50H20z" fill="#4d7a5b" />
        <path d="M30 66c40-8 70 2 98 14s34 8 50 14M92 72c10 14 14 18 26 24" fill="none" stroke="#5a3a2c" strokeWidth="3" strokeLinecap="round" />
        {LEAVES.map(([x, y, s, r]) => (
          <path key={x} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(${s * 1.3})`} fill="#c9502f" />
        ))}
      </g>
      <path d="M34 26h252v222H34zM118 26v222M202 26v222M34 100h252M34 174h252" fill="none" stroke="#5d3b28" strokeWidth="5" />
      <path d="M26 18h268v238H26z" fill="none" stroke="#4a2d1f" strokeWidth="9" />
      <path d="M18 250h284v12H18z" fill="#6b442e" />

      <rect y="282" width="320" height="118" fill="url(#tea-table)" />
      <rect y="282" width="320" height="3" fill="#dba06a" opacity="0.8" />
      <path d="M0 316c80-5 180 6 320-2M0 352c100 6 200-6 320 2M0 384c120-6 210 4 320-2" fill="none" stroke="#54301d" strokeWidth="1.5" opacity="0.4" />
      <path d="M24 290h58l-24 110h-74zM94 290h58l-10 110H56z" fill="#ffd9a0" opacity="0.26" />

      <ellipse cx="184" cy="365" rx="92" ry="13" fill="#3a1f13" opacity="0.5" />
      <path d="M134 352h66l-6 13h-54z" fill="#122a32" />
      <path d="M92 274c0 52 24 84 75 84s75-32 75-84z" fill="url(#tea-bowl)" />
      <path d="M92 274h150c0 9-1 16-3 22-6 8-12-4-19 4s-9 20-17 10-14-12-24-4-14 16-23 6-16-14-25-6-14 10-21 0-13-4-15-10-3-14-3-22z" fill="#a9c7b6" opacity="0.85" />
      <path d="M205 284l-9 18 8 14-12 20 3 14" fill="none" stroke="#ecc062" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M196 302l-16 8" stroke="#ecc062" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="167" cy="274" rx="75" ry="17" fill="#c5dccb" />
      <ellipse cx="167" cy="275" rx="69" ry="14" fill="#1c3a40" />
      <ellipse cx="167" cy="279" rx="60" ry="10" fill="#8fae48" />
      <path d="M118 277c14-6 40-8 62-6" fill="none" stroke="#c9dc83" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M150 262c-14-20 14-32 2-56s8-34 4-48M180 262c-10-16 12-28 2-48s8-26 4-40" fill="none" stroke="url(#tea-steam)" strokeWidth="6" strokeLinecap="round" />

      <ellipse cx="58" cy="372" rx="42" ry="9" fill="#3a1f13" opacity="0.4" />
      <ellipse cx="56" cy="366" rx="40" ry="9" fill="#f0e3cd" />
      <path d="M40 364c-3-14 6-22 16-22s19 8 16 22c-8 4-24 4-32 0z" fill="#eaa1a8" />
      <path d="M56 343v20M46 346c2 8 4 12 10 17M66 346c-2 8-4 12-10 17" fill="none" stroke="#c9707f" strokeWidth="1.4" />
      <circle cx="56" cy="344" r="3" fill="#f7d889" />
    </svg>
  );
}

export default memo(TeaPicture);
