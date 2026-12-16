---
name: video-pipeline
description: Router for the YouTube pipeline (idea, script and hook, voice, code-built video, title and thumbnail, upload). Read first on any "make a video / short / channel upload" job to pick the one skill per step that is already installed, runs free on the local GPU PC, and costs the fewest tokens and credits.
---

# Video pipeline router

One skill per step. Reuse it; don't rebuild what it already does. Free and local first, paid credits last.
Heavy work (render, encode, transcribe, voice) runs on the person's Windows PC (RTX 5070) as one unattended
script; check back on the result, don't poll or view frames one by one.

| Step | Use | Fallback / only when | Cost |
|---|---|---|---|
| 1. Idea | vidIQ plugin: `vidiq-video-ideas`, `vidiq-next-video-planner`, `vidiq-trend-radar` (outliers in the niche) | Study the top 3-5 videos with `claude-eyes` (index once, then search; editing DNA) | vidIQ credits; claude-eyes local |
| 2. Script + hook | contentskills `viral-hooks` (100 frameworks) then `post-grader` to score the hook | vidIQ `vidiq_score_title` for the title only | tokens only |
| 3. Voice | reel-studio `scripts/voice.py` (Kokoro, local, word timings for captions) | Own voice: Chatterbox (local GPU). ElevenLabs / vidIQ voiceover only if asked | free |
| 4a. Faceless explainer / news (16:9 or Short) | open-edits `fireship-style-edit` / `fireship-style-short` | | free, local Python |
| 4b. Talking-head clip | open-edits `split-animated-talking-head` / `longform-animated-talking-head` | account skill `reel-studio` (Harper Carroll) only for paid Higgsfield B-roll | free |
| 4c. Branded reel, ad, 3D, mascot | reel-studio `make-video` → `pick-engine` → `scene-3d` / `character-2d`; effects in `effects/` (17-effect library) | | free |
| 4d. Premium motion graphics in Remotion | `cinetic` (builds + renders); `remotion-best-practices` as the Remotion reference | `motionmaxxing` for art direction only, not a second build | free (Remotion license if a company of 4+) |
| 4e. Copy a reference animation / style | `reanimate` (clone an animation), open-edits `reverse-engineer` (turn a style into a new skill) | contentskills `reverse-engineer` overlaps: skip | free |
| Captions / timing | `scripts/transcribe.sh` (whisper.cpp) or WhisperX CUDA on the PC; `scripts/beats.mjs` for music cuts | `remotion-captions` inside Remotion projects | free |
| QA | `scripts/qa-video.sh`, `render.mjs layout-qa` | contentskills `quality-check` only inside its own service | free |
| 5. Title + thumbnail | Build the thumbnail as HTML and `render.mjs still` (free); check the pair with vidIQ `vidiq-packaging-studio` / `vidiq_score_thumbnail` | `vidiq_generate_thumbnail` only if asked (credits) | credits for scoring |
| 6. Upload | `youtube-uploader-mcp` (free, own OAuth) on the PC | Composio YouTube (`composio link youtube`), vidIQ `vidiq_video_upload`, Blotato `post-scheduler` (paid key) | free |

## Skip (duplicates or off-topic)

- contentskills `make-video` / `automate-*`: a whole second video service; use only when the person wants Blotato
  scheduling end to end.
- claude-video `watch`: same job as `claude-eyes` (installed); use it only on a host without the plugin.
- AI-generated footage (vidIQ `vidiq_generate_video`, contentskills `generate` / kie.ai): paid; only on request.
- awesome-claude-skills: app automations, not video. `video-downloader` duplicates yt-dlp.

## Local GPU on the PC

- Encode: final encodes with `ffmpeg -c:v h264_nvenc -preset p5 -cq 19` (reel-studio and open-edits default to
  libx264 on CPU; re-encode or override there).
- Blender: set Cycles to OptiX (`Preferences → System`, or `cycles.device = 'GPU'` in the scene script); the plate
  script does not set it.
- Remotion / Chrome: `--gl=angle` so WebGL uses the GPU; render one beat with `--from/--to` while iterating.
- Transcription: WhisperX with CUDA (claude-video's installer is untested on Windows; install it with `uv` by hand).

## Token rules

- Read only the one skill for the step, not every skill in the table.
- Check a few stills (`ffmpeg -ss T -i …`), then encode once. No frame-by-frame viewing.
- Long renders run as one script on the PC; read its log when it ends.
