// Stills at chosen film seconds: node tools/still.mjs landscape 0.5 1,4,9 /tmp/out
import fs from 'fs';
import { createCanvas, ImageData } from '@napi-rs/canvas';
import { makeRenderer } from './gl-node.mjs';
import { createWorld } from '../js/world.js';
import { createPost } from '../js/post.js';
import { viewAt } from '../js/story.js';
const [fmt = 'landscape', scale = '0.5', list = '1', out = '/tmp/st'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const [W, H] = (fmt === 'portrait' ? [1080, 1920] : [1920, 1080]).map((x) => Math.round(x * +scale));
const { renderer, read } = makeRenderer(W, H); let t0 = Date.now(); const world = createWorld(), post = createPost(renderer); console.log('built', Date.now() - t0);
const over = process.env.PAINT ? (await import('../js/overlay.js')).paint : null; if (over) (await import('./fonts-node.mjs')).registerFonts();
for (const t of list.split(',').map(Number)) { t0 = Date.now(); for (const d of [-1 / 24, 0]) { const v = viewAt(t + d, W / H); if (process.env.EYES) v.eyes = [+process.env.EYES, +process.env.EYES, 1]; world.pose(v, { w: W, h: H }); if (d < 0) { world.camera.updateMatrixWorld; } post.render(world, W, H, { seed: 1, cut: d < 0 }); } const b = new Uint8ClampedArray(W * H * 4); read(b); for (let i = 3; i < b.length; i += 4) b[i] = 255; const c = createCanvas(W, H), x = c.getContext('2d'); x.putImageData(new ImageData(b, W, H), 0, 0); if (over) over(x, W, H, { T: t, view: world.view, film: true, lines: world.hive }); fs.writeFileSync(`${out}/${fmt[0]}-${String(t).padStart(5, '0')}.jpg`, c.toBuffer('image/jpeg', 92)); console.log(t, Date.now() - t0, 'ms', renderer.info.render.triangles); }
process.exit(0);
