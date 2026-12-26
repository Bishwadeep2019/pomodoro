import './scene.scss';

// Six flowers of the Japanese year, each with its bud. Every moving part has a closed and an open
// transform, and the stylesheet eases between the two.

/** One part that moves when the flower opens. `wait` is in milliseconds. */
function Part({ shut, open, wait = 0, fade, children }) {
  return (
    <g className={`flower__part${fade ? ' flower__part--fade' : ''}`} style={{ '--shut': shut, '--open': open, '--wait': `${wait}ms` }}>
      {children}
    </g>
  );
}

/** Petals of a round flower fan out from the top to both sides, back ones first: [angle, place in the ring]. */
const ring = (n, offset = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + offset) / n) * 360;
    return [a > 180 ? a - 360 : a, i];
  }).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]));

const LEAF = 'M0 0 C1 -6 6 -11 14 -12 C13 -5 7 0 0 0Z';
const STEM = '#5f8f5e';
const STEM_DARK = '#3f7050';
const BARK = '#6d4c41';

/** Stamens around the middle of an open flower. */
const Stamens = ({ n, long, line, tip, r = 0.9 }) =>
  Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${(i / n) * 360})`}>
      <path d={`M0 0V${-(i % 2 ? long : long * 0.72)}`} stroke={line} strokeWidth="0.6" />
      <circle cy={-(i % 2 ? long : long * 0.72)} r={r} fill={tip} />
    </g>
  ));

function Lotus() {
  const petal = 'M0 0 C-6.4 -3 -7 -13 0 -21 C7 -13 6.4 -3 0 0Z';
  const row = (angles, size, wait, colours) =>
    angles.map((a, i) => (
      <Part key={a} shut={`rotate(${a * 0.1}deg) scale(${size * 0.74}, ${size * 0.98})`} open={`rotate(${a}deg) scale(${size})`} wait={wait + Math.abs(a) * 1.5}>
        <path d={petal} fill={colours[i % 2]} />
        <path d="M0 -21 C-4.4 -16 -4.4 -12 -1.4 -10 C-0.4 -13 -0.4 -17 0 -21Z" fill="#e0638d" opacity="0.4" />
        <path d="M0 -21 C4.4 -16 4.4 -12 1.4 -10 C0.4 -13 0.4 -17 0 -21Z" fill="#e0638d" opacity="0.28" />
        <path d="M0 -3V-16" stroke="#d97a9a" strokeWidth="0.45" opacity="0.6" />
      </Part>
    ));
  return (
    <>
      <path d="M-15.5 -5 C-15.5 -8.6 -7 -10.4 0 -10.4 C7 -10.4 15.5 -8.6 15.5 -5 C15.5 -1.4 7 0.6 0 0.6 C-7 0.6 -15.5 -1.4 -15.5 -5Z" fill={STEM_DARK} />
      <path d="M-15.5 -5.6 C-15.5 -9 -7 -10.8 0 -10.8 C7 -10.8 15.5 -9 15.5 -5.6 C15.5 -2.2 7 -0.4 0 -0.4 L1.6 -5.2 L-4 -0.6 C-10.6 -1.2 -15.5 -3 -15.5 -5.6Z" fill={STEM} />
      <g transform="translate(0 -7)">
        {row([-24, 24, 0], 1.18, 0, ['#f3a9c0', '#f6bccd'])}
        {row([-66, 66, -40, 40], 1.06, 60, ['#f7c0d0', '#f7c0d0'])}
        <Part shut="scale(0)" open="scale(1)" wait={240}>
          <ellipse cy="-6.4" rx="4" ry="2.6" fill="#f0c25a" />
        </Part>
        {row([-52, 52, -20, 20, 0], 0.8, 140, ['#fde0e6', '#fbd2dc'])}
      </g>
    </>
  );
}

/** A twig from the lower left, for the flowers of trees. */
const Twig = ({ leaf }) => (
  <>
    <path d="M-13 0 C-9 -5 -5 -6 0 -11" fill="none" stroke={BARK} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-7.4 -5.2 C-6 -9 -9 -12 -11.4 -14" fill="none" stroke={BARK} strokeWidth="1.5" strokeLinecap="round" />
    {leaf}
  </>
);

/** The bud of a tree flower: a coloured drop in a small dark cup. */
const TreeBud = ({ x, y, r, colour, dark, cup }) => (
  <g transform={`translate(${x} ${y}) rotate(-28)`}>
    <ellipse cy={-r * 0.9} rx={r} ry={r * 1.22} fill={colour} />
    <path d={`M0 ${-r * 2.1} C${r * 1.3} ${-r * 1.6} ${r * 1.2} 0 0 ${r * 0.3} C${r * 0.4} ${-r * 0.6} ${r * 0.4} ${-r * 1.4} 0 ${-r * 2.1}Z`} fill={dark} opacity="0.55" />
    <path d={`M${-r * 0.86} ${-r * 0.3} C${-r * 0.5} ${-r * 0.7} ${r * 0.5} ${-r * 0.7} ${r * 0.86} ${-r * 0.3} L0 ${r * 0.75}Z`} fill={cup} />
  </g>
);

function Cherry() {
  const petal = 'M0 0 C-6 -2 -8 -10.4 -3.4 -15 L0 -12.6 L3.4 -15 C8 -10.4 6 -2 0 0Z';
  return (
    <>
      <Twig leaf={<path d={LEAF} transform="translate(-9 -4) scale(-0.62 0.7) rotate(20)" fill="#9aa860" />} />
      <TreeBud x={-11.6} y={-14.6} r={2.4} colour="#f0a4b8" dark="#d8748f" cup="#8d4a52" />
      <Part fade shut="scale(1)" open="scale(0.4)"><TreeBud x={1} y={-13} r={4.6} colour="#f5b5c5" dark="#df7f9a" cup="#8d4a52" /></Part>
      <g transform="translate(2.4 -20)">
        {ring(5).map(([a], i) => (
          <Part key={a} shut={`rotate(${a * 0.2}deg) scale(0)`} open={`rotate(${a}deg) scale(1)`} wait={80 + i * 55}>
            <path d={petal} fill="#fbd3dc" />
            <path d="M0 0 C-4 -3 -4.6 -7 -2.6 -9.4 L0 -6.4 L2.6 -9.4 C4.6 -7 4 -3 0 0Z" fill="#ee94ad" opacity="0.7" />
          </Part>
        ))}
        <Part shut="scale(0)" open="scale(1)" wait={340}>
          <Stamens n={10} long={6.4} line="#c95a7a" tip="#e9b04a" r={0.85} />
          <circle r="1.5" fill="#b9486a" />
        </Part>
      </g>
    </>
  );
}

function Chrysanthemum() {
  const petal = 'M0 0 C-1.8 -3 -2.7 -10 -1.7 -13.6 C-1 -15.4 1 -15.4 1.7 -13.6 C2.7 -10 1.8 -3 0 0Z';
  const rows = [[18, 0, 1.04, '#e39a2c', '#eba93a'], [16, 0.5, 0.82, '#f2b842', '#f0b03a'], [12, 0, 0.58, '#f9cd62', '#f6c450'], [8, 0.5, 0.36, '#ffe08c', '#fbd571']];
  return (
    <>
      <path d="M0 1V-13" stroke={STEM_DARK} strokeWidth="2.3" strokeLinecap="round" />
      <path d="M0 -3 C3 -8 6 -7 8 -10 C9 -8 12 -9 13.6 -7.6 C11.6 -6.4 12 -4.4 9 -3.6 C6 -2.4 3 -1.6 0 -3Z" fill={STEM} />
      <path d="M0 -1 C-3 -5 -6 -4.4 -8 -7 C-9 -5 -11.4 -6 -12.6 -4.6 C-10.6 -3.6 -10.6 -1.6 -8 -1 C-5 -0.2 -3 0 0 -1Z" fill={STEM_DARK} />
      <g transform="translate(0 -21)">
        {rows.map(([n, off, size, a, b], k) =>
          ring(n, off).map(([angle, i]) => (
            <Part key={`${k}${i}`} shut={`rotate(${angle * 0.24}deg) translateY(5px) scale(${0.4 * size}, ${0.62 * size})`} open={`rotate(${angle}deg) translateY(0px) scale(${size})`} wait={k * 70 + i * 6}>
              <path d={petal} fill={i % 2 ? a : b} />
            </Part>
          ))
        )}
        <Part shut="scale(0)" open="scale(1)" wait={380}><circle r="1.7" fill="#d98a24" /></Part>
        <Part fade shut="translateY(0px) scale(1)" open="translateY(4px) scale(0)">
          <path d="M0 10.4 C-7.4 9 -7.6 2 -4.6 -1.4 L-2.4 1.4 L0 -2 L2.4 1.4 L4.6 -1.4 C7.6 2 7.4 9 0 10.4Z" fill={STEM} />
          <path d="M0 10.4 C7.4 9 7.6 2 4.6 -1.4 L2.4 1.4 C3.4 5 2 8 0 10.4Z" fill={STEM_DARK} opacity="0.7" />
        </Part>
      </g>
    </>
  );
}

function Camellia() {
  const petal = 'M0 0 C-9 -1 -11.6 -10 -6.6 -14.6 C-3.6 -17 -1.2 -15.4 0 -14.4 C1.4 -15.6 4 -16.8 6.6 -14.6 C11.6 -10 9 -1 0 0Z';
  const shine = 'M2 -3 C5 -7 8 -9 12 -10.6 C9.6 -7 6 -4 2 -3Z';
  const leaf = (transform, colour) => (
    <g transform={transform}>
      <path d="M0 0 C1 -8 8 -13 17 -13 C15 -5 9 1 0 0Z" fill={colour} />
      <path d={shine} fill="#9cc79a" opacity="0.5" />
    </g>
  );
  return (
    <>
      <path d="M0 1V-13" stroke={BARK} strokeWidth="2.4" strokeLinecap="round" />
      {leaf('translate(0 -4) rotate(8)', '#2f6b4a')}
      {leaf('translate(0 -2) scale(-1 1) rotate(4)', '#3d7a55')}
      <g transform="translate(0 -20.6) scale(0.98 0.94)">
        {[[-62, '#c23a32'], [62, '#c23a32'], [0, '#d04a3c'], [-122, '#d8543f'], [122, '#d8543f'], [180, '#e0634a']].map(([a, c], i) => (
          <Part key={a} shut={`rotate(${a * 0.12}deg) translateY(4px) scale(0.5, 0.62)`} open={`rotate(${a}deg) translateY(0px) scale(1)`} wait={60 + i * 60}>
            <path d={petal} fill={c} />
            <path d="M0 0 C-6 -3 -7 -9 -4 -13 C-2 -8 -1 -4 0 0Z" fill="#9c2628" opacity="0.32" />
          </Part>
        ))}
        <Part shut="scale(0)" open="scale(1)" wait={360}>
          <circle r="5.2" fill="#f7e2a8" />
          <Stamens n={14} long={5} line="#f3cf7a" tip="#eeb13c" r={1.05} />
          <circle r="1.5" fill="#d8922e" />
        </Part>
        <Part fade shut="translateY(0px) scale(1)" open="translateY(5px) scale(0)">
          <path d="M0 6.6 C-6.6 6 -6.6 -1 -3.6 -3.4 C-2 -1.4 2 -1.4 3.6 -3.4 C6.6 -1 6.6 6 0 6.6Z" fill="#4c8a5e" />
          <path d="M0 6.6 C-2 3 -1.6 0 0 -2 C1.6 0 2 3 0 6.6Z" fill="#6aa676" />
        </Part>
      </g>
    </>
  );
}

function Iris() {
  const fall = 'M0 0 C-3 2 -8.4 4 -9 10 C-9.2 14.6 -4 17 0 14.6 C4 17 9.2 14.6 9 10 C8.4 4 3 2 0 0Z';
  const standard = 'M0 0 C-7 -3 -8 -12 -2.6 -17 C-1.2 -18 1.2 -18 2.6 -17 C8 -12 7 -3 0 0Z';
  const Fall = ({ colour }) => (
    <>
      <path d={fall} fill={colour} />
      <path d="M0 0.6 C-1.8 3 -2.4 6 0 9.4 C2.4 6 1.8 3 0 0.6Z" fill="#f6cf5e" />
      <path d="M-2.6 5 C-4.4 7.4 -5 9.6 -4.8 11.6M2.6 5 C4.4 7.4 5 9.6 4.8 11.6" fill="none" stroke="#fff3d6" strokeWidth="0.6" opacity="0.75" />
    </>
  );
  return (
    <>
      <path d="M-3 1 C-9 -8 -9.6 -17 -8 -25 C-5.6 -17 -3 -9 -0.6 1Z" fill={STEM_DARK} />
      <path d="M2.4 1 C8 -5 9.4 -12 9 -19 C5.6 -13 2.4 -7 0 1Z" fill={STEM} />
      <path d="M0 1V-17" stroke={STEM} strokeWidth="2.3" strokeLinecap="round" />
      <g transform="translate(0 -20)">
        <Part shut="rotate(-3deg) scale(0.42, 0.96)" open="rotate(-27deg) scale(0.92)" wait={60}><path d={standard} fill="#7a62c4" /></Part>
        <Part shut="rotate(3deg) scale(0.42, 0.96)" open="rotate(27deg) scale(0.92)" wait={100}><path d={standard} fill="#6d56b8" /></Part>
        <Part shut="scale(0.5, 0.92)" open="scale(1)" wait={20}>
          <path d={standard} fill="#8f78d8" />
          <path d="M0 -1 C-2.4 -6 -2.4 -12 0 -16.6 C2.4 -12 2.4 -6 0 -1Z" fill="#a692e4" opacity="0.7" />
        </Part>
        <Part shut="rotate(176deg) scale(0.3, 0.86)" open="rotate(66deg) scale(0.92)" wait={160}><Fall colour="#5f49ad" /></Part>
        <Part shut="rotate(-176deg) scale(0.3, 0.86)" open="rotate(-66deg) scale(0.92)" wait={200}><Fall colour="#6a53ba" /></Part>
        <Part shut="translateY(-4px) scale(0.24, 0.3)" open="translateY(0px) scale(1)" wait={240}><Fall colour="#765fc6" /></Part>
        <Part fade shut="translateY(0px) scale(1)" open="translateY(4px) scale(0.3)">
          <path d="M0 5 C-4.4 3 -4.6 -4 -1.4 -9 C0 -5 2.6 -4 3.4 -6 C4.8 -1 4 3 0 5Z" fill={STEM} />
        </Part>
      </g>
    </>
  );
}

function Plum() {
  return (
    <>
      <Twig />
      <TreeBud x={-11.6} y={-14.6} r={2.5} colour="#d9486c" dark="#a92c50" cup="#5e2f35" />
      <Part fade shut="scale(1)" open="scale(0.4)"><TreeBud x={1} y={-13} r={4.7} colour="#e4587a" dark="#b23358" cup="#5e2f35" /></Part>
      <g transform="translate(2.4 -20)">
        {ring(5).map(([a], i) => (
          <Part key={a} shut={`rotate(${a * 0.2}deg) scale(0)`} open={`rotate(${a}deg) scale(1)`} wait={80 + i * 55}>
            <circle cy="-8" r="6.7" fill={i % 2 ? '#e8628a' : '#ee7396'} />
            <circle cy="-5" r="3.6" fill="#c93f68" opacity="0.45" />
          </Part>
        ))}
        <Part shut="scale(0)" open="scale(1)" wait={340}>
          <Stamens n={16} long={8.4} line="#ffe3e6" tip="#f6c65e" r={0.85} />
          <circle r="2" fill="#f3b94e" />
        </Part>
      </g>
    </>
  );
}

const KINDS = [Lotus, Cherry, Chrysanthemum, Camellia, Iris, Plum];

/** One small flower or its bud. `kind` 0–5: lotus, cherry, chrysanthemum, camellia, iris, plum. */
export default function Flower({ kind = 0, open = false, className = '' }) {
  const Kind = KINDS[((kind % 6) + 6) % 6];
  return (
    <svg className={`flower ${open ? 'is-open' : ''} ${className}`} viewBox="-20 -38 40 40" width="40" height="40" aria-hidden="true">
      <Kind />
    </svg>
  );
}
