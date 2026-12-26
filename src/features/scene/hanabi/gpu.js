import { DOWN_F, FINISH_F, GLITTER_F, GLITTER_V, SCREEN_V, SMOKE_F, STAR_F, STAR_V, TRAIL_F, TRAIL_V, UP_F } from './glsl.js';

const GLOW_LEVELS = 7;
const MAX_PUFFS = 12;
const PROGRAMS = {
  trail: [TRAIL_V, TRAIL_F],
  star: [STAR_V, STAR_F],
  glitter: [GLITTER_V, GLITTER_F],
  down: [SCREEN_V, DOWN_F],
  up: [SCREEN_V, UP_F],
  smoke: [SCREEN_V, SMOKE_F],
  finish: [SCREEN_V, FINISH_F],
};

/**
 * Draws one moment of a show. Between shows only the compiled programs stay in memory; the pictures it
 * works on are made when a show starts and thrown away by `rest`. Returns null without WebGL2.
 */
export function createGpu(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const float = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const unpack = float ? 1 : 5; // plain 8-bit pictures hold the light at a fifth of its strength
  const programs = {};
  for (const [name, sources] of Object.entries(PROGRAMS)) {
    const program = gl.createProgram();
    sources.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    programs[name] = { program, at: null };
  }
  const list = Object.values(programs);
  let compiled = false;

  /** False while the driver is still building; `wait` makes it finish now. */
  const ready = (wait) => {
    if (compiled) return true;
    if (gl.isContextLost()) return false;
    if (!wait && parallel && list.some((p) => !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))) return false;
    for (const p of list) {
      if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) {
        const log = gl.getAttachedShaders(p.program).map((s) => gl.getShaderInfoLog(s)).join(' ');
        throw new Error(`Fireworks: ${gl.getProgramInfoLog(p.program)} ${log}`);
      }
      p.at = {};
      for (let i = 0; i < gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS); i += 1) {
        const { name } = gl.getActiveUniform(p.program, i);
        p.at[name.replace('[0]', '')] = gl.getUniformLocation(p.program, name);
      }
    }
    compiled = true;
    return true;
  };

  let scene = null;
  let glow = [];
  let smoke = null;
  let made = '';

  const target = (w, h) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer, w, h };
  };

  const drop = () => {
    [scene, smoke, ...glow].forEach((t) => {
      if (!t) return;
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.buffer);
    });
    scene = null;
    smoke = null;
    glow = [];
    made = '';
  };

  const prepare = (w, h) => {
    if (made === `${w}x${h}`) return;
    drop();
    canvas.width = w;
    canvas.height = h;
    scene = target(w, h);
    let [gw, gh] = [w, h];
    for (let i = 0; i < GLOW_LEVELS && Math.min(gw, gh) > 6; i += 1) {
      gw = Math.max(2, gw >> 1);
      gh = Math.max(2, gh >> 1);
      glow.push(target(gw, gh));
    }
    smoke = target(Math.max(2, w >> 2), Math.max(2, h >> 2));
    made = `${w}x${h}`;
  };

  const into = (t) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.buffer : null);
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
  };
  const use = ({ program, at }) => {
    gl.useProgram(program);
    return at;
  };
  const picture = (slot, unit, t) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t.texture);
    gl.uniform1i(slot, unit);
  };
  const cover = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const common = (at, l, t, frame, px) => {
    gl.uniform2f(at.uView, frame.w, frame.h);
    gl.uniform1f(at.uPx, px);
    gl.uniform1f(at.uT, t);
    gl.uniform3f(at.uAt, l.x, l.y, l.radius);
    gl.uniformMatrix3fv(at.uTurn, false, l.turn);
    gl.uniform4i(at.uKind, l.shape, l.split, l.seed, l.count);
    gl.uniform4f(at.uMove, l.drag, l.grow, l.fall, l.soon);
    gl.uniform4f(at.uStray, l.uneven, l.jitter, l.wind, l.sag);
    gl.uniform4f(at.uLife, l.burn, l.burnUneven, l.tail, l.late);
    gl.uniform4fv(at.uSplit, l.flower);
    gl.uniform3fv(at.uFrom, l.from);
    gl.uniform3fv(at.uC0, l.colours[0]);
    gl.uniform3fv(at.uC1, l.colours[1]);
    gl.uniform3fv(at.uC2, l.colours[2]);
    gl.uniform2fv(at.uChange, l.change);
    gl.uniform3fv(at.uHot, l.sparks[0]);
    gl.uniform3fv(at.uWarm, l.sparks[1]);
    gl.uniform3fv(at.uCold, l.sparks[2]);
    gl.uniform1f(at.uGain, (l.gain * frame.gain) / unpack);
  };

  /** frame: { w, h, scale, detail, time, layers: [{ layer, t }], puffs, night, pond, gain } */
  const draw = (frame) => {
    const width = Math.max(2, Math.round(frame.w * frame.scale));
    const height = Math.max(2, Math.round(frame.h * frame.scale));
    prepare(width, height);
    const px = width / frame.w;

    // 1. the stars, as pure light
    into(scene);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    let at = use(programs.trail);
    for (const { layer: l, t } of frame.layers) {
      if (!l.trail[0]) continue;
      common(at, l, t, frame, px);
      gl.uniform4fv(at.uTrail, l.trail);
      gl.uniform1f(at.uTint, l.tint);
      gl.uniform1i(at.uSteps, l.steps);
      gl.uniform4fv(at.uGrain, l.grain);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (l.steps + 1) * 2, l.count);
    }
    at = use(programs.glitter);
    for (const { layer: l, t } of frame.layers) {
      const shed = Math.round(l.shed * frame.detail);
      if (!shed) continue;
      common(at, l, t, frame, px);
      gl.uniform4fv(at.uGlitter, l.glitter);
      gl.uniform3fv(at.uStrobe, l.strobe);
      gl.uniform1i(at.uShed, shed);
      gl.drawArraysInstanced(gl.POINTS, 0, shed, l.count);
    }
    at = use(programs.star);
    for (const { layer: l, t } of frame.layers) {
      if (!l.head[0] || t > l.burn + l.late + l.flower[0] + l.flower[1]) continue;
      common(at, l, t, frame, px);
      gl.uniform3fv(at.uHead, l.head);
      gl.drawArraysInstanced(gl.POINTS, 0, 1, l.count);
    }

    // 2. the glow around them: ever smaller pictures, added back from the widest to the sharpest
    gl.disable(gl.BLEND);
    at = use(programs.down);
    glow.forEach((t, i) => {
      const from = i ? glow[i - 1] : scene;
      into(t);
      picture(at.uImage, 0, from);
      gl.uniform2f(at.uTexel, 1 / from.w, 1 / from.h);
      gl.uniform1f(at.uCalm, i ? 0 : 0.35 * unpack);
      cover();
    });
    gl.enable(gl.BLEND);
    at = use(programs.up);
    gl.uniform1f(at.uSpread, frame.spread ?? 0.8);
    for (let i = glow.length - 1; i > 0; i -= 1) {
      into(glow[i - 1]);
      picture(at.uImage, 0, glow[i]);
      gl.uniform2f(at.uTexel, 1 / glow[i].w, 1 / glow[i].h);
      cover();
    }
    gl.disable(gl.BLEND);

    // 3. smoke in that light
    const puffs = frame.puffs.slice(-MAX_PUFFS);
    into(smoke);
    at = use(programs.smoke);
    picture(at.uGlow, 0, glow[Math.min(3, glow.length - 1)]);
    gl.uniform2f(at.uView, frame.w, frame.h);
    gl.uniform1f(at.uTime, frame.time);
    gl.uniform1i(at.uCount, puffs.length);
    if (puffs.length) {
      gl.uniform4fv(at.uPuff, puffs.flatMap((p) => [p.x, p.y, p.radius, p.thick]));
      gl.uniform4fv(at.uFlash, puffs.flatMap((p) => [...p.flash.map((v) => (v * frame.gain) / unpack), p.reach]));
    }
    cover();

    // 4. onto the page
    into(null);
    at = use(programs.finish);
    picture(at.uSharp, 0, scene);
    picture(at.uGlow, 1, glow[0]);
    picture(at.uSmoke, 2, smoke);
    picture(at.uSoft, 3, glow[Math.min(1, glow.length - 1)]);
    gl.uniform2f(at.uView, frame.w, frame.h);
    gl.uniform4fv(at.uNight, frame.night);
    gl.uniform3fv(at.uInk, frame.ink);
    const look = frame.look ?? [1.25, 0.075, 0.55];
    gl.uniform4f(at.uMix, look[0], look[1], look[2], frame.pond[1]);
    gl.uniform1f(at.uShore, frame.pond[0]);
    gl.uniform1f(at.uTime, frame.time);
    gl.uniform1f(at.uUnpack, unpack);
    cover();
  };

  /** After the last show: a transparent canvas of one pixel and no pictures in memory. */
  const rest = () => {
    drop();
    canvas.width = 1;
    canvas.height = 1;
    if (gl.isContextLost()) return;
    into(null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  const free = () => {
    drop();
    list.forEach((p) => gl.deleteProgram(p.program));
  };

  return { ready, draw, rest, free, lost: () => gl.isContextLost() };
}
