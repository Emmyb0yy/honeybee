// The sound, worked out sample by sample from the same flight as the picture.
// No recordings and no music: your own wings, the hive, the air over the meadow,
// the bees around you, and the small things your feet and tongue touch.
// Every layer is built from many slightly unsteady voices, so nothing drones.
import * as S from './story.js';
import { rng, wob, clamp, mix, smooth, dot, sub, len, TAU } from './maths.js';
const { E } = S;
export const LAYERS = ['wings', 'hive', 'air', 'birds', 'bees', 'touch', 'dance'];
const hush = (t) => 1 - 0.86 * smooth(31.0, 32.4, t) * (1 - smooth(E.strike - 0.02, E.strike + 0.05, t)); // everything holds its breath for the spider
const inside = (t) => { const p = S.posAt(t); return 1 - smooth(-7, 9, p[2]); };

/** A wing voice: harmonics that breathe, plus air chopped by the beat. step(f, bright) gives one sample. */
function wing(sr, r, det = 1) {
  const H = 14, amp = new Float32Array(H), tgt = new Float32Array(H); let ph = r(), n1 = 0, n2 = 0, hp = 0, drift = 0, dv = 0, c = 0, flut = 0, ft = 0;
  const base = [1, 0.80, 0.52, 0.42, 0.27, 0.22, 0.15, 0.12, 0.085, 0.065, 0.045, 0.034, 0.025, 0.018]; for (let i = 0; i < H; i++) amp[i] = tgt[i] = base[i];
  const kA = 1 - Math.exp(-TAU * 5 / sr), kD = 1 - Math.exp(-TAU * 3 / sr), kF = 1 - Math.exp(-TAU * 22 / sr);
  return (f, bright) => { if (c-- <= 0) { c = Math.floor(sr * (0.018 + 0.03 * r())); const i = Math.floor(r() * H); tgt[i] = base[i] * (0.45 + 1.1 * r()); dv = (r() - 0.5) * 0.030; ft = (r() - 0.5) * 0.030; } drift += (dv - drift) * kD; flut += (ft - flut) * kF; ph += f * det * (1 + drift + flut) / sr; if (ph > 1) ph -= 1; let x = 0; const N = f > 0 ? H : 0; for (let i = 0; i < N; i++) { amp[i] += (tgt[i] - amp[i]) * kA; x += amp[i] * (i < 2 ? 1 : bright) * SIN[((ph * (i + 1) * 4096 + i * i * 137) | 0) & 4095]; } const w = r() * 2 - 1; n1 += (w - n1) * 0.42; n2 += (n1 - n2) * 0.30; hp += (n2 - hp) * 0.05; const chop = 0.5 - 0.5 * SIN[((ph * 2 * 4096) | 0) & 4095]; return x * 0.30 + (n2 - hp) * chop * chop * 1.5 * bright; };
}
const SIN = new Float32Array(4096); for (let i = 0; i < 4096; i++) SIN[i] = Math.sin(i / 4096 * TAU);
/** A slow curve sampled 100 times a second, read back smoothly. */
const slow = (f, end) => { const n = Math.ceil(end * 100) + 3, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / 100); return (t) => { const x = t * 100, i = Math.min(n - 2, x | 0), k = x - i; return a[i] * (1 - k) + a[i + 1] * k; }; };

/** Smooth meadow air for n samples: a soft low body, grass a little above it, both swelling slowly. */
function airInto(L, R, sr, gain, seed = 5) { for (const [ch, s] of [[L, 0], [R, 1]]) { const r = rng(seed + s * 17); let a = 0, b = 0, c = 0, d = 0, e = 0, g = 0, h = 0, q = 0; const n = ch.length, k1 = 1 - Math.exp(-TAU * 420 / sr), k2 = 1 - Math.exp(-TAU * 90 / sr), k3 = 1 - Math.exp(-TAU * 5200 / sr), k4 = 1 - Math.exp(-TAU * 1900 / sr); let gust = 0.5, leaf = 0.5, gT = 0.5, lT = 0.5; for (let i = 0; i < n; i++) { const t = i / sr; if (i % 64 === 0) { gT = 0.62 + 0.30 * wob(t * 0.23 + s * 0.35, seed + 3) + 0.14 * wob(t * 0.71 + s * 0.6, seed + 4); lT = Math.max(0, 0.30 + 0.45 * wob(t * 0.31 + s * 0.3, seed + 3) + 0.30 * wob(t * 3.1 + s * 5, seed + 6)); } gust += (gT - gust) * 0.01; leaf += (lT - leaf) * 0.01; const w = r() * 2 - 1; a += (w - a) * k1; b += (a - b) * k1; c += (b - c) * k2; d += (w - d) * k3; e += (d - e) * k3; g += (e - g) * k4; q += (g - q) * k4; h = e - q; ch[i] += gain(t) * ((b - c) * gust * 0.62 + h * leaf * 0.050); } } }

export function synth(sr = 48000, only = '', end = E.end) {
  const n = Math.ceil(end * sr), L = new Float32Array(n), R = new Float32Array(n), want = (k) => !only || only === k; const lay = () => [new Float32Array(n), new Float32Array(n)];
  const mixIn = (l, g = 1) => { for (let i = 0; i < n; i++) { L[i] += l[0][i] * g; R[i] += l[1][i] * g; } };
  const cIn = slow(inside, end), cHush = slow(hush, end), cFly = slow((t) => S.flying(t), end), cSp = slow((t) => S.speedAt(clamp(t, 0.1, E.end - 0.1)), end);
  const put = (l, t0, dur, pan, fn) => { const k0 = Math.floor(t0 * sr), a = Math.cos(pan * 1.5708), b = Math.sin(pan * 1.5708); for (let i = 0; i < dur * sr; i++) { const k = k0 + i; if (k < 0) continue; if (k >= n) break; const x = fn(i / sr); l[0][k] += x * a; l[1][k] += x * b; } };
  // ---------- your own wings ----------
  if (want('wings')) { const l = lay(), r = rng(101), A = wing(sr, r, 0.9965), B = wing(sr, r, 1.0045);
    const lev = slow((t) => { const f = S.flying(t), sp = clamp(S.speedAt(clamp(t, 0.1, E.end - 0.1)) / 150); const since = t < 26 ? t - 7.6 : t < 48 ? t - 28.7 : t - 55.4; const tire = 0.46 + 0.54 * Math.exp(-Math.max(0, since) / 1.8); const jump = 0.75 * smooth(E.strike + 0.02, E.strike + 0.10, t) * (1 - smooth(E.strike + 0.4, 37.5, t)); return Math.pow(f, 1.4) * (0.60 + 0.40 * sp) * (tire + jump) * (0.42 + 0.58 * hush(t)) * (1 - 0.35 * smooth(20.5, 22.4, t) * (1 - smooth(23.4, 24, t))); }, end);
    const pit = slow((t) => { const f = S.flying(t), sp = clamp(S.speedAt(clamp(t, 0.1, E.end - 0.1)) / 150); return (150 + 80 * Math.pow(f, 0.6)) * (0.985 + 0.085 * sp + 0.012 * wob(t * 1.7, 6)) * (1 + 0.16 * smooth(E.strike + 0.02, E.strike + 0.12, t) * (1 - smooth(E.strike + 0.5, E.strike + 2.2, t))); }, end); let p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, g = lev(t); if (g < 1e-4) continue; const f = pit(t), br = 0.50 + 0.5 * g; const a = A(f, br), b = B(f, br); p1 += (a - p1) * 0.33; p2 += (b - p2) * 0.33; l[0][i] = g * (p1 * 0.82 + p2 * 0.42); l[1][i] = g * (p2 * 0.82 + p1 * 0.42); } mixIn(l, 0.155); }
  // ---------- the hive: many bees, heard through wax and wood ----------
  if (want('hive')) { const l = lay(), r = rng(202), V = 26; for (let v = 0; v < V; v++) { const f0 = 178 + 105 * Math.pow(r(), 0.8), pan = r(), sd = r() * 99, a = Math.cos(pan * 1.5708), b = Math.sin(pan * 1.5708), am = 0.35 + 0.65 * r(); let ph = r(), e = 0, eT = 0, f = f0; for (let i = 0; i < n; i++) { const t = i / sr; if (i % 96 === 0) { eT = cIn(t) * am * Math.max(0, 0.55 + 0.75 * wob(t * (0.35 + 0.02 * v) + sd, 2)); f = f0 * (1 + 0.035 * wob(t * 0.6 + sd, 3) + 0.012 * wob(t * 4.1 + sd, 5)); } if (e < 1e-5 && eT < 1e-4) { e = 0; i += 95 - (i % 96); continue; } e += (eT - e) * 0.012; ph += f / sr; if (ph > 1) ph -= 1; const x = SIN[(ph * 4096) & 4095] + 0.52 * SIN[(ph * 8192 + 700) & 4095] + 0.30 * SIN[(ph * 12288 + 1900) & 4095] + 0.10 * SIN[(ph * 16384 + 300) & 4095]; l[0][i] += x * e * a; l[1][i] += x * e * b; } }
    for (const [ch, s] of [[l[0], 0], [l[1], 1]]) { let a = 0, b = 0, nz = 0, n2 = 0; const r2 = rng(210 + s); for (let i = 0; i < n; i++) { const t = i / sr, k = cIn(t); if (k < 1e-4) { ch[i] = 0; continue; } const open = i % 32 === 0 ? 1 : 1; const near = 0.080 + 0.05 * k * open; const w = r2() * 2 - 1; nz += (w - nz) * 0.16; n2 += (nz - n2) * 0.05; const x = ch[i] + (nz - n2) * 0.9 * k * (0.7 + 0.3 * wob(t * 7 + s, 8)); a += (x - a) * near; b += (a - b) * (near * 2.2); ch[i] = b; } }
    // the box answers back: a small wooden room
    for (const [ch, taps] of [[l[0], [0.0031, 0.0047, 0.0083, 0.0127]], [l[1], [0.0037, 0.0053, 0.0089, 0.0113]]]) { const dry = ch.slice(); for (const s of taps) { const d = Math.floor(s * sr); for (let i = d; i < n; i++) ch[i] += dry[i - d] * 0.30; } } mixIn(l, 0.025); }
  // ---------- the air over the meadow ----------
  if (want('air')) { const l = lay(); airInto(l[0], l[1], sr, slow((t) => (1 - 0.93 * inside(t)) * (0.25 + 0.75 * hush(t)) * (1 + 0.55 * clamp(S.speedAt(clamp(t, 0.1, E.end - 0.1)) / 170) * S.flying(t)) * (1 - 0.35 * smooth(23, 24, t) * (1 - smooth(28.4, 29, t))), end)); mixIn(l, 0.35);
    // a grasshopper or two, far off to one side: dry little bursts
    const g = lay(), r = rng(330); for (const [t0, p] of [[12.2, 0.8], [14.6, 0.78], [25.6, 0.22], [27.4, 0.24], [39.6, 0.85], [59.6, 0.2]]) { for (let k = 0; k < 9; k++) { let a = 0, b = 0; const w = 1 - Math.abs(k - 4) / 6; put(g, t0 + k * 0.062, 0.045, p, (t) => { const x = r() * 2 - 1; a += (x - a) * 0.62; b += (a - b) * 0.40; return (a - b) * Math.sin(Math.PI * t / 0.045) * w * cHush(t0); }); } } mixIn(g, 0.013); }
  // ---------- birds, a long way off ----------
  if (want('birds')) { const l = lay(), r = rng(404); const note = (t0, d, f0, f1, g, pan, tr = 0, tf = 30) => { let p = 0; put(l, t0, d, pan, (t) => { const u = t / d; p += (mix(f0, f1, u * u * (3 - 2 * u)) * (1 + tr * Math.sin(TAU * tf * t))) / sr; return (SIN[((p % 1) * 4096) & 4095] + 0.10 * SIN[((p * 2 % 1) * 4096) & 4095]) * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 1.3) * g; }); };
    const tit = (t, p, g) => { for (let i = 0; i < 4; i++) { note(t + i * 0.34, 0.11, 4550, 4480, g, p); note(t + i * 0.34 + 0.15, 0.13, 3420, 3380, g * 0.9, p); } };
    const black = (t, p, g) => { const N = [[0, 0.24, 2050, 2380], [0.30, 0.20, 2380, 1820], [0.55, 0.34, 1780, 1980], [1.05, 0.16, 2550, 2200], [1.26, 0.28, 2000, 1690]]; for (const [d, L2, a, b] of N) note(t + d, L2, a, b, g, p, 0.004, 26); note(t + 1.62, 0.16, 4300, 5200, g * 0.35, p, 0.05, 48); };
    const lark = (t, p, g) => { let u = 0; while (u < 2.4) { const f = 3100 + 1900 * r(), d = 0.045 + 0.06 * r(); note(t + u, d, f, f * (0.86 + 0.3 * r()), g * (0.5 + 0.5 * r()), p, 0.02, 60); u += d + 0.02 + 0.03 * r(); } };
    tit(9.2, 0.20, 0.8); black(11.6, 0.82, 0.8); lark(15.6, 0.35, 0.50); tit(18.4, 0.85, 0.55); black(24.4, 0.15, 0.70); lark(28.9, 0.75, 0.42); lark(37.2, 0.25, 0.55); black(39.4, 0.80, 0.85); tit(41.0, 0.3, 0.6); black(56.9, 0.22, 0.8); tit(59.3, 0.78, 0.6); lark(60.0, 0.4, 0.45);
    for (const ch of l) { let a = 0; const dry = new Float32Array(n); for (let i = 0; i < n; i++) { a += (ch[i] - a) * 0.40; dry[i] = a; } ch.set(dry); } for (const [ch, o, taps] of [[l[0], l[1], [0.061, 0.097, 0.149, 0.211, 0.293]], [l[1], l[0], [0.053, 0.109, 0.163, 0.227, 0.311]]]) { const dry = o.slice(); taps.forEach((s, k) => { const d = Math.floor(s * sr); for (let i = d; i < n; i++) ch[i] += dry[i - d] * 0.24 * Math.pow(0.72, k); }); }
    for (let i = 0; i < n; i++) { const t = i / sr, g = (1 - cIn(t)) * cHush(t); l[0][i] *= g; l[1][i] *= g; } mixIn(l, 0.030); }
  // ---------- other bees: the one you follow, and the ones that pass ----------
  if (want('bees')) { const l = lay(), r = rng(505); const voice = (t0, t1, f0, at) => { const W = wing(sr, r, 1), pos = slow((t) => { const p = at(t); return p[0]; }, end), gg = slow((t) => t < t0 || t > t1 ? 0 : at(t)[1], end), dop = slow((t) => 1 + clamp((at(t - 0.02)[2] - at(t + 0.02)[2]) / 0.04 / 34000 * 60, -0.05, 0.05), end); let lp = 0, l2 = 0; for (let i = Math.floor(t0 * sr); i < Math.min(n, t1 * sr); i++) { const t = i / sr, g = gg(t); if (g < 1e-5) continue; const x = W(f0 * dop(t) * (1 + 0.015 * wob(t * 2.3, f0)), 0.5 + 0.5 * Math.min(1, g)); const k = 0.10 + 0.32 * Math.min(1, g); lp += (x - lp) * k; l2 += (lp - l2) * k * 1.4; const p = pos(t); l[0][i] += l2 * g * Math.cos(p * 1.5708); l[1][i] += l2 * g * Math.sin(p * 1.5708); } };
    voice(7.9, 21, 236, (t) => { const k = smooth(18.2, 21, t), d = 5.4 + 1.3 * wob(t * 0.8, 1) + 95 * k * k, x = 2.3 * wob(t * 0.62, 2) + 0.4 + 55 * k * k; return [clamp(0.5 + x / d * 0.75, 0.08, 0.92), smooth(7.9, 9.4, t) * 0.62 * Math.pow(5 / Math.max(3, Math.hypot(d, x)), 1.1), Math.hypot(d, x)]; });
    for (const [tc, side, miss, v, f] of [[10.4, 1, 9, 120, 222], [13.3, -1, 7, 140, 244], [16.9, 1, 8, 130, 228], [24.9, -1, 14, 60, 214], [27.3, 1, 11, 70, 251], [30.6, 1, 10, 110, 232], [38.9, -1, 8, 170, 226], [40.9, 1, 7, 150, 247], [42.1, -1, 8, 90, 219], [56.7, 1, 7, 90, 238]]) voice(tc - 1.3, tc + 1.3, f, (t) => { const x = (t - tc) * v, d = Math.hypot(x, miss); return [clamp(0.5 + side * (0.42 - 0.22 * Math.min(1, Math.abs(x) / 90))), 1.1 * Math.pow(miss / d, 1.35) * smooth(1.3, 0.8, Math.abs(t - tc)) * 0.55, d]; });
    for (let i = 0; i < 9; i++) { const sd = i * 1.7; voice(55.6 + i * 0.12, E.end, 212 + 5.5 * i, (t) => [clamp(0.5 + 0.55 * wob(t * 0.5 + sd, i) + 0.10 * (i % 2 ? 1 : -1), 0.04, 0.96), 0.24 * smooth(55.6 + i * 0.12, 57.2 + i * 0.1, t) * (0.6 + 0.5 * wob(t * 0.7 + sd, i + 20)), 20 + 8 * wob(t * 0.7 + sd, i + 20)]); }
    mixIn(l, 0.135); }
  // ---------- touch: feet, petals, tongue, spider ----------
  if (want('touch')) { const l = lay(), r = rng(606); const tap = (t0, f, d, g, pan = 0.5, nz = 0.5) => { let p = 0, a = 0, b = 0; const k = 1 - Math.exp(-TAU * f * 5 / sr); put(l, t0, d * 6, pan, (t) => { p += f * (1 + 0.6 * Math.exp(-t / 0.006)) / sr; const w = r() * 2 - 1; a += (w - a) * k; b += (a - b) * 0.08; return (SIN[((p % 1) * 4096) & 4095] * Math.exp(-t / d) + (a - b) * nz * Math.exp(-t / (d * 0.45))) * Math.min(1, t / 0.0012) * g; }); };
    const steps = (ta, tb, g, f) => { let k = 0; for (let t = ta; t < tb; t += Math.PI / 9 / 3 * (0.85 + 0.3 * r())) { tap(t, f * (0.8 + 0.5 * r()), 0.009 + 0.005 * r(), g * (0.45 + 0.75 * r()), k % 2 ? 0.30 + 0.1 * r() : 0.60 + 0.1 * r(), 0.8); k++; } };
    steps(0.7, 6.9, 0.075, 720); steps(43.5, 45.3, 0.075, 720); steps(46.8, 47.4, 0.05, 700); steps(48.5, 49.9, 0.055, 720); steps(51.05, 52.6, 0.055, 720); steps(53.2, 55.2, 0.075, 720);
    // others on the comb, all round
    for (const [a, b] of [[0.2, 7], [43.6, 55.4]]) for (let t = a; t < b; t += 0.035 + 0.09 * r()) tap(t, 900 + 1100 * r(), 0.004 + 0.004 * r(), 0.016 * r() * r() * inside(t), r(), 1.0);
    // landing: the petal gives, then settles
    tap(E.land - 0.10, 165, 0.055, 0.20, 0.42, 0.25); tap(E.land - 0.02, 190, 0.045, 0.16, 0.60, 0.25); tap(E.land + 0.16, 128, 0.060, 0.07, 0.5, 0.1); for (const [t, p] of [[23.6, 0.35], [23.9, 0.64], [24.5, 0.4], [25.0, 0.62], [25.3, 0.38], [28.3, 0.6], [28.45, 0.4]]) tap(t, 330 + 160 * r(), 0.016, 0.07, p, 0.8);
    // petals brushing under the feet, dry pollen grains
    for (let t = 24.0; t < 28.4; t += 0.05 + 0.13 * r()) tap(t, 1900 + 2200 * r(), 0.0022 + 0.002 * r(), 0.030 * r(), 0.2 + 0.6 * r(), 0.7);
    // the sip: small wet laps, each a drop closing over itself
    for (let t = 25.95, k = 0; t < 28.05; t += 0.205 + 0.035 * r(), k++) { const f = 520 + 170 * r(); let p = 0, a = 0; put(l, t, 0.11, 0.47 + 0.06 * r(), (u) => { p += (f + 900 * smooth(0, 0.05, u)) / sr; a += ((r() * 2 - 1) - a) * 0.20; return (SIN[((p % 1) * 4096) & 4095] * Math.exp(-u / 0.018) * smooth(0, 0.004, u) + a * 0.30 * Math.exp(-u / 0.012)) * 0.150; }); }
    // brushing past leaves in flight: a few light flicks, never a rush
    for (let t = 9.2; t < 20.5; t += 0.45 + 0.9 * r()) { const p = r() < 0.5 ? 0.08 + 0.12 * r() : 0.80 + 0.12 * r(); for (let k = 0; k < 3; k++) tap(t + k * 0.021 * (1 + r()), 1100 + 900 * r(), 0.005 + 0.004 * r(), 0.030 * (0.5 + 0.5 * r()), p, 1.4); }
    // the spider: four dry feet, then the snap of the jump
    for (const [t, g] of [[33.42, 0.030], [33.55, 0.022], [33.72, 0.036], [33.86, 0.026]]) tap(t, 1500, 0.004, g, 0.45 + 0.06 * r(), 1.0); tap(E.strike, 92, 0.075, 0.42, 0.5, 0.35); for (let k = 0; k < 7; k++) tap(E.strike + 0.05 + k * 0.027, 640 + 700 * r(), 0.007, 0.115 * (1 - k * 0.09), 0.2 + 0.6 * r(), 1.2); tap(E.strike + 0.27, 210, 0.03, 0.20, 0.45, 0.8);
    // back at the hive: wood underfoot
    tap(43.02, 140, 0.05, 0.14, 0.4, 0.3); tap(43.12, 155, 0.045, 0.12, 0.6, 0.3);
    for (const [ch, taps] of [[l[0], [0.0041, 0.0092]], [l[1], [0.0053, 0.0081]]]) { const dry = ch.slice(); for (const s of taps) { const d = Math.floor(s * sr); for (let i = d; i < n; i++) ch[i] += dry[i - d] * 0.35 * cIn(i / sr); } } mixIn(l, 0.80); }
  // ---------- the dance: short pulses of wing sound, one to each swing of the tail ----------
  if (want('dance')) { const l = lay(), r = rng(707); for (const r0 of S.DANCE.runs) { for (let t = r0 + 0.02, k = 0; t < r0 + 1.0; t += 1 / 30, k++) { const f = 268 + 10 * (r() - 0.5), pan = k % 2 ? 0.38 : 0.62, g = smooth(0, 0.12, t - r0) * (1 - smooth(0.88, 1.02, t - r0)); let p = r(); put(l, t, 0.024, pan, (u) => { p += f / sr; const q = p % 1; return (SIN[(q * 4096) & 4095] + 0.62 * SIN[(q * 8192) & 4095] + 0.40 * SIN[(q * 12288) & 4095] + 0.22 * SIN[(q * 20480) & 4095]) * Math.pow(Math.sin(Math.PI * u / 0.024), 1.2) * g; }); } } for (const [ch, taps] of [[l[0], [0.0033, 0.0071, 0.0117]], [l[1], [0.0039, 0.0063, 0.0131]]]) { const dry = ch.slice(); for (const s of taps) { const d = Math.floor(s * sr); for (let i = d; i < n; i++) ch[i] += dry[i - d] * 0.30; } } mixIn(l, 0.080); }

  const soft = (x) => { const a = Math.abs(x); return a < 0.5 ? x : Math.sign(x) * (0.5 + 0.35 * Math.tanh((a - 0.5) / 0.35)); };
  for (let i = 0; i < n; i++) { const t = i / sr, f = 1.75 * smooth(0, 0.9, t) * (1 - smooth(E.end - 1.3, E.end - 0.05, t)); L[i] = soft(L[i] * f); R[i] = soft(R[i] * f); }
  return { L, R, sr };
}
/** Two loops for free flight, made by the same voices: meadow air, and your wings at an even speed. */
export function loops(sr = 48000) {
  const fold = (L, x) => { const n = L.length - x, o = L.slice(0, n); for (let i = 0; i < x; i++) { const k = i / x; o[i] = L[i] * Math.sqrt(k) + L[n + i] * Math.sqrt(1 - k); } return o; };
  const n = 13 * sr, a = new Float32Array(n), b = new Float32Array(n); airInto(a, b, sr, () => 0.35 * 1.75); const r = rng(9), A = wing(sr, r, 0.9965), B = wing(sr, r, 1.0045), m = 7 * sr, c = new Float32Array(m), d = new Float32Array(m); let p1 = 0, p2 = 0; for (let i = 0; i < m; i++) { p1 += (A(230, 0.7) - p1) * 0.33; p2 += (B(230, 0.7) - p2) * 0.33; c[i] = (p1 * 0.82 + p2 * 0.42) * 0.155 * 1.75; d[i] = (p2 * 0.82 + p1 * 0.42) * 0.155 * 1.75; }
  return { air: [fold(a, sr), fold(b, sr)], wings: [fold(c, sr), fold(d, sr)], sr };
}
