// Frame-exact film. Same story, world, lens and words as the page.
//   xvfb-run -a node tools/render-video.mjs landscape [from to]   writes a silent part
//   SUB=2 averages that many moments per frame, for smoother motion and edges
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createCanvas, ImageData } from '@napi-rs/canvas';
import { makeRenderer } from './gl-node.mjs';
import { registerFonts } from './fonts-node.mjs';
import { createWorld } from '../js/world.js';
import { createPost } from '../js/post.js';
import { paint } from '../js/overlay.js';
import { E, viewAt } from '../js/story.js';
const [FORMAT = 'landscape', A = '0', B = String(E.end)] = process.argv.slice(2);
const FPS = 24, SUB = +(process.env.SUB || 2), OUT = process.env.OUT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'media');
const [W, H] = (FORMAT === 'portrait' ? [1080, 1920] : [1920, 1080]).map((x) => 2 * Math.round(x * +(process.env.SCALE || 1) / 2)); registerFonts(); fs.mkdirSync(OUT, { recursive: true });
const { renderer, read } = makeRenderer(W, H), world = createWorld(), post = createPost(renderer);
let cv, ctx; const buf = new Uint8ClampedArray(W * H * 4), sum = new Uint16Array(W * H * 4), JIT = [[-0.25, -0.12], [0.25, 0.12], [-0.12, 0.25], [0.12, -0.25]];
function frame(f) { const T = f / FPS; sum.fill(0); if (f % 12 === 0 || !cv) { cv = createCanvas(W, H); ctx = cv.getContext('2d'); }
  for (let k = 0; k < SUB; k++) { const v0 = viewAt(T, W / H), sh = v0.shutter / FPS, t = T + ((k + 0.5) / SUB - 0.5) * sh, v = viewAt(t, W / H); world.pose(v, { w: W, h: H, jx: JIT[k][0], jy: JIT[k][1] }); post.render(world, W, H, { seed: (f * SUB + k) % 97, prev: world.matrixOf(viewAt(t - 0.25 / FPS, W / H), W, H), shutter: 4 * v0.shutter / SUB }); read(buf); for (let i = 0; i < buf.length; i++) sum[i] += buf[i]; }
  for (let i = 0; i < buf.length; i++) buf[i] = sum[i] / SUB; for (let i = 3; i < buf.length; i += 4) buf[i] = 255;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(new ImageData(buf, W, H), 0, 0); paint(ctx, W, H, { T, view: viewAt(T, W / H), film: true, lines: world.hive }); }
const f0 = Math.round(+A * FPS), f1 = Math.round(+B * FPS), file = path.join(OUT, `${FORMAT}-${String(f0).padStart(5, '0')}.mkv`);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '11', '-threads', '1', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-pix_fmt', 'yuv420p', file + '.part.mkv'], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now(); for (let f = f0; f < f1; f++) { frame(f); const im = ctx.getImageData(0, 0, W, H).data; if (!ff.stdin.write(Buffer.from(im.buffer, im.byteOffset, im.byteLength))) await new Promise((r) => ff.stdin.once('drain', r)); if (globalThis.gc && f % 12 === 0) globalThis.gc(); if ((f - f0) % 24 === 0) console.log(`${FORMAT} ${(f / FPS).toFixed(1)} s, ${((Date.now() - t0) / 1000).toFixed(0)} s spent`); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); fs.renameSync(file + '.part.mkv', file); console.log('wrote', file, ((Date.now() - t0) / 1000).toFixed(0), 's'); process.exit(0);
