// A small mesh builder: positions, normals and four free numbers per point.
import * as THREE from 'three';
import { add, sub, mul, cross, norm, TAU } from './maths.js';
export class Geo {
  constructor() { this.p = []; this.n = []; this.m = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(p, n, m) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.m.push(m[0], m[1], m[2], m[3]); return this.count - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** A sheet: f(u, v) gives {p, m}, normals come from the sheet itself. */
  sheet(nu, nv, f, close = false) {
    const P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    const at = (i, j) => P[j * (nu + 1) + i], base = this.count;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const i0 = close && i === 0 ? nu - 1 : Math.max(0, i - 1), i1 = close && i === nu ? 1 : Math.min(nu, i + 1); let du = sub(at(i1, j).p, at(i0, j).p), dv = sub(at(i, Math.min(nv, j + 1)).p, at(i, Math.max(0, j - 1)).p); let n = cross(du, dv); if (n[0] ** 2 + n[1] ** 2 + n[2] ** 2 < 1e-14) { const j2 = j === 0 ? 1 : nv - 1; du = sub(at(i1, j2).p, at(i0, j2).p); n = cross(du, dv); if (n[0] ** 2 + n[1] ** 2 + n[2] ** 2 < 1e-14) n = at(i, j).n || [0, 1, 0]; } const q = at(i, j); this.v(q.p, q.n || norm(n), q.m); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; this.i.push(a, b, d, a, d, c); } return this;
  }
  /** Egg shape: centre, half sizes along three axes. m(u, v, unit) gives the four numbers. */
  ball(c, X, Y, Z, nu, nv, m) { return this.sheet(nu, nv, (u, v) => { const a = u * TAU, b = v * Math.PI, s = Math.sin(b), d = [Math.cos(a) * s, Math.cos(b), -Math.sin(a) * s]; const p = add(add(add(c, X, d[0]), Y, d[1]), Z, d[2]); const lx = X[0] ** 2 + X[1] ** 2 + X[2] ** 2, ly = Y[0] ** 2 + Y[1] ** 2 + Y[2] ** 2, lz = Z[0] ** 2 + Z[1] ** 2 + Z[2] ** 2; return { p, n: norm(add(add(mul(X, d[0] / lx), Y, d[1] / ly), Z, d[2] / lz)), m: m(u, v, d) }; }); }
  /** Tube along points with radii. */
  tube(pts, rad, sides, m) { const n = pts.length; let ref = [0.3, 0.1, 0.95]; return this.sheet(sides, n - 1, (u, v) => { const k = Math.round(v * (n - 1)), t = norm(sub(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)])), a = norm(cross(t, ref)), b = cross(t, a), w = u * TAU, d = add(mul(a, Math.cos(w)), b, Math.sin(w)); return { p: add(pts[k], d, rad[k]), n: d, m: m(u, v) }; }, true); }
  /** One hair: a thin triangle from a point outwards. */
  hair(p, d, L, w, n, m) { const s = norm(cross(d, [0.31, 0.77, 0.55])); const a = this.v(add(p, s, -w), n, [m[0], m[1], 0, m[3]]), b = this.v(add(p, s, w), n, [m[0], m[1], 0, m[3]]), c = this.v(add(p, d, L), n, [m[0], m[1], 1, m[3]]); this.i.push(a, b, c); }
  build(inst) { const g = inst ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(this.m), 4)); g.setIndex(new THREE.BufferAttribute(this.count > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); return g; }
}
export const raw = (U, vs, fs, uniforms = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...uniforms }, side: THREE.DoubleSide, ...o });
