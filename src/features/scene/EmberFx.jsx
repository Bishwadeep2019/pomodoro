import { useMemo } from 'react';
import './effects.scss';

const WAVE = 'M0 60 Q 180 20 360 60 T 720 60 T 1080 60 T 1440 60 V 120 H 0 Z';

/** Background motion for the work screen: rising embers, drifting glows, looping waves. */
export default function EmberFx({ flow = 0 }) {
  const embers = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        duration: 9 + Math.random() * 10,
        delay: -Math.random() * 18,
        drift: (Math.random() * 2 - 1) * 90,
      })),
    []
  );

  return (
    <div className="ember-fx" style={{ '--flow': flow }} aria-hidden="true">
      <span className="orb orb-1" />
      <span className="orb orb-2" />
      <span className="orb orb-3" />
      {embers.map((e) => (
        <span
          key={e.id}
          className="ember"
          style={{
            left: `${e.left}%`,
            width: e.size,
            height: e.size,
            animationDuration: `${e.duration}s`,
            animationDelay: `${e.delay}s`,
            '--drift': `${e.drift}px`,
          }}
        />
      ))}
      <svg className="wave wave-back" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d={WAVE} />
      </svg>
      <svg className="wave wave-front" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d={WAVE} />
      </svg>
    </div>
  );
}
