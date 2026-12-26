import PondScene from './PondScene.jsx';
import './scene.scss';

/**
 * The koi pond in the banner of Today, seen from above. It fills its parent, which decides the size
 * and the corners. `light` is one of dawn, day, dusk and night. `buds` lily pads carry a lotus, one
 * for each thing to do, and `blooms` of them are open.
 */
export default function Scene({ light = 'day', blooms = 0, buds = 0 }) {
  return (
    <div className="scene" data-light={light} aria-hidden="true">
      <PondScene light={light} blooms={blooms} buds={buds} />
    </div>
  );
}
