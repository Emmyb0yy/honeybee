// The flight: one path from first frame to last, where the bee looks, which
// eyes it looks through, and the words. Everything is a function of film time.
import { add, sub, mul, dot, cross, norm, len, mix, mix3, clamp, smooth, curve, track, wob, ground, headOf, TAU } from './maths.js';
export { smooth, clamp, mix };
export const F = 42;                       // hive floor, cm above the grass roots
export const COMB = { x: -1.5, x2: 1.95, y0: F + 2.6, y1: F + 25, z0: -36, z1: -3.4 }; // two combs, faces towards each other
export const TILT = 40 * Math.PI / 180;    // the flowers lie 40 degrees right of the sun
export const SUN = norm([0.0, Math.tan(27 * Math.PI / 180), 1]);
export const PATCH = [-Math.sin(TILT), 0, Math.cos(TILT)];
export const E = { edge: 5.9, out: 7.7, wipe1: 15.0, land: 23.2, wipe2: 24.6, sip0: 25.6, sip1: 28.4, off: 28.8, still: 31.6, wipe3: 32.5, strike: 34.3, turn: 36.6, wipe4: 37.6, home: 43.3, dance: 45.4, danceEnd: 53.0, away: 56.0, wipe5: 58.9, end: 62.4 };
export const WIPE = 0.85;
export const WIPES = [[E.wipe1, 1], [E.wipe2, 0], [E.wipe3, 1], [E.wipe4, 0], [E.wipe5, 1]];
/** [from, to, progress] of the eyes at a film second. */
export function eyesAt(t) { let v = 0; for (const [a, to] of WIPES) { if (t < a) break; if (t < a + WIPE) return [v, to, (t - a) / WIPE]; v = to; } return [v, v, 1]; }

const mk = (sp, x, z, h, lx, lz, s, seed) => ({ sp, x, z, h, lx, lz, s, yaw: 0.4, seed, seed2: 0.5, sway: 0, rank: 0, hero: true, y: ground(x, z) });
export const HERO = mk(0, -560, 668, 40, 0.27, -0.32, 1.12, 0.31), DAISY = mk(1, -652, 752, 41, 0.33, -0.30, 1.38, 0.62);
const frameOf = (f, from) => { const { o, n } = headOf(f), a0 = sub(from, o), a = norm(sub(a0, mul(n, dot(a0, n)))); return { o, n, a, b: cross(n, a) }; };
const R = frameOf(HERO, [-470, 45, 560]), D = frameOf(DAISY, [-560, 48, 668]);
export const at = (f, a, n, b = 0) => add(add(add(f.o, f.a, a), f.n, n), f.b, b);
export { R, D };
/** Where the spider sits. */
export const SPIDER = { p: at(D, 1.75, 0.20, -0.35), n: D.n, f: norm(add(D.a, D.b, -0.12)) };

// ---------- the dance: up the comb is the sun, the run leans 40 degrees to the right ----------
const U3 = [0, 1, 0], S3 = [0, 0, -1], C = [COMB.x + 1.05, F + 13.2, -17.5];
export const RUN = norm(add(mul(U3, Math.cos(TILT)), S3, Math.sin(TILT))), SIDE = cross(RUN, [1, 0, 0]);
export const DANCE = { C, runs: [47.45, 50.0], run: 1.0, loop: 1.55, half: 1.5 };
function danceRaw(t) { const { runs, run, loop, half } = DANCE; let k = 0; while (k < runs.length - 1 && t >= runs[k + 1]) k++; const u = t - runs[k]; if (u < 0) return add(C, RUN, -half); if (u < run) return add(C, RUN, mix(-half, half, u / run)); const a = Math.min(1, (u - run) / loop) * Math.PI, s = k % 2 ? 1 : -1; return add(add(C, RUN, half * Math.cos(a)), SIDE, s * 1.7 * Math.sin(a)); }
export function dancePos(t) { let p = [0, 0, 0]; for (let i = -4; i <= 4; i++) p = add(p, danceRaw(t + i * 0.06), 1 / 9); return p; }
const danceDir = (t) => { let d = [0, 0, 0]; for (let i = -3; i <= 3; i++) { const u = Math.max(DANCE.runs[0] + 0.4, t + i * 0.10); d = add(d, norm(sub(dancePos(u + 0.06), dancePos(u - 0.06))), 1 / 7); } return norm(d); };
const LAST = DANCE.runs[1] + DANCE.run + DANCE.loop;
/** 1 while the tail waggles, else 0. */
export const waggle = (t) => DANCE.runs.reduce((a, r) => Math.max(a, smooth(r - 0.04, r + 0.08, t) * (1 - smooth(r + 0.92, r + 1.06, t))), 0);

// ---------- the path ----------
const cx = COMB.x + 1.05;
const P = [
  [0, [cx, F + 16, -27.5]], [2.2, [cx, F + 12.6, -20.5]], [4.4, [cx, F + 7.6, -11.6]], [E.edge, [cx + 0.1, F + 3.6, -5.6]], [6.8, [-0.1, F + 1.75, -3.0]], [E.out, [0, F + 1.45, 0.4]], [8.4, [-1.5, F + 3.6, 15]],
  [9.4, [-15, 44, 62]], [10.8, [-62, 37, 146]], [12.2, [-136, 29, 238]], [13.6, [-216, 25, 330]], [15, [-298, 30, 412]], [16.5, [-374, 26, 490]], [18, [-438, 31, 552]], [19.5, [-494, 43, 603]], [20.9, at(R, 21, 15, 2)], [22.1, at(R, 8.6, 7.4, 0.4)], [E.land, at(R, 3.7, 2.55)], [24.6, at(R, 3.55, 2.4, 0.1)], [E.sip0, at(R, 2.05, 1.95)], [E.sip1, at(R, 1.95, 1.8, 0.12)], [29.2, at(R, 3.6, 5.2)],
  [30.2, add(mix3(R.o, D.o, 0.42), [6, 12, -4])], [E.still, at(D, 11.5, 9.0, 1.0)], [33.2, at(D, 6.6, 5.0, 0.3)], [E.strike, at(D, 5.6, 3.9)], [34.52, at(D, 5.75, 3.95)], [34.95, at(D, 13, 9, 4.5)], [35.4, at(D, 26, 24, 12)], [E.turn, [-610, 112, 640]], [38, [-452, 158, 500]], [39.6, [-255, 128, 305]], [41.2, [-82, 74, 122]], [42.4, [-10, 47.5, 26]], [E.home, [-0.6, F + 1.9, 1.6]], [43.9, [-0.2, F + 1.9, -2.7]], [44.6, [cx, F + 6.4, -8.6]], [E.dance, add(C, RUN, -1.75)],
  [E.danceEnd, add(C, RUN, -1.5)], [54.2, [cx, F + 6.2, -9.0]], [55.0, [-0.2, F + 1.9, -3.2]], [55.6, [0, F + 1.6, 0.6]], [56.4, [-3, F + 6, 14]], [57.8, [-30, 58, 58]], [59.4, [-86, 47, 128]], [60.8, [-154, 42, 208]], [E.end, [-228, 47, 296]],
];
const spline = curve(P.map(([t, p]) => [t, p]));
export function posAt(t) { t = clamp(t, 0, E.end); const k = smooth(E.dance - 0.05, E.dance + 0.35, t) * (1 - smooth(E.danceEnd - 0.4, E.danceEnd + 0.1, t)); const p = spline(t); return k > 0 ? mix3(p, dancePos(t), k) : p; }
const ahead = (t, d = 0.6) => norm(sub(posAt(t + d), posAt(t)));
const to = (t, q) => norm(sub(q, posAt(t))), low = (v, k) => norm([v[0] - k, v[1], v[2]]); // low: tip the gaze to the comb underfoot
const L = [
  [0, low(norm([0, -0.42, 0.9]), 0.10)], [2.2, low(ahead(2.2), 0.06)], [4.2, low(ahead(4.2), 0.05)], [5.6, to(5.6, [0, F + 1.6, 3])], [6.8, to(6.8, [0, F + 1.7, 14])], [7.7, norm([0.02, 0.02, 1])], [8.6, norm([-0.14, 0.06, 1])],
  ...[9.4, 10.8, 12.2, 13.6, 15, 16.5, 18].map((t) => { const a = ahead(t, 0.9); return [t, norm([a[0], a[1] * 0.45 + 0.03, a[2]])]; }), [19.3, to(19.3, R.o)], [20.9, to(20.9, R.o)], [22.1, to(22.1, at(R, 0.1, 0.3))], [E.land, to(E.land, at(R, 0, 0.25))], [24.6, to(24.6, at(R, 0, 0.25))], [E.sip0, to(E.sip0, at(R, 0.35, 0.30))], [E.sip1, to(E.sip1, at(R, 0.3, 0.32, -0.2))], [29.1, to(29.1, at(R, -9, 4))],
  [30.2, to(30.2, D.o)], [E.still, to(E.still, D.o)], [33.2, to(33.2, at(D, 0.9, 0.3))], [E.strike, to(E.strike, SPIDER.p)], [34.55, to(34.55, at(D, 1.7, 1.2))], [34.95, to(34.95, at(D, 2, 2))], [35.6, norm([0.1, 0.55, 0.75])], [E.turn, norm([0.95, 0.02, -0.25])], [37.6, norm([0.72, -0.16, -0.62])], [38.8, to(38.8, [0, F + 10, 0])], [40.4, to(40.4, [0, F + 8, 0])], [42.0, to(42.0, [0, F + 2, 0])], [E.home, to(E.home, [0, F + 1.7, -14])], [43.9, norm([-0.05, 0.25, -1])], [44.6, low(norm([0, 0.62, -0.78]), 0.25)], [E.dance, low(U3, 0.34)],
  [E.danceEnd, low(mul(SIDE, -1), 0.40)], [53.7, low(norm([0, -0.35, 0.94]), 0.12)], [54.5, to(54.5, [0, F + 1.6, 4])], [55.6, norm([0, 0.03, 1])], [56.5, norm([-0.10, 0.14, 1])], [58.0, norm([-0.37, -0.02, 0.92])], [59.9, norm([-0.46, 0.0, 0.88])], [E.end, norm([-0.44, 0.05, 0.89])],
];
const look = curve(L);
const upx = track([[0, 1], [5.3, 1], [7.0, 0], [43.45, 0], [44.5, 1], [53.7, 1], [55.0, 0], [70, 0]]); // 1: the comb is the floor, 0: the earth is
export const flying = track([[0, 0], [7.2, 0], [8.0, 1], [22.6, 1], [23.3, 0], [28.6, 0], [28.95, 1], [42.8, 1], [43.5, 0], [55.1, 0], [55.9, 1], [70, 1]]);
export const legsOut = track([[0, 0.55], [6.8, 0.5], [7.6, 0], [21.6, 0], [22.8, 1], [28.7, 1], [29.2, 0], [42.2, 0], [43.0, 0.6], [54.8, 0.5], [55.6, 0], [70, 0]]);
export const walking = track([[0, 1], [6.9, 1], [7.4, 0], [43.3, 0], [43.7, 1], [45.4, 1], [45.7, 0.25], [46.7, 0.25], [47.0, 1], [54.9, 1], [55.4, 0]]);
export const sip = track([[25.3, 0], [25.9, 1], [28.1, 1], [28.5, 0]]);
const focus = track([[0, 5], [3, 6], [5.5, 9], [7.2, 26], [8.8, 14], [18, 14], [20.9, 20], [22.1, 9], [E.land, 3.6], [25.6, 1.7], [28.4, 1.7], [29.4, 40], [31, 14], [33.2, 6.5], [34.3, 4.6], [34.5, 2.0], [34.8, 8], [35.4, 60], [36.6, 300], [41, 110], [43.2, 9], [45, 3.6], [53, 3.6], [54.2, 8], [56.1, 24], [59, 24]]);
const aper = track([[0, 0.010], [6, 0.010], [8, 0.0032], [18, 0.0032], [21.5, 0.010], [23.2, 0.014], [25.6, 0.017], [28.4, 0.017], [29.6, 0.005], [32, 0.011], [34.3, 0.012], [34.5, 0.007], [35.4, 0.004], [42, 0.004], [44, 0.009], [45.4, 0.006], [53, 0.006], [53.8, 0.009], [56.3, 0.003]]);
/** How bright the picture is set, the way an eye adapts. */
const expo = track([[0, 1.0], [4.6, 1.0], [6.0, 0.78], [7.5, 0.62], [8.2, 1.15], [9.2, 1.0], [41, 1.0], [42.7, 0.80], [43.6, 0.72], [44.5, 0.72], [45.4, 1.02], [53.2, 1.0], [54.2, 0.76], [55.5, 0.62], [56.2, 1.12], [57.2, 1.0]]);
const speedAt = (t) => len(sub(posAt(t + 0.04), posAt(t - 0.04))) / 0.08;
export { speedAt };

/** Everything the camera needs at film second t. aspect: width over height. drag: {yaw, pitch} from the reader. */
export function viewAt(t, aspect = 16 / 9, drag = null) {
  t = clamp(t, 0, E.end); let p = posAt(t), f = norm(look(t)); const k = upx(t), fl = flying(t), w = waggle(t), walk = walking(t) * (1 - fl);
  let up = norm(mix3([0, 1, 0], [1, 0, 0], k));
  const inDance = smooth(E.dance, E.dance + 0.4, t) * (1 - smooth(E.danceEnd - 0.5, E.danceEnd - 0.05, t)); if (inDance > 0) { const go = smooth(46.75, 47.4, t), d = t < 47.5 ? norm(mix3(U3, RUN, go)) : danceDir(Math.min(t, LAST - 0.25)); f = norm(mix3(f, low(d, mix(0.34, 0.44, go)), inDance)); }
  let r = norm(cross(f, up)); up = cross(r, f);
  const a0 = sub(posAt(t + 0.12), posAt(t)), a1 = sub(posAt(t), posAt(t - 0.12)), acc = mul(sub(a0, a1), 1 / 0.0144); let roll = clamp(dot(acc, r) * 0.0022, -0.5, 0.5) * fl;
  const jolt = smooth(E.strike + 0.22, E.strike + 0.4, t) * (1 - smooth(E.strike + 0.5, E.strike + 1.6, t)); roll += jolt * 0.55 * Math.sin((t - E.strike - 0.2) * 8); 
  const yaw = 0.018 * fl * wob(t * 1.6, 1) + w * 0.050 * Math.sin(t * TAU * 7) + 0.010 * walk * Math.sin(t * 9) + (drag ? drag.yaw : 0), pitch = 0.014 * fl * wob(t * 1.9, 2) + 0.008 * walk * Math.sin(t * 18) + (drag ? drag.pitch : 0); roll += 0.03 * fl * wob(t * 1.1, 3) + w * 0.035 * Math.sin(t * TAU * 7 + 1) + 0.022 * walk * Math.sin(t * 9 + 1);
  f = norm(add(add(f, r, Math.tan(yaw)), up, Math.tan(clamp(pitch, -1.3, 1.3)))); r = norm(cross(f, up)); up = cross(r, f);
  const R1 = add(mul(r, Math.cos(roll)), up, -Math.sin(roll)), U1 = add(mul(up, Math.cos(roll)), r, Math.sin(roll));
  p = add(add(add(p, U1, 0.35 * fl * wob(t * 2.3, 4) * Math.min(1, focus(t) / 30)), R1, 0.35 * fl * wob(t * 1.9, 5) * Math.min(1, focus(t) / 30) + w * 0.07 * Math.sin(t * TAU * 7)), U1, 0.025 * walk * Math.sin(t * 18));
  const fov = aspect < 1 ? 84 : 62 + 6 * fl * smooth(30, 90, speedAt(t));
  return { t, P: p, f, u: U1, r: R1, fov, aspect, focus: focus(t), aper: aper(t), expo: expo(t), eyes: eyesAt(t), fly: fl, legs: legsOut(t), walk, sip: sip(t), waggle: w, shutter: 0.45 - 0.22 * inDance, speed: speedAt(t), inside: p[2] < -0.5 ? 1 : 0 };
}
/** Points along the flight, with the room to keep clear round each. */
export function corridor() { const o = []; for (let t = 8.2; t < 43; t += 0.03) { const p = posAt(t); if (Math.hypot(p[0], p[2]) < 25) continue; o.push([...p, t > 21.5 && t < 34.5 ? 5 : 6.5]); } for (let t = 56.1; t < E.end; t += 0.05) { const p = posAt(t); o.push([...p, 7]); } return o; }

export const CHAPTERS = [
  { id: 'hive', at: 0.6, to: 5.6, name: 'Hive', line: 'You are a honeybee.' },
  { id: 'meadow', at: 9.0, to: 13.4, name: 'Meadow', line: 'Your wings beat 230 times a second.' },
  { id: 'eyes', at: 15.5, to: 20.6, name: 'Bee eyes', line: 'You see ultraviolet. Red fades into the leaves.' },
  { id: 'flower', at: 21.4, to: 24.3, name: 'Flower', line: 'The petals have a target. It marks the nectar.' },
  { id: 'plain', at: 25.2, to: 28.4, line: 'People only see yellow.' },
  { id: 'spider', at: 30.1, to: 32.1, name: 'Spider', line: 'An empty daisy?' },
  { id: 'glow', at: 32.55, to: 34.35, line: 'A bee sees the spider shine.' },
  { id: 'home', at: 38.6, to: 42.4, name: 'Home', line: 'Now tell the others.' },
  { id: 'dance', at: 45.05, to: 47.05, name: 'Dance', line: 'Straight up the comb means the sun.' },
  { id: 'angle', at: 47.35, to: 49.7, line: 'Lean 40° right. That way to the flowers.' },
  { id: 'shake', at: 50.0, to: 52.7, line: 'Shake one second for each kilometre.' },
  { id: 'away', at: 56.6, to: 61.3, name: 'Away', line: 'Now every bee knows the way.' },
];
export const captionAt = (t) => CHAPTERS.find((c) => t >= c.at && t < c.to + 0.4) || null;
