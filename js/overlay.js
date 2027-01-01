// The few words on the picture: one caption at a time, the eye switch, and the
// labels that go with the dance. One painter for the page and for the film.
import * as S from './story.js';
import { add, sub, dot, norm, mul } from './maths.js';
const { E, smooth, clamp } = S;
export const font = { use(px, family = 'Inter Tight', weight = 400) { return `${weight} ${px}px "${family}"`; } };
const ease = (x) => x * x * (3 - 2 * x);
function wrap(ctx, text, max) { const out = []; let l = ''; for (const q of text.split(' ')) { const t = l ? l + ' ' + q : q; if (ctx.measureText(t).width > max && l) { out.push(l); l = q; } else l = t; } if (l) out.push(l); return out; }
function even(ctx, text, max) { const n = wrap(ctx, text, max).length; if (n < 2) return wrap(ctx, text, max); let a = max * 0.4, c = max; for (let i = 0; i < 12; i++) { const m = (a + c) / 2; if (wrap(ctx, text, m).length > n) a = m; else c = m; } return wrap(ctx, text, c); }
const dirTo = (d, v, W, H) => { const z = dot(d, v.f); if (z <= 0.02) return null; const t = Math.tan(v.fov * Math.PI / 360) * z; return [W / 2 + dot(d, v.r) / t * H / 2, H / 2 - dot(d, v.u) / t * H / 2]; };
export const project = (p, v, W, H) => dirTo(sub(p, v.P), v, W, H);
export const metrics = (W, H) => { const tall = H > W * 1.15, u = tall ? W / 420 : Math.min(H / 640, W / 900); return { tall, u, m: tall ? 30 * u : 44 * u }; };
function sunMark(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.lineTo(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12); ctx.stroke(); } }
/** The switch, drawn. k: 0 human, 1 bee. Returns its box. */
export function drawSwitch(ctx, x, y, u, k, a = 1) {
  const fs = 13.5 * u, w = 178 * u, h = 32 * u; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(16,20,14,.34)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); const kw = w / 2 - 3 * u, kx = x + 3 * u + (w / 2) * ease(clamp(k)) - (k > 0 ? 0 : 0); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(kx, y + 3 * u, kw, h - 6 * u, h / 2); ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font.use(fs, 'Inter Tight', 600); for (const [i, t] of [[0, 'Human eyes'], [1, 'Bee eyes']]) { const on = i ? ease(clamp(k)) : 1 - ease(clamp(k)); ctx.fillStyle = on > 0.5 ? '#1c2114' : 'rgba(255,255,255,.92)'; ctx.fillText(t, x + w * (0.25 + 0.5 * i), y + h / 2 + 0.6 * u); } ctx.restore(); return { x, y, w, h };
}
/** o: { T, view, film, captions, bottom } sizes in CSS pixels; bottom: room kept clear for the page's controls. */
export function paint(ctx, W, H, o) {
  const { T, view: v } = o, { tall, u, m } = metrics(W, H); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const soft = (b = 10) => { ctx.shadowColor = 'rgba(20,22,10,.55)'; ctx.shadowBlur = b * u; }, close = o.film ? 1 - smooth(E.end - 0.8, E.end - 0.1, T) : 1;
  const base = H - (o.bottom ?? 0) - (o.film ? (tall ? 158 * u : 44 * u) : tall ? 18 * u : 26 * u);
  // caption
  const c = o.captions === false ? null : S.captionAt(T);
  if (c) { const a = ease(clamp((T - c.at) / 0.45)) * (1 - ease(clamp((T - c.to) / 0.4))) * close; if (a > 0.003) { const fs = (tall ? 23 : 25) * u, max = tall ? W - 2 * m : W * 0.36; ctx.font = font.use(fs, 'Inter Tight', 600); const L = even(ctx, c.line, max), lh = fs * 1.22; const pad = 15 * u, bw = Math.max(...L.map((l) => ctx.measureText(l).width)) + pad * 2, bh = L.length * lh + pad * 1.45, x = tall ? (W - bw) / 2 : m, y = base - bh + (1 - ease(clamp((T - c.at) / 0.6))) * 8 * u; ctx.globalAlpha = a * 0.42; ctx.fillStyle = '#10140c'; ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 14 * u); ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = tall ? 'center' : 'left'; L.forEach((l, i) => ctx.fillText(l, tall ? W / 2 : x + pad, y + pad * 0.62 + fs * 0.94 + i * lh)); } }
  // the switch, only in the film; the page has a real one
  if (o.film) { const [a, b, k] = v.eyes, e = k >= 1 ? b : a + (b - a) * smooth(0, 0.35, k), w = 178 * u, op = smooth(8.6, 9.4, T) * (1 - smooth(43.2, 43.8, T)) + smooth(56.2, 57, T); if (op > 0.01) drawSwitch(ctx, tall ? (W - w) / 2 : W - m - w, tall ? 116 * u : H - 44 * u - 32 * u, u, e, op * close); }
  if (o.captions !== false) {
    ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineWidth = 1.8 * u; const fs = 15 * u; ctx.font = font.use(fs, 'Inter Tight', 600); ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; const off = 1 - smooth(52.7, 53.0, T), inside = (q, p = 24) => q && q[0] > p * u && q[0] < W - p * u && q[1] > p * u && q[1] < H - p * u;
    // on the comb
    if (T > 45 && T < 53.1 && o.lines) { const { O, LEN, x } = o.lines, up = [0, 1, 0]; soft(); const lab = (p, a, fn) => { const q = project(p, v, W, H); if (a > 0.01 && inside(q)) { ctx.globalAlpha = a * off; fn(q); } }; lab(add(O, up, LEN + 0.5), smooth(45.8, 46.2, T), (q) => sunMark(ctx, q[0], q[1], 12 * u)); lab(add(O, S.RUN, LEN + 0.45), smooth(47.8, 48.2, T), (q) => ctx.fillText('flowers', q[0], q[1])); lab(add(O, norm(add(up, S.RUN)), 5.75), smooth(47.1, 47.5, T), (q) => { ctx.font = font.use(19 * u, 'Inter Tight', 600); ctx.fillText('40°', q[0], q[1]); ctx.font = font.use(fs, 'Inter Tight', 600); }); }
    // the same angle, out in the open
    const a = smooth(56.8, 57.5, T) * (1 - smooth(59.9, 60.5, T)) * close; if (a > 0.01) { const el = 0.135, at = (g, e = el) => dirTo(norm([-Math.sin(g), Math.tan(e), Math.cos(g)]), v, W, H), n = 30, k = smooth(57.1, 58.1, T), s0 = at(0, 0.32), s1 = at(0, el - 0.02), p0 = at(S.TILT, 0.02), p1 = at(S.TILT, el), arc = []; for (let i = 0; i <= n * k; i++) { const q = at(S.TILT * i / n); if (q) arc.push(q); }
      for (const [col, w] of [['rgba(24,32,14,.62)', 5.4], ['#fff', 2.6]]) { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w * u; ctx.beginPath(); arc.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); if (k > 0.98 && p0 && p1) { ctx.moveTo(...p1); ctx.lineTo(...p0); ctx.moveTo(p0[0] - 7 * u, p0[1] - 9 * u); ctx.lineTo(...p0); ctx.lineTo(p0[0] + 7 * u, p0[1] - 9 * u); } ctx.stroke(); if (s0 && s1) { ctx.setLineDash([6 * u, 8 * u]); ctx.beginPath(); ctx.moveTo(...s0); ctx.lineTo(...s1); ctx.stroke(); ctx.setLineDash([]); } }
      const mid = at(S.TILT * 0.5, el + 0.055); if (inside(mid)) { ctx.globalAlpha = a * smooth(57.7, 58.1, T); ctx.font = font.use(23 * u, 'Inter Tight', 600); ctx.lineWidth = 4.5 * u; ctx.strokeStyle = 'rgba(24,32,14,.62)'; ctx.strokeText('40°', mid[0], mid[1]); ctx.fillText('40°', mid[0], mid[1]); } }
  }
  ctx.restore();
}
