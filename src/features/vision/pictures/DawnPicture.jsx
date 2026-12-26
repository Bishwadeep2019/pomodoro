import { memo } from 'react';

const pine = (x, y, s) => `M${x} ${y - 30 * s}l${5 * s} ${11 * s}h${-2.5 * s}l${5.5 * s} ${10 * s}h${-3 * s}l${5 * s} ${11 * s}h${-20 * s}l${5 * s} ${-11 * s}h${-3 * s}l${5.5 * s} ${-10 * s}h${-2.5 * s}z`;
const PINES = [
  [8, 268, 1.5], [26, 272, 1.15], [44, 270, 1.6], [63, 276, 1.05], [80, 278, 0.8],
  [392, 266, 1.7], [372, 272, 1.25], [352, 274, 1.5], [333, 279, 0.95], [316, 281, 0.7],
];
const GLINTS = [[258, 219, 34], [262, 226, 22], [255, 234, 40], [264, 243, 26], [257, 253, 48], [263, 264, 30]];

/** A snowy mountain at dawn, over a still lake. */
function DawnPicture() {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <linearGradient id="dawn-sky" x2="0" y2="1">
        <stop offset="0" stopColor="#4c5a8c" />
        <stop offset="0.3" stopColor="#9a7fa6" />
        <stop offset="0.52" stopColor="#ee9f8b" />
        <stop offset="0.72" stopColor="#ffdcab" />
      </linearGradient>
      <radialGradient id="dawn-halo">
        <stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" />
        <stop offset="0.3" stopColor="#ffe2ad" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffd3a0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="dawn-peak" x2="0" y2="1">
        <stop offset="0" stopColor="#45507f" />
        <stop offset="0.6" stopColor="#7d74a0" />
        <stop offset="1" stopColor="#dba59f" />
      </linearGradient>
      <linearGradient id="dawn-lake" x2="0" y2="1">
        <stop offset="0" stopColor="#f7c39f" />
        <stop offset="0.5" stopColor="#c48f9d" />
        <stop offset="1" stopColor="#4f5486" />
      </linearGradient>
      <linearGradient id="dawn-mist" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe9d2" stopOpacity="0" />
        <stop offset="0.6" stopColor="#ffe9d2" stopOpacity="0.8" />
        <stop offset="1" stopColor="#ffe9d2" stopOpacity="0" />
      </linearGradient>

      <rect width="400" height="300" fill="url(#dawn-sky)" />
      <path d="M0 62c60-12 92 6 150-2s70-18 130-10 84-6 120-12v14c-44 8-76 8-124 6s-84 12-134 16S50 66 0 76z" fill="#ffd9c4" opacity="0.28" />
      <path d="M210 92c40-8 74 2 110-4s54-6 80-10v8c-30 8-60 8-88 10s-68 4-102-4z" fill="#ffe7d2" opacity="0.4" />
      <circle cx="262" cy="150" r="120" fill="url(#dawn-halo)" />
      <circle cx="262" cy="150" r="25" fill="#fff6dc" />

      <path d="M-20 216C48 196 104 128 134 84q5-8 11-6l8 4 9-5 8 3q6 0 11 8c30 48 78 106 150 128z" fill="url(#dawn-peak)" />
      <path d="M134 84q5-8 11-6l8 4 9-5 8 3q6 0 11 8c9 15 19 30 30 44l-11-4-7 11-13-16-9 19-13-20-10 12-9-13-14 17-4-9-13 9c11-18 19-38 26-54z" fill="#fdf1e8" />
      <path d="M134 84q5-8 11-6l8 4-6 22 5 18-8-9-14 17-4-9-13 9c11-18 14-31 21-46z" fill="#b9b2d3" opacity="0.75" />

      <rect y="168" width="400" height="56" fill="url(#dawn-mist)" />
      <path d="M0 200c36-16 66-12 98-4s54 4 92 8 60-10 104-14 74-12 106-6v36H0z" fill="#8d7ba2" opacity="0.75" />
      <path d="M0 210c44-10 86-6 130 0s88 2 134-2 92-14 136-10v26H0z" fill="#5f5b8b" />

      <rect y="215" width="400" height="85" fill="url(#dawn-lake)" />
      <path d="M40 215h230c-40 14-66 30-84 48q-10 10-28 10-16 0-26-10c-22-20-50-36-92-48z" fill="#6b6795" opacity="0.38" />
      <path d="M0 215h400v2.5H0z" fill="#fff0da" opacity="0.7" />
      {GLINTS.map(([x, y, w]) => (
        <rect key={y} x={x - w / 2} y={y} width={w} height="2" rx="1" fill="#fff3d6" opacity="0.8" />
      ))}

      <path d="M136 247c10 5 32 5 44 0l-5 7h-33z" fill="#2a2c50" />
      <path d="M156 247c-1-7 1-12 4-12s5 5 4 12zM160 235a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM153 231l7-5 7 5zM164 240l22 18" fill="#2a2c50" stroke="#2a2c50" strokeWidth="1.2" />
      <path d="M140 257h36" stroke="#2a2c50" strokeWidth="1.5" opacity="0.35" />

      <path d="M0 262c30-4 62 4 96 18s40 14 60 20H0zM400 258c-34 0-60 10-88 22s-50 14-70 20h158z" fill="#252a50" />
      {PINES.map(([x, y, s]) => (
        <path key={x} d={pine(x, y, s)} fill="#252a50" />
      ))}
      <path d="M300 60q5-5 9 0 5-5 9 0M322 72q4-4 7 0 4-4 7 0M288 76q3-3 6 0 3-3 6 0" fill="none" stroke="#4a4470" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default memo(DawnPicture);
