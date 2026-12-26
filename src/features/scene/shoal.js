import { drawKoi, drawKoiShadow, prepareKoi, toneKoi } from '../../lib/koi.js';

/**
 * Draws all koi of a pond in its light. New ones are painted one per frame, so several at once
 * never cause a hitch, unless the picture is `still`. `version` goes up whenever the light changes.
 */
export function drawShoal(ctx, pond, light, { dpr, version, turn, fading, still, under }) {
  for (const f of pond.koi) {
    if (prepareKoi(f, dpr) && !still) break;
  }
  const ready = pond.koi.filter((f) => f.skin);
  ready.forEach((f, i) => {
    // while the light changes, each fish follows it every third frame
    if (f.toned && (f.tonedFor === version || (fading && (turn + i) % 3))) return;
    toneKoi(f, light.koiTone);
    f.tonedFor = version;
  });
  ready.forEach((f) => drawKoiShadow(ctx, f, dpr, pond.scale, light.shadow, light.shadowDark, light.shadowSoft));
  if (under) ready.forEach(under);
  ready.forEach((f) => drawKoi(ctx, f, dpr));
}
