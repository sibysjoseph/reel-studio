---
name: video-effects
description: Add one of 17 ready-made video effects to a piece - orbit, couch wall, UI world, frame break, digital zoom, phone mock-up, checklist, headline wall, zoom-through cut, chart grow, pull-back reveal, green screen, paper cut, doodle boil, vertigo (dolly zoom), cover story, glass type. Use while storyboarding ("what effect would sell this beat?"), when the person names one of these effects, or asks for "an effect like…" in a reel, Short or ad.
---

# Video effects

Seventeen effects, each one call on the Studio clock: `Effects.<name>(el, options)` from `effects/effects.js`.
The catalogue, every option and how each name was read are in `effects/README.md`. Read it before using one.
Each has a working 9:16 preview in `effects/demos/NN-<name>.html`: the fastest way to start is to read that file.

## When to use which

Pick by what the beat has to say, not by what looks cool. One signature effect per piece is usually right; two
at most, and never two in a row.

| The beat says… | Effect |
|---|---|
| "Look at all of these" (many products, clients, photos, people) | **Orbit**, **Couch wall**, **Headline wall** |
| "It's everywhere / people are talking about it" (press, posts, receipts) | **Headline wall** (pull the one that matters to the front) |
| "Inside the product" / an app tour | **UI world**, **Phone mock-up**, **Pull-back reveal** |
| "Steps" / a process / a promise kept | **Checklist** |
| "The number went up" | **Chart grow** (real numbers only, with their source) |
| "Look closer" / a detail, a proof, a hidden thing | **Digital zoom**, **Zoom-through cut** |
| "From this to that" (a scene change carried by one object) | **Zoom-through cut**, **Pull-back reveal** |
| The speaker as the hero (a face, a cut-out) | **Frame break**, **Cover story**, **Vertigo** |
| Footage shot on a green screen | **Green screen** (then any background or effect) |
| A handmade, warm, honest tone | **Paper cut**, **Doodle boil** |
| A title that should feel premium | **Glass type** |
| A realisation, a shock, "wait…" | **Vertigo** |

Talk to the person in these words ("a dolly zoom on you when you say the price"), never in function names.
Show them the preview still of an effect instead of describing it:
`node core/render.mjs still effects/demos/15-vertigo.html /tmp/vertigo.png --t 2.5`.

## How to add one

1. Add the stylesheet and script to the composition (after `runtime.js`):
   `<link rel="stylesheet" href="/effects/effects.css">` and `<script src="/effects/effects.js"></script>`.
   In a project made with `setup`, `effects/` is copied in beside `looks/`.
2. Give it a layer: `<div class="layer" id="fx-orbit"></div>` (or a centred box for the checklist and chart).
3. Call it after `Studio.setup`, with `at` on the word in the voiceover it illustrates (from `audio/vo.json`).
4. Replace the sample content with the brand's real things: photos and screens from `brands/<slug>/assets/`, real
   headlines with their real sources, real numbers from the brand README. Never ship the placeholders, never
   invent a headline, a number or a quote (golden rule 3).
5. Colours: pass the brand's tokens (`accent: getComputedStyle(document.documentElement).getPropertyValue("--accent")`)
   or override the `.fx-*` classes in the composition's CSS.
6. Check it like any beat: `node scripts/lint.mjs`, stills at the start, middle and end of the effect, and the same
   still twice with `md5` (determinism). Fast effects get `--motion-blur 8` on the final render.

## What each effect needs from the person

| Effect | Needs |
|---|---|
| Frame break, Cover story, Vertigo | A cut-out of the subject (transparent PNG). Ask for a photo on a plain background, or key their green-screen clip |
| Green screen | Footage shot on an evenly lit green (or blue: set `key`) background |
| Digital zoom | A still or a frame of their footage, and which detail to land on |
| Phone mock-up, UI world, Pull-back reveal | Real screenshots or a page capture (`capture-site`) of their product |
| Headline wall | Real headlines with their sources (links) |
| Chart grow | The real numbers and where they come from |
| Orbit, Couch wall | 5–8 photos (products, customers, posts) |

## Pitfalls

- `zoomThrough` and `pullBack` own the `transform` of the layers they move: animate the content inside, not the layer.
- `zoomThrough` needs the two scenes as sibling layers; the dive should end on a colour or shape the next scene
  starts with (the demo dives into a red letter and opens on red).
- `greenScreen` and `glassType` with a `background` read another layer's pixels, so they run late; the source must be
  a canvas, an `<img>`, a `<video>` or a `Studio.video` plate, not live HTML.
- Text inside effects still has to pass `text-qa` and `layout-qa` (size, contrast, safe zones). The checklist and
  chart are sized for 9:16; scale the container for other formats.
