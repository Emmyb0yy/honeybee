// Small maths shared by the story, the world and the sound.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = (s = 1) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** Smooth value noise on a line, -1 to 1. */
export const wob = (x, s = 0) => { const h = (n) => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(h(i), h(i + 1), u); };
/** A curve through [t, vector] keys with no overshoot in time: cubic Hermite, finite-difference slopes. */
export function curve(keys) {
  const n = keys.length, d = keys[0][1].length, m = keys.map((k, i) => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(n - 1, i + 1)], dt = b[0] - a[0] || 1; return k[1].map((_, j) => { if (i === 0 || i === n - 1) return (b[1][j] - a[1][j]) / dt * 0.5; const s0 = (k[1][j] - a[1][j]) / (k[0] - a[0]), s1 = (b[1][j] - k[1][j]) / (b[0] - k[0]); const w = (k[0] - a[0]) / dt; const v = s0 * (1 - w) + s1 * w, lim = 3 * Math.min(Math.abs(s0), Math.abs(s1)); return clamp(v, -lim, lim); }); });
  return (t) => { let i = 0; while (i < n - 2 && t >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u; const o = new Array(d); for (let j = 0; j < d; j++) o[j] = (2 * u3 - 3 * u2 + 1) * a[1][j] + (u3 - 2 * u2 + u) * h * m[i][j] + (3 * u2 - 2 * u3) * b[1][j] + (u3 - u2) * h * m[i + 1][j]; return o; };
}
/** Piecewise smooth value through [t, v] keys. */
export const track = (keys) => (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t)); return keys[keys.length - 1][1]; };
/** The lie of the land, in cm. The shaders use the same sum. */
export const ground = (x, z) => 5 * Math.sin(x * 0.0061 + 1.3) * Math.cos(z * 0.0053 + 0.4) + 2.2 * Math.sin(x * 0.017 + z * 0.013) + 14 * (1 - Math.cos(Math.min(Math.hypot(x + 250, z - 550) / 2600, 1) * Math.PI)) - 5;
/** Where a flower's face is, with the wind left out: the same sum as the shader. */
export function headOf(f) { const g = ground(f.x, f.z) - 1, ax = norm([2 * f.lx, 1, 2 * f.lz]); return { o: [f.x + f.lx * f.h, g + f.h, f.z + f.lz * f.h], n: ax }; }
