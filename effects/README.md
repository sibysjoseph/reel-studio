# Effects

Seventeen named video effects, each one call on the Studio clock: `Effects.<name>(el, options)`. They are built the
way everything else here is (HTML, CSS, SVG and canvas, every frame a pure function of `t`), so they render
frame-exact with `core/render.mjs`, pass `scripts/lint.mjs`, and stack with GSAP, looks and the other engines.

Each has a 3–4.5 s preview in `demos/` (9:16, sample content). Render one to see it:

```bash
node core/render.mjs video effects/demos/09-zoom-through-cut.html /tmp/09.mp4
node core/render.mjs stills effects/demos/15-vertigo.html /tmp/vertigo --every 0.5
```

## Using an effect

```html
<link rel="stylesheet" href="/core/lib/base.css">
<link rel="stylesheet" href="/effects/effects.css">
<div id="stage">
  <div class="layer" id="list-bg" style="background:#ece6db"></div>
  <div class="center" id="list" style="width:860px"></div>
</div>
<script src="/core/node_modules/gsap/dist/gsap.min.js"></script>
<script src="/core/lib/runtime.js"></script>
<script src="/effects/effects.js"></script>
<script>
  Studio.setup({ width: 1080, height: 1920, fps: 30, duration: 6 });
  Effects.checklist("#list", { title: "Today's video", at: 0.5, items: ["Idea", "Hook", "Voice", "Video", "Upload"] });
</script>
```

- `el` is a selector or element, usually a `.layer`; the effect builds what it needs inside it.
- `at` is when it starts on the piece's clock (seconds), `duration` how long it runs. Line them up with the voice:
  `at: 3.2` when the word lands at 3.2 s in `audio/vo.json`.
- Content options take an HTML string, an element, or an image path (`"refs/photo.jpg"`, `"img:…"`).
  Every effect has neutral sample content so it renders with no options; replace it with the brand's real
  product, screens and photos (AGENTS.md, golden rule 6).
- Each returns a handle with the elements it made, to style or animate further with GSAP.
- Positions are in stage pixels of a 1080 × 1920 frame unless the option says otherwise.

## The catalogue

| # | Effect | Call | What it does | Key options |
|---|---|---|---|---|
| 01 | Orbit | `orbit(el, o)` | Cards circle a centre piece on a tilted 3D ring: front cards big and bright, back cards small, dim and soft | `items`, `center`, `radius`, `tilt`, `turns` |
| 02 | Couch wall | `couchWall(el, o)` | A living room: frames drop onto a gallery wall above a couch one by one with a swing, then the camera dives into one frame | `frames` (7), `push` (index or -1), `wall`, `couch`, `floor` |
| 03 | UI world | `uiWorld(el, o)` | The camera flies through a space of floating interface panels and lands in front of a hero panel | `panels`, `hero`, `count`, `depth` |
| 04 | Frame break | `frameBreak(el, o)` | Out-of-bounds: the photo shrinks into a framed print while the subject stays big and breaks over the frame's top edge | `photo`, `subject` (cut-out), `frame`, `subjectBox` |
| 05 | Digital zoom | `digitalZoom(el, o)` | "Enhance": a target box locks on, the picture punches in step by step, each step landing pixelated and resolving, with a HUD | `source` (image or canvas), `target`, `steps`, `accent` |
| 06 | Phone mock-up | `phoneMockup(el, o)` | A phone rises in with a 3D settle, its screen scrolls, a glint crosses the glass | `screen` (content), `scroll` (px), `width`, `color` |
| 07 | Checklist | `checklist(el, o)` | Rows tick off one by one: the box pops, the tick draws, the text strikes through | `items`, `title`, `interval`, `strike`, `preview` |
| 08 | Headline wall | `headlineWall(el, o)` | A wall of headline clippings pans while they pop in; one is pulled to the front and marked, the rest blur back | `headlines` (`{ title, source }`), `highlight` |
| 09 | Zoom-through cut | `zoomThrough({ from, to, … })` | Dives into one detail of scene A until it fills the frame; scene B opens from it with a short zoom-out | `focus` (`[x, y]` or an element), `focusAt`, `scale` |
| 10 | Chart grow | `chartGrow(el, o)` | Bars (or a line) grow from the baseline with counting labels after the gridlines draw | `data`, `type` (`bar`/`line`), `highlight`, `unit` |
| 11 | Pull-back reveal | `pullBack(el, o)` | Starts on one magnified fragment, pulls back slowly, snaps in one frame, settles: the whole layer is revealed | `focus`, `from` (magnification), `reveal` (selector) |
| 12 | Green screen | `greenScreen(el, o)` | Chroma key in CbCr with a soft edge and spill suppression, from footage, a plate or a canvas; optional before/after wipe | `source`, `key`, `similarity`, `smoothness`, `compare` |
| 13 | Paper cut | `paperCut(el, o)` | Torn paper layers slide up one after another with real shadows, then drift in parallax, stepped at 12 fps | `colors`, `sun`, `title`, `fps` |
| 14 | Doodle boil | `doodleBoil(el, o)`, `boil(el)` | Hand-drawn circles, arrows, underlines and stars draw on, then "boil" (redrawn wobble 8×/s) like hand animation | `shapes` (`around`/`under` an element), `boil`, `amount` |
| 15 | Vertigo | `vertigo(el, o)` | Dolly zoom: the subject keeps its size while the corridor behind stretches (the lens zooms as the camera pulls back) | `subject`, `direction` (`out`/`in`), `strength`, `colors` |
| 16 | Cover story | `coverStory(el, o)` | The subject becomes a magazine cover: masthead drops behind their head, cover lines slide in, the cover lands on a table | `photo`, `subject`, `masthead`, `lines`, `land` |
| 17 | Glass type | `glassType(el, o)` | Letters made of glass: the scene behind shows through blurred, brightened and magnified, with a bevel, rim and sweep | `text`, `font`, `background` (a layer), `blur`, `magnify` |

Contact sheet of all seventeen: `docs/media/effects.jpg`.

## How the names were read

The list came as titles only, so each was built to the most common meaning of the name in short-form video:

- **Orbit**: photos or cards circling a subject (the title was partly hidden behind a play bar in the reference; "…bit"
  with this list's other camera effects reads as Orbit).
- **Couch wall**: the "gallery wall over the couch" set: a room where the pictures are the content. If a talking-head
  version was meant (the speaker on a couch in front of a wall of screens), use `couchWall` as the background and put
  the speaker cut-out in front of it.
- **UI world**: a 3D space of floating UI to fly through, ending on the screen that matters.
- **Frame break**: the out-of-bounds / pop-out effect, not a shattering frame.
- **Digital zoom**: a crop-zoom "enhance" (stepped punch-ins with pixels resolving), not an optical zoom.
- **Vertigo**: the dolly zoom from *Vertigo* (Hitchcock): subject fixed, background stretching.
- **Cover story**: a magazine cover built around the subject.
- **Glass type**: text made of glass (blurred refraction of the scene), not glassmorphism cards.
- **Zoom-through cut** and **Pull-back reveal** follow the measured mechanics in MotionMaxxing's
  `references/transitions.md` (T11 and T12): a constant octave-rate dive, and a slow pull with a one-frame snap.

## Notes per effect

- **Cut-outs** (`frameBreak`, `coverStory`, `vertigo`): a transparent PNG or SVG of the subject. From a photo, cut
  one out first (any background remover); from footage, key it (`greenScreen`) or use a plate made with an alpha matte.
- **Green screen** keys whatever `Studio.pixels` gives for the source: a `<video>` plate, an `<img>` or a canvas.
  Light the screen evenly; start at `similarity: 0.12, smoothness: 0.08` and raise `similarity` if green remains.
  It keys every pixel in JavaScript each frame: fine at 1080 × 1920, slower than CSS effects.
- **Digital zoom** pixelates through a canvas, so its source is an image or a canvas (a plate's frame via
  `Studio.pixels(plateLayer)`), not live DOM.
- **Glass type** with `background: "#layer"` reads that layer's pixels (canvas, image or plate) and is drawn late,
  after it. Without it, it draws its own drifting colour field.
- **Zoom-through** and **pull-back** take over `transform` on the layers they move; animate what is inside them.
- **Motion blur**: the fast ones (zoom-through, digital zoom punches, orbit) look better with
  `--motion-blur 8` on the final render.
- **Determinism**: all seventeen render the same frame twice (checked with `md5`), and use only `Studio.random`.
