// KUDOG, the virtual coach. On film wherever he moves (kudogFilm, clips of the reference film); the vector drawing
// (public/kudog-art.js, animated part by part) stays for the illustrated scenes and as a fallback. Motion follows the 12 animation principles at 50% intensity:
// each beat is a pure function of time (anticipation, fast action, squash on landing, follow-through), nothing linear.
// The still pictures (kudog-face*.webp, kudog-sit.webp) are renders of the same drawing, for small places.
import { h, modal } from './ui.js';
import { puppySVG } from './kudog-art.js';

const FACE = '/kudog-face.webp';

// ---- timing helpers
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const bump = (t, a, b) => (t < a || t > b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)));
const damp = (u, amp, period, decay) => (u < 0 ? 0 : amp * Math.exp(-u / decay) * Math.cos(2 * Math.PI * u / period));
const spring = (u, period = 420, decay = 70) => (u <= 0 ? 0 : 1 - Math.exp(-u / decay) * Math.cos(2 * Math.PI * u / period)); // ~5% overshoot

// A hop: anticipation dip, arc up with a little roll, accelerate into landing, squash and rock to rest.
function hop(u, height, dur = 300) {
  const o = { y: 0, rot: 0, sx: 1, sy: 1 };
  if (u < 0) return o;
  if (u < 140) { const k = easeOut(u / 140); o.y = 1.6 * k; o.sy = 1 - 0.04 * k; o.sx = 1 + 0.02 * k; return o; } // dip
  const a = u - 140;
  if (a < dur) {
    const k = a / dur; o.y = 1.6 * (1 - easeOut(k * 3)) - height * Math.sin(Math.PI * k);
    o.rot = 2.6 * Math.sin(Math.PI * k) * (k < 0.5 ? 1 : -0.6); o.sy = 1 + 0.04 * bump(a, 0, dur * 0.45); o.sx = 1 - 0.02 * bump(a, 0, dur * 0.45);
    return o;
  }
  const l = a - dur; // landed
  o.sy = 1 - damp(l, 0.05, 140, 55); o.sx = 1 + damp(l, 0.025, 140, 55); o.rot = damp(l, -1.6, 160, 90);
  return o;
}

// ---- moods: each returns contributions for time u (ms) since the mood started
const MOODS = {
  idle: () => ({}),
  listening: (u) => ({ head: 7 * spring(u), earL: -10 * spring(u - 60), earR: -6 * spring(u - 110), hold: true }),
  thinking: (u) => {
    const w = easeOut(u / 380);
    return { head: w * (-1 + 5 * Math.sin(2 * Math.PI * u / 1700)), earL: w * (-6 + 4 * Math.sin(2 * Math.PI * u / 850 + 1)), earR: w * 4, lid: 0.3 * w, tongue: 1 - 0.05 * w, hold: true };
  },
  happy: (u) => {
    const p = hop(u, 5); const land = u - 440;
    return { ...p, earL: damp(land, 14, 240, 130) - 4 * bump(u, 140, 440), earR: damp(land - 60, 10, 260, 130), tongue: 1 + 0.07 * Math.abs(Math.sin(2 * Math.PI * u / 450)) * Math.exp(-u / 1200), done: u > 1500 };
  },
  excited: (u) => {
    const a = hop(u, 7), b = hop(u - 620, 5, 260); const p = u < 620 ? a : b;
    return { ...p, earL: damp(u - 440, 16, 230, 160) + damp(u - 1020, 12, 230, 130), earR: damp(u - 500, 12, 250, 160) + damp(u - 1080, 9, 250, 130), head: 3 * bump(u, 900, 1600), tongue: 1 + 0.08 * Math.abs(Math.sin(2 * Math.PI * u / 380)) * Math.exp(-u / 1800), done: u > 2300 };
  },
  concerned: (u) => {
    const w = easeOut(u / 450) * (u > 2600 ? 1 - easeOut((u - 2600) / 500) : 1);
    return { headY: 2 * w, head: -4 * w, earL: 16 * w + damp(u - 450, 2, 300, 120), earR: 12 * w, lid: 0.35 * w, tongue: 1 - 0.1 * w, done: u > 3100 };
  },
  tilt: (u) => {
    const w = u < 1500 ? spring(u, 460, 75) : 1 - easeOut((u - 1500) / 350);
    return { head: 12 * w, earL: -14 * w, earR: 6 * w, done: u > 1850 };
  },
  pet: (u) => {
    const e = Math.exp(-u / 700);
    return { rot: 3 * e * Math.sin(2 * Math.PI * u / 220), head: -3 * e * Math.sin(2 * Math.PI * u / 220 + 0.8), earL: 10 * easeOut(u / 200) * (1 - easeOut((u - 1100) / 400)), earR: 8 * easeOut(u / 240) * (1 - easeOut((u - 1150) / 400)), lid: 0.55 * bump(u, 0, 1500) ** 0.4, tongue: 1 + 0.07 * Math.abs(Math.sin(2 * Math.PI * u / 420)) * e, done: u > 1600 };
  },
  sleepy: (u) => {
    const w = easeOut(u / 1200); const nod = (u % 4200) / 4200;
    return { lid: w * (0.72 + 0.08 * Math.sin(2 * Math.PI * u / 3000)), head: w * (-3 - 2 * bump(nod, 0.55, 0.8)) + w * damp((nod - 0.8) * 4200, 1.2, 200, 80), headY: w * 1.2, earL: 8 * w, earR: 6 * w, breath: 1.6, hold: true };
  },
  wake: (u) => ({ ...hop(u, 2.5, 220), earL: damp(u - 150, -12, 220, 120), earR: damp(u - 200, -8, 240, 120), done: u > 900 }),
  bark: (u) => {
    const b = bump(u, 120, 420) + bump(u, 620, 900);
    return { mouth: b > 0.15 ? 'bark' : 'happy', headY: -2.5 * b, head: -3 * b, earL: -10 * b, earR: -8 * b, y: -1.2 * b, done: u > 1200 };
  },
  proud: (u) => ({ mouth: 'proud', lid: 0.42 * easeOut(u / 400), head: -4 * easeOut(u / 500), headY: -1.5, wag: 2, hold: true }),
  held: () => ({ hold: true }),
};
MOODS.cheer = MOODS.excited;
// The mouth and eyelids that go with each mood, and how fast the tail wags (1 = calm).
const LOOK = {
  idle: { mouth: 'happy', wag: 1 }, listening: { mouth: 'smile', wag: 1.3 }, thinking: { mouth: 'think', wag: 0.4 },
  happy: { mouth: 'happy', wag: 2.4 }, excited: { mouth: 'happy', wag: 3 }, cheer: { mouth: 'happy', wag: 3 },
  concerned: { mouth: 'worry', wag: 0.5, brows: 1 }, tilt: { mouth: 'happy', wag: 1.6 }, pet: { mouth: 'happy', wag: 3 },
  sleepy: { mouth: 'smile', wag: 0.2 }, wake: { mouth: 'smile', wag: 1 }, bark: { mouth: 'happy', wag: 2.4 }, proud: { mouth: 'proud', wag: 2 }, held: { mouth: 'smile', wag: 0.8 },
};
let nextId = 0;

export function kudog2D({ size = 96, label = 'Pet KUDOG', onPet } = {}) {
  const el = h('button', { type: 'button', class: 'kd kd-art', style: `width:${size}px;height:${Math.round(size * 1.15)}px`, 'aria-label': label, title: label, on: { click: () => { mood('pet'); onPet?.(); } } });
  el.innerHTML = puppySVG({ uid: `kp${++nextId}` });
  const $ = (c) => el.querySelector(c);
  const P = { all: $('.kp-all'), head: $('.kp-head'), earL: $('.kp-earL'), earR: $('.kp-earR'), tail: $('.kp-tail'), lidL: $('.kp-lidL'), lidR: $('.kp-lidR'), tag: $('.kp-tag'), pupils: [...el.querySelectorAll('.kp-pupils')], browL: $('.kp-browL'), browR: $('.kp-browR') };
  const mouths = Object.fromEntries([...el.querySelectorAll('.kp-m')].map((m) => [m.classList[1].slice(5), m]));
  P.all.style.transformBox = 'view-box'; P.all.style.transformOrigin = '200px 440px';
  for (const b of [P.browL, P.browR]) { b.style.transformBox = 'view-box'; }
  P.browL.style.transformOrigin = '146px 98px'; P.browR.style.transformOrigin = '254px 98px';

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 'idle', since = 0, prev = null, raf = 0, last = {}, shown = '', nextBlink = 2500, look = { x: 0, y: 0, until: 0 };
  function pose(t) {
    const u = t - since; const m = MOODS[cur](u);
    if (m.done) { cur = 'idle'; since = t; prev = last; return pose(t); }
    const br = Math.sin(2 * Math.PI * t / (3400 * (m.breath || 1)));
    const p = {
      y: m.y || 0, rot: m.rot || 0, sx: (m.sx || 1) * (1 - 0.006 * br), sy: (m.sy || 1) * (1 + 0.012 * br),
      head: (m.head || 0) + 1.2 * Math.sin(2 * Math.PI * t / 5300), headY: (m.headY || 0) + 0.6 * br,
      earL: m.earL || 0, earR: m.earR || 0, lid: m.lid || 0,
    };
    if (prev) { const k = easeOut((t - since) / 260); if (k >= 1) prev = null; else for (const key of Object.keys(p)) if (key in prev) p[key] = prev[key] + (p[key] - prev[key]) * k; }
    p.mouth = m.mouth || LOOK[cur]?.mouth || 'happy'; p.wag = m.wag || LOOK[cur]?.wag || 1; p.worry = LOOK[cur]?.brows || 0;
    return p;
  }
  function apply(p, t) {
    P.all.style.transform = `translateY(${p.y * 4}px) rotate(${p.rot}deg) scale(${p.sx},${p.sy})`;
    P.head.style.transform = `translateY(${p.headY * 3}px) rotate(${-5 + p.head}deg)`;
    // Floppy ears: they trail the head a little (follow-through) and lift on the moods.
    const lag = 1.6 * Math.sin(2 * Math.PI * (t - 180) / 5300);
    P.earL.style.transform = `rotate(${-p.earL * 0.8 + lag}deg)`; P.earR.style.transform = `rotate(${p.earR * 0.8 + lag}deg)`;
    P.tail.style.transform = `rotate(${(6 + 5 * p.wag) * Math.sin(2 * Math.PI * t / (900 / Math.max(0.4, p.wag)))}deg)`;
    P.tag.style.transform = `rotate(${-p.head * 0.8 + 2 * Math.sin(2 * Math.PI * t / 2400)}deg)`;
    // Blink every few seconds, never while the lids are already lowered.
    let lid = p.lid; const b = t - nextBlink;
    if (b > 0 && b < 170) lid = Math.max(lid, Math.sin(Math.PI * b / 170)); else if (b >= 170) nextBlink = t + 2600 + Math.random() * 3200;
    P.lidL.style.transform = P.lidR.style.transform = `scaleY(${Math.min(1, lid)})`;
    if (t > look.until) look = { x: Math.random() < 0.6 ? 0 : (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 2, until: t + 1500 + Math.random() * 2500 };
    for (const e of P.pupils) e.style.transform = `translate(${look.x}px,${look.y}px)`;
    P.browL.style.transform = `rotate(${-10 * p.worry}deg) translateY(${-2 * p.worry}px)`; P.browR.style.transform = `rotate(${10 * p.worry}deg) translateY(${-2 * p.worry}px)`;
    if (p.mouth !== shown) { for (const [k, g] of Object.entries(mouths)) g.style.display = k === p.mouth ? '' : 'none'; shown = p.mouth; }
  }
  const frame = (t) => { last = pose(t); apply(last, t); raf = requestAnimationFrame(frame); };
  function mood(name) {
    if (!MOODS[name]) return;
    if (name === cur && MOODS[name](0).hold) return;
    const t = performance.now();
    if (cur === 'sleepy' && name !== 'sleepy' && name !== 'wake') { prev = last; cur = 'wake'; since = t; return; }
    prev = last; cur = name; since = t;
    if (still) apply(pose(t), t);
  }
  apply(pose(0), 0);
  return {
    el, mood, state: () => cur, ready: Promise.resolve(),
    start() { if (still || raf) return; since = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    dispose() { cancelAnimationFrame(raf); raf = 0; },
  };
}

// ---- KUDOG on film: his real animations, cut from the reference film, without any background: only the dog.
// Each clip (public/kudog/film/*.mp4) carries its colour in the top half and its transparency, in grey, in the bottom
// half; a small WebGL drawing puts the two back together on a transparent canvas (a 2D fallback does the same more
// slowly). Two layers crossfade from one clip to the next, so a change of mood never jumps. When the chat panel first
// opens he greets you (he talks), then rests.
// Moods pick a clip: a happy answer is a wink, a celebration a delighted "oh!", a pet a wink, a bark a surprised "oh!";
// thinking, listening or waiting is sitting calmly, sleepy is lying down. With reduced motion, or without video, he is a still picture.
const FILM = '/kudog/film/';
// Every clip starts and ends on the same pose (sitting, facing you): a move only gives way to the next one at its end,
// so two different poses are never blended. 'sit' is the calm loop and can be left at any moment.
// Only the clips made of one continuous render of KUDOG are played (6 Dec 2026): talk (he talks: a greeting, a bubble,
// a fact), wink (a happy wink: a pet, a good answer) and surprise (a delighted "oh!": his Woof, a celebration); rest is
// lying down (sign-out page only). The hello, wave, think and celebrate films switched to another render of him
// mid-clip (his markings changed and his head snapped round) and the spin looked unreal, so they are no longer played.
// Their files stay in the folder. While he waits for an answer he sits calmly, breathing.
const CLIPS = { sit: { loop: true }, talk: {}, wink: {}, surprise: {}, rest: { loop: true } };
const MOOD_CLIP = { idle: 'sit', listening: 'sit', held: 'sit', concerned: 'sit', sleepy: 'sit', thinking: 'sit', talking: 'talk', happy: 'wink', proud: 'wink', excited: 'surprise', cheer: 'surprise', wake: 'wink', tilt: 'wink', pet: 'wink', hello: 'talk', bark: 'surprise' };
// Moods that keep going while they last (none since 6 Dec 2026: while he waits for an answer he sits calmly).
const REPEAT = new Set();

// One layer: a hidden video and the canvas it is drawn on, colour and transparency put back together.
function alphaLayer() {
  const v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disablePictureInPicture = true;
  const c = document.createElement('canvas'); c.className = 'kf-v'; c.setAttribute('aria-hidden', 'true');
  const gl = c.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
  let draw;
  if (gl) {
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 uv;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(uv.x,uv.y*.5)).rgb;float a=texture2D(t,vec2(uv.x,.5+uv.y*.5)).r;a=smoothstep(.04,.96,a);gl_FragColor=vec4(c*a,a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    draw = () => {
      const w = v.videoWidth, h2 = v.videoHeight / 2; if (!w) return;
      if (c.width !== w || c.height !== h2) { c.width = w; c.height = h2; gl.viewport(0, 0, w, h2); }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  } else {
    const x = c.getContext('2d', { willReadFrequently: true }), tmp = document.createElement('canvas'), tx = tmp.getContext('2d', { willReadFrequently: true });
    draw = () => {
      const w = v.videoWidth, h2 = v.videoHeight / 2; if (!w) return;
      if (c.width !== w) { c.width = tmp.width = w; c.height = tmp.height = h2; }
      tx.drawImage(v, 0, 0, w, h2, 0, 0, w, h2); const col = tx.getImageData(0, 0, w, h2);
      tx.drawImage(v, 0, h2, w, h2, 0, 0, w, h2); const al = tx.getImageData(0, 0, w, h2).data;
      for (let i = 3; i < col.data.length; i += 4) col.data[i] = al[i - 3];
      x.putImageData(col, 0, 0);
    };
  }
  let raf = 0;
  const loop = () => { draw(); raf = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop); };
  return {
    v, c,
    run() { if (!raf) loop(); },
    halt() { if (raf) { if (v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(raf); else cancelAnimationFrame(raf); } raf = 0; },
  };
}

// Pace: one scene at a time. He plays at 85% speed and, after each move, sits still (breathing) for at least REST_MS
// before the next one starts. A move asked for meanwhile waits its turn, and only the latest one is kept, so he never
// chains several emotions in a row. While the trainee types he leans in to listen (listen()). Every clip starts and ends on the very same image
// (sitting, facing you), so the switch is a straight cut: nothing is ever blended on screen.
const SPEED = 0.85, REST_MS = 4200;
// onTap: replaces petting. A click calls it and KUDOG doesn't move (he keeps breathing).
export function kudogFilm({ label = 'Pet KUDOG', onPet, onTap, cls = '', first = null, greet = false } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || typeof HTMLVideoElement === 'undefined';
  const layers = still ? [] : [alphaLayer(), alphaLayer()];
  const poster = h('img', { class: 'kf-poster', src: `${FILM}${first === 'rest' ? 'rest' : 'sit'}.webp`, alt: '' });
  const el = h('button', { type: 'button', class: `kd kd-film ${cls}`, 'aria-label': label, title: label, on: { click: () => { if (onTap) { onTap(); return; } mood('pet'); onPet?.(); } } }, h('span', { class: 'kf-body' }, poster, ...layers.map((l) => l.c)));
  let front = 0, clip = null, cur = 'idle', running = false, token = 0, busy = false, want = null, restUntil = 0, restTimer = 0, waiters = [];
  const free = () => !busy && !want && performance.now() >= restUntil;
  let soonQ = null; // a move to play the moment the current one ends, with no rest (soon())
  const flush = () => { if (!free()) return; const w = waiters; waiters = []; w.forEach((f) => f()); };
  const show = (name) => {
    if (still) return;
    const t = ++token, L = layers[1 - front], v = L.v, c = CLIPS[name];
    clip = name; busy = !c.loop;
    v.loop = !!c.loop; v.onended = null; v.playbackRate = SPEED; v.defaultPlaybackRate = SPEED;
    const src = `${FILM}${name}.mp4?v=3`;          // v=3: full clips, background pieces cleared from the mask (4 Dec 2026)
    if (!v.src.endsWith(src)) v.src = src; else v.currentTime = 0;
    const swap = () => {
      if (t !== token) return;
      L.c.classList.add('on'); layers[front].c.classList.remove('on'); poster.classList.add('off');
      layers[front].v.pause(); layers[front].halt(); front = 1 - front;
    };
    v.play().then(() => {
      if (t !== token) return;
      v.playbackRate = SPEED; L.run();
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => requestAnimationFrame(swap)); else setTimeout(swap, 60);
    }).catch(() => { busy = false; });
    v.onended = () => {
      if (t !== token) return;
      busy = false;
      if (soonQ) { const [m, r] = soonQ; soonQ = null; restUntil = 0; play(m); r(); return; }
      restUntil = performance.now() + REST_MS;
      show('sit');                                   // back to sitting calmly, from the same image
      clearTimeout(restTimer); restTimer = setTimeout(() => { if (want) { const m = want; want = null; play(m); } else flush(); }, REST_MS + 30);
    };
  };
  const play = (m) => {
    const name = MOOD_CLIP[m];
    if (CLIPS[name].loop) { if (clip !== name) show(name); flush(); return; }
    show(name);
    if (REPEAT.has(m)) want = m;                     // keep thinking until the answer comes
  };
  function mood(m) {
    if (!MOOD_CLIP[m]) return;
    cur = m;
    if (still || !running) return;
    const name = MOOD_CLIP[m];
    if (CLIPS[name].loop) { if (want && REPEAT.has(want)) want = null; if (!busy && performance.now() >= restUntil) play(m); return; }
    if (!free()) { want = m; return; }              // he finishes his move and rests first
    play(m);
  }
  return {
    el, mood, ready: Promise.resolve(), state: () => cur,
    /** Leans in towards the text box while the trainee types (a slow, small lean), and back when they stop. */
    listen(on) { el.classList.toggle('is-listening', !!on); },
    /** Resolves when he is completely at rest (no move playing, none waiting, the pause after the last one over). */
    whenFree: () => (still || !running || free() ? Promise.resolve() : new Promise((r) => waiters.push(r))),
    /** Plays a mood the moment the current move ends, skipping the rest (his answer to a pet). Resolves as it starts. */
    soon: (m) => new Promise((r) => { if (still || !running || !MOOD_CLIP[m]) { r(); return; } if (!busy) { play(m); r(); } else soonQ = [m, r]; }),
    start() {
      if (running) return; running = true; if (still) return;
      if (first) show(first); else if (greet) { greet = false; show('talk'); } else show('sit');
    },
    stop() { running = false; token++; busy = false; want = null; restUntil = 0; clearTimeout(restTimer); flush(); for (const l of layers) { l.v.pause(); l.halt(); } },
    dispose() { this.stop(); for (const l of layers) { l.v.removeAttribute('src'); l.v.load(); } },
  };
}

// ---- KUDOG everywhere he talks to the trainee (tour, cards, recaps, brags): KUDOG on film, in a rounded window.
export function kudogPuppet({ size = 96, label = 'Pet KUDOG', onPet, scale = 1.6 } = {}) {
  const dog = kudogFilm({ label, onPet });
  const box = h('div', { class: 'kd-live', style: `width:${Math.round(size * scale)}px;height:${Math.round(size * scale)}px` }, dog.el);
  return { el: box, mood: dog.mood, state: dog.state, start: dog.start, stop: dog.stop };
}

/** The round face used on the coach button. */
export const kudogFace = () => h('i', { class: 'kd-face', 'aria-hidden': 'true', style: `background-image:url(${FACE})` });

/** A pop-up told by KUDOG: he sits beside a speech bubble and reacts with a mood. Keyboard-safe (built on modal()).
 *  body: extra content under the bubble. actions(close): buttons. Returns close(). */
export function kudogSays({ title, say, mood = 'happy', body = null, actions = null, wide = false, onClose } = {}) {
  const dog = kudogPuppet({ size: 96 });
  // KUDOG speaks in his own hand (the Academy rule: handwriting means KUDOG is talking), so no name label is shown;
  // screen readers still hear who says it.
  const bubble = h('div', { class: 'kd-bubble kd-hand' }, h('span', { class: 'sr' }, 'KUDOG says: '), ...(Array.isArray(say) ? say : [say]).map((p) => (typeof p === 'string' ? h('p', null, p) : p)));
  const close = modal(title, h('div', null, h('div', { class: 'kd-says' }, dog.el, bubble), body), { actions, cls: `kd-modal ${wide ? 'wide' : ''}`, onClose: () => { dog.stop(); onClose?.(); } });
  dog.start(); setTimeout(() => dog.mood(mood), 250);
  return Object.assign(close, { dog });
}

// ---- KUDOG's quips: short jokes and true facts about dogs and multilingual meetings, in speech bubbles beside him.
// The first one is a party trick: he offers to say Woof in five languages, barks, and the translations pop up one by
// one around him. Decorative (hidden from screen readers, who already get his real answers in the chat).
const QUIPS = [
  { say: 'Want me to say Woof in 5 languages?', woof: true },
  { say: 'I speak fluent Woof. The interpreters handle every other language.' },
  { say: 'Mic on, mic off… paws off the mute button!' },
  { say: 'I never drop a relay. I fetch it.' },
  { say: 'My favorite language channel? The one with the treats.' },
  { say: 'Headset on, tail on: ready for my next meeting.' },
  { say: 'Interpreters work in pairs. So do my ears.' },
  { say: 'Zero language barriers. Plenty of belly rubs.' },
  { say: 'Sit. Stay. Select your language.' },
];
// True facts about dogs, interpreters and multilingual meetings, mixed in with the jokes. Each one was checked against
// a reliable source (November 2026); add new ones only once checked, and keep them short enough for a bubble.
const FACTS = [
  'Did you know? Simultaneous interpretation was first used at the International Labour Conference in Geneva, in 1927.',
  'Did you know? The Nuremberg trials ran in English, French, Russian and German, with headphones at every seat.',
  'Did you know? The European Parliament works in 24 languages. That makes 552 language combinations!',
  'Did you know? The average dog understands about 165 words. I\'m still working on "glossary".',
  'Did you know? Chaser, a border collie, learned the names of more than 1,000 toys. Goals.',
  'Did you know? More than 300 sign languages are used around the world.',
  'Did you know? The UN has six official languages: Arabic, Chinese, English, French, Russian and Spanish.',
  'Did you know? The longest speech at the UN General Assembly lasted 269 minutes, in 1960. Paws up for those interpreters!',
  'Did you know? International Translation Day is on 30 September.',
  'Did you know? The Basenji is the dog that doesn\'t bark. It yodels!',
  'Did you know? Conference interpreters usually work in pairs and take turns, so every voice stays fresh.',
  'Did you know? About 7,000 languages are spoken in the world today. I bark in all of them.',
];
const WOOF = [['Japanese', 'ワンワン (wan wan)'], ['French', 'Wouf wouf'], ['German', 'Wau wau'], ['Spanish', 'Guau guau'], ['Italian', 'Bau bau']];

/** Speech bubbles on top of `host` (KUDOG's stage). `bark()` makes him bark. Returns { next, clear, busy }. */
export function kudogQuips(host, { bark, act, free = () => Promise.resolve(), soon = null, onSay = null } = {}) {
  // onSay(text): his words go to a bubble the page already has (Home's welcome); null when he is done.
  const layer = h('div', { class: 'kq-layer', 'aria-hidden': 'true' });
  host.append(layer);
  // The Woof trick first, then jokes and facts taking turns, in a new order each visit.
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  const jokes = shuffle(QUIPS.slice(1)), facts = shuffle(FACTS.map((say) => ({ say, fact: true })));
  const seq = [QUIPS[0]];
  for (let k = 0; k < Math.max(jokes.length, facts.length); k++) { if (facts[k]) seq.push(facts[k]); if (jokes[k]) seq.push(jokes[k]); }
  let i = 0, timers = [], showing = false, trick = 0;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const clear = () => { const was = showing; trick++; timers.forEach(clearTimeout); timers = []; layer.replaceChildren(); showing = false; if (was) onSay?.(null); };
  const bubble = (text) => { if (onSay) { layer.replaceChildren(); onSay(text); return null; } const b = h('div', { class: 'kq kq-main' }, text); layer.replaceChildren(b); return b; };
  // next({ now: true }) answers a pet: the first bubble shows at once, with his wink (else it waits for his move to end).
  async function next({ now = false } = {}) {
    if (showing) return;
    showing = true;
    if (!now) await free(); // the bubble starts with his move, never in the middle of another one
    if (!showing) return;
    const q = seq[i]; i = (i + 1) % seq.length;
    bubble(q.say); if (!now) act?.(q.woof || q.fact ? 'talking' : 'happy'); // after a pet, his wink is the move
    // Long enough to read: about 4 seconds, plus a little per character for the facts.
    if (!q.woof) { later(Math.max(5200, 3500 + q.say.length * 55), clear); return; }
    // The Woof trick, as two scenes: he asks (talking), rests; then barks "Woof!" (surprise) while the five languages
    // pop up one by one around him. The closing line comes while he simply sits and breathes: no third emotion.
    const run = ++trick;
    await new Promise((r) => later(1200, r)); if (run !== trick) return;
    // The bark waits for his move so it stays in sync: after a pet, right as his wink ends; else after his rest.
    if (now && soon) await soon('bark'); else { await free(); if (run === trick) bark?.(); }
    if (run !== trick) return;
    bubble('Woof!');
    WOOF.forEach(([lang, w], k) => later(900 + k * 750, () => layer.append(h('div', { class: `kq kq-lang kq-l${k}` }, h('b', null, lang), w))));
    await new Promise((r) => later(900 + WOOF.length * 750 + 1400, r)); if (run !== trick) return;
    if (onSay) onSay('Live interpretation, dog edition.'); else layer.querySelector('.kq-main')?.replaceChildren('Live interpretation, dog edition.');
    later(5600, clear);
  }
  return { next, clear, busy: () => showing };
}

// ---- KUDOG cheers the trainee on, wherever they are. cheer(kind) picks a line and a mood; coach.js shows them:
// in the panel when it is open, otherwise as a handwritten bubble by the Ask KUDOG button while he hops.
const CHEERS = {
  step: { mood: 'happy', say: ['Paw-some, one more step done!', 'Good human! On to the next one.', 'Woof! Look at you go.', 'That is the spirit!', 'Tail wagging at full speed!'] },
  pass: { mood: 'excited', say: ['You passed! I knew you could.', 'Nailed it! Who is a good trainee?', 'Woof woof! That is a pass!', 'Top dog move!'] },
  below: { mood: 'concerned', say: ['So close! Let us sniff out what you missed.', 'Not this time, and that is fine. Retry when you are ready.', 'I believe in you. Review, then try again.'] },
  card: { mood: 'excited', say: ['A new card for your collection!', 'Shiny! A new card!'] },
};
export function cheer(kind, extra = null) {
  const c = CHEERS[kind]; if (!c) return;
  const say = extra || c.say[Math.floor(Math.random() * c.say.length)];
  window.dispatchEvent(new CustomEvent('kudog', { detail: { mood: c.mood, say } }));
}

/** KUDOG asks before something that cannot be undone: a warm pop-up with his face, the question in plain words,
 *  a line in his hand, and two buttons. Resolves true (yes) or false (stay). Escape or a click outside: stay. */
export function kudogConfirm({ title, text, say = null, yes = 'Yes', no = 'Stay', mood = 'concerned' } = {}) {
  return new Promise((resolve) => {
    const dog = kudogFilm({ label: 'KUDOG', cls: 'kc-dog' });
    let done = false;
    const end = (v) => { if (done) return; done = true; document.removeEventListener('keydown', onKey, true); ov.classList.remove('is-in'); setTimeout(() => { ov.remove(); dog.dispose?.(); }, 220); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); end(false); } };
    const stay = h('button', { type: 'button', class: 'btn primary', on: { click: () => end(false) } }, no);
    const ov = h('div', { class: 'kc-ov', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': title, on: { mousedown: (e) => { if (e.target === ov) end(false); } } },
      h('div', { class: 'kc-box' }, h('div', { class: 'kc-dogw' }, dog.el),
        h('div', { class: 'kc-t' }, h('h2', null, title), h('p', null, text), say ? h('p', { class: 'kc-say' }, say) : null,
          h('div', { class: 'kc-acts' }, stay, h('button', { type: 'button', class: 'btn', on: { click: () => end(true) } }, yes)))));
    document.body.append(ov); document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => { ov.classList.add('is-in'); dog.start(); setTimeout(() => dog.mood(mood), 300); stay.focus(); });
  });
}
