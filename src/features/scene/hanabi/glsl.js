/*
 * Shaders of the fireworks. No star is stored anywhere: a vertex shader works out from the number of the star
 * and the time where it is, where it was, and what the sparks it shed have done since. So the show keeps
 * time with the sound at any frame rate, trails are never broken, and there are no buffers to fill.
 */

const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uView;      // window in css pixels
uniform float uPx;       // canvas pixels per css pixel
uniform float uT;        // seconds since the shell opened
uniform vec3 uAt;        // centre and radius
uniform mat3 uTurn;
uniform ivec4 uKind;     // shape, stars per flower, seed, stars
uniform vec4 uMove;      // drag, seconds to reach the radius, falling speed, how soon it falls
uniform vec4 uStray;     // uneven speed, uneven angle, wind, sag of the shed sparks
uniform vec4 uLife;      // burn, uneven burn, tail, uneven start
uniform vec4 uSplit;     // when it splits, uneven, radius of the small flowers, their drag
uniform vec3 uFrom;      // comet: start, bend
uniform vec3 uC0, uC1, uC2;
uniform vec2 uChange;    // when the star changes colour
uniform vec3 uHot, uWarm, uCold; // sparks as they cool
uniform float uGain;

const int SPHERE = 0, RING = 1, COMET = 2, SPRAY = 3, FLOWERS = 4, CROSS = 5;
const float TAU = 6.2831853;

uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
vec4 rnd(uint n) {
  uint a = pcg(n), b = pcg(a), c = pcg(b), d = pcg(c);
  return vec4(a >> 8u, b >> 8u, c >> 8u, d >> 8u) / 16777216.;
}

struct Star { vec3 dir; float speed; float burn; float late; float seed; vec3 origin; };

/** Even spread over a sphere, each star a little off its place, as packed by hand. */
vec3 even(int i, int n, vec4 h, float stray) {
  float z = clamp(1. - 2. * (float(i) + .5 + (h.x - .5) * stray * 3.) / float(n), -1., 1.);
  float a = float(i) * 2.3999632 + (h.y - .5) * stray * 11. / sqrt(float(n));
  return vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z);
}

float reach(float s, float drag, float grow) { return log(1. + drag * s) / log(1. + drag * grow); }
float fallen(float s, float speed, float soon) { return speed * (s - (1. - exp(-soon * s)) / soon); }

vec3 flight(vec3 dir, float speed, float s, float radius, float drag, float grow) {
  vec3 p = dir * speed * radius * reach(s, drag, grow);
  p.y += fallen(s, uMove.z, uMove.w);
  p.x += uStray.z * s * s * .5;
  return p;
}

Star star(int i) {
  Star st;
  uint seed = uint(uKind.z) * 7919u;
  int m = uKind.y, n = uKind.w;
  st.origin = vec3(0.);
  int g = m > 0 ? i / m : i, count = m > 0 ? n / m : n;
  vec4 h = rnd(seed + uint(g) * 13u), k = rnd(seed + uint(i) * 13u + 5u);
  vec3 dir;
  if (uKind.x == RING) {
    float a = (float(g) + (h.x - .5) * uStray.y) / float(count) * TAU;
    dir = vec3(cos(a), sin(a), (h.y - .5) * .05);
  } else dir = even(g, count, h, uStray.y);
  dir = uTurn * dir;
  st.speed = 1. + (h.z - .5) * 2. * uStray.x;
  st.late = h.w * uLife.w;
  if (uKind.x == SPRAY) {
    float a = (h.x - .5) * 2.6;
    dir = normalize(vec3(sin(a), -cos(a), (h.y - .5) * 1.6));
    st.speed = .25 + .85 * h.z * h.z;
  }
  if (m > 0) {
    float open = uSplit.x + (h.w - .5) * uSplit.y;
    st.origin = flight(dir, st.speed, open, uAt.z, uMove.x, uMove.y);
    st.late = open;
    if (uKind.x == CROSS) {
      vec3 u = normalize(cross(dir, vec3(.31, .17, .93))), v = cross(dir, u);
      float a = h.x * TAU + float(i - g * m) / float(m) * TAU;
      dir = u * cos(a) + v * sin(a) + dir * .25;
      st.speed = 1.;
    } else {
      vec4 q = rnd(seed + uint(g) * 31u + 3u);
      vec3 ax = normalize(q.xyz - .5);
      float a = q.w * TAU, c = cos(a), s = sin(a);
      vec3 e = even(i - g * m, m, k, .5);
      dir = e * c + cross(ax, e) * s + ax * dot(ax, e) * (1. - c);
      st.speed = (.92 + .16 * k.z) * (.75 + .5 * q.y);
    }
  }
  st.dir = dir;
  st.seed = k.w;
  st.burn = uLife.x * (1. - uLife.y * k.x);
  return st;
}

vec3 path(Star st, float s) {
  if (uKind.x == COMET) {
    float u = clamp(s / uLife.x, 0., 1.), e = mix(u, u * (2. - u), .82);
    vec2 a = uFrom.xy, b = uAt.xy, side = vec2(b.y - a.y, a.x - b.x);
    vec2 c = mix(a, b, .55) + side * uFrom.z;
    vec2 p = mix(mix(a, c, e), mix(c, b, e), e);
    p += normalize(side) * sin(s * 27. + st.seed * 6.) * 1.1 * (1. - u);
    return vec3(p - uAt.xy, 0.);
  }
  if (uKind.y > 0) {
    vec3 p = st.origin + st.dir * st.speed * uSplit.z * reach(s, uSplit.w, .6);
    p.y += fallen(s, uMove.z * 1.4, uMove.w);
    return p;
  }
  return flight(st.dir, st.speed, s, uAt.z, uMove.x, uMove.y);
}

/** Where a spark shed at s is after hanging in the air for a while. */
vec3 shed(Star st, float s, float age) {
  vec3 p = path(st, s);
  float w = 1. - exp(-age * 1.6);
  p.x += uStray.z * age * .8 + w * 2.4 * sin(s * 3.7 + st.seed * 40.);
  p.y += uStray.w * age * (.55 + .45 * w) + w * 1.6 * sin(s * 5.3 + st.seed * 91.);
  return p;
}

vec2 onScreen(vec3 p) {
  float d = max(uAt.z, 40.) * 3.6;
  return uAt.xy + p.xy * (uKind.x == COMET ? 1. : d / (d - p.z));
}
float nearness(vec3 p) { return uKind.x == COMET ? 1. : 1. + .38 * clamp(p.z / max(uAt.z, 1.), -1., 1.); }
vec4 clip(vec2 p) { return vec4(p.x / uView.x * 2. - 1., 1. - p.y / uView.y * 2., 0., 1.); }

vec3 tint(float s, float seed) {
  vec2 c = uChange * (.93 + .14 * seed);
  return mix(mix(uC0, uC1, smoothstep(c.x - .1, c.x + .1, s)), uC2, smoothstep(c.y - .14, c.y + .14, s));
}
vec3 cooling(float x) { return x < .3 ? mix(uHot, uWarm, smoothstep(0., .3, x)) : mix(uWarm, uCold, smoothstep(.3, .9, x)); }
const vec4 GONE = vec4(9., 9., 9., 1.);
`;

/** The trail of one star: a ribbon through the sparks it left behind, bent by wind and weight. */
export const TRAIL_V = `${COMMON}
uniform vec4 uTrail;     // brightness, width at the star, width at the end, hollow heart
uniform float uTint;     // how much of the star's own colour stays in the trail
uniform int uSteps;
out vec3 vColor; out vec3 vAt; out float vSeed;
void main() {
  Star st = star(gl_InstanceID);
  float t = uT - st.late, tail = uLife.z * (.8 + .4 * st.seed);
  float head = min(t, st.burn), end = max(0., t - tail);
  vColor = vec3(0.); vAt = vec3(0.); vSeed = st.seed;
  if (t <= 0. || end >= head) { gl_Position = GONE; return; }
  float k = float(gl_VertexID >> 1) / float(uSteps);
  float s = mix(head, end, pow(k, 1.25)), age = t - s, e = min(.012, s * .5 + .002);
  vec3 p = shed(st, s, age);
  vec2 a = onScreen(shed(st, s + e, age - e)), b = onScreen(shed(st, max(0., s - e), age + e)), mid = onScreen(p);
  vec2 along = a - b;
  float len = length(along);
  along = len > 1e-4 ? along / len : vec2(0., 1.);
  float x = age / tail, side = float(gl_VertexID & 1) * 2. - 1.;
  float wide = mix(uTrail.y, uTrail.z, smoothstep(0., .5, x)) * nearness(p), least = 1.15 / uPx;
  float thin = min(1., wide / least);
  mid += vec2(-along.y, along.x) * side * max(wide, least);
  gl_Position = clip(mid);
  float glow = (exp(-3.4 * x) + 1.6 * exp(-26. * x)) * (1. - x) * smoothstep(0., .02, s);
  float slow = uKind.x == COMET ? 1. : clamp((1. + uMove.x * s) / (1. + uMove.x * uMove.y), 0., 1.);
  glow *= mix(1., pow(slow, .6), uTrail.w);
  float dying = smoothstep(st.burn, st.burn * .72, s);
  vec3 c = mix(cooling(x), tint(s, st.seed) * (1. - .5 * x), uTint);
  vColor = c * glow * dying * uTrail.x * uGain * thin * nearness(p) * (.7 + .6 * st.seed);
  vAt = vec3(s, side, x);
}`;

export const TRAIL_F = `#version 300 es
precision highp float;
in vec3 vColor; in vec3 vAt; in float vSeed;
uniform vec4 uGrain;     // grains per second, contrast, share, shimmer
uniform float uT;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
void main() {
  float g = max(0., exp(-vAt.y * vAt.y * 3.6) - .027);
  float n = noise(vec2(vAt.x * uGrain.x + vSeed * 311., vAt.y * 1.3 + vSeed * 57. + floor(uT * uGrain.w)));
  float spark = pow(n, uGrain.y) * (1. + uGrain.y);
  color = vec4(vColor * g * mix(1., spark, uGrain.z * smoothstep(0., .12, vAt.z)), 1.);
}`;

/** The burning star itself. */
export const STAR_V = `${COMMON}
uniform vec3 uHead;      // brightness, size, flicker
out vec3 vColor; out float vWhite;
void main() {
  Star st = star(gl_InstanceID);
  float t = uT - st.late;
  vColor = vec3(0.); vWhite = 0.; gl_PointSize = 1.;
  if (t <= 0. || t >= st.burn) { gl_Position = GONE; return; }
  vec3 p = path(st, t);
  gl_Position = clip(onScreen(p));
  float left = 1. - t / st.burn, young = exp(-t * 7.);
  float size = uHead.y * nearness(p) * (.8 + .4 * st.seed) * (.55 + .45 * smoothstep(0., .3, left)) * 3. * uPx;
  gl_PointSize = max(size, 3.);
  float flick = 1. - uHead.z * (.5 + .5 * sin(t * (38. + 30. * st.seed) + st.seed * 90.)) * (.5 + .5 * sin(t * 23. + st.seed * 50.));
  float fade = smoothstep(0., .3, left) * smoothstep(0., .03, t);
  vColor = mix(tint(t, st.seed), uHot, young * .8) * uHead.x * fade * flick * uGain * min(1., size * size / 9.);
  vWhite = .14 + .7 * young;
}`;

export const STAR_F = `#version 300 es
precision highp float;
in vec3 vColor; in float vWhite;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = dot(p, p);
  if (r > 1.) discard;
  float body = exp(-r * 6.) - .0025, core = exp(-r * 26.);
  float peak = max(vColor.r, max(vColor.g, vColor.b));
  color = vec4(vColor * body + mix(vColor, vec3(peak), .7) * core * vWhite, 1.);
}`;

/** Sparks that break off along the way and twinkle while they sink. */
export const GLITTER_V = `${COMMON}
uniform vec4 uGlitter;   // brightness, seconds, spread, size
uniform vec3 uStrobe;    // speed, sharpness, when they start
uniform int uShed;
out vec3 vColor;
void main() {
  vColor = vec3(0.); gl_PointSize = 1.; gl_Position = GONE;
  int i = gl_InstanceID;
  Star st = star(i);
  float t = uT - st.late;
  if (t <= 0.) return;
  vec4 h = rnd(uint(gl_VertexID) * 977u + uint(i) * 131071u + uint(uKind.z)), k = rnd(uint(gl_VertexID) * 31u + uint(i) * 7177u + 9u);
  float born = mix(uStrobe.z, 1., (float(gl_VertexID) + h.x) / float(uShed)) * st.burn;
  float life = uGlitter.y * (.35 + 1.1 * h.y * h.y + .3 * h.x), age = t - born;
  if (age <= 0. || age >= life) return;
  vec3 p = shed(st, born, age);
  vec3 off = normalize(k.xyz - .5) * (.3 + .7 * k.w) * uGlitter.z * (1. - exp(-age * 4.));
  p += off;
  p.y += 14. * age * age;
  float x = age / life;
  float beat = .5 + .5 * sin(age * uStrobe.x * (.6 + .8 * h.w) + h.z * TAU);
  float strobe = pow(beat, uStrobe.y) * (1. + uStrobe.y * .35);
  float rare = h.w > .93 ? 2.6 : 1.;
  float size = uGlitter.w * (.7 + .6 * k.x) * nearness(p) * 3. * uPx * (rare > 1. ? 1.25 : 1.);
  gl_PointSize = max(size, 2.6);
  gl_Position = clip(onScreen(p));
  vColor = mix(cooling(x * .8), tint(born, st.seed), .15) * uGlitter.x * strobe * rare * smoothstep(1., .55, x) * uGain * min(1., size * size / 6.8);
}`;

export const GLITTER_F = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  color = vec4(vColor * max(0., exp(-dot(p, p) * 5.) - .0067), 1.);
}`;

export const SCREEN_V = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  vUv = p * .5 + .5;
  gl_Position = vec4(p, 0., 1.);
}`;

/** Halves a picture; the first step also holds back single wild pixels so nothing sparkles in the glow. */
export const DOWN_F = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uTexel;
uniform float uCalm;
out vec4 color;
vec3 at(float x, float y) { return texture(uImage, vUv + uTexel * vec2(x, y)).rgb; }
float weigh(vec3 c) { return 1. / (1. + uCalm * max(c.r, max(c.g, c.b))); }
void main() {
  vec3 a = at(-1., -1.), b = at(1., -1.), c = at(-1., 1.), d = at(1., 1.), m = at(0., 0.);
  vec3 e = at(-2., 0.), f = at(2., 0.), g = at(0., -2.), h = at(0., 2.);
  vec4 w = vec4(weigh(a), weigh(b), weigh(c), weigh(d)) * .15;
  vec4 v = vec4(weigh(e), weigh(f), weigh(g), weigh(h)) * .06;
  float u = weigh(m) * .16;
  color = vec4((a * w.x + b * w.y + c * w.z + d * w.w + e * v.x + f * v.y + g * v.z + h * v.w + m * u) / (dot(w, vec4(1.)) + dot(v, vec4(1.)) + u), 1.);
}`;

/** Widens a small picture onto the next larger one. */
export const UP_F = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uTexel;
uniform float uSpread;
out vec4 color;
void main() {
  vec3 sum = texture(uImage, vUv).rgb * 4.;
  for (int i = 0; i < 4; i++) {
    vec2 s = vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.);
    sum += texture(uImage, vUv + uTexel * s).rgb;
    sum += texture(uImage, vUv + uTexel * (i < 2 ? vec2(s.y, 0.) : vec2(0., s.y))).rgb * 2.;
  }
  color = vec4(sum / 16. * uSpread, 1.);
}`;

/** Smoke hanging where shells opened, lit by whatever burns around it, and the flash of each break. */
export const SMOKE_F = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uGlow;
uniform vec2 uView;
uniform float uTime;
uniform int uCount;
uniform vec4 uPuff[12];  // place, radius, thickness
uniform vec4 uFlash[12]; // colour, reach
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0., a = .5;
  for (int i = 0; i < 5; i++) { sum += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .52; }
  return sum;
}
void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uView;
  float unit = 1. / (.42 * min(uView.x, uView.y) + 90.);
  vec2 q = p * unit * 3.1 - vec2(uTime * .16, uTime * -.03);
  vec2 warp = vec2(fbm(q + 3.1), fbm(q + 11.7)) - .5;
  float cloud = fbm(q + warp * 1.9 + uTime * .05);
  cloud = smoothstep(.3, .82, cloud);
  float thick = 0.; vec3 flash = vec3(0.);
  for (int i = 0; i < uCount; i++) {
    vec2 d = p - uPuff[i].xy; d.y *= .92;
    float r = length(d + warp * uPuff[i].z * .5) / uPuff[i].z;
    thick += uPuff[i].w * exp(-r * r * 1.7);
    float f = length(p - uPuff[i].xy) / uFlash[i].w;
    flash += uFlash[i].rgb * (1. / (1. + f * f * 9.) - .02 * f) * smoothstep(3.2, .6, f);
  }
  thick = thick / (1. + thick * .35);
  vec3 lit = texture(uGlow, vUv).rgb;
  color = vec4(max(vec3(0.), lit * thick * cloud + flash * (.12 + thick * cloud * 1.5)), 1.);
}`;

/** Puts it all together: light, glow, smoke, the pond, film response, and the night drawn over the page. */
export const FINISH_F = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSharp, uGlow, uSmoke, uSoft;
uniform vec2 uView;
uniform vec4 uNight;     // darkness in the middle and at the edge, its centre
uniform vec4 uMix;       // exposure, glow, smoke, pond
uniform float uShore;    // height of the pond in css pixels
uniform float uTime, uUnpack;
uniform vec3 uInk;       // colour of the night
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 c) {
  c = max(vec3(0.), c);
  c *= smoothstep(-.02, .16, max(c.r, max(c.g, c.b)));       // a film toe: haze stays out of the blacks
  float peak = max(c.r, max(c.g, c.b));
  vec3 kept = c / max(peak, 1e-5) * (1. - exp(-peak));
  vec3 burnt = 1. - exp(-c * 1.05);
  return mix(kept, burnt, .12 + .5 * smoothstep(1.5, 12., peak));
}
vec3 screen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  vec3 c = texture(uSharp, vUv).rgb + texture(uGlow, vUv).rgb * uMix.y + texture(uSmoke, vUv).rgb * uMix.z;
  float up = vUv.y * uView.y, depth = uShore - up;
  if (uMix.w > 0. && depth > 0.) {
    float far = depth / uShore;                              // 0 at the far shore, 1 at our feet
    float row = log(1. + far * 7.) * 9.;
    float wave = sin(row * 5.1 - uTime * 2.1 + sin(vUv.x * uView.x * .011 + uTime * .7) * 2.2) + .6 * sin(row * 11.7 + uTime * 3.3 + sin(vUv.x * uView.x * .023 - uTime) * 1.7);
    vec2 m = vec2(vUv.x + wave * (2. + 9. * far) / uView.x, (uShore + depth * 4.2 + wave * 5. * far) / uView.y);
    vec3 r = texture(uSoft, m).rgb * .3 + texture(uGlow, m).rgb * uMix.y * .9;
    c += r * uMix.w * (.72 + .28 * wave) * smoothstep(0., .1, far) * (1. - .55 * far) * step(m.y, 1.);
  }
  c = screen(film(c * uMix.x * uUnpack));
  vec2 d = (vec2(vUv.x, 1. - vUv.y) * uView - uNight.zw) / (.62 * length(uView));
  float dark = mix(uNight.x, uNight.y, smoothstep(0., 1., length(d)));
  float light = max(c.r, max(c.g, c.b));
  float cover = max(dark, min(1., light));
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 61.) + hash(gl_FragCoord.xy * 1.7 + 9.) - 1.) / 255. * smoothstep(0., .05, dark);
  color = vec4(uInk * dark + c * (1. - uInk) + grain, cover);
}`;
