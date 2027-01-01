// The page: plays the flight, lets you look around, switch eyes, hear it, and
// take the wings yourself.
import * as THREE from 'three';
import * as S from './story.js';
import { createWorld } from './world.js';
import { createPost } from './post.js';
import { paint } from './overlay.js';
import { add, sub, mul, cross, norm, dot, clamp, mix, smooth, wob, ground } from './maths.js';

const $ = (id) => document.getElementById(id), note = $('note'), glc = $('gl'), ink = $('ink'), ctx = ink.getContext('2d'), stage = $('stage');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!renderer.getContext().getExtension('EXT_color_buffer_float')) throw new Error('no float targets'); } catch { note.textContent = 'This browser can’t draw 3D here. Try Chrome, Edge, Firefox or Safari with hardware graphics turned on.'; throw new Error('WebGL 2 with float targets is needed'); }
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const world = createWorld(), post = createPost(renderer), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const st = { T: 0, play: !calm, fly: false, seeking: false, yaw: 0, pitch: 0, eyes: null, sharp: false, scale: 0.75, q: 0.8, ms: 20, cut: true };

// ---------- eyes ----------
let shown = [0, 0, 1], wipe = null; // wipe: { from, to, at }
const eyeNow = () => (wipe ? wipe.to : st.fly ? st.eyes ?? 0 : st.eyes ?? S.eyesAt(st.T)[1]);
function setEyes(to) { const from = eyeNow(); if (from === to) return; st.eyes = to; wipe = { from, to, at: performance.now() }; markEyes(); }
function markEyes() { const b = eyeNow(); $('human').setAttribute('aria-pressed', !b); $('bee').setAttribute('aria-pressed', !!b); $('eyes').classList.toggle('isBee', !!b); $('sharp').hidden = !b; }
$('human').onclick = () => setEyes(0); $('bee').onclick = () => setEyes(1);
$('sharp').onclick = () => { st.sharp = !st.sharp; $('sharp').setAttribute('aria-pressed', st.sharp); $('sharp').textContent = st.sharp ? 'Bee sharpness on' : 'Bee sharpness off'; };

// ---------- the film's controls ----------
const icons = { pause: 'M7 5h4v14H7zM13 5h4v14h-4z', play: 'M8 5l11 7-11 7z', again: 'M12 5a7 7 0 1 0 7 7h-2a5 5 0 1 1-5-5v3l5-4-5-4z' }, seek = $('seek'); seek.max = S.E.end; let said = null;
function syncPlay() { const end = st.T >= S.E.end - 0.02; $('playIcon').setAttribute('d', st.play ? icons.pause : end ? icons.again : icons.play); $('play').setAttribute('aria-label', st.play ? 'Pause' : end ? 'Watch again' : 'Play'); }
function setPlay(p) { if (p && st.T >= S.E.end - 0.02) { st.T = 0; st.cut = true; } st.play = p; syncPlay(); syncSound(); }
function goTo(T, play) { if (st.fly) setFly(false); st.T = clamp(T, 0, S.E.end); st.yaw = st.pitch = 0; st.eyes = null; wipe = null; st.cut = true; if (play !== undefined) st.play = play; syncPlay(); syncSound(); markEyes(); }
$('play').onclick = () => { if (st.fly) goTo(st.T, true); else setPlay(!st.play); };
seek.oninput = () => { if (st.fly) setFly(false); st.seeking = true; st.T = +seek.value; st.eyes = null; wipe = null; st.cut = true; syncPlay(); markEyes(); }; seek.onchange = () => { st.seeking = false; syncSound(); };
const STOPS = S.CHAPTERS.filter((c) => c.name);
STOPS.forEach((c) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = `${c.at / S.E.end * 100}%`; b.setAttribute('aria-label', `Go to ${c.name}`); const s = document.createElement('span'); s.textContent = c.name; b.append(s); b.onclick = () => goTo(Math.max(0, c.at - 0.1), true); $('marks').append(b); });
const facts = (open) => { $('facts').hidden = !open; $('about').setAttribute('aria-expanded', open); if (open) $('closeFacts').focus(); else $('about').focus(); };
$('about').onclick = () => facts($('facts').hidden); $('closeFacts').onclick = () => facts(false);

// ---------- free flight ----------
const fl = { p: [0, 60, 40], yaw: 0, pitch: 0, roll: 0, v: 70, mx: 0, my: 0, keys: new Set(), t: 0, boost: false };
function setFly(on) { if (on === st.fly) return; if (on) { let v = S.viewAt(st.T); if (v.P[2] < 20) v = S.viewAt(9.6); fl.p = [...v.P]; fl.yaw = Math.atan2(v.f[0], v.f[2]); fl.pitch = Math.asin(clamp(v.f[1], -1, 1)); fl.roll = 0; fl.v = 60; fl.mx = fl.my = 0; st.eyes = eyeNow(); wipe = null; st.play = false; } else { st.eyes = null; wipe = null; } st.fly = on; st.cut = true; $('fly').setAttribute('aria-pressed', on); $('fly').textContent = on ? 'Back to the film' : 'Fly it yourself'; stage.classList.toggle('flying', on); $('hint').hidden = !on; syncPlay(); syncSound(); markEyes(); }
$('fly').onclick = () => setFly(!st.fly);
function flyStep(dt) { const k = fl.keys, tx = clamp(fl.mx + (k.has('right') ? 0.8 : 0) - (k.has('left') ? 0.8 : 0), -1, 1), ty = clamp(fl.my + (k.has('up') ? 0.7 : 0) - (k.has('down') ? 0.7 : 0), -1, 1); fl.t += dt;
  const want = k.has('stop') ? 6 : fl.boost || k.has('fast') ? 190 : 78; fl.v += (want - fl.v) * (1 - Math.exp(-dt * 2.4)); fl.yaw -= tx * Math.abs(tx) * dt * 1.7; fl.pitch += (clamp(ty * 0.95, -0.95, 0.8) - fl.pitch) * (1 - Math.exp(-dt * 2.6)); fl.roll += (tx * 0.42 - fl.roll) * (1 - Math.exp(-dt * 3));
  let f = [Math.sin(fl.yaw) * Math.cos(fl.pitch), Math.sin(fl.pitch), Math.cos(fl.yaw) * Math.cos(fl.pitch)]; let p = add(fl.p, f, fl.v * dt); const g = ground(p[0], p[2]); p[1] = clamp(p[1], g + 6, g + 420);
  { const dx = p[0] + 250, dz = p[2] - 550, d = Math.hypot(dx, dz), M = 1050; if (d > M) { p[0] = -250 + dx / d * M; p[2] = 550 + dz / d * M; const home = Math.atan2(-dx, -dz); let a = ((home - fl.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; fl.yaw += a * dt * 1.6; } }
  if (Math.abs(p[0]) < 25 && p[1] > S.F - 5 && p[1] < S.F + 32 && p[2] < 4 && p[2] > -47) { const out = [[4 - p[2], 2, 4], [p[2] + 47, 2, -47], [25 - p[0], 0, 25], [p[0] + 25, 0, -25], [S.F + 32 - p[1], 1, S.F + 32]].sort((a, b) => a[0] - b[0])[0]; p[out[1]] = out[2]; } fl.p = p; }
function flyView(aspect) { const t = 100 + fl.t; let f = [Math.sin(fl.yaw) * Math.cos(fl.pitch), Math.sin(fl.pitch), Math.cos(fl.yaw) * Math.cos(fl.pitch)], r = norm(cross(f, [0, 1, 0])), u = cross(r, f); const ro = fl.roll + 0.025 * wob(fl.t * 1.1, 3); f = norm(add(add(f, r, 0.014 * wob(fl.t * 1.6, 1)), u, 0.012 * wob(fl.t * 1.9, 2))); r = norm(cross(f, [0, 1, 0])); u = cross(r, f); return { t, P: add(fl.p, u, 0.5 * wob(fl.t * 2.1, 4)), f, r: add(mul(r, Math.cos(ro)), u, -Math.sin(ro)), u: add(mul(u, Math.cos(ro)), r, Math.sin(ro)), fov: (aspect < 1 ? 84 : 64) + 6 * smooth(80, 190, fl.v), aspect, focus: 14, aper: 0.0032, expo: 1, eyes: [0, 0, 1], fly: 1, legs: 0, walk: 0, sip: 0, waggle: 0, shutter: 0.35, speed: fl.v }; }

if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'Drag to steer. Add a second finger to speed up.';

// ---------- pointer and keys ----------
const fingers = new Map(); const aim = (x, y) => { const m = Math.min(innerWidth, innerHeight) * 0.5; const dz = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.06); fl.mx = clamp(dz((x - innerWidth / 2) / m), -1, 1); fl.my = clamp(dz(-(y - innerHeight * 0.45) / m), -1, 1); };
glc.addEventListener('pointerdown', (e) => { glc.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY]); if (st.fly && e.pointerType === 'mouse') fl.boost = true; if (st.fly && fingers.size === 2) fl.boost = true; });
glc.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (st.fly) { if (e.pointerType === 'mouse') aim(e.clientX, e.clientY); else if (f && fingers.size === 1) { fl.mx = clamp((e.clientX - f[2]) / 110, -1, 1); fl.my = clamp(-(e.clientY - f[3]) / 130, -1, 1); } return; } if (!f) return; st.yaw = clamp(st.yaw - (e.clientX - f[0]) * 0.0042, -2.6, 2.6); st.pitch = clamp(st.pitch + (e.clientY - f[1]) * 0.0036, -1.1, 1.1); f[0] = e.clientX; f[1] = e.clientY; });
const up = (e) => { fingers.delete(e.pointerId); fl.boost = fingers.size > 1; if (e.pointerType !== 'mouse') fl.mx = fl.my = 0; }; glc.addEventListener('pointerup', up); glc.addEventListener('pointercancel', up); glc.addEventListener('pointerleave', () => { if (!fingers.size) fl.mx = fl.my = 0; });
const KEY = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', Shift: 'fast', Control: 'stop' };
addEventListener('keydown', (e) => { const k = e.key; if (e.metaKey || e.altKey || (e.ctrlKey && k !== 'Control')) return; if (k === 'Escape') { if (!$('facts').hidden) return facts(false); if (st.fly) return setFly(false); } if (k === 'e' || k === 'E') return setEyes(eyeNow() ? 0 : 1); if (k === 'f' || k === 'F') return setFly(!st.fly); if (st.fly) { const q = KEY[k.length === 1 ? k.toLowerCase() : k]; if (q && e.target !== seek) { e.preventDefault(); fl.keys.add(q); } return; } if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlay(!st.play); } else if ((k === 'ArrowRight' || k === 'ArrowLeft') && e.target !== seek) { let i = -1; STOPS.forEach((c, j) => { if (st.T >= c.at - 0.2) i = j; }); const n = k === 'ArrowRight' ? i + 1 : i >= 0 && st.T - STOPS[i].at > 1.5 ? i : i - 1; if (STOPS[n]) goTo(STOPS[n].at - 0.1); } });
addEventListener('keyup', (e) => fl.keys.delete(KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key])); addEventListener('blur', () => fl.keys.clear());

// ---------- sound: worked out in a worker the first time it is asked for ----------
let ac = null, film = null, live = null, src = null, soundOn = false, making = false;
const halt = () => { if (src) { for (const s of src.all) { try { s.stop(); } catch { /* already over */ } } src = null; } };
const toBuf = ([L, R], sr) => { const b = ac.createBuffer(2, L.length, sr); b.copyToChannel(L, 0); b.copyToChannel(R, 1); return b; };
function syncSound() { halt(); if (!soundOn || !ac) return; if (st.fly) { if (!live) return; const mk = (b, g) => { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.loop = true; v.gain.value = g; s.connect(v); v.connect(ac.destination); s.start(); return { s, v }; }; const a = mk(live.air, 1), w = mk(live.wings, 0.0001); src = { all: [a.s, w.s], air: a, wings: w }; return; } if (!film || !st.play) return; const s = ac.createBufferSource(); s.buffer = film; s.connect(ac.destination); s.start(0, clamp(st.T, 0, S.E.end - 0.05)); src = { all: [s], film: true }; st.sync = [ac.currentTime, st.T]; }
const say = () => { $('sound').textContent = making ? 'Mixing…' : soundOn ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', soundOn); };
$('sound').onclick = () => { soundOn = !soundOn; ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (soundOn && !film && !making) { making = true; const w = new Worker(new URL('./sound-worker.js', import.meta.url), { type: 'module' }); w.onerror = () => { making = false; soundOn = false; $('sound').textContent = 'No sound'; }; w.onmessage = ({ data }) => { if (data.film) { film = toBuf([data.film.L, data.film.R], data.film.sr); making = false; say(); } else { live = { air: toBuf(data.loops.air, data.loops.sr), wings: toBuf(data.loops.wings, data.loops.sr) }; } syncSound(); if (film && live) w.terminate(); }; w.postMessage({ what: 'loops', sr: 44100 }); w.postMessage({ what: 'film', sr: 44100 }); } say(); syncSound(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else { last = performance.now(); syncSound(); } });

// ---------- frame ----------
let W = 0, H = 0, dpr = 1, last = performance.now(), hold = 0, prevM = null;
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); ink.width = Math.round(W * dpr); ink.height = Math.round(H * dpr); st.cut = true; }
addEventListener('resize', size); size();
function tick(now) {
  requestAnimationFrame(tick); const raw = now - last; last = now; const dt = Math.min(0.1, raw / 1000);
  if (st.fly) flyStep(dt); else if (st.play && !st.seeking) { const was = S.eyesAt(st.T)[1]; st.T += dt; if (src && src.film && st.sync) { const want = st.sync[1] + ac.currentTime - st.sync[0]; if (Math.abs(want - st.T) > 0.12) st.T = want; } if (st.T >= S.E.end) { st.T = S.E.end; setPlay(false); } if (S.eyesAt(st.T)[1] !== was) { if (st.eyes !== null && !wipe) st.eyes = null; } markEyes(); }
  if (!fingers.size && !st.fly && st.play) { const k = Math.exp(-dt * 1.1); st.yaw *= k; st.pitch *= k; }
  // keep it moving by trading pixels first, then flowers
  if (raw < 250) st.ms += (raw - st.ms) * 0.08; if (++hold > 36) { if (st.ms > 25 && (st.scale > 0.42 || st.q > 0.32)) { if (st.scale > 0.6 || st.q <= 0.32) st.scale = Math.max(0.42, st.scale * 0.85); else st.q = Math.max(0.32, st.q * 0.8); hold = 0; st.ms = 21; } else if (st.ms < 17.6 && st.scale < 1.15) { if (st.q < 1) st.q = Math.min(1, st.q * 1.15); else st.scale = Math.min(1.15, st.scale * 1.06); hold = 0; } }
  const cap = Math.min(1, 1920 / Math.max(W * dpr, H * dpr)), w = Math.max(64, Math.round(W * dpr * st.scale * cap / 4) * 4), h = Math.max(64, Math.round(H * dpr * st.scale * cap / 4) * 4);
  if (glc.width !== w || glc.height !== h) { renderer.setSize(w, h, false); st.cut = true; }
  const asp = W / H, view = st.fly ? flyView(asp) : S.viewAt(st.T, asp, { yaw: st.yaw, pitch: st.pitch });
  if (wipe) { const k = (now - wipe.at) / 1000 / S.WIPE; view.eyes = [wipe.from, wipe.to, clamp(k)]; if (k >= 1) { wipe = null; } } else if (st.eyes !== null) view.eyes = [st.eyes, st.eyes, 1];
  world.q = st.q; world.pose(view, { w, h, quality: st.q }); const m = world.matrixOf(view, w, h); post.render(world, w, h, { seed: (now / 16 | 0) % 97, prev: prevM && !st.cut ? prevM : m, shutter: clamp(0.4 * 24 * dt, 0, 0.8) / Math.max(1, 24 * dt) * 1.2, beeSharp: st.sharp && eyeNow() === 1, taps: st.q < 0.6 ? 20 : 34 }); prevM = m; st.cut = false;
  if (src && src.wings) { const s = clamp(fl.v / 190); src.wings.s.playbackRate.value = 0.94 + 0.16 * s + 0.05 * Math.max(0, fl.pitch); src.wings.v.gain.value += (0.32 + 0.34 * s - src.wings.v.gain.value) * Math.min(1, dt * 4); src.air.v.gain.value = 0.85 + 0.45 * s; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (!st.fly) paint(ctx, W, H, { T: st.T, view, lines: world.hive, bottom: $('bar').offsetHeight });
  if (document.activeElement !== seek || st.play) seek.value = st.T; seek.style.setProperty('--p', `${st.T / S.E.end * 100}%`);
  const c = st.fly ? null : S.captionAt(st.T); if (c && c !== said) { said = c; $('live').textContent = c.line; seek.setAttribute('aria-valuetext', c.line); }
}
syncPlay(); markEyes(); say();
Promise.all([document.fonts.load("400 16px 'Inter Tight'"), document.fonts.load("600 16px 'Inter Tight'")]).catch(() => {}).then(() => { last = performance.now(); requestAnimationFrame((n) => { tick(n); requestAnimationFrame(() => note.classList.add('gone')); }); });
