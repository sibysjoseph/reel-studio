<h1 align="center">🎬 Reel Studio</h1>

<p align="center">
  <a href="https://github.com/murathany7/reel-studio/actions/workflows/ci.yml"><img src="https://github.com/murathany7/reel-studio/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/reel-studio"><img src="https://img.shields.io/npm/v/reel-studio?color=e8a33d" alt="npm"></a>
  <a href="https://pypi.org/project/reel-studio/"><img src="https://img.shields.io/pypi/v/reel-studio?color=e8a33d" alt="PyPI"></a>
  <a href="https://github.com/murathany7/homebrew-reel-studio"><img src="https://img.shields.io/badge/homebrew-tap-e8a33d" alt="Homebrew"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3ecf7a" alt="MIT"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-8b93a1" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/Codex%20%C2%B7%20Copilot-AGENTS.md%20%2B%20skills-8b93a1" alt="Codex and Copilot">
</p>

<p align="center"><b>Agency-quality reels, ads and posts, made by your coding agent.</b><br>
Claude Code, Codex or GitHub Copilot. Open source and free. Your agent subscription does the rest.<br>
No editor, no timeline, no per-video fees. Every frame is code you own.</p>

<p align="center"><sub>Plain HTML pages on one clock → headless Chrome → MP4, for any brand. Every frame is reproducible.<br>
AI voiceover (ElevenLabs) is optional and billed by its provider.</sub></p>

<p align="center"><sub>Watch the example reels (Bike Logger kit reel, 28 s · one 6 s reel using every engine): <a href="https://github.com/murathany7/reel-studio/releases/latest">Releases</a>.<br>
Videos never go in the repo; frames below are stills.</sub></p>

---

## How it works

<p align="center"><img src="docs/media/pipeline.svg" width="860" alt="Brief → Storyboard → You approve → HTML on one clock → Frame QA → MP4"></p>

You ask your agent (Claude Code, Codex or Copilot): *"make a reel for &lt;brand&gt;"*. It writes a brief and a storyboard, waits for your yes, builds the
piece as an HTML page, renders every frame, checks them, and delivers a folder with the video and how it was made.

## Example: Bike Logger

A robotics kit reel, built by capturing the product's own 3D web page and laying brand copy on top.

<p align="center"><img src="docs/media/bike-logger-strip.jpg" alt="Frames from the Bike Logger reel"></p>

| What | Where |
|---|---|
| 🏷️ The brand: facts + sources, colours, fonts, voice, rules | [`brands/bike-logger/`](brands/bike-logger) |
| 📝 Brief → storyboard → fact check → delivery notes | [`productions/bike-logger/REEL-001-kit/README.md`](productions/bike-logger/REEL-001-kit/README.md) |
| 🧩 The composition (one HTML page) | [`composition/index.html`](productions/bike-logger/REEL-001-kit/composition/index.html) |
| 🔍 The QA report | [`qa/report.md`](productions/bike-logger/REEL-001-kit/qa/report.md) |

<table><tr>
<td width="50%"><img src="brands/bike-logger/assets/reference/brand-check.png" alt="Brand check card"><br><sub><b>Brand check</b>: one still that proves the brand's look renders right before any video is made.</sub></td>
<td width="50%"><img src="docs/media/qa-contact-sheet.jpg" alt="QA contact sheet with safe zones"><br><sub><b>Frame QA</b>: a contact sheet with the platform's safe zones drawn over it, plus a motion check that flags jumps.</sub></td>
</tr></table>

## One brand, many looks

<p align="center"><img src="docs/media/looks.jpg" alt="Seven looks from the same five-second script: neon noir, toon 3D, photoreal, editorial, kinetic type, retro film, paper collage"></p>

The brand folder holds the identity (facts, colours, fonts, logo, voice). The look holds the art direction (type,
layout, motion, texture, engines, sound), picked per piece from [`looks/`](looks): neon noir, toon 3D, photoreal,
editorial, kinetic type, retro film, paper collage, each with a working starter. Before a storyboard, the agent
checks what the brand's earlier pieces used and pitches 2–3 different directions, so a brand's pieces don't all
look alike.

## 17 effects, one call each

<p align="center"><img src="docs/media/effects.jpg" alt="Seventeen effects: orbit, couch wall, UI world, frame break, digital zoom, phone mock-up, checklist, headline wall, zoom-through cut, chart grow, pull-back reveal, green screen, paper cut, doodle boil, vertigo, cover story, glass type"></p>

[`effects/`](effects) has seventeen named effects, each one call on the clock (`Effects.vertigo(el, { at: 3.2 })`):
orbit, couch wall, UI world, frame break, digital zoom, phone mock-up, checklist, headline wall, zoom-through cut,
chart grow, pull-back reveal, green screen, paper cut, doodle boil, vertigo, cover story and glass type, each with a
9:16 preview. The `video-effects` skill says which one fits which beat.

## Engines, all on one clock

<p align="center"><img src="docs/media/engines-strip.jpg" alt="Blender, Three.js, SVG rig and Pixi frames"></p>

| Look | Engine |
|---|---|
| Text, UI, layouts | HTML/CSS + GSAP |
| Cartoon character | SVG rig · Lottie · Rive |
| Character that speaks the VO | Lip sync (Rhubarb mouth shapes) on an SVG rig, a mascot PNG, Three.js or Blender |
| Particles | Pixi.js |
| 3D, toon 3D | Three.js |
| Premium 3D, physics | Blender (pre-rendered plate) |
| Your live website | Page capture |

Mix them freely in one piece. Rules for keeping each frame a pure function of `t`: [`engines/README.md`](engines/README.md).

## Reel tools

| | |
|---|---|
| Captions | Word-timed captions from the VO transcript, in a few styles (`Studio.captions`) |
| Beat cuts | Cuts and pulses on the music's beats and bars (`scripts/beats.mjs` → `Studio.beats`) |
| Transitions | Fade, wipe, iris, push, slide, zoom, whip and more between layers, plus GL transitions between canvases and plates |
| Formats | One composition, rendered as 9:16, 4:5, 1:1 and 16:9 (`--formats all`) |
| Motion blur | Real shutter blur on fast moves (`--motion-blur 8`), still deterministic |

All of it in an 8-second demo: [`examples/reel-layer/`](examples/reel-layer).

**Checked before you see it.** Every piece goes through frame QA: specs, 30 fps, loudness, jumps, frozen or black
frames, a blank first frame, flashing (WCAG), and the safe zones. Text QA (`node core/render.mjs text-qa`) checks
every text block for size, contrast against what is actually behind it, the 3-second hook, and text hidden under
the Reels buttons. Layout QA (`node core/render.mjs layout-qa`) flags text that is cut off or overlapping, words split
across lines and broken images. Commands: [`core/README.md`](core/README.md).

## Install

**In Claude Code** (recommended), two commands:

```
/plugin marketplace add murathany7/reel-studio
/plugin install reel-studio@reel-studio
```

Then, in the folder where your videos should live, ask:

> *Set up Reel Studio here*

It copies the renderer into the folder, installs it and checks Chrome and ffmpeg. You need
**Node 18+, Google Chrome and ffmpeg** (`brew install ffmpeg`). Blender is optional, for 3D plates.

**Codex or GitHub Copilot**: run `npx reel-studio init` (below) in your folder. It adds `AGENTS.md` and the skills in
`.agents/skills/`, which Codex and Copilot (agent mode in VS Code, the Copilot CLI and the cloud agent) read on their
own. Then ask the same things as in Claude Code.

**Or with npm**, in any folder (no plugin needed; the skills go into `.agents/skills/`, linked from `.claude/skills/`):

```bash
npx reel-studio init
```

**Or with Python or Homebrew**, the same kit and the same `init` (the renderer still runs on Node):

```bash
pipx install reel-studio && reel-studio init      # or: uvx reel-studio init
brew install murathany7/reel-studio/reel-studio && reel-studio init   # brings Node and ffmpeg
```

**Or with Docker**, with Node, Chromium, ffmpeg and fonts inside, nothing to install (Linux renders use software WebGL):

```bash
docker run --rm -it -v "$PWD":/work ghcr.io/murathany7/reel-studio reel-studio init
docker run --rm -v "$PWD":/work ghcr.io/murathany7/reel-studio node core/render.mjs video <page>.html out.mp4
```

Two more commands, for you or your agent: `npx reel-studio doctor` checks the tools (Node, Chrome, ffmpeg and the
optional ones) and `npx reel-studio lint <composition.html | folder>` catches what makes a render flicker or differ
between runs (a hidden clock, unseeded randomness, a CSS animation) before you spend a render on it.

**Or clone it** and work inside the repo:

```bash
git clone https://github.com/murathany7/reel-studio && cd reel-studio
cd core && npm install && cd ..
```

## Use

> *Add my product as a new brand: https://my-product.com* → facts, colours, fonts, voice, rules
> *Make a 15 s reel for &lt;brand&gt; about &lt;feature&gt;* → brief and storyboard, then the video once you approve

That's the whole product: you talk to your agent, it writes the storyboard, waits for your OK in chat, then makes,
renders and checks the video.

**Optional: the desk.** If you'd rather review on a page than in chat, say *"open the desk"*. In the Claude
desktop app it opens in the app's browser pane, next to the chat (`setup` adds it to `.claude/launch.json`).
Elsewhere, run `npx reel-studio desk` and open <http://127.0.0.1:4100>. You can scrub frame by frame, pin notes to frames, send them
to Claude Code or Codex (`REEL_AGENT=codex`; your own login, no API key), render stills and previews, and approve the storyboard and the final cut.
Nothing else needs it, and nothing changes if you never open it. See [`desk/README.md`](desk/README.md).

## What's inside

```
core/          renderer (HTML → MP4/PNG) and the Studio clock
engines/       one adapter per engine
looks/         art directions: neon noir, toon 3D, photoreal, editorial, kinetic type, retro film, paper collage
effects/       17 effects (orbit, zoom-through cut, vertigo, glass type…), one call each, with previews
brands/        one folder per brand  (_template to start)
productions/   one folder per piece  (brief, composition, audio, QA, export)
scripts/       audio mix, transcription, lip sync, QA, frame tools
desk/          optional local review app (and its optional reel-desk MCP server)
AGENTS.md      instructions for every agent (CLAUDE.md imports it)
.agents/skills setup · make-video · new-brand · pick-engine · video-effects · scene-3d · character-2d · capture-site · review-desk (optional)
               (.claude/skills links here, for Claude Code)
```

## Contributing

Open source and early. New engine adapters, skill fixes and QA checks are all welcome: see
[CONTRIBUTING.md](CONTRIBUTING.md). `npm test` re-renders the demo twice and checks every frame matches.
What changed in each release: [CHANGELOG.md](CHANGELOG.md). Please follow the [code of conduct](CODE_OF_CONDUCT.md).

**Made something?** [Show your reel](https://github.com/murathany7/reel-studio/issues/new?template=show-your-reel.yml):
good examples get featured here. Questions go to [Discussions](https://github.com/murathany7/reel-studio/discussions).

## License

[MIT](LICENSE). Brand folders (logos, copy, product facts) belong to their owners and are included only as examples.
