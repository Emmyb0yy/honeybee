# Build prompt: through the eyes of a honeybee

Build an interactive 3D web page that is **one unbroken flight as a honeybee**. The camera is the bee. Its two antennae, the fur on its face and its forelegs stay in frame the whole time. It walks out of the hive, flies low over a meadow, lands on a flower and drinks, meets a spider, flies home, dances, and leaves again with the others. A switch flips the whole world between **human eyes** and **bee eyes**.

## Hard rules

- **Everything procedural.** No 3D models, no textures, no image files, no audio files, no recordings. Geometry, light, colour and sound are all generated in code.
- **three.js (WebGL 2)** with your own GLSL, vendored locally, ES modules, no build step. It runs from a plain static server and loads nothing from outside.
- One function of time for the whole flight: position, gaze, focus, which eyes, every caption and every sound come from the same second. A page and a frame-by-frame video renderer in Node share all of it.
- Very little text: one short plain caption at a time. No long dashes.

## Facts (use these exactly)

- Bees see ultraviolet, blue and green. For the bee view, move each colour along by one, as published false-colour work does: ultraviolet drawn as blue, blue as green, green as red. Give every surface a human colour and an ultraviolet value, and light both.
- Black-eyed Susan (*Rudbeckia hirta*): yellow to people. The inner half of each petal absorbs ultraviolet, the outer half reflects it, so a bee sees a target.
- The Australian crab spider *Thomisus spectabilis* on a white daisy: hidden to people, strikingly clear in ultraviolet, and honeybees are drawn to it.
- Red poppies of the eastern Mediterranean reflect almost no ultraviolet, and bees can't tell them from leaves by colour. German ones do reflect it. Draw the first kind and say so.
- Draw leaves close to grey in the bee view: they are the background that bee colour vision is set against.
- Wings: 230 beats a second when hovering.
- Waggle dance: the angle from straight up the comb is the angle from the sun. One second of shaking is about one kilometre. Wing sound in 20 millisecond pulses at 250 to 300 Hz.

Say on the page what is modelled: a hive lit brighter than life with combs further apart, a slowed and shortened flight, human sharpness in the bee view, and ultraviolet strengths you had to guess.

## The flight (62 seconds, no cuts)

1. **Hive.** You walk along a vertical honeycomb, so the comb is the floor and a second comb is the ceiling, with bees on both. Daylight burns in the slot ahead. As you reach it the world rolls a quarter turn upright.
2. **Meadow.** Low over grass, into the sun, petals lit from behind, a sister bee weaving just ahead.
3. **Bee eyes.** Six-sided facets sweep out from the middle of the view and the world changes colour: grey grass, magenta targets, yellow daisies, poppies gone dark.
4. **Flower.** Land on the target. Flip to human eyes: plain yellow. Drink, and come away dusted with pollen.
5. **Spider.** Human eyes: an empty daisy? Near silence. Flip to bee eyes: a white spider shines on it. It jumps at the lens. You roll away.
6. **Home.** Climb, turn with the sun behind you, see the whole meadow and a small painted hive under a tree, and fly in.
7. **Dance.** Face straight up the comb: a dashed line of light to a small sun. Turn 40 degrees right: a solid line to the flowers. Shake for one second, circle back, shake again. Watchers ring the dance floor.
8. **Away.** Out of the slot with the others. Draw the same 40 degrees in the open air, from the sun to the flowers, and lay the world out so that it is true. End in bee eyes.

## The look

Bright morning, sun low ahead, light haze. Rich and natural, not a diagram.

- Grass as instanced blades that thin out and widen with distance, bent by one shared wind. Five wildflowers with real petal shapes, hundreds of tube florets in each flower's heart, hairy poppy stems, leafy rosettes. Clear a corridor for the flight and crowd flowers just outside it.
- Thin things glow when the sun is behind them. Soft sun shadows for what is close.
- Honeycomb as thousands of real six-sided cells: empty, honey, pollen, capped wax.
- Bees with fur made of thousands of hairs, banded abdomens, veined wings, legs that walk.
- A lens: depth of field, motion blur from true movement (never on your own body), gentle bloom, a filmic curve.

## The page

- A two-part switch, Human eyes and Bee eyes, always in reach. The film flips it by itself, and the reader can take over.
- Play, a timeline with stops, drag to look around, sound, a Facts panel.
- **Fly it yourself:** steer with the pointer, hold to speed up, E to switch eyes.
- **Bee sharpness:** an optional coarse six-sided mosaic, since a bee's eye is far less sharp than ours.
- Trade pixels first, then flowers, to keep slow computers moving.

## Sound

Natural, no music. Build every layer from many slightly unsteady voices so that nothing drones:

- your own wings: detuned harmonics that breathe, plus air chopped by the beat, following your speed, settling after take-off, stopping when you land
- the hive: dozens of bees heard through wax and wood, in a small wooden room
- the air: low wind, a little grass above it, far-off birds with echoes, a grasshopper to one side
- other bees passing left and right
- touch: feet on wax and petals, the wet sip, dry pollen, the spider's four steps

Let everything fall almost silent before the spider jumps. No swooshes.
