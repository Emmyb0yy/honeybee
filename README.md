# Through the eyes of a honeybee

One unbroken flight as a honeybee: out of the hive, over a meadow, onto a flower, past a spider, and home to dance. A switch flips the world between human eyes and bee eyes, and you can fly it yourself.

Everything is made in code: the honeycomb, the grass, the flowers, the bees, the light and the sound. No 3D models, no images, no audio files.

**The prompt:** [PROMPT.md](PROMPT.md). Copy it, paste it into any model and see what you get.

**The film:** [landscape](media/honeybee-x-landscape-1920x1080.mp4) and [portrait](media/honeybee-ig-portrait-1080x1920.mp4), 62 seconds each.

## What is in here

- `PROMPT.md` the full prompt
- `index.html`, `js/`, `css/` the interactive page
- `tools/` the scripts that turn the same flight into a film, frame by frame
- `test/` a check of the flight and the dance
- `media/` the two finished films

## Run it

```bash
python3 serve.py
```

Then open the address it prints. Any static server works. There is nothing to install for the page. Download the whole folder first, since the page needs its files beside it.

- **Human eyes, Bee eyes:** the switch at the top, or E
- **Fly it yourself:** point to steer, hold to speed up, or use W A S D and Shift. On a phone, drag, and add a second finger to speed up
- **Look around:** drag during the film
- **Bee sharpness:** shows roughly how coarse a bee's picture is

## What is known

| On screen | Source |
| --- | --- |
| Bees see ultraviolet, blue and green. The bee view draws ultraviolet as blue, blue as green, green as red | [False-colour mapping](https://pmc.ncbi.nlm.nih.gov/articles/PMC5389994) |
| Black-eyed Susan petals absorb ultraviolet near the middle and reflect it near the tips | [Biology Open 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4001241) |
| A white crab spider (*Thomisus spectabilis*, Australia) hides from people on a white daisy, stands out in ultraviolet, and draws honeybees in | [The Scientist, on Heiling and others, Nature 2003](https://www.the-scientist.com/hacking-flower-signals-52222) |
| Eastern Mediterranean red poppies reflect almost no ultraviolet, and bees can't tell their color from leaves. German ones do reflect it | [Plants 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7464000) |
| Wings beat about 230 times a second in a hover | [PNAS 2005](https://pmc.ncbi.nlm.nih.gov/articles/PMC1312389) |
| Straight up the comb means the sun. About one second of waggling per kilometer | [University of Sussex, LASI](https://www.sussex.ac.uk/lasi/documents/pamphlet-dancelanguage-a4-1page-2011.pdf) |
| The dancer's wing sound: 250 to 300 Hz in pulses of about 20 milliseconds | [NC State Extension](https://content.ces.ncsu.edu/honey-bee-dance-language) |
| Facets of the bee's eye are about 1 to 2 degrees apart | [PMC5382694](https://pmc.ncbi.nlm.nih.gov/articles/PMC5382694) |

## What is modelled

- The hive is lit far brighter than a real one, and its combs sit further apart so you can see between them.
- The flight is slowed and shortened. Real waggle dances point to food more than about 150 meters away.
- Bee eyes keep human sharpness unless you turn on Bee sharpness, which is a rough idea and not a measurement.
- Leaves are drawn close to grey in the bee view. How much ultraviolet the cornflowers, clover, daisies and spider return is chosen by eye.
- The meadow mixes flowers and a spider from different parts of the world.
- Colors, light, speed and every sound.

## How it is built

- `js/story.js` the flight as a function of time: path, gaze, eyes, captions
- `js/plants.js`, `js/hive.js`, `js/creatures.js` things that grow, are built, or move
- `js/world.js` puts them together for one moment
- `js/glsl.js` light, sky, shadows and the two kinds of eyes
- `js/post.js` the lens
- `js/audio.js` the sound, sample by sample
- `js/overlay.js` the few words, shared by the page and the film
- `tools/` the film renderer and checks

`node test/story-check.mjs` checks that the dance and the meadow agree and that the flight stays clear of walls and ground.

## Make the film yourself

Needs Node, ffmpeg and, on Linux, xvfb.

```bash
npm install
xvfb-run -a node tools/render-video.mjs landscape   # or portrait, writes a silent film to media/
node tools/sound.mjs sound.wav
ffmpeg -i media/landscape-00000.mkv -i sound.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k honeybee.mp4
```

It renders on the processor, so a full film takes a while. Add a start and an end in seconds after `landscape` to try a short piece.

Uses [three.js](https://threejs.org) (MIT, in `vendor/`) and the Inter Tight typeface (OFL, in `fonts/`).
