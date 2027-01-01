// Checks the flight and its facts without drawing anything: node test/story-check.mjs
import * as S from '../js/story.js';
import { sub, dot, len, norm, ground, headOf } from '../js/maths.js';
let bad = 0; const ok = (name, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', name, x); }, { E } = S, deg = 180 / Math.PI;
// the dance and the world must tell the same story
const flat = (v) => norm([v[0], 0, v[2]]), sunAz = flat(S.SUN), patch = flat(sub(headOf(S.HERO).o, [0, 0, 0])), run = S.RUN;
const right = (a, b) => Math.atan2(-(b[0] * a[2] - b[2] * a[0]), dot(a, b)) * deg;
ok('dance leans 40 degrees from straight up', Math.abs(Math.acos(run[1]) * deg - 40) < 0.01); ok('and to the right, seen facing the comb', -run[2] > 0);
ok('the flower lies about 40 degrees from the sun', Math.abs(Math.abs(right(sunAz, patch)) - 40) < 2.5, right(sunAz, patch).toFixed(1)); ok('and to the right of it', patch[0] < 0);
ok('each shake lasts one second', S.DANCE.run === 1);
{ let w = 0; for (let t = 0; t < E.end; t += 0.01) w += S.waggle(t) * 0.01; ok('shaking adds up to two seconds over two runs', Math.abs(w - 2) < 0.12, w.toFixed(2)); }
// the flight stays in the air and out of the walls
{ let low = 1e9, step = 0, wall = 0; for (let t = 0; t < E.end; t += 1 / 48) { const p = S.posAt(t), q = S.posAt(t + 1 / 48); if (p[2] > 14) low = Math.min(low, p[1] - ground(p[0], p[2])); step = Math.max(step, len(sub(q, p))); if (p[2] > -2 && p[2] < 0 && (Math.abs(p[0]) > 9.5 || p[1] < S.F || p[1] > S.F + 3)) wall++; } ok('never flies into the ground', low > 12, low.toFixed(1) + ' cm'); ok('no leaps between frames', step < 5, step.toFixed(2) + ' cm'); ok('goes in and out through the slot', wall === 0); }
{ let off = 0; for (let t = 0; t < E.end; t += 0.05) { const v = S.viewAt(t); off = Math.max(off, Math.abs(dot(v.f, v.u)), Math.abs(len(v.f) - 1), Math.abs(len(v.r) - 1)); } ok('the camera stays square', off < 1e-6); }
ok('lands on the petals', len(sub(S.posAt(E.land), headOf(S.HERO).o)) < 5); ok('the spider reaches for you, not through you', len(sub(S.posAt(E.strike), S.SPIDER.p)) > 2.5);
// words and eyes
{ const c = S.CHAPTERS; ok('captions never overlap', c.every((x, i) => !i || x.at >= c[i - 1].to)); ok('each caption stays long enough to read', c.every((x) => x.to - x.at + 0.4 >= x.line.split(' ').length * 0.24 + 0.7), Math.min(...c.map((x) => (x.to - x.at + 0.4) / x.line.split(' ').length)).toFixed(2) + ' s a word at least'); ok('no long dashes', c.every((x) => !/[\u2013\u2014]/.test(x.line))); }
ok('bee eyes at the target, human eyes at the sip, bee eyes at the spider', S.eyesAt(23.5)[1] === 1 && S.eyesAt(27)[1] === 0 && S.eyesAt(31)[1] === 0 && S.eyesAt(34)[1] === 1);
// the sound is made in a worker, where the page's name for three.js is unknown
{ const { readFileSync } = await import('fs'); const seen = new Set(), bare = []; const walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of readFileSync(new URL('../js/' + f, import.meta.url), 'utf8').matchAll(/from '([^']+)'/g)) m[1].startsWith('./') ? walk(m[1].slice(2)) : bare.push(f + ' needs ' + m[1]); }; walk('sound-worker.js'); ok('the sound worker needs nothing but its own files', !bare.length, bare.join(', ')); }
console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
