import { useMemo } from 'react';
import './effects.scss';

// one smooth line, 4 periods across 2880 units → seamless when shifted by half its width
const STREAM = 'M0 30 Q 180 6 360 30 T 720 30 T 1080 30 T 1440 30 T 1800 30 T 2160 30 T 2520 30 T 2880 30';

const STREAMS = [
  { top: 14, dur: 70, tone: 'cream' },
  { top: 26, dur: 95, tone: 'orange' },
  { top: 39, dur: 60, tone: 'cream' },
  { top: 53, dur: 85, tone: 'cream' },
  { top: 66, dur: 110, tone: 'orange' },
  { top: 78, dur: 75, tone: 'cream' },
  { top: 90, dur: 100, tone: 'cream' },
];

/**
 * Break-screen motion: slow streams and particles gliding left → right like a calm current.
 * `flow` (0–1) brightens it as the flow meter builds.
 */
export default function StreamFx({ flow }) {
  const particles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        top: 8 + Math.random() * 86,
        size: 2 + Math.random() * 2.5,
        duration: 26 + Math.random() * 30,
        delay: -Math.random() * 50,
        bob: 4 + Math.random() * 5,
        orange: i % 5 === 0,
      })),
    []
  );

  return (
    <div className="stream-fx" style={{ '--flow': flow }} aria-hidden="true">
      <span className="flow-glow" />
      {STREAMS.map((s, i) => (
        <svg
          key={i}
          className={`stream stream-${s.tone}`}
          style={{ top: `${s.top}%`, animationDuration: `${s.dur}s` }}
          viewBox="0 0 2880 60"
          preserveAspectRatio="none"
        >
          <path d={STREAM} />
        </svg>
      ))}
      {particles.map((p) => (
        <span
          key={p.id}
          className="glide"
          style={{ top: `${p.top}%`, animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s` }}
        >
          <span
            className={`glide-dot ${p.orange ? 'orange' : ''}`}
            style={{ width: p.size, height: p.size, animationDuration: `${p.bob}s` }}
          />
        </span>
      ))}
    </div>
  );
}
