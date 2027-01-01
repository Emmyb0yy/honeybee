// Works the soundtrack out away from the page's main thread.
import { synth, loops } from './audio.js';
onmessage = (e) => { if (e.data.what === 'film') { const { L, R, sr } = synth(e.data.sr); postMessage({ film: { L, R, sr } }, [L.buffer, R.buffer]); } else { const o = loops(e.data.sr); postMessage({ loops: o }, [...o.air, ...o.wings].map((x) => x.buffer)); } };
