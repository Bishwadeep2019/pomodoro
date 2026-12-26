import { useEffect, useRef, useState } from 'react';

/*
 * A tumbler of iced water, ray traced in a small WebGL canvas. Every ray is bent by real glass, water and
 * ice, so rim, base, waterline and highlights come from the shape itself instead of being painted on.
 * All shapes are solved exactly (no marching), which keeps a frame cheap. One unit is the rim's radius.
 */
const FLOOR = 0.36; // top of the heavy base
const FULL = 2.18; // where the water stands at the goal; the rim is at 2.6
const VIEW = { up: 0.46, down: 0.5, side: 0.62, height: 3.06 }; // room around the glass, and its own height on screen

const VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uCenter;      // pixel where the middle of the glass sits
uniform float uScale;      // pixels per unit
uniform float uTime, uLevel, uFill, uRipple, uFizz, uDark, uDew;
uniform vec2 uTilt;        // slope of the water while it rocks
uniform vec3 uCard;        // colour of the card behind, linear
uniform vec3 uIceAt[3];
uniform mat3 uIceTurn[3];
uniform float uIceSize;
uniform vec3 uStream;      // top, bottom, thickness
uniform vec4 uDrops[6];    // place and radius
uniform vec4 uPetalAt;     // place and size
uniform mat3 uPetalTurn;
uniform int uSamples;

const float TOP = 2.6, BASE = ${FLOOR}, EPS = 6e-4, FAR = 1e4;
const int AIR = 0, GLASS = 1, WATER = 2, ICE = 3;
const vec2 STREAM = vec2(.1, .06);
const vec3 WINDOW = normalize(vec3(-.8, .52, .62));

float gT; vec3 gN; int gKind; // nearest hit so far
const int K_WALL = 1, K_WATER = 2, K_PETAL = 3, K_DROP = 4, K_OTHER = 5, K_RIM = 6;

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  vec4 k = i.x + i.y * 57. + i.z * 113. + vec4(0., 57., 113., 170.);
  vec4 a = fract(sin(k) * 43758.5453), b = fract(sin(k + 1.) * 43758.5453), m = mix(a, b, f.x);
  return mix(mix(m.x, m.y, f.y), mix(m.z, m.w, f.y), f.z);
}

// ---- the tumbler: radius of the outside and of the hollow at a height
float outer(float y) { return y > .16 ? mix(.812, 1., (y - .16) / 2.44) : y > .05 ? mix(.775, .812, (y - .05) / .11) : mix(.68, .775, y / .05); }
float inner(float y) { return y > .54 ? mix(.755, .93, (y - .54) / 2.06) : y > .42 ? mix(.7, .755, (y - .42) / .12) : mix(.55, .7, (y - BASE) / .06); }
float surface(vec2 p) { return uLevel + dot(uTilt, p); }

bool inIce(vec3 p) {
  for (int i = 0; i < 3; i++) {
    vec3 q = (p - uIceAt[i]) * uIceTurn[i] / uIceSize;
    if (max(max(abs(q.x), abs(q.y)), abs(q.z)) < 1. && dot(q, q) < 1.96) return true;
  }
  return false;
}
int medium(vec3 p) {
  float r = length(p.xz);
  if (uStream.z > 0. && p.y > uStream.y && p.y < uStream.x && p.y > surface(p.xz) && distance(p.xz, STREAM) < uStream.z) return WATER;
  if (p.y < 0. || p.y > TOP || r > outer(p.y)) return uIceSize > .01 && p.y > TOP && r < 1. && inIce(p) ? ICE : AIR;
  if (p.y < BASE || r > inner(p.y)) return GLASS;
  if (uIceSize > .01 && inIce(p)) return ICE;
  return uFill > 0. && p.y < surface(p.xz) ? WATER : AIR;
}

// ---- intersections; each keeps the nearest hit
void ringWall(vec3 o, vec3 d, vec2 a, vec2 b, vec2 na, vec2 nb, int kind) {
  float k = (b.x - a.x) / (b.y - a.y), c0 = a.x + k * (o.y - a.y), c1 = k * d.y;
  float A = dot(d.xz, d.xz) - c1 * c1, B = dot(o.xz, d.xz) - c0 * c1, C = dot(o.xz, o.xz) - c0 * c0, q = B * B - A * C;
  if (q < 0.) return;
  q = sqrt(q);
  for (int i = 0; i < 2; i++) {
    float t = (-B + (i == 0 ? -q : q)) / A, y = o.y + d.y * t;
    if (t < EPS || t > gT || y < a.y || y > b.y) continue;
    vec3 p = o + d * t;
    vec2 n = mix(na, nb, (y - a.y) / (b.y - a.y));
    gT = t; gN = normalize(vec3(p.x / length(p.xz) * n.x, n.y, p.z / length(p.xz) * n.x)); gKind = kind;
  }
}
void disc(vec3 o, vec3 d, float y, float r0, float r1, float bend) {
  float t = (y - o.y) / d.y;
  if (t < EPS || t > gT) return;
  vec3 p = o + d * t; float r = length(p.xz);
  if (r < r0 || r > r1) return;
  float s = r0 > 0. ? (r - .5 * (r0 + r1)) / (.5 * (r1 - r0)) * .94 : r * bend;
  gT = t; gKind = r0 > 0. ? K_RIM : K_OTHER; gN = normalize(vec3(p.xz / max(r, 1e-4) * s, sqrt(max(.02, 1. - s * s))).xzy);
}
void water(vec3 o, vec3 d) {
  float t = (surface(o.xz) - o.y) / (d.y - dot(uTilt, d.xz));
  if (t < EPS || t > gT) return;
  vec3 p = o + d * t; float r = length(p.xz), edge = inner(p.y) - r;
  if (edge < 0. || (uIceSize > .01 && inIce(p))) return;
  vec2 out2 = p.xz / max(r, 1e-3), g = -uTilt;
  vec2 q = p.xz - STREAM; float w = length(q) + 1e-3;
  g += q / w * cos(w * 15. - uTime * 13.) * uRipple * exp(-w * .9);
  g += vec2(cos(p.x * 7. + p.z * 3. + uTime * 1.3), cos(p.z * 8. - p.x * 4. - uTime * 1.1)) * (.018 + uRipple * .25);
  // the water climbs the glass a little where they touch
  g -= out2 * 1.5 * pow(smoothstep(.1, 0., edge), 2.);
  gT = t; gKind = K_WATER; gN = normalize(vec3(g.x, 1., g.y));
}
void ice(vec3 o, vec3 d) {
  for (int i = 0; i < 3; i++) {
    vec3 a = (o - uIceAt[i]) * uIceTurn[i] / uIceSize, b = d * uIceTurn[i] / uIceSize;
    float bb = dot(b, b), ab = dot(a, b), q = ab * ab - bb * (dot(a, a) - 1.96);
    if (q < 0.) continue;
    q = sqrt(q);
    vec3 m = 1. / b, k = abs(m), lo = -m * a - k, hi = -m * a + k;
    float near = max(max(max(lo.x, lo.y), lo.z), (-ab - q) / bb), far = min(min(min(hi.x, hi.y), hi.z), (-ab + q) / bb);
    if (near > far) continue;
    float t = near > EPS ? near : far;
    if (t < EPS || t > gT) continue;
    vec3 p = a + b * t, e = abs(p);
    vec3 n = sign(p) * pow(e, vec3(7.)) + .05 * (vec3(noise(p * 3.), noise(p * 3. + 9.), noise(p * 3. + 21.)) - .5);
    gT = t; gKind = K_OTHER; gN = normalize(uIceTurn[i] * n);
  }
}
void stream(vec3 o, vec3 d) {
  vec2 e = o.xz - STREAM; float r = uStream.z;
  float A = dot(d.xz, d.xz), B = dot(e, d.xz), q = B * B - A * (dot(e, e) - r * r);
  if (q < 0.) return;
  q = sqrt(q);
  for (int i = 0; i < 2; i++) {
    float t = (-B + (i == 0 ? -q : q)) / A; vec3 p = o + d * t;
    if (t < EPS || t > gT || p.y > uStream.x || p.y < max(uStream.y, surface(p.xz))) continue;
    vec2 n = (p.xz - STREAM) / r;
    float a = atan(n.y, n.x);
    gT = t; gKind = K_OTHER;
    gN = normalize(vec3(n.x, .22 * sin(p.y * 9. + uTime * 34. + a * 2.) + .12 * sin(p.y * 23. + uTime * 51.), n.y) + .25 * vec3(-n.y, 0., n.x) * sin(a * 3. + p.y * 5. + uTime * 20.));
  }
}
void drops(vec3 o, vec3 d) {
  for (int i = 0; i < 6; i++) {
    if (uDrops[i].w <= 0.) continue;
    vec3 e = o - uDrops[i].xyz; float b = dot(e, d), q = b * b - dot(e, e) + uDrops[i].w * uDrops[i].w, t = -b - sqrt(max(q, 0.));
    if (q < 0. || t < EPS || t > gT) continue;
    gT = t; gKind = K_DROP; gN = normalize(e + d * t);
  }
}
vec2 gPetal;
void petal(vec3 o, vec3 d) {
  if (uPetalAt.w <= 0.) return;
  vec3 a = (o - uPetalAt.xyz) * uPetalTurn / uPetalAt.w, b = d * uPetalTurn / uPetalAt.w;
  // a shallow cup: y = .13 r^2 - .04
  float A = .13 * dot(b.xz, b.xz), B = .26 * dot(a.xz, b.xz) - b.y, C = .13 * dot(a.xz, a.xz) - .04 - a.y, q = B * B - 4. * A * C;
  if (q < 0.) return;
  q = -.5 * (B + (B < 0. ? -1. : 1.) * sqrt(q));
  vec2 roots = vec2(q / max(A, 1e-6), C / q);
  for (int i = 0; i < 2; i++) {
    float t = i == 0 ? min(roots.x, roots.y) : max(roots.x, roots.y);
    vec3 p = a + b * t;
    float x = abs(p.x), w = .74 * pow(max(0., 1. - pow(abs(p.z - .2) / (p.z > .2 ? .8 : 1.2), 2.1)), .7);
    if (t < EPS || t > gT || x > w || p.z > .74 + x * .95) continue;
    gT = t; gKind = K_PETAL; gPetal = p.xz; gN = normalize(uPetalTurn * vec3(-.26 * p.x, 1., -.26 * p.z));
  }
}

// ---- the room: the card all around, dark flags or light strips at the sides, a window, the table
vec2 table(vec2 p) { // shadow, light gathered by the glass
  float r = length(p);
  vec2 u = vec2(.86, -.51), v = vec2(.51, .86);
  float a = dot(p, u), b = dot(p, v);
  float touch = smoothstep(1.02, .66, r), fall = exp(-pow(max(0., a - .1) * .72, 2.) * 1.4 - pow(b * 1.05, 2.) * 1.25) * smoothstep(-1.3, .5, a);
  float near = exp(-pow(max(0., r - .7) * 3.2, 2.));
  float wide = .55 * pow(max(0., 1. - (a - .7) / 1.), 1.4);
  float beam = smoothstep(.6, 1., a) * smoothstep(1.75, .95, a);
  float wave = .8 + .2 * sin(b * 9. + uTime * 1.7) * sin(a * 7. - uTime * 1.2);
  float line = .7 * exp(-pow((abs(b) - wide) / .1, 2.)) + .4 * exp(-pow(b / (wide + .08), 2.) * 1.5);
  float rim = smoothstep(1.62, 1.1, abs(p.x));
  return rim * vec2(clamp(.55 * touch + .34 * near + .3 * fall, 0., .8), beam * line * wave * (.45 + .55 * uFill));
}
vec3 light(vec3 d) {
  float w = dot(d, WINDOW), sum = 0.;
  if (w > .2) {
    vec3 x = normalize(cross(vec3(0., 1., 0.), WINDOW)), y = cross(WINDOW, x);
    vec2 q = vec2(dot(d, x), dot(d, y)) / w;
    vec2 e = smoothstep(vec2(.3, .66) + .1, vec2(.3, .66) - .06, abs(q));
    sum += e.x * e.y * (.25 + .75 * smoothstep(.0, .05, abs(q.x)) * smoothstep(.0, .05, abs(q.y - .08))) * 6.;
  }
  // a tall strip behind on the right draws the far edge
  sum += smoothstep(.06, .02, abs(d.x - .8)) * smoothstep(.5, .1, abs(d.y - .12)) * step(d.z, .1) * mix(1.1, 2.2, uDark);
  return sum * mix(vec3(1., .985, .955), vec3(.93, .97, 1.), uDark);
}
vec3 room(vec3 p, vec3 d) {
  float side = smoothstep(.36, .95, abs(d.x));
  vec3 c = uCard * mix(1.02 - .05 * d.x, .8, smoothstep(-.2, .5, d.z));
  if (d.y < -.01) {
    vec2 s = table(p.xz + d.xz * (max(p.y, 0.) / -d.y));
    c = uCard * (1. - s.x * mix(.75, .9, uDark)) + s.y * mix(vec3(.5, .47, .4), vec3(.16, .2, .24), uDark);
  }
  vec3 flags = mix(c * mix(vec3(1.), vec3(.05, .11, .14), side), c + vec3(.2, .24, .28) * side * (d.x < 0. ? 1. : .55), uDark);
  return flags + light(d);
}

vec3 bubbles(vec3 o, vec3 d, float len) {
  float sum = 0.;
  for (int i = 0; i < 18; i++) {
    float f = float(i), h = hash(f + 1.), size = (.011 + .013 * hash(f + 7.)) * (i < 7 ? 1. : uFizz);
    if (size < .003) continue;
    float up = fract(h + uTime * (i < 7 ? .05 + .05 * h : .35 + .3 * h)), a = 6.28 * hash(f + 3.), r = (i < 7 ? .64 : .34) * sqrt(hash(f + 5.));
    vec3 c = vec3(cos(a) * r + .02 * sin(uTime * 2. + f), mix(BASE + .02, uLevel - .02, i < 7 ? up : 1. - (1. - up) * .7), sin(a) * r);
    vec3 e = c - o; float t = dot(e, d);
    if (t < 0. || t > len) continue;
    float q = length(e - d * t) / size;
    if (q < 1.) sum += .25 + .9 * smoothstep(.5, .95, q) + smoothstep(.45, .1, length((e - d * t).xy / size - vec2(.35, -.35)));
  }
  return vec3(sum);
}
vec3 dew(vec3 p, vec3 n) { // beads of condensation bend the glass outwards
  float wet = uDew * smoothstep(uLevel + .12, uLevel - .25, p.y) * smoothstep(.2, .5, p.y);
  if (wet < .02) return n;
  vec3 side = normalize(vec3(-n.z, 0., n.x));
  vec2 q = vec2(atan(p.x, p.z) * .9, p.y);
  for (int i = 0; i < 2; i++) {
    float cell = i == 0 ? .19 : .085;
    vec2 g = q / cell, id = floor(g), h = hash2(id + float(i) * 31.);
    float r = (.1 + .2 * h.x * h.x) * step(i == 0 ? .74 : .7, hash(h.y * 91. + h.x * 13.)) * wet;
    vec2 e = (fract(g) - .38 - .24 * h) / max(r, 1e-3); e.y *= .88;
    float l = length(e);
    if (r > .05 && l < 1.) n = normalize(n + (side * -e.x + vec3(0., 1., 0.) * e.y) * .8 * smoothstep(1., .6, l));
  }
  return n;
}

float ior(int m) { return m == AIR ? 1. : m == GLASS ? 1.5 : m == WATER ? 1.333 : 1.27; }

vec4 trace(vec3 o, vec3 d) {
  vec3 sum = vec3(0.), T = vec3(1.);
  int m = AIR;
  for (int i = 0; i < 14; i++) {
    gT = FAR; gKind = 0;
    ringWall(o, d, vec2(.812, .16), vec2(1., TOP), vec2(1., -.077), vec2(1., -.077), K_WALL);
    ringWall(o, d, vec2(.775, .05), vec2(.812, .16), vec2(.75, -.66), vec2(1., -.077), K_OTHER);
    ringWall(o, d, vec2(.68, 0.), vec2(.775, .05), vec2(.15, -.99), vec2(.75, -.66), K_OTHER);
    disc(o, d, 0., 0., .68, .22);
    disc(o, d, TOP, .93, 1., 0.);
    if (gT < FAR || i > 0) {
      ringWall(o, d, vec2(.755, .54), vec2(.93, TOP), vec2(1., -.085), vec2(1., -.085), K_OTHER);
      ringWall(o, d, vec2(.7, .42), vec2(.755, .54), vec2(.72, -.69), vec2(1., -.085), K_OTHER);
      ringWall(o, d, vec2(.55, BASE), vec2(.7, .42), vec2(.12, -.99), vec2(.72, -.69), K_OTHER);
      disc(o, d, BASE, 0., .55, -.2);
      if (uFill > 0.) water(o, d);
    }
    if (uIceSize > .01) ice(o, d);
    if (uStream.z > 0.) stream(o, d);
    if (m == AIR) { drops(o, d); petal(o, d); }

    if (gKind == 0) {
      if (i == 0) { // beside the glass: only its shadow and the light it gathers
        if (d.y > -.01) return vec4(0.);
        vec2 s = table(o.xz + d.xz * (o.y / -d.y));
        return vec4(s.y * mix(vec3(.42, .38, .3), vec3(.12, .16, .2), uDark), s.x * mix(.42, .85, uDark));
      }
      return vec4(sum + T * room(o, d), 1.);
    }
    vec3 p = o + d * gT;
    // what the light went through on the way
    if (m == GLASS) T *= exp(-gT * mix(vec3(.2, .13, .15), vec3(.24, .14, .13), uDark));
    if (m == WATER) {
      vec3 keep = exp(-gT * vec3(.36, .15, .055)); float body = 1. - exp(-gT * .42);
      sum += T * body * mix(vec3(.035, .06, .085), vec3(.018, .045, .075), uDark) * (1. + .5 * smoothstep(BASE, uLevel, p.y));
      sum += T * bubbles(o, d, gT) * mix(.3, .22, uDark);
      T *= keep;
    }
    if (m == ICE) {
      vec3 c = (o + p) * .5; float mist = smoothstep(.42, .8, noise(c * 5.)) + .35 * smoothstep(.6, .72, noise(c * 11. + 4.));
      sum += T * (1. - exp(-gT * (.35 + 1.1 * mist))) * mix(vec3(.62, .68, .7), vec3(.13, .16, .18), uDark);
      T *= exp(-gT * (.3 + .9 * mist));
    }
    if (gKind == K_PETAL) {
      float tip = smoothstep(-.9, .7, gPetal.y), vein = .97 + .03 * cos(gPetal.x * 26. / (1.2 + gPetal.y));
      vec3 pink = mix(vec3(.84, .22, .33), vec3(1., .71, .77), tip) * vein * (.62 + .4 * abs(dot(gN, WINDOW)));
      return vec4(sum + T * pink * mix(1., .78, uDark), 1.);
    }
    vec3 n = gN;
    if (gKind == K_WALL && i == 0) n = dew(p, n);
    if (dot(n, d) > 0.) n = -n;
    if (gKind == K_DROP) return vec4(sum + T * (room(p, refract(d, n, .75)) * .92 + .06 * room(p, reflect(d, n)) + light(reflect(d, n)) * .16 + mix(vec3(-.6, -.46, -.4), vec3(.3, .38, .44), uDark) * pow(1. + dot(d, n), 1.5)), 1.);

    if (gKind == K_RIM && m == AIR) sum += T * mix(.07, .2, uDark) * smoothstep(-.9, .4, dot(normalize(n + .4 * WINDOW), WINDOW));

    int next = medium(p + d * .0015);
    float a = ior(m), b = ior(next), eta = a / b, c = -dot(n, d), s = 1. - eta * eta * (1. - c * c);
    if (next == m) { o = p + d * .0004; continue; }
    vec3 mirror = reflect(d, n);
    if (s <= 0.) { o = p + n * .0004; d = mirror; T *= .985; continue; }
    float f0 = (a - b) / (a + b); f0 *= f0;
    float f = f0 + (1. - f0) * pow(1. - (a > b ? sqrt(s) : c), 5.);
    sum += T * f * (i == 0 || gKind == K_WATER ? room(p, mirror) : light(mirror) * .45 + uCard * .5);
    T *= 1. - f;
    d = normalize(eta * d + (eta * c - sqrt(s)) * n);
    o = p; m = next;
  }
  return vec4(sum + T * room(o, d), 1.);
}

vec3 display(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }

void main() {
  const float LOOK = .29; // looking down a little
  vec3 back = vec3(0., sin(LOOK), cos(LOOK)), up = vec3(0., cos(LOOK), -sin(LOOK));
  vec4 sum = vec4(0.);
  for (int i = 0; i < uSamples; i++) {
    vec2 j = fract(vec2(.7548777, .5698403) * float(i) + .25);
    vec2 q = (gl_FragCoord.xy - .5 + j - uCenter) / uScale;
    vec3 eye = vec3(0., 1.3, 0.) + back * 15., to = vec3(q.x, 1.3 + q.y * up.y, q.y * up.z);
    vec4 c = trace(eye, normalize(to - eye));
    sum += c.a >= 1. ? vec4(display(clamp(c.rgb, 0., 1.)), 1.) : c;
  }
  // what comes from above appears softly, inside the card
  color = max(sum / float(uSamples), 0.) * smoothstep(1.98, 1.66, (gl_FragCoord.y - uCenter.y) / uScale);
}`;

// ---- small helpers -------------------------------------------------------------------
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const heightOf = (fill) => FLOOR + fill * (FULL - FLOOR);

/** Rotation from three angles, column by column. */
function turn(x, y, z) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [c * e, b * d * e + a * f, b * f - a * d * e, -c * f, a * e - b * d * f, a * d * f + b * e, d, -b * c, a * c];
}

const CUBES = [
  { angle: 0.35, out: 0.4, sit: 0.05, turn: [0.35, 0.5, 0.22] },
  { angle: 2.55, out: 0.41, sit: -0.02, turn: [-0.28, 1.1, -0.3] },
  { angle: 4.55, out: 0.4, sit: 0.0, turn: [0.2, 0.2, 0.42] },
];
const CUBE = 0.265;
const POUR = 0.95; // seconds
const PETAL_WAIT = 1.25; // it falls once the pouring is over
const PETAL_FALL = 2.8;
const RESTING_PETAL = { x: 0.05, z: 0.6 };

/** Everything that moves. Times are in seconds. */
function createMotion(fill, petal) {
  return {
    time: 40,
    fill,
    target: fill,
    tilt: [0, 0],
    speed: [0, 0],
    ripple: 0,
    fizz: 0,
    ice: fill > 0 ? 1 : 0,
    icefall: 0, // height above their place while the cubes drop in
    icespeed: 0,
    pourFrom: -9,
    pourTo: -9,
    drops: [],
    splashed: true,
    petal: petal ? 9 : -1, // seconds since it started to fall; negative for none
  };
}

function step(m, dt) {
  m.time += dt;
  const now = m.time;
  const landed = now > m.pourFrom + 0.16;
  const pouring = now < m.pourTo && landed;
  if (m.target < m.fill || landed) m.fill += (m.target - m.fill) * (1 - Math.exp(-dt * (m.target > m.fill ? 3.4 : 4.2)));
  if (Math.abs(m.target - m.fill) < 0.0006) m.fill = m.target;

  if (pouring) {
    m.ripple += (0.2 - m.ripple) * Math.min(1, dt * 9);
    m.fizz += (1 - m.fizz) * Math.min(1, dt * 7);
    m.speed[0] += Math.sin(now * 11) * dt * 1.1;
    m.speed[1] += Math.cos(now * 9) * dt * 0.9;
  } else {
    m.ripple *= Math.exp(-dt * 1.9);
    m.fizz *= Math.exp(-dt * 1.5);
  }
  if (!m.splashed && landed) {
    m.splashed = true;
    m.speed[0] += 0.75;
    m.drops = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = i * 1.05 + 0.4;
      return { x: 0.1, y: heightOf(m.fill) + 0.03, z: 0.06, r: 0.028 + (i % 3) * 0.012, vx: Math.cos(a) * (0.35 + 0.1 * (i % 2)), vy: 2.9 + (i % 4) * 0.4, vz: Math.sin(a) * 0.35, wait: i * 0.07 };
    });
  }
  // the surface rocks like a damped pendulum
  for (const i of [0, 1]) {
    m.speed[i] += (-90 * m.tilt[i] - 2.6 * m.speed[i]) * dt;
    m.tilt[i] = clamp(m.tilt[i] + m.speed[i] * dt, -0.16, 0.16);
  }
  for (const d of m.drops) {
    if ((d.wait -= dt) > 0) continue;
    d.vy -= 8.5 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
  }
  m.drops = m.drops.filter((d) => d.vy > 0 || d.y > heightOf(m.fill));

  if (m.target > 0) {
    if (m.ice === 0) {
      m.icefall = 2.4;
      m.icespeed = 0;
    }
    m.ice = 1;
    m.icespeed -= 9 * dt;
    m.icefall += m.icespeed * dt;
    if (m.icefall < 0) {
      if (m.icespeed < -1) {
        m.speed[1] += 0.5;
        m.ripple = Math.max(m.ripple, 0.16);
      }
      m.icefall = 0;
      m.icespeed *= -0.22;
    }
  } else m.ice = m.fill < 0.03 ? Math.max(0, m.ice - dt * 4) : m.ice;
  if (m.petal >= 0) {
    const landing = PETAL_WAIT + PETAL_FALL;
    if (m.petal < landing && m.petal + dt >= landing) m.ripple = Math.max(m.ripple, 0.05);
    m.petal += dt;
  }
}

const isBusy = (m) =>
  m.fill !== m.target || m.time < m.pourTo + 0.4 || m.ripple > 0.012 || m.drops.length > 0 || m.icefall > 0.01 ||
  Math.abs(m.speed[0]) + Math.abs(m.speed[1]) > 0.04 || (m.petal >= 0 && m.petal < PETAL_WAIT + PETAL_FALL + 0.5);

/** Place, size and rotation of the petal: it sways down, then drifts on the water. */
function petalPose(m) {
  if (m.petal < PETAL_WAIT) return { at: [0, 0, 0, 0], turn: turn(0, 0, 0) };
  const t = clamp((m.petal - PETAL_WAIT) / PETAL_FALL, 0, 1);
  const fall = 1 - t;
  const drift = m.time * 0.12;
  const x = RESTING_PETAL.x + Math.sin(t * 8) * 0.42 * fall + 0.03 * Math.sin(drift * 2);
  const z = RESTING_PETAL.z + 0.02 * Math.cos(drift * 3);
  const y = heightOf(m.fill) + 0.1 + m.tilt[0] * x + m.tilt[1] * z + fall * 1.35;
  const lean = Math.sin(t * 8 + 1.4) * fall;
  return { at: [x, y, z, 0.21], turn: turn(0.5 + lean * 0.9, 0.7 + fall * 2 + 0.12 * Math.sin(drift), lean * 0.8 - 0.05) };
}

// ---- drawing ---------------------------------------------------------------------------
function createPainter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  let at = null;

  /** False while the driver is still building the program; it never blocks the page. */
  const ready = () => {
    if (at) return true;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join(' ');
      throw new Error(`Water glass: ${gl.getProgramInfoLog(program)} ${log}`);
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const slot = gl.getAttribLocation(program, 'at');
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
    at = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i += 1) {
      const { name } = gl.getActiveUniform(program, i);
      at[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
    }
    return true;
  };

  const draw = (m, { card, samples }) => {
    const { width, height } = canvas;
    const scale = height / (VIEW.up + VIEW.height + VIEW.down);
    const level = heightOf(m.fill);
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at.uCenter, width / 2, (VIEW.down + VIEW.height / 2) * scale);
    gl.uniform1f(at.uScale, scale);
    gl.uniform1i(at.uSamples, samples);
    gl.uniform1f(at.uTime, m.time);
    gl.uniform1f(at.uLevel, level);
    gl.uniform1f(at.uFill, m.fill);
    gl.uniform1f(at.uRipple, m.ripple);
    gl.uniform1f(at.uFizz, m.fizz);
    gl.uniform1f(at.uDew, clamp(m.fill * 5, 0, 1));
    gl.uniform2f(at.uTilt, m.tilt[0], m.tilt[1]);
    gl.uniform3fv(at.uCard, card.map(linear));
    gl.uniform1f(at.uDark, card[1] < 0.4 ? 1 : 0);

    const places = [];
    const turns = [];
    CUBES.forEach((c, i) => {
      const sway = Math.sin(m.time * (0.8 + i * 0.17) + i * 2);
      const angle = c.angle + 0.05 * Math.sin(m.time * 0.21 + i);
      const x = Math.cos(angle) * c.out;
      const z = Math.sin(angle) * c.out;
      const afloat = level - CUBE * 0.62 + c.sit + 0.012 * sway + m.tilt[0] * x + m.tilt[1] * z;
      const resting = FLOOR + CUBE * 1.12;
      places.push(x, Math.max(afloat, resting) + m.icefall * (1 + i * 0.35), z);
      const loose = afloat > resting ? 1 : 0.35;
      turns.push(...turn(c.turn[0] * loose + 0.03 * sway - m.tilt[1], c.turn[1] + 0.05 * Math.sin(m.time * 0.3 + i), c.turn[2] * loose + 0.03 * Math.cos(m.time * 0.7 + i) + m.tilt[0]));
    });
    gl.uniform3fv(at.uIceAt, places);
    gl.uniformMatrix3fv(at.uIceTurn, false, turns);
    gl.uniform1f(at.uIceSize, CUBE * m.ice);

    // the stream falls in, runs, and lets go at the top
    const above = 4.4;
    const since = m.time - m.pourFrom;
    const after = m.time - m.pourTo;
    const tail = after > 0 ? above - 14 * after * (0.4 + after * 3) : above;
    const running = since > 0 && tail > level;
    gl.uniform3f(at.uStream, tail, Math.max(level, above - 26 * since), running ? 0.075 * clamp(1 - after * 1.5, 0.45, 1) : 0);
    gl.uniform4fv(at.uDrops, Array.from({ length: 6 }, (_, i) => m.drops[i]).flatMap((d) => (d && d.wait <= 0 ? [d.x, d.y, d.z, d.r] : [0, 0, 0, 0])));
    const pose = petalPose(m);
    gl.uniform4fv(at.uPetalAt, pose.at);
    gl.uniformMatrix3fv(at.uPetalTurn, false, pose.turn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { ready, draw };
}

/** Red, green and blue (0 to 1) of the card the glass stands on. */
function cardColour(el) {
  const [r, g, b] = getComputedStyle(el.closest('.ui-card') ?? el).backgroundColor.match(/[\d.]+/g).map(Number);
  return [r / 255, g / 255, b / 255];
}

const IDLE_MS = 50; // twenty frames a second are plenty for ice that barely moves
const SETTLE_MS = 900; // how long a change of light takes to finish

/** Runs the glass on a canvas. Draws only while it is on screen, and slowly while nothing happens. */
function runGlass(canvas, fill, petal, { onReady, onFail }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion = createMotion(fill, petal);
  let painter = createPainter(canvas);
  if (!painter) {
    onFail();
    return null;
  }
  let frame = 0;
  let last = 0;
  let visible = true;
  let dirty = true;
  let relight = 0; // until when the card is still changing colour
  let card = cardColour(canvas);
  let slow = 0; // late frames in a row
  let weak = false; // no graphics card to speak of

  const loop = (now) => {
    frame = 0;
    if (!visible || document.hidden) return;
    try {
      if (!painter.ready()) {
        frame = requestAnimationFrame(loop);
        return;
      }
    } catch (error) {
      console.warn(error.message);
      onFail();
      return;
    }
    const lighting = now < relight;
    const busy = isBusy(motion) && !calm.matches;
    if (busy || lighting || dirty || now - last >= IDLE_MS) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      // a machine that cannot keep up gets fewer samples while things move, and a still picture at rest
      if (!dirty && last) slow = now - last > (busy ? 45 : 130) ? slow + 1 : 0;
      weak ||= slow > 5;
      last = now;
      if (!calm.matches) for (let i = 0; i < 3; i += 1) step(motion, dt / 3);
      if (lighting || dirty) card = cardColour(canvas);
      const still = calm.matches || weak;
      const fine = window.devicePixelRatio >= 1.5 ? 4 : 8;
      painter.draw(motion, { card, samples: weak ? (busy ? 1 : 4) : still ? 16 : fine });
      if (dirty) onReady();
      dirty = false;
      if (still && !lighting && !busy) return;
    }
    frame = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(loop);
    }
  };
  const redraw = () => {
    dirty = true;
    wake();
  };

  const size = new ResizeObserver(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
    if (!w || !h) return;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    redraw();
  });
  size.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) redraw();
  }, { rootMargin: '120px' });
  sight.observe(canvas);
  const theme = new MutationObserver(() => {
    relight = performance.now() + SETTLE_MS;
    redraw();
  });
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  const onLost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const onBack = () => {
    painter = createPainter(canvas);
    redraw();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', redraw);

  return {
    /** New water level; the petal comes when the goal is reached and goes when it is not. */
    set(next, reached, poured) {
      motion.target = next;
      if (calm.matches) Object.assign(motion, createMotion(next, reached));
      else {
        if (poured) {
          if (motion.time > motion.pourTo) {
            motion.pourFrom = motion.time;
            motion.splashed = false;
          }
          motion.pourTo = Math.max(motion.time, motion.pourFrom) + POUR;
        } else motion.pourTo = Math.min(motion.pourTo, motion.time);
        if (!reached) motion.petal = -1;
        else if (motion.petal < 0) motion.petal = 0;
      }
      redraw();
    },
    stop() {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      theme.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      document.removeEventListener('visibilitychange', wake);
      calm.removeEventListener('change', redraw);
    },
  };
}

/** A quiet drawing for browsers without WebGL. */
function PlainGlass({ fill }) {
  const y = 158 - fill * 116;
  const side = (at) => 11 + (at - 14) * 0.063; // inside of the wall at a height
  const [top, low] = [side(y), side(158)];
  return (
    <svg className="glass__plain" viewBox="0 0 120 184" aria-hidden="true">
      <path className="glass__plain-body" d="M8 14 18 172q1 8 9 8h66q8 0 9-8L112 14Z" />
      {fill > 0 && (
        <>
          <path className="glass__plain-water" d={`M${top} ${y}L${low} 158Q60 170 ${120 - low} 158L${120 - top} ${y}Z`} />
          <ellipse className="glass__plain-surface" cx="60" cy={y} rx={60 - top} ry="7" />
        </>
      )}
      <path className="glass__plain-wall" d="M8 14 18 172q1 8 9 8h66q8 0 9-8L112 14" />
      <ellipse className="glass__plain-wall" cx="60" cy="14" rx="52" ry="8" />
      <path className="glass__plain-light" d="M22 34 28 140" />
    </svg>
  );
}

/** The glass on the Water card. `fill` runs from 0 to 1. */
export default function WaterGlass({ fill, reached }) {
  const canvas = useRef(null);
  const glass = useRef(null);
  const before = useRef(fill);
  const [state, setState] = useState('loading');

  useEffect(() => {
    glass.current = runGlass(canvas.current, before.current, before.current >= 1, {
      onReady: () => setState('ready'),
      onFail: () => setState('plain'),
    });
    return () => glass.current?.stop();
  }, []);

  useEffect(() => {
    if (fill === before.current) return;
    glass.current?.set(fill, reached, fill > before.current);
    before.current = fill;
  }, [fill, reached]);

  return (
    <div className={`glass glass--${state}`} aria-hidden="true">
      {state === 'plain' ? <PlainGlass fill={fill} /> : <canvas ref={canvas} className="glass__canvas" />}
    </div>
  );
}
