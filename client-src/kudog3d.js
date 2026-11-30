/* global document, window, ResizeObserver, requestAnimationFrame, cancelAnimationFrame */
// KUDOG in 3D: a real, rigged dog model (Quaternius "Ultimate Animated Animals", CC0, public/kudog/LICENSE-model.txt)
// recoloured as KUDOG (tan and cream coat, soft floppy ears), wearing his lime headset with a microphone and a thin navy
// cord with a silver bone-shaped tag engraved KUDOG, attached to his head and neck bones so they follow every move.
// Bundled with esbuild into public/kudog3d.bundle.js (npm run build:kudog); the model is public/kudog/kudog.glb.
//
// Face: a cartoon face in the spirit of animated films (big glossy eyes that follow the pointer, eyelids, eyebrows, a
// smiling mouth that opens and pants with the tongue out, blush), with expressions blended per mood and per routine.
//
// Motion: the model's own animation clips (idle, look around, sniff, eat, walk, gallop, jump, shake) are blended with
// cross-fades, and poses the clips do not have are layered on the skeleton: sit, lie down and scratch (found by a search
// over the leg angles so the paws rest on the ground), plus tail wags, ear expressions, blinks, barks and the head
// following the pointer. A behaviour engine plays dog routines when he is left alone and answers the app's moods.
import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, SphereGeometry, CapsuleGeometry, TorusGeometry, CylinderGeometry,
  CircleGeometry, TubeGeometry, CatmullRomCurve3, MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, AmbientLight, AnimationMixer, LoopOnce, LoopRepeat,
  CanvasTexture, SRGBColorSpace, Color, Matrix4, DoubleSide, BufferGeometry, Float32BufferAttribute, BoxGeometry, PlaneGeometry, Raycaster, Vector2, Vector3, Quaternion, Sprite, SpriteMaterial, ACESFilmicToneMapping,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MODEL_URL = '/kudog/kudog.glb';
// His new coat (November 2026): a white puppy with patches, in the spirit of classic animated films. The base coat is
// white; the brown and dark patches (one dark ear, one brown ear, a brown patch round one eye, a few spots, a brown tail
// tip) are painted on the model as vertex colours in paintCoat().
const COAT = { Main: 0xf8f4ee, Main_Light: 0xffffff, Black: 0x3b3436, Eyes_White: 0xffffff, Eyes_Black: 0x140d09, Eyes_Pupil: 0x4a2a12 };
const PATCH = { brown: 0xc8813f, dark: 0x3a302c, white: 0xf8f4ee };
const NAVY = 0x163a5c, LIME = 0xa8d82c, LIME_DARK = 0x6f9e14, CUSHION = 0x34401a;

// ---- one load and clean-up of the model, shared by every KUDOG on the page
let modelP = null;
function loadModel() {
  return modelP || (modelP = new GLTFLoader().loadAsync(MODEL_URL).then((g) => {
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      // Soft, rounded shading instead of flat facets: weld the vertices and recompute smooth normals.
      const geo = o.geometry; geo.deleteAttribute('normal');
      const welded = mergeVertices(geo, 1e-3); welded.computeVertexNormals(); o.geometry = welded;
    });
    return g;
  }));
}

function canvasTex(w, hgt, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = hgt; draw(cv.getContext('2d')); const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; return t; }
// The engraving on the silver bone tag: KUDOG in dark navy, bold, with a light edge underneath.
const boneTexture = () => canvasTex(512, 160, (x) => {
  x.font = '900 112px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(255,255,255,.9)'; x.fillText('KUDOG', 256, 88);
  x.fillStyle = '#16263a'; x.fillText('KUDOG', 256, 82);
});
const wordTexture = (word) => canvasTex(256, 128, (x) => {
  x.fillStyle = '#ffffff'; x.strokeStyle = '#1B5C84'; x.lineWidth = 6; x.beginPath(); x.roundRect(8, 8, 240, 96, 40); x.fill(); x.stroke();
  x.fillStyle = '#1B5C84'; x.font = 'bold 60px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 128, 58);
});
const zTexture = () => canvasTex(64, 64, (x) => { x.fillStyle = '#5b6b7a'; x.font = 'bold 48px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', 32, 34); });

// ---- poses layered on top of the clips: bone rotation offsets (radians) and a body drop (dy).
// Sit, lie down and scratch were solved so the paws rest on the ground (rump down, hocks and paws flat, front paws planted).
const both = (b, ax, v) => ({ [`${b}L.${ax}`]: v, [`${b}R.${ax}`]: v });
const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const _q = new Quaternion();
const POSES = {
  stand: { dy: 0 },
  sit: { dy: -1.176, 'Back.x': -0.85, 'Neck1.x': -0.3, 'Head.x': -0.45, ...both('FrontUpperLeg', 'x', 0.98), ...both('BackLeg', 'x', -0.4), ...both('BackUpperLeg', 'x', -0.7), ...both('BackLowerLeg', 'x', -1.1) },
  lay: { dy: -1.145, 'Back.x': -0.1, 'Neck1.x': 0.2, ...both('FrontUpperLeg', 'x', -0.9), ...both('FrontLowerLeg', 'x', 0.2), ...both('BackLeg', 'x', -0.3), ...both('BackUpperLeg', 'x', 0.9), ...both('BackLowerLeg', 'x', 1.4) },
};
POSES.scratch = { ...POSES.sit, 'BackShoulderL.z': -0.2, 'BackLegL.x': -1.9, 'BackUpperLegL.x': -0.4, 'Neck2.y': 0.35, 'Neck1.x': -0.2, 'Head.x': -0.3 };
POSES.listen = { ...POSES.sit, 'Head.y': -0.32, 'Head.x': -0.3 };
POSES.think = { ...POSES.sit, 'Head.y': 0.3, 'Head.x': -0.15 };
POSES.sad = { ...POSES.lay, 'Neck1.x': -0.1, 'Head.x': -0.2 };
POSES.tiltL = { ...POSES.sit, 'Head.z': 0.42, 'Head.x': -0.35, ...both('Ear1', 'x', -0.25) };
POSES.tiltR = { ...POSES.sit, 'Head.z': -0.38, 'Head.x': -0.35 };
POSES.proud = { ...POSES.sit, 'Neck1.x': -0.1, 'Head.x': -0.25, 'Back.x': -0.92 };
// Play bow: chest down on the front legs, rump up, the classic "let's play!".
POSES.bow = { dy: -0.2, 'Back.x': 0.24, 'Neck1.x': 0.1, 'Neck2.x': 0, 'Head.x': -0.2, ...both('FrontUpperLeg', 'x', -0.75), ...both('FrontLowerLeg', 'x', 0.25), ...both('BackUpperLeg', 'x', 0.1) };
POSES.sleep = { ...POSES.lay, 'Neck1.x': -0.45, 'Neck2.x': -0.2, 'Head.x': -0.25, 'Head.z': 0.25, 'Head.y': 0.15, ...both('Ear1', 'x', 0.6) };

// ---- routines: steps of { clip, pose, dur, move, fx, speed }
const R = {
  look: [{ clip: 'Idle_2', pose: 'stand', dur: 3.33, expr: 'curious' }],
  sniff: [{ clip: 'Idle_2_HeadLow', pose: 'stand', dur: 4, expr: 'curious' }],
  dig: [{ clip: 'Eating', pose: 'stand', dur: 5.3, expr: 'happy' }],
  sit: [{ clip: 'Idle', pose: 'sit', dur: 7 }],
  sitLook: [{ clip: 'Idle_2', pose: 'sit', dur: 6.6, expr: 'curious' }],
  scratch: [{ clip: 'Idle', pose: 'sit', dur: 1.2 }, { clip: 'Idle', pose: 'scratch', dur: 2.4, fx: 'scratch', expr: 'loved' }, { clip: 'Idle', pose: 'sit', dur: 2.5 }],
  bark: [{ clip: 'Idle', pose: 'stand', dur: 0.6 }, { clip: 'Idle', pose: 'stand', dur: 1.7, fx: 'bark' }, { clip: 'Idle', pose: 'stand', dur: 1.5, expr: 'happy' }],
  shake: [{ clip: 'Idle_HitReact1', pose: 'stand', dur: 0.67 }, { clip: 'Idle_HitReact2', pose: 'stand', dur: 0.67 }, { clip: 'Idle', pose: 'stand', dur: 1, expr: 'happy' }],
  circleLay: [{ clip: 'Walk', pose: 'stand', dur: 6.4, move: 'circle', expr: 'happy' }, { clip: 'Idle', pose: 'stand', dur: 0.6 }, { clip: 'Idle', pose: 'lay', dur: 8, expr: 'drowsy' }, { clip: 'Idle', pose: 'sit', dur: 3 }],
  // Playful ones, like a cartoon dog with energy to spare: a curious head tilt, a play bow with a bark, zoomies, a happy hop.
  tilt: [{ clip: 'Idle', pose: 'tiltL', dur: 1.6, expr: 'curious', fx: 'wagSoft' }, { clip: 'Idle', pose: 'tiltR', dur: 1.4, expr: 'curious', fx: 'wagSoft' }, { clip: 'Idle', pose: 'sit', dur: 2 }],
  bow: [{ clip: 'Idle', pose: 'bow', dur: 1.2, expr: 'excited', fx: 'wagFast' }, { clip: 'Idle', pose: 'bow', dur: 1.4, fx: 'bark' }, { clip: 'Jump_ToIdle', pose: 'stand', dur: 1.33, expr: 'happy', fx: 'wagFast' }],
  zoomies: [{ clip: 'Gallop', pose: 'stand', dur: 2.6, move: 'circleFast', fx: 'wagFast', expr: 'excited' }, { clip: 'Idle', pose: 'stand', dur: 1.2, expr: 'happy', fx: 'wagFast' }],
  hop: [{ clip: 'Jump_ToIdle', pose: 'stand', dur: 1.33, fx: 'wagFast', expr: 'excited' }, { clip: 'Idle', pose: 'sit', dur: 2, expr: 'happy', fx: 'wagFast' }],
};
const IDLE = ['sitLook', 'tilt', 'scratch', 'bow', 'bark', 'sniff', 'hop', 'dig', 'circleLay', 'look', 'zoomies', 'shake', 'sit'];
const MOODS = {
  idle: null,
  listening: [{ clip: 'Idle', pose: 'listen', dur: 99, fx: 'wagSoft', expr: 'curious' }],
  thinking: [{ clip: 'Idle', pose: 'think', dur: 2.5, expr: 'thinking' }, { clip: 'Idle', pose: 'scratch', dur: 1.8, fx: 'scratch', expr: 'thinking' }, { clip: 'Idle', pose: 'think', dur: 99, expr: 'thinking' }],
  // Barking for the speech bubbles: the bubble says Woof!, so no Woof! sprite here (fx 'yap' = the same head snaps).
  bark: [{ clip: 'Idle', pose: 'stand', dur: 0.3 }, { clip: 'Idle', pose: 'stand', dur: 1.7, fx: 'yap' }, { clip: 'Idle', pose: 'stand', dur: 1.2, expr: 'happy' }, { clip: 'Idle', pose: 'sit', dur: 2, fx: 'wagSoft', expr: 'happy' }],
  happy: [{ clip: 'Jump_ToIdle', pose: 'stand', dur: 1.33, fx: 'wagFast', expr: 'excited' }, { clip: 'Idle', pose: 'stand', dur: 2, fx: 'wagFast', expr: 'happy' }, { clip: 'Idle', pose: 'sit', dur: 99, fx: 'wagSoft', expr: 'happy' }],
  excited: [{ clip: 'Gallop', pose: 'stand', dur: 2.6, move: 'circleFast', fx: 'wagFast', expr: 'excited' }, { clip: 'Gallop_Jump', pose: 'stand', dur: 0.93, expr: 'excited' }, { clip: 'Idle', pose: 'stand', dur: 1.7, fx: 'bark' }, { clip: 'Idle', pose: 'sit', dur: 3, fx: 'wagFast', expr: 'proud' }],
  // Below the mark he cheers the trainee on: a kind look, a nod, a soft wag. Never lying down sad.
  concerned: [{ clip: 'Idle', pose: 'tiltL', dur: 1.8, expr: 'encourage', fx: 'wagSoft' }, { clip: 'Idle', pose: 'sit', dur: 1.6, expr: 'encourage', fx: 'nod' }, { clip: 'Idle', pose: 'sit', dur: 99, expr: 'encourage', fx: 'wagSoft' }],
  sleepy: [{ clip: 'Idle', pose: 'lay', dur: 1.5, expr: 'drowsy' }, { clip: 'Idle', pose: 'sleep', dur: 99, fx: 'sleep', speed: 0.35 }],
  tilt: [{ clip: 'Idle', pose: 'tiltL', dur: 1.6, expr: 'curious', fx: 'wagSoft' }, { clip: 'Idle', pose: 'tiltR', dur: 99, expr: 'curious', fx: 'wagSoft' }],
  cheer: [{ clip: 'Jump_ToIdle', pose: 'stand', dur: 1.33, fx: 'wagFast', expr: 'excited' }, { clip: 'Idle', pose: 'bow', dur: 1.2, fx: 'bark' }, { clip: 'Idle', pose: 'sit', dur: 99, fx: 'wagFast', expr: 'proud' }],
  proud: [{ clip: 'Idle', pose: 'proud', dur: 99, fx: 'wagFast', expr: 'proud' }],
};

/**
 * Create KUDOG. Returns at once { el, ready, mood, state, start, stop, dispose, hold }; `ready` resolves when the model
 * is on screen. Throws when WebGL is not available (the caller keeps the 2D puppet).
 */
export function createKudog3D({ label = 'KUDOG', onPet = null, closeUp = null, face = 0.25 } = {}) {
  const el = document.createElement('div'); el.className = 'kd3';
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', label);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  el.append(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 80);
  scene.add(new HemisphereLight(0xfff4e6, 0xaec4d6, 1.35)); scene.add(new AmbientLight(0xffffff, 0.2));
  const key = new DirectionalLight(0xffffff, 2.1); key.position.set(4, 7, 6); scene.add(key);
  const rim = new DirectionalLight(0xcfe8ff, 1.2); rim.position.set(-5, 4, -4); scene.add(rim);
  // A soft contact shadow under him.
  const shadow = new Mesh(new CircleGeometry(1.6, 40), new MeshBasicMaterial({ color: 0x1b3a52, transparent: true, opacity: 0.1, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; shadow.scale.set(1, 1.7, 1); scene.add(shadow);
  // An invisible floor: it writes depth only, so anything below ground level is hidden as a real floor would hide it.
  const floor = new Mesh(new CircleGeometry(30, 32), new MeshBasicMaterial({ colorWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1; scene.add(floor);
  const root = new Group(); scene.add(root);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  let model = null, mixer = null, curAction = null;
  const bones = {}, actions = {}, faceParts = { eyes: [] };
  // ---- Expressions: each a set of face values, blended smoothly. lidU/lidL 0 open .. 1 closed; brow -1 low .. 1 high,
  // tilt >0 inner ends up (worried, kind), ask: one brow higher; open 0..1 mouth; tongue 0..1; gaze x/y; pant: tongue-out breathing.
  const EXPR = {
    neutral: { lidU: 0.22, lidL: 0.06, brow: 0, tilt: 0, ask: 0, open: 0.1, tongue: 0, blush: 0, gx: 0, gy: 0 },
    happy: { lidU: 0, lidL: 0.32, brow: 0.6, tilt: 0.1, ask: 0, open: 0.85, tongue: 1, blush: 0.55, gx: 0, gy: 0, pant: 1 },
    excited: { lidU: 0, lidL: 0.15, brow: 1, tilt: 0, ask: 0, open: 1, tongue: 1, blush: 0.6, gx: 0, gy: 0.05, pant: 1.6 },
    curious: { lidU: 0.12, lidL: 0.04, brow: 0.55, tilt: 0.15, ask: 0.6, open: 0.25, tongue: 0, blush: 0, gx: 0, gy: 0 },
    thinking: { lidU: 0.18, lidL: 0.05, brow: 0.35, tilt: -0.1, ask: 0.8, open: 0, tongue: 0, blush: 0, gx: 0.45, gy: 0.45 },
    encourage: { lidU: 0.1, lidL: 0.34, brow: 0.3, tilt: 0.45, ask: 0, open: 0.45, tongue: 0, blush: 0.2, gx: 0, gy: 0 },
    proud: { lidU: 0.3, lidL: 0.35, brow: 0.7, tilt: 0.2, ask: 0, open: 0.6, tongue: 0.6, blush: 0.7, gx: 0, gy: 0.1, pant: 0.6 },
    bark: { lidU: 0, lidL: 0.05, brow: 0.9, tilt: -0.2, ask: 0, open: 1, tongue: 0.3, blush: 0, gx: 0, gy: 0 },
    drowsy: { lidU: 0.36, lidL: 0.4, brow: -0.3, tilt: 0.2, ask: 0, open: 0.05, tongue: 0, blush: 0, gx: 0, gy: -0.2 },
    asleep: { lidU: 0.43, lidL: 0.5, brow: -0.4, tilt: 0.2, ask: 0, open: 0, tongue: 0, blush: 0, gx: 0, gy: 0 },
    loved: { lidU: 0.3, lidL: 0.5, brow: 0.8, tilt: 0.3, ask: 0, open: 0.7, tongue: 0.8, blush: 1, gx: 0, gy: 0, pant: 0.4 },
  };
  const MOOD_EXPR = { idle: 'neutral', listening: 'curious', thinking: 'thinking', bark: 'bark', happy: 'happy', excited: 'excited', concerned: 'encourage', sleepy: 'drowsy', tilt: 'curious', cheer: 'excited', proud: 'proud', held: 'neutral' };
  const fv = { ...EXPR.neutral, pant: 0 };
  function updateFace(dt) {
    if (!faceParts.eyes.length) return;
    let name = step?.expr || MOOD_EXPR[mood] || 'neutral';
    if (step?.fx === 'sleep') name = stepT > 2.4 ? 'asleep' : 'drowsy';
    if ((step?.fx === 'bark' || step?.fx === 'yap') && (stepT % 0.55) / 0.55 < 0.4) name = 'bark';
    if (t - petAt < 1.4) name = 'loved';
    const tg = { pant: 0, ...EXPR[name] };
    const k = dt ? 1 - Math.exp(-9 * dt) : 1;
    for (const key2 of Object.keys(tg)) fv[key2] += (tg[key2] - fv[key2]) * k;
    // Blink: both upper lids close for a moment (not while asleep).
    let lidU = fv.lidU;
    if (blinkT >= 0) lidU = Math.max(lidU, Math.sin(Math.min(1, blinkT / 0.14) * Math.PI));
    const pant = fv.pant && !reduce ? Math.sin(t * 9) * 0.5 + 0.5 : 0;
    for (const e of faceParts.eyes) {
      // The look follows the pointer (in the eyes more than the head), plus the expression's own gaze.
      const gx = look.x * 0.7 + fv.gx, gy = look.y * 0.5 + fv.gy;
      e.look.rotation.set(-gy * 0.45, gx * 0.5 - e.sg * 0.26, 0);
      e.up.rotation.x = -1.15 + lidU * (1.15 + Math.PI / 2 - 0.02);
      e.lo.rotation.x = 1.15 - fv.lidL * 2.35;
      const ask = fv.ask * (e.sg > 0 ? 1 : -0.4);
      e.brow.position.y = e.browY + fv.brow * 0.05 + ask * 0.04;
      e.brow.rotation.z = e.sg * (fv.tilt * 0.35 - ask * 0.12);
    }
    const p = faceParts;
    const open = Math.min(1, fv.open + fv.pant * pant * 0.12);
    p.hole.scale.y = Math.max(0.001, open * 0.95);
    p.tongue.visible = fv.tongue > 0.05 && open > 0.25;
    p.tongue.scale.set(fv.tongue, Math.max(0.01, fv.tongue * (0.7 + open * 0.5 + pant * 0.15)), 0.45);
    p.tongue.position.y = -0.04 - open * 0.07 - fv.tongue * 0.02;
    p.blushM.opacity = fv.blush * 0.5;
  }

  const woof = new Sprite(new SpriteMaterial({ map: wordTexture('Woof!'), transparent: true, opacity: 0, depthWrite: false })); woof.scale.set(1.3, 0.65, 1); scene.add(woof);
  const zz = new Sprite(new SpriteMaterial({ map: zTexture(), transparent: true, opacity: 0, depthWrite: false })); zz.scale.set(0.45, 0.45, 1); scene.add(zz);

  let mood = 'idle', queue = [], step = null, stepT = 0, t = 0, close = false, running = false, raf = 0, last = 0, gone = 0, disposed = false;
  let idleNext = 4, blinkAt = 2, blinkT = -1, petAt = -10, curDy = 0, applied = [];
  const cur = {};
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const pos = { x: 0, z: 0, yaw: face };
  const FACE = face; // he faces the trainee, turned a little to three-quarters

  const ONCE = new Set(['Jump_ToIdle', 'Gallop_Jump', 'Idle_HitReact1', 'Idle_HitReact2']);
  function fade(name, speed = 1) {
    const a = actions[name] || actions.Idle; if (!a) return;
    a.timeScale = speed;
    if (a === curAction) return;
    a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    if (ONCE.has(name)) { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(LoopRepeat, Infinity);
    a.play(); if (curAction) curAction.crossFadeTo(a, reduce ? 0 : 0.35, false); curAction = a;
  }
  const play = (steps) => { queue = steps.map((s) => ({ ...s })); next(); };
  function next() {
    step = queue.shift() || null; stepT = 0;
    if (!step) {
      if (mood !== 'idle') { const r = MOODS[mood]; if (r && r.at(-1).dur >= 99) { play(r.slice(-1)); return; } mood = 'idle'; }
      step = { clip: 'Idle', pose: 'sit', dur: 1e9 }; idleNext = 3 + Math.random() * 4;
    }
    if (close && step.move) step = { clip: 'Idle', pose: 'sit', dur: 3 };
    fade(step.clip, step.speed || 1);
  }

  const resize = () => {
    const w = Math.max(1, el.clientWidth), hh = Math.max(1, el.clientHeight);
    renderer.setSize(w, hh, false); camera.aspect = w / hh;
    close = closeUp ?? Math.min(w, hh) < 90; const mid = !close && Math.min(w, hh) < 200;
    if (closeUp === 'head') { camera.position.set(0.35, 2.85, 4.6); camera.lookAt(0, 2.62, 2.1); }
    // Portrait (KUDOG's panel): head and chest, close enough to read his face.
    else if (closeUp === 'portrait') { camera.position.set(2.4, 3.3, 8.6); camera.lookAt(0.05, 1.75, 0.9); }
    else if (close) { camera.position.set(2.6, 2.75, 5.6); camera.lookAt(0.05, 2.25, 1.5); }
    else if (mid) { camera.position.set(6.8, 3.4, 9.6); camera.lookAt(0, 1.45, 0.2); }
    else { camera.position.set(8.2, 4.2, 11.8); camera.lookAt(-0.4, 1.35, 0.3); }
    // Close framings keep him in place (no walks), so a smaller contact shadow that stays inside the picture.
    if (close) shadow.scale.set(0.85, 1.15, 1); else shadow.scale.set(1, 1.7, 1);
    camera.updateProjectionMatrix(); if (!running && model) frame(0);
  };
  const ro = new ResizeObserver(resize); ro.observe(el);
  const onMove = (e) => { const r = el.getBoundingClientRect(); look.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 600)); look.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.3)) / 500)); };
  window.addEventListener('pointermove', onMove, { passive: true });
  const ray = new Raycaster(), p2 = new Vector2();
  el.addEventListener('pointerdown', (e) => {
    if (!model) return;
    const r = renderer.domElement.getBoundingClientRect(); p2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p2, camera);
    if (ray.intersectObject(root, true).length) { petAt = t; onPet?.(); if (mood === 'idle' && !step?.move) play(R.shake); }
  });

  // ---- his patches: each vertex of the coat gets a colour from where it sits on him at rest (world space, he faces
  // +z; x < 0 is his right side): the right ear dark, the left ear brown, a brown patch round his right eye reaching up
  // to the ear, a dark spot on his right haunch, a brown spot on his left shoulder, a small dark spot on his back, and
  // a brown tail tip.
  function paintCoat() {
    // Ears and tail tip: by the bone they hang from (vertex colours). Round patches (the brown patch round his right
    // eye, a dark spot on his right haunch, a brown spot on his left shoulder, a small dark spot on his back): drawn in
    // the shader from each point's rest position, so they stay round and crisp on this low-poly model.
    const v = new Vector3(), col = new Color();
    const all = []; model.traverse((o) => { if (o.isSkinnedMesh) all.push(o); });
    const coat = all.filter((o) => ['Main', 'Main_Light'].includes(o.material.name));
    const boneOf = (o, i) => { const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight; let best = 0, bw = -1;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
      return o.skeleton.bones[best]?.name.replace(/\./g, '') || ''; };
    const box = {};
    for (const o of coat) for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      const b = boneOf(o, i); o.getVertexPosition(i, v);
      const e = box[b] ||= { min: v.clone(), max: v.clone() }; e.min.min(v); e.max.max(v);
    }
    // The model's own (hidden) eyes tell where his right eye is, in the same space.
    let eyeR = null; for (const o of all) { if (o.material.name !== 'Eyes_White') continue;
      const p = o.geometry.attributes.position, c = new Vector3(); let n = 0;
      for (let i = 0; i < p.count; i++) { o.getVertexPosition(i, v); if (v.x < 0) { c.add(v); n++; } } if (n) eyeR = c.divideScalar(n); }
    const at = (b, rx, ry, rz) => { const e = box[b]; return e && new Vector3(e.min.x + (e.max.x - e.min.x) * rx, e.min.y + (e.max.y - e.min.y) * ry, e.min.z + (e.max.z - e.min.z) * rz); };
    const size = (b) => { const e = box[b]; return e ? e.max.clone().sub(e.min) : new Vector3(1, 1, 1); };
    const head = size('Head'), hip = size('BackLegR').max(size('BackShoulderR')), sh = size('FrontShoulderL'), torso = size('Torso2');
    const spots = [
      eyeR && [eyeR.clone().add(new Vector3(-head.x * 0.08, head.y * 0.12, -head.z * 0.1)), new Vector3(head.x * 0.36, head.y * 0.5, head.z * 0.9), PATCH.brown],
      at('BackLegR', 0, 0.75, 0.5) && [at('BackLegR', 0, 0.75, 0.5), new Vector3(hip.x * 0.9, hip.y * 0.55, hip.z * 0.6), PATCH.dark],
      at('FrontShoulderL', 1, 0.6, 0.6) && [at('FrontShoulderL', 1, 0.6, 0.6), new Vector3(sh.x * 0.9, sh.y * 0.45, sh.z * 0.5), PATCH.brown],
      at('Torso2', 0.75, 1, 0.5) && [at('Torso2', 0.75, 1, 0.5), new Vector3(torso.x * 0.35, torso.y * 0.3, torso.z * 0.4), PATCH.dark],
    ].filter(Boolean).slice(0, 6);
    const C = spots.map((x) => x[0]), Rr = spots.map((x) => x[1]), K = spots.map((x) => new Color(x[2]));
    while (C.length < 6) { C.push(new Vector3(1e6, 0, 0)); Rr.push(new Vector3(1, 1, 1)); K.push(new Color(0xffffff)); }
    for (const o of coat) {
      const g = o.geometry, n = g.attributes.position.count, out = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const b = boneOf(o, i);
        col.setHex(/^Ear/.test(b) ? (/R$/.test(b) ? PATCH.dark : PATCH.brown) : /^Tail3/.test(b) ? PATCH.brown : PATCH.white);
        out[i * 3] = col.r; out[i * 3 + 1] = col.g; out[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new Float32BufferAttribute(out, 3));
      // The rest position as plain floats (the model's own positions may be stored compressed).
      const rest = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.getVertexPosition(i, v); rest[i * 3] = v.x; rest[i * 3 + 1] = v.y; rest[i * 3 + 2] = v.z; }
      g.setAttribute('aRest', new Float32BufferAttribute(rest, 3));
      const m = o.material; m.color.setHex(0xffffff); m.vertexColors = true;
      m.onBeforeCompile = (sh2) => {
        Object.assign(sh2.uniforms, { uSpotC: { value: C }, uSpotR: { value: Rr }, uSpotK: { value: K } });
        sh2.vertexShader = sh2.vertexShader.replace('#include <common>', 'attribute vec3 aRest;\nvarying vec3 vRest;\n#include <common>')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = aRest;');
        sh2.fragmentShader = sh2.fragmentShader.replace('#include <common>', 'varying vec3 vRest;\nuniform vec3 uSpotC[6];\nuniform vec3 uSpotR[6];\nuniform vec3 uSpotK[6];\n#include <common>')
          .replace('#include <color_fragment>', '#include <color_fragment>\nfor (int s = 0; s < 6; s++) { float d = length((vRest - uSpotC[s]) / uSpotR[s]); float t = 1.0 - smoothstep(0.9, 1.0, d); diffuseColor.rgb = mix(diffuseColor.rgb, uSpotK[s], t); }');
      };
      m.needsUpdate = true;
    }
  }

  // ---- build: the model, his coat and eyes, the headset and the collar
  function setup(g) {
    model = cloneSkinned(g.scene); root.add(model);
    model.traverse((o) => {
      if (o.isBone) bones[o.name.replace(/\./g, '')] = o;
      if (o.isMesh) {
        o.frustumCulled = false;
        const name = o.material.name, col = COAT[name] ?? 0xcccccc;
        const mat = new MeshStandardMaterial({ color: col, roughness: name.startsWith('Eyes') ? 0.25 : 0.82, metalness: 0 });
        mat.name = name; o.material = mat;
      }
    });
    model.updateMatrixWorld(true);
    const W = (b) => bones[b].getWorldPosition(new Vector3());
    paintCoat();
    const std = (c, o = {}) => new MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
    const lime = std(LIME), limeDark = std(LIME_DARK), cush = std(CUSHION, { roughness: 0.85 });
    const put = (parentBone, obj) => { scene.add(obj); obj.updateMatrixWorld(true); bones[parentBone].attach(obj); return obj; };
    const stick = (a, b, r, mat) => { const A = new Vector3(...a), B = new Vector3(...b), dir = B.clone().sub(A), len = dir.length();
      const o = new Mesh(new CapsuleGeometry(r, len, 4, 10), mat); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())); return o; };
    // Conferencing headset (the interpreter's tool, the heart of KUDO): padded navy headband with a lime stripe, large
    // over-ear cups with cushions and a lime accent ring, a boom microphone with a foam windscreen at his mouth and a
    // small lime "live" light. Built at the rest pose around the head, then attached to the Head bone.
    const navy = std(NAVY, { roughness: 0.5 }), foam = std(0x1d2126, { roughness: 1 }), live = new MeshBasicMaterial({ color: LIME });
    const hd = W('Head');
    const set = new Group(); set.position.set(hd.x, hd.y + 0.02, hd.z - 0.08);
    const band = new Mesh(new TorusGeometry(0.37, 0.05, 12, 44, Math.PI), navy); band.scale.set(1, 1.1, 1.25); set.add(band);
    const stripe = new Mesh(new TorusGeometry(0.42, 0.018, 8, 44, Math.PI), lime); stripe.scale.set(0.98, 1.06, 1.3); set.add(stripe);
    const under = new Mesh(new TorusGeometry(0.33, 0.035, 10, 44, Math.PI * 0.7), cush); under.rotation.z = Math.PI * 0.15; under.scale.set(1, 1.1, 1.6); set.add(under);
    for (const s of [-1, 1]) {
      const cup = new Mesh(new CylinderGeometry(0.17, 0.16, 0.12, 32), navy); cup.rotation.z = Math.PI / 2; cup.position.set(0.39 * s, -0.02, 0); set.add(cup);
      const ringA = new Mesh(new TorusGeometry(0.15, 0.02, 8, 32), lime); ringA.rotation.y = Math.PI / 2; ringA.position.set(0.455 * s, -0.02, 0); set.add(ringA);
      const cap = new Mesh(new CylinderGeometry(0.09, 0.09, 0.02, 24), limeDark); cap.rotation.z = Math.PI / 2; cap.position.set(0.46 * s, -0.02, 0); set.add(cap);
      const pad = new Mesh(new TorusGeometry(0.135, 0.045, 10, 28), cush); pad.rotation.y = Math.PI / 2; pad.position.set(0.32 * s, -0.02, 0); set.add(pad);
      set.add(stick([0.4 * s, 0.13, 0], [0.37 * s, 0.25, 0], 0.03, lime)); // yoke
    }
    // Boom microphone from the right cup to the corner of his mouth.
    set.add(stick([0.46, -0.06, 0.06], [0.38, -0.24, 0.4], 0.024, navy)); set.add(stick([0.38, -0.24, 0.4], [0.17, -0.3, 0.64], 0.022, navy));
    const pivot = new Mesh(new SphereGeometry(0.045, 14, 10), navy); pivot.position.set(0.46, -0.06, 0.06); set.add(pivot);
    const led = new Mesh(new SphereGeometry(0.02, 10, 8), live); led.position.set(0.5, -0.03, 0.09); set.add(led);
    const mic = new Mesh(new CapsuleGeometry(0.055, 0.06, 6, 14), foam); mic.position.set(0.13, -0.31, 0.67); mic.rotation.z = Math.PI / 2.4; set.add(mic);
    put('Head', set);
    // Collar, like a real leather one: a band shaped to his neck all the way round (at each angle it sits just outside
    // the coat's own outline there), a gold name plate with KUDOG engraved at the front and a gold D-ring on the side.
    const n1 = W('Neck1'), n2 = W('Neck2'), axis = n2.clone().sub(n1).normalize();
    const C = n1.clone().addScaledVector(axis, n2.distanceTo(n1) * 0.6);
    const side = new Vector3(1, 0, 0), fwd = new Vector3().crossVectors(side, axis).normalize(); if (fwd.z < 0) fwd.negate();
    side.crossVectors(axis, fwd).normalize();
    const N = 72, bins = new Array(N).fill(0), v = new Vector3();
    model.traverse((o) => { if (!o.isMesh || o.material.name !== 'Main' && o.material.name !== 'Main_Light') return; const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld).sub(C);
        if (Math.abs(v.dot(axis)) > 0.12) continue;
        const a = Math.atan2(v.dot(fwd), v.dot(side)), k = ((Math.round(a / (2 * Math.PI) * N) % N) + N) % N;
        bins[k] = Math.max(bins[k], Math.hypot(v.dot(fwd), v.dot(side)));
      } });
    const fill = bins.some((r) => r > 0) ? bins : bins.map(() => 0.3);
    const radius = fill.map((r, k) => { if (r > 0) return r; let a = 1, b = 1; while (!fill[(k - a + N) % N]) a++; while (!fill[(k + b) % N]) b++; return (fill[(k - a + N) % N] * b + fill[(k + b) % N] * a) / (a + b); });
    // Smooth the outline, never pulling it inside the coat, and add a small gap so fur never pokes through.
    const R = radius.map((r, k) => Math.max(r, (radius[(k - 2 + N) % N] + radius[(k - 1 + N) % N] + r + radius[(k + 1) % N] + radius[(k + 2) % N]) / 5) + 0.03);
    const H = 0.085, T = 0.022, dirAt = (k) => { const a = (k / N) * Math.PI * 2; return side.clone().multiplyScalar(Math.cos(a)).addScaledVector(fwd, Math.sin(a)); };
    const pos = [], uv = [], idx = [];
    // Four rings of vertices: outer bottom/top, inner top/bottom; quads between them make a solid strap.
    const layer = [[0, -1, 0], [0, 1, 1], [-1, 1, 0], [-1, -1, 1]];
    for (let k = 0; k <= N; k++) { const d = dirAt(k % N), r = R[k % N];
      for (const [inset, up, vv] of layer) { const p = C.clone().addScaledVector(d, r + T + inset * T).addScaledVector(axis, up * H / 2); pos.push(p.x, p.y, p.z); uv.push((k / N) * 4, vv); } }
    for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) { const a = k * 4 + j, b = k * 4 + (j + 1) % 4, c = a + 4, e = b + 4; idx.push(a, c, b, b, c, e); }
    const strapGeo = new BufferGeometry(); strapGeo.setAttribute('position', new Float32BufferAttribute(pos, 3)); strapGeo.setAttribute('uv', new Float32BufferAttribute(uv, 2)); strapGeo.setIndex(idx); strapGeo.computeVertexNormals();
    const collar = new Group();
    // A brown leather collar...
    collar.add(new Mesh(strapGeo, new MeshStandardMaterial({ color: 0x8a5326, roughness: 0.6, side: DoubleSide })));
    // ...holding a gold bone-shaped tag at his throat, with KUDOG engraved on it.
    const ringK = Math.round(N / 4), rd = dirAt(ringK), tag = new Group();
    tag.position.copy(C).addScaledVector(rd, R[ringK] + T + 0.05).addScaledVector(axis, -0.17);
    tag.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(axis, rd).normalize(), axis, rd));
    // Bright silver, so the dark engraving reads at a glance.
    const silver = new MeshStandardMaterial({ color: 0xeef1f5, roughness: 0.28, metalness: 0.55 }), silverDark = new MeshStandardMaterial({ color: 0xb9c0c9, roughness: 0.3, metalness: 0.6 });
    const shaft = new Mesh(new BoxGeometry(0.27, 0.088, 0.032), silver); tag.add(shaft);
    for (const fx2 of [-1, 1]) for (const fy of [-1, 1]) { const knob = new Mesh(new CylinderGeometry(0.05, 0.05, 0.032, 24), silver); knob.rotation.x = Math.PI / 2; knob.position.set(fx2 * 0.142, fy * 0.04, 0); tag.add(knob); }
    const name = new Mesh(new PlaneGeometry(0.25, 0.08), new MeshStandardMaterial({ map: boneTexture(), transparent: true, metalness: 0.1, roughness: 0.6 })); name.position.z = 0.0175; tag.add(name);
    const hook = new Mesh(new TorusGeometry(0.03, 0.009, 8, 16), silverDark); hook.position.set(0, 0.105, 0); tag.add(hook);
    tag.scale.setScalar(1.45); collar.add(tag);
    put('Neck1', collar);
    // ---- KUDOG's cartoon face, in the spirit of animated films: big glossy eyes with catchlights that follow the
    // trainee, eyelids for blinks, squints and sleep, eyebrows that carry the mood, and a mouth that smiles, opens and
    // pants with his tongue out. Built at the rest pose in world space (he faces +z), then attached to the Head bone.
    // The model's own small eyes are hidden. Landmarks measured on the model: eyes ~(±0.22, 2.71, 2.08), nose tip
    // ~(0, 2.59, 2.49), muzzle front z 2.42 at y 2.44, chin y 2.32.
    function buildFace() {
      model.traverse((o) => { if (o.isMesh && o.material.name.startsWith('Eyes')) o.visible = false; });
      const furM = new MeshStandardMaterial({ color: COAT.Main, roughness: 0.82 });
      const dark = new MeshStandardMaterial({ color: 0x3a2014, roughness: 0.6 });
      const sclera = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
      const iris = new MeshStandardMaterial({ color: 0x8a4618, roughness: 0.22 });
      const pupil = new MeshStandardMaterial({ color: 0x120a06, roughness: 0.15 });
      const shine = new MeshBasicMaterial({ color: 0xffffff });
      const mouthM = new MeshStandardMaterial({ color: 0x4a1610, roughness: 0.7, side: DoubleSide });
      const tongueM = new MeshStandardMaterial({ color: 0xf07c86, roughness: 0.45 });
      const blushM = new MeshBasicMaterial({ color: 0xff8a7a, transparent: true, opacity: 0, depthWrite: false });
      const RE = 0.124;
      const furBrown = new MeshStandardMaterial({ color: PATCH.brown, roughness: 0.82 });
      const faceG = new Group();
      for (const sg of [1, -1]) {
        const E = new Vector3(sg * 0.188, 2.75, 2.1), D = new Vector3(sg * 0.3, 0.06, 1).normalize();
        const frame2 = new Group(); frame2.position.copy(E); frame2.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), D); faceG.add(frame2);
        frame2.add(new Mesh(new SphereGeometry(RE, 32, 24), sclera));
        // The look: iris, pupil and two catchlights turn together inside the eye.
        const look2 = new Group(); frame2.add(look2);
        const ir = new Mesh(new SphereGeometry(RE * 0.7, 28, 20), iris); ir.scale.set(1, 1.04, 0.42); ir.position.z = RE * 0.76; look2.add(ir);
        const pu = new Mesh(new SphereGeometry(RE * 0.36, 24, 16), pupil); pu.scale.set(1, 1.06, 0.42); pu.position.z = RE * 0.86; look2.add(pu);
        const s1 = new Mesh(new SphereGeometry(RE * 0.14, 14, 10), shine); s1.scale.z = 0.5; s1.position.set(RE * 0.26, RE * 0.3, RE * 0.97); look2.add(s1);
        const s2 = new Mesh(new SphereGeometry(RE * 0.07, 10, 8), shine); s2.scale.z = 0.5; s2.position.set(-RE * 0.2, -RE * 0.24, RE * 0.99); look2.add(s2);
        // Eyelids: fur-coloured half shells that swing over the eye, each with a dark lash line on its edge.
        const lid = (top) => { const g2 = new Group();
          const shell = new Mesh(new SphereGeometry(RE * 1.12, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), sg < 0 ? furBrown : furM); if (!top) shell.rotation.x = Math.PI; g2.add(shell);
          const lash = new Mesh(new TorusGeometry(RE * 1.12, 0.012, 8, 32, Math.PI), dark); lash.rotation.x = Math.PI / 2; if (!top) lash.rotation.z = Math.PI; g2.add(lash);
          frame2.add(g2); return g2; };
        const up = lid(true), lo = lid(false);
        // Eyebrow: a soft curved stroke above the eye, on the fur.
        const brow = new Group(); brow.position.copy(E).add(new Vector3(sg * -0.012, 0.148, -0.02)).addScaledVector(D, 0.035); brow.quaternion.copy(frame2.quaternion);
        const stroke = new Mesh(new TorusGeometry(0.1, 0.024, 10, 24, 1.4), dark); stroke.rotation.z = Math.PI / 2 - 0.75; stroke.position.y = -0.09; brow.add(stroke);
        faceG.add(brow);
        // Blush on the cheek, for the happiest moments.
        const blush = new Mesh(new CircleGeometry(0.06, 24), blushM); blush.position.copy(E).add(new Vector3(sg * 0.07, -0.15, 0.08)); blush.lookAt(blush.position.clone().add(new Vector3(sg * 0.55, -0.1, 1))); faceG.add(blush);
        faceParts.eyes.push({ sg, look: look2, up, lo, brow, browY: brow.position.y });
      }
      // Mouth: a smile line under the nose; when he opens it, a dark mouth with his tongue appears under the smile.
      // A cartoon dog's smile: two soft arcs from under the nose, curling up at the corners (a wide 'w').
      const smilePts = []; for (let i = 0; i <= 32; i++) { const u = i / 32 * 2 - 1, a = Math.abs(u); smilePts.push(new Vector3(u * 0.17, 2.452 - 0.032 * Math.sin(Math.PI * Math.min(1, a * 1.15)) + 0.03 * a ** 3, 2.457 - 0.085 * u * u)); }
      const smile = new Mesh(new TubeGeometry(new CatmullRomCurve3(smilePts), 64, 0.012, 8, false), dark); faceG.add(smile);
      const philtrum = new Mesh(new CapsuleGeometry(0.011, 0.04, 4, 8), dark); philtrum.position.set(0, 2.475, 2.445); faceG.add(philtrum);
      const mouth = new Group(); mouth.position.set(0, 2.445, 2.43); mouth.lookAt(new Vector3(0, 2.445 - 0.55, 2.43 + 1)); faceG.add(mouth);
      const hole = new Mesh(new CircleGeometry(0.15, 32, Math.PI, Math.PI), mouthM); hole.scale.set(1, 0.001, 1); mouth.add(hole);
      const tongue = new Mesh(new CapsuleGeometry(0.06, 0.09, 6, 14), tongueM); tongue.scale.set(1, 1, 0.45); tongue.position.set(0, -0.06, 0.012); mouth.add(tongue);
      Object.assign(faceParts, { smile, hole, tongue, blushM });
      put('Head', faceG);
    }
    buildFace();
    // Cartoon proportions: a slightly bigger head (the headset and the face grow with it).
    bones.Head.scale.setScalar(1.24); // a puppy's bigger head
    mixer = new AnimationMixer(model);
    for (const c of g.animations) actions[c.name] = mixer.clipAction(c);
    if (mood === 'held' && step) fade(step.clip, step.speed || 1); else next();
    resize();
  }

  function applyLayer(dt) {
    const target = POSES[step?.pose] || POSES.stand;
    const k = dt ? 1 - Math.exp(-5 * dt) : 1;
    const keys = new Set([...Object.keys(cur), ...Object.keys(target)]); keys.delete('dy');
    for (const key2 of keys) cur[key2] = (cur[key2] || 0) + ((target[key2] || 0) - (cur[key2] || 0)) * k;
    curDy += ((target.dy || 0) - curDy) * k;
    const add = (key2, v) => { const [bn, ax] = key2.split('.'); const b = bones[bn]; if (!b || !v) return; b.quaternion.multiply(_q.setFromAxisAngle(AXES[ax], v)); applied.push([b, ax, v]); };
    for (const key2 of keys) add(key2, cur[key2]);
    const fx = step?.fx || '';
    // Scratching: fast kicks of the lifted hind leg, the head leaning into it.
    if (fx === 'scratch' && !reduce) { add('BackLegL.x', Math.sin(t * 22) * 0.22); add('BackUpperLegL.x', Math.sin(t * 22 + 0.5) * 0.3); add('Neck2.y', Math.sin(t * 22) * 0.03); }
    // Barking: three sharp head snaps up.
    if ((fx === 'bark' || fx === 'yap') && !reduce) { const bp = (stepT % 0.55) / 0.55; const snap = bp < 0.28 ? Math.sin((bp / 0.28) * Math.PI) : 0; add('Neck2.x', snap * 0.35); add('Head.x', snap * 0.25); }
    // Tail: a wag, faster when happy, low when sad, still when asleep.
    const wag = fx === 'wagFast' ? [13, 0.55] : fx === 'wagSoft' ? [5, 0.25] : fx === 'sleep' || fx === 'earsDown' ? [1.2, 0.05] : step?.move ? [7, 0.3] : [3.4, 0.2];
    add('Tail1.z', Math.sin(t * wag[0]) * wag[1]); add('Tail2.z', Math.sin(t * wag[0] - 0.8) * wag[1] * 0.7);
    // Asleep: slow, deep breathing through the chest.
    if (fx === 'sleep' && !reduce) { const br = Math.sin(t * 1.5); add('Back.x', br * 0.025); add('Neck1.x', br * 0.02); }
    if (fx === 'earsDown') { add('Ear1L.x', 0.8); add('Ear1R.x', 0.8); }
    // A reassuring nod.
    if (fx === 'nod' && !reduce) add('Head.x', Math.sin(stepT * 7) * 0.18);
    // Big wags make the whole rump wiggle, the way happy cartoon dogs do.
    if (fx === 'wagFast' && !reduce) { add('Back.y', Math.sin(t * 13) * 0.06); add('Torso3.z', Math.sin(t * 13) * 0.05); }
    // Ears: soft and floppy, with a twitch now and then.
    const tw = Math.max(0, Math.sin(t * 0.9)) ** 30;
    add('Ear1L.z', 0.55 + tw * 0.25); add('Ear1R.z', -0.55); add('Ear2L.z', 0.45); add('Ear2R.z', -0.45);
    // Head follows the pointer when he is not busy.
    if (!step?.move && fx !== 'sleep' && fx !== 'scratch') { add('Head.z', -look.x * 0.45); add('Head.x', -look.y * 0.25); }
    // Petted: a happy head wiggle.
    const pet = Math.max(0, 1 - (t - petAt) / 0.9); if (pet) add('Head.y', Math.sin(t * 18) * 0.12 * pet);
  }

  function frame(dt) {
    if (!model) return;
    t += dt; stepT += dt;
    if (!reduce && step && stepT > step.dur) next();
    if (mood === 'idle' && !reduce && !queue.length && step?.dur >= 1e9) { idleNext -= dt; if (idleNext < 0) play(R[IDLE[Math.floor(Math.random() * IDLE.length)]]); }
    const kl = dt ? 1 - Math.exp(-4 * dt) : 1; look.x += (look.tx - look.x) * kl; look.y += (look.ty - look.y) * kl;
    // Walking routes: a circle that brings him back where he started, at walking or galloping pace.
    const mv = step?.move && !close ? step.move : null;
    if (mv) {
      const u = Math.min(1, stepT / step.dur), rad = mv === 'circleFast' ? 2.0 : 1.7, a = u * Math.PI * 2;
      pos.x = -rad + rad * Math.cos(a); pos.z = rad * Math.sin(a); pos.yaw = Math.atan2(-Math.sin(a), Math.cos(a));
    } else { const k = dt ? 1 - Math.exp(-3 * dt) : 1; pos.x += (0 - pos.x) * k; pos.z += (0 - pos.z) * k; pos.yaw += (FACE - pos.yaw) * k; }
    root.position.set(pos.x, curDy, pos.z); root.rotation.y = pos.yaw;
    shadow.position.set(pos.x, 0.01, pos.z); shadow.rotation.z = -pos.yaw;
    // Undo last frame's offsets before the clips pose the skeleton (bones the clips do not animate would otherwise drift).
    for (let i = applied.length - 1; i >= 0; i--) { const [b, ax, v] = applied[i]; b.quaternion.multiply(_q.setFromAxisAngle(AXES[ax], -v)); }
    applied = [];
    if (mixer) mixer.update(reduce ? 0 : dt);
    applyLayer(dt);
    // Blink timing (the eyelids themselves move in updateFace).
    if (blinkT < 0 && t > blinkAt) blinkT = 0;
    if (blinkT >= 0) { blinkT += dt; if (blinkT > 0.14) { blinkT = -1; blinkAt = t + 2.5 + Math.random() * 3.5; } }
    updateFace(dt);
    // "Woof!" while barking and "z" while asleep, above his head.
    const head = bones.Head?.getWorldPosition(new Vector3());
    if (head) {
      const barking = step?.fx === 'bark' && stepT < 1.6;
      woof.material.opacity += ((barking ? 1 : 0) - woof.material.opacity) * (dt ? 1 - Math.exp(-12 * dt) : 1);
      woof.position.set(head.x + 0.9, head.y + 1.0 + (barking ? Math.sin(stepT * 7) * 0.05 : 0), head.z);
      const zp = (t % 2.6) / 2.6; zz.material.opacity = (step?.fx === 'sleep' && stepT > 2.4 ? 1 : 0) * Math.sin(zp * Math.PI) * 0.9;
      zz.position.set(head.x + 0.4 + zp * 0.4, head.y + 0.5 + zp * 0.7, head.z);
    }
    renderer.render(scene, camera);
  }
  const loopFn = (now) => {
    if (!running) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    if (el.isConnected) { gone = 0; if (!document.hidden && el.offsetParent !== null) frame(reduce ? 0 : dt); }
    else if (++gone > 180) { api.dispose(); return; } // removed from the page for good: free the GPU
    raf = requestAnimationFrame(loopFn);
  };
  const api = {
    el,
    mood(m2) {
      if (!(m2 in MOODS)) m2 = m2 === 'wake' ? 'idle' : 'happy';
      mood = m2; if (!model) return;
      const r = MOODS[m2];
      if (!r) { queue = []; next(); } else play(r);
      if (reduce || !running) frame(0);
    },
    state: () => mood,
    /** Holds one routine step (for checks and screenshots). */
    hold(s) { mood = 'held'; queue = []; step = { dur: 1e9, clip: 'Idle', pose: 'stand', ...s }; stepT = 0; if (model) fade(step.clip, step.speed || 1); },
    start() { if (running || disposed) return; running = true; last = 0; raf = requestAnimationFrame(loopFn); },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() {
      if (disposed) return; disposed = true; api.stop(); ro.disconnect(); window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => { if (o.isSkinnedMesh) return; o.geometry?.dispose?.(); const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; mats.forEach((mm) => { mm.map?.dispose?.(); mm.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss?.();
    },
  };
  api.ready = loadModel().then((g) => { if (disposed) return; setup(g); if (mood !== 'idle' && mood !== 'held') api.mood(mood); });
  return api;
}
