// The current that everything in the water follows, and the fine lines that show it: ryusui, the
// flowing water of Japanese painting.
import { TAU, clamp, rand, rgba } from './paint.js';

export const FLOW_ANGLE = 0.14; // it runs left to right, slightly downhill
const FLOW_SPEED = 52; // pixels per second at full scale

/** Direction and speed of the current at one spot: a steady drift with slow bends in it. */
export function currentAt(x, y, t, scale) {
  const angle =
    FLOW_ANGLE +
    0.46 * Math.sin((x * 0.0088 + y * 0.0034) / scale - t * 0.2) +
    0.24 * Math.sin((y * 0.0075 - x * 0.0031) / scale + t * 0.13);
  const speed = FLOW_SPEED * scale * (0.8 + 0.35 * Math.sin((y * 0.0062) / scale + 1.3));
  return [Math.cos(angle) * speed, Math.sin(angle) * speed];
}

/** A few strands side by side. `long` stretches them. */
export function newStream({ width, height, scale }, long = 1) {
  const strands = Math.floor(rand(2, 5));
  return {
    x: rand(-0.12, 1.1) * width,
    y: rand(-0.04, 1.04) * height,
    age: 0,
    life: rand(5, 9) * long,
    light: rand(0.12, 0.24),
    strands: Array.from({ length: strands }, (_, i) => ({
      side: (i - (strands - 1) / 2) * rand(8, 12) * scale,
      lag: rand(0, 60) * scale,
      reach: rand(170, 380) * scale * long,
      width: rand(0.8, 1.6),
    })),
  };
}

export function stepStreams(streams, pond, time, flow, long) {
  streams.forEach((s, i) => {
    const [vx, vy] = currentAt(s.x, s.y, time, pond.scale);
    s.age += flow;
    s.x += vx * 1.5 * flow;
    s.y += vy * 1.5 * flow;
    if (s.age >= s.life) streams[i] = newStream(pond, long);
  });
}

/** Each strand follows the current back from its tip and fades at both ends. `calm(x, y)` may dim it. */
export function drawStreams(ctx, streams, { scale }, time, colour, light, calm) {
  const STEPS = 28;
  const PARTS = 7;
  ctx.lineCap = 'butt'; // round caps would show as dots where the parts meet
  for (const s of streams) {
    const fade = Math.sin((Math.PI * clamp(s.age / s.life, 0, 1))) * s.light * light * (calm ? calm(s.x - s.strands[0].reach / 2, s.y) : 1);
    if (fade < 0.008) continue;
    for (const strand of s.strands) {
      const step = strand.reach / STEPS;
      let x = s.x - strand.lag;
      let y = s.y + strand.side;
      for (let part = 0; part < PARTS; part += 1) {
        const k = Math.sin((Math.PI * (part + 0.5)) / PARTS);
        ctx.strokeStyle = rgba(colour, fade * k * k);
        ctx.lineWidth = strand.width * (0.5 + 0.5 * k);
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let i = 0; i < STEPS / PARTS; i += 1) {
          const [vx, vy] = currentAt(x, y, time, scale);
          const speed = Math.hypot(vx, vy) || 1;
          x -= (vx / speed) * step;
          y -= (vy / speed) * step;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }
}

/** Three rings to each ripple. */
export function drawRipples(ctx, ripples, scale, light) {
  for (const r of ripples) {
    const reach = (46 + 120 * r.strength) * scale;
    for (let ring = 0; ring < 3; ring += 1) {
      const k = (r.age - ring * 0.32) / (r.life - 0.64);
      if (k <= 0 || k >= 1) continue;
      const radius = reach * (1 - (1 - k) ** 1.7) * (1 - ring * 0.12) + 1;
      const fade = Math.min(1, (1 - k) ** 1.6 * Math.min(1, k * 9) * (1 - ring * 0.25) * (0.35 + r.strength * 0.5) * light.ring);
      // each ring is brighter on the side that faces the light
      const shine = ctx.createLinearGradient(r.x + radius * 0.7, r.y - radius * 0.7, r.x - radius * 0.7, r.y + radius * 0.7);
      shine.addColorStop(0, rgba(light.ringLight, fade));
      shine.addColorStop(1, rgba(light.ringLight, fade * 0.26));
      ctx.strokeStyle = shine;
      ctx.lineWidth = 0.7 + (1 - k) * 1.1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgba(light.ringDark, fade * 0.4);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(0.5, radius - 2.4), 0, TAU);
      ctx.stroke();
    }
  }
}
