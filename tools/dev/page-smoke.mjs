// Runs js/app.js against a small stand-in for the browser, to catch runtime
// errors without one: real WebGL 2 from headless-gl, real 2D from canvas.
//   W=900 H=560 xvfb-run -a node tools/dev/page-smoke.mjs
import createGL from 'gl';
import { createCanvas } from '@napi-rs/canvas';
import { registerFonts } from '../fonts-node.mjs';
registerFonts();
const W = +(process.env.W || 480), H = +(process.env.H || 300), els = {}, win = {}, errors = []; let now = 0, rafs = [], glErr = 0, ctx3 = null;
function el(tag = 'div', id = '') {
  let w = W, h = H, c2 = null; const a = {}, l = {};
  return { tagName: tag.toUpperCase(), id, style: { setProperty() {} }, textContent: '', hidden: id === 'facts' || id === 'sharp' || id === 'hint', value: 0, offsetHeight: 60, kids: [], closest: () => null, classList: { add() {}, remove() {}, toggle() {} }, l, a,
    addEventListener(t, f) { l[t] = f; }, setAttribute(k, v) { a[k] = String(v); }, getAttribute: (k) => a[k], append(...k) { this.kids.push(...k); }, focus() {}, setPointerCapture() {}, closest: () => null, removeEventListener() {},
    get width() { return w; }, set width(v) { w = v; c2 = null; }, get height() { return h; }, set height(v) { h = v; c2 = null; },
    getContext(t) { if (t === '2d') return (c2 ||= createCanvas(w, h).getContext('2d')); if (t === 'webgl2') return (ctx3 ||= createGL(W * 2, H * 2, { antialias: false }, { contextType: 'webgl2' })); return null; } };
}
const g = globalThis; g.self = g; g.window = g; g.innerWidth = W; g.innerHeight = H; g.devicePixelRatio = 1; g.matchMedia = () => ({ matches: false });
g.document = { hidden: false, activeElement: null, getElementById: (i) => (els[i] ||= el(i === 'gl' || i === 'ink' ? 'canvas' : i === 'seek' ? 'input' : 'div', i)), createElement: (t) => el(t), createElementNS: (n, t) => el(t), addEventListener(t, f) { win['doc:' + t] = f; }, fonts: { load: async () => [] } };
g.addEventListener = (t, f) => { win[t] = f; }; g.requestAnimationFrame = (f) => rafs.push(f); Object.defineProperty(g, 'performance', { value: { now: () => now }, configurable: true });
const node = () => ({ connect() {}, start() {}, stop() {}, gain: { value: 0 }, playbackRate: { value: 1 } }); g.AudioContext = class { get currentTime() { return now / 1000; } destination = {}; resume() {} createBuffer() { return { copyToChannel() {} }; } createBufferSource() { return node(); } createGain() { return node(); } };
g.Worker = class { terminate() {} postMessage(d) { const f = () => new Float32Array(9); setTimeout(() => this.onmessage({ data: d.what === 'film' ? { film: { L: f(), R: f(), sr: 44100 } } : { loops: { air: [f(), f()], wings: [f(), f()], sr: 44100 } } }), 0); } };
process.on('uncaughtException', (e) => { errors.push(e); console.error(e); }); process.on('unhandledRejection', (e) => { errors.push(e); console.error(e); });
await import('../../js/app.js'); await new Promise((r) => setTimeout(r, 5));
const tick = (n, ms = 33) => { for (let i = 0; i < n; i++) { now += ms; const r = rafs; rafs = []; r.forEach((f) => f(now)); if (ctx3) { const e = ctx3.getError(); if (e) glErr++; } } }, ok = (name, v) => { if (!v) errors.push(name); console.log(v ? 'ok  ' : 'FAIL', name); };
tick(3); const seek = els.seek, G = els.gl.l, key = (k, t = 'BODY') => win.keydown({ key: k, target: { tagName: t }, preventDefault() {} });
els.sound.onclick(); await new Promise((r) => setTimeout(r, 20)); tick(2); ok('sound turns on', els.sound.textContent === 'Sound on');
els.bee.onclick(); tick(4); ok('bee eyes on', els.bee.a['aria-pressed'] === 'true' && !els.sharp.hidden); els.sharp.onclick(); tick(2); els.sharp.onclick(); els.human.onclick(); tick(30); ok('human eyes back', els.human.a['aria-pressed'] === 'true');
els.about.onclick(); tick(1); ok('facts open', !els.facts.hidden); els.closeFacts.onclick();
for (const b of els.marks.kids) { b.onclick(); tick(2); }
for (let t = 0; t <= 62; t += 4) { seek.value = t; seek.oninput(); tick(1); } seek.onchange(); seek.value = 17; seek.oninput(); tick(1); ok('the film picks its own eyes', els.bee.a['aria-pressed'] === 'true');
els.fly.onclick(); tick(3); ok('flying', els.fly.a['aria-pressed'] === 'true' && !els.hint.hidden); G.pointermove({ pointerId: 1, pointerType: 'mouse', clientX: W * 0.9, clientY: H * 0.2 }); G.pointerdown({ pointerId: 1, pointerType: 'mouse', clientX: W * 0.9, clientY: H * 0.2 }); tick(25, 90); G.pointerup({ pointerId: 1, pointerType: 'mouse' }); G.pointermove({ pointerId: 1, pointerType: 'mouse', clientX: W * 0.5, clientY: H * 0.9 }); tick(12, 90); key('e'); tick(3); key('Shift'); key('a'); tick(10, 90); win.keyup({ key: 'a' }); win.keyup({ key: 'Shift' }); key('Escape'); tick(2); ok('back to the film', els.fly.a['aria-pressed'] === 'false');
G.pointerdown({ pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 100 }); for (let i = 0; i < 3; i++) { G.pointermove({ pointerId: 1, pointerType: 'touch', clientX: 100 + i * 20, clientY: 100 + i * 6 }); tick(1); } G.pointerup({ pointerId: 1, pointerType: 'touch' });
for (const k of [' ', ' ', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'Escape']) { key(k); tick(1); }
seek.value = 62.3; seek.oninput(); seek.onchange(); if (els.play.a['aria-label'] === 'Play') els.play.onclick(); tick(8); ok('it ends', els.play.a['aria-label'] === 'Watch again'); els.play.onclick(); tick(2); win.resize(); tick(1);
if (process.env.SHOT) { const { writeFileSync } = await import('fs'); const shot = (n) => { const w = els.gl.width, h = els.gl.height, px = new Uint8Array(w * h * 4), c = createCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); ctx3.readPixels(0, 0, w, h, ctx3.RGBA, ctx3.UNSIGNED_BYTE, px); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); x.drawImage(els.ink.getContext('2d').canvas, 0, 0, w, h); writeFileSync(`/tmp/shot-${n}.jpg`, c.toBuffer('image/jpeg', 90)); }; els.fly.onclick(); tick(12, 60); shot('fly'); els.bee.onclick(); tick(16, 80); els.sharp.onclick(); tick(2); shot('sharp'); els.sharp.onclick(); key('Escape'); seek.value = 17; seek.oninput(); tick(3); shot('film'); }
console.log(`${errors.length} errors, ${glErr} GL errors`); process.exit(errors.length || glErr ? 1 : 0);
