/**
 * "Code-chan" — an original cat-eared coder mascot drawn in SVG.
 * mood: idle | focus | break | paused | done
 */
function Star({ cx, cy, r }) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`);
  }
  return <polygon points={pts.join(' ')} className="m-star" />;
}

function Eyes({ mood }) {
  if (mood === 'break') {
    return (
      <g className="m-line">
        <path d="M70 92 q10 -12 20 0" />
        <path d="M110 92 q10 -12 20 0" />
      </g>
    );
  }
  if (mood === 'paused') {
    return (
      <g className="m-line">
        <path d="M70 92 h20" />
        <path d="M110 92 h20" />
      </g>
    );
  }
  if (mood === 'done') {
    return (
      <g>
        <Star cx={80} cy={90} r={11} />
        <Star cx={120} cy={90} r={11} />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="80" cy="90" rx="8" ry="11" className="m-eye" />
      <ellipse cx="120" cy="90" rx="8" ry="11" className="m-eye" />
      <circle cx="83" cy="85" r="3.2" fill="#fff" />
      <circle cx="123" cy="85" r="3.2" fill="#fff" />
      <circle cx="77" cy="95" r="1.6" fill="#fff" />
      <circle cx="117" cy="95" r="1.6" fill="#fff" />
      {mood === 'focus' && (
        <g className="m-glasses">
          <circle cx="80" cy="90" r="15" />
          <circle cx="120" cy="90" r="15" />
          <path d="M95 89 q5 -4 10 0" />
        </g>
      )}
    </g>
  );
}

function Mouth({ mood }) {
  switch (mood) {
    case 'focus':
      return <path d="M93 112 h14" className="m-line" />;
    case 'paused':
      return <ellipse cx="100" cy="113" rx="3.5" ry="4" className="m-mouth" />;
    case 'break':
      return <path d="M90 108 q10 12 20 0 z" className="m-mouth" />;
    case 'done':
      return <path d="M86 106 q14 20 28 0 z" className="m-mouth" />;
    default:
      return <path d="M92 109 q4 5 8 0 q4 5 8 0" className="m-line" />;
  }
}

export default function Mascot({ mood }) {
  return (
    <svg className={`mascot mood-${mood}`} viewBox="0 0 200 200" role="img" aria-label={`Code-chan is ${mood}`}>
      {/* hoodie */}
      <path d="M40 200 q0 -52 60 -56 q60 4 60 56 z" className="m-hoodie" />
      <path d="M86 146 l14 14 l14 -14" className="m-line m-thin" />
      {/* ears */}
      <path d="M58 62 L56 18 L92 44 z" className="m-hair" />
      <path d="M142 62 L144 18 L108 44 z" className="m-hair" />
      <path d="M63 52 L62 30 L82 45 z" className="m-ear-in" />
      <path d="M137 52 L138 30 L118 45 z" className="m-ear-in" />
      {/* head */}
      <circle cx="100" cy="88" r="46" className="m-skin" />
      {/* hair bangs */}
      <path
        d="M54 84 q-4 -46 46 -48 q50 2 46 48 q-8 -14 -16 -18 q-2 12 -14 16 q2 -10 -4 -18 q-10 16 -26 18 q6 -8 4 -16 q-12 10 -24 10 q4 -6 4 -12 q-10 8 -16 20 z"
        className="m-hair"
      />
      {/* headphones */}
      <path d="M50 92 q0 -64 50 -64 q50 0 50 64" className="m-phones-band" />
      <rect x="42" y="82" width="14" height="26" rx="7" className="m-phones" />
      <rect x="144" y="82" width="14" height="26" rx="7" className="m-phones" />
      {/* face */}
      <Eyes mood={mood} />
      <ellipse cx="68" cy="106" rx="8" ry="4.5" className="m-blush" />
      <ellipse cx="132" cy="106" rx="8" ry="4.5" className="m-blush" />
      <Mouth mood={mood} />
      {mood === 'break' || mood === 'done' ? (
        /* coffee mug */
        <g className="m-mug">
          <path d="M92 146 q-6 -8 0 -16 q6 -8 0 -16" className="m-steam" />
          <path d="M104 146 q-6 -8 0 -16 q6 -8 0 -16" className="m-steam m-steam-2" />
          <path d="M116 146 q-6 -8 0 -16 q6 -8 0 -16" className="m-steam m-steam-3" />
          <path d="M132 160 h6 a10 10 0 0 1 0 20 h-6" className="m-mug-handle" />
          <rect x="80" y="152" width="54" height="42" rx="8" className="m-mug-body" />
          <ellipse cx="107" cy="156" rx="22" ry="3.5" className="m-coffee" />
          <text x="107" y="181" textAnchor="middle" className="m-code m-mug-text">
            {'♥'}
          </text>
        </g>
      ) : (
        /* laptop */
        <g>
          <path d="M48 196 l10 -38 h84 l10 38 z" className="m-laptop" />
          <rect x="62" y="162" width="76" height="26" rx="3" className="m-screen" />
          <text x="100" y="181" textAnchor="middle" className="m-code">
            {'★'}
          </text>
        </g>
      )}
      {mood === 'paused' && (
        <text x="150" y="50" className="m-zzz">
          z<tspan dx="2" dy="-8">z</tspan>
          <tspan dx="2" dy="-8">Z</tspan>
        </text>
      )}
      {mood === 'done' && (
        <g className="m-sparkles">
          <Star cx={30} cy={40} r={8} />
          <Star cx={172} cy={34} r={10} />
          <Star cx={176} cy={120} r={6} />
        </g>
      )}
    </svg>
  );
}
