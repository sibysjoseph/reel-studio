/* Seventeen video effects on the Studio clock (effects/README.md).
 *
 *   <script src="/core/node_modules/gsap/dist/gsap.min.js"></script>
 *   <script src="/core/lib/runtime.js"></script>
 *   <link rel="stylesheet" href="/effects/effects.css">
 *   <script src="/effects/effects.js"></script>
 *   Studio.setup({ width: 1080, height: 1920, fps: 30, duration: 6 });
 *   Effects.checklist(document.getElementById("list"), { items: ["Idea", "Script", "Voice"], at: 0.4 });
 *
 * Every effect is `Effects.<name>(el, options)`: it builds what it needs inside `el` (usually a `.layer`), draws
 * itself with Studio.onSeek from `t` alone (no state between frames, seeded randomness), and returns a handle with
 * the elements it made. `at` is when it starts on the piece's clock, `duration` how long it runs. Content options
 * take an HTML string, an element, or an image path ("img:path.png" or any string ending in an image extension).
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ helpers */

  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const range = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = {
    linear: (x) => x,
    inCubic: (x) => x * x * x,
    outCubic: (x) => 1 - (1 - x) ** 3,
    inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
    outQuint: (x) => 1 - (1 - x) ** 5,
    inQuad: (x) => x * x,
    outExpo: (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)),
    inExpo: (x) => (x <= 0 ? 0 : 2 ** (10 * x - 10)),
    inOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
    outBack: (x, s = 1.70158) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2,
    /** A damped spring settling at 1 (for drops and swings). */
    spring: (x, k = 4.5, f = 2.2) => (x >= 1 ? 1 : 1 - Math.exp(-k * x) * Math.cos(f * Math.PI * x)),
  };
  const W = () => Studio.meta.width;
  const H = () => Studio.meta.height;
  const fmt = (n, d = 3) => Number(n.toFixed(d));
  const frameOf = (t, fps) => Math.floor(t * fps + 1e-6);
  const IMG = /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i;

  function node(tag, cls, parent, css) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (css) e.style.cssText = css;
    if (parent) parent.appendChild(e);
    return e;
  }
  /** Put content (HTML string, element, or image path) into a fresh wrapper. */
  function fill(parent, content, cls = "") {
    const w = node("div", cls, parent);
    if (content == null) return w;
    if (content instanceof Element) w.appendChild(content);
    else if (typeof content === "string" && (content.startsWith("img:") || IMG.test(content.trim()))) {
      const img = node("img", "", w);
      img.src = content.replace(/^img:/, "");
      img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
      Studio.wait(img.decode().catch(() => {}));
    } else w.innerHTML = content;
    return w;
  }
  const $ = (x) => (typeof x === "string" ? document.querySelector(x) : x);
  function canvas(parent, w = W(), h = H(), css = "") {
    const c = node("canvas", "", parent, `position:absolute;left:0;top:0;width:${w}px;height:${h}px;${css}`);
    c.width = w; c.height = h;
    return c;
  }
  /** A focus point in stage px: [x, y], or an element / selector (its centre, or `at` = [fx, fy] fractions of its
   *  box), measured with the given layer's transform cleared. */
  function focusPoint(focus, layer, at = [0.5, 0.5]) {
    if (Array.isArray(focus)) return focus;
    const e = $(focus), stage = document.getElementById("stage");
    const keep = layer.style.transform;
    layer.style.transform = "none";
    const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect();
    layer.style.transform = keep;
    return [r.left - s.left + r.width * at[0], r.top - s.top + r.height * at[1]];
  }
  function loadImage(src) {
    const img = new Image();
    img.src = src;
    Studio.wait(img.decode().catch(() => {}));
    return img;
  }

  /* ------------------------------------------------ built-in sample content */
  // Neutral placeholders so every effect renders without assets. Swap them for the brand's real screens and photos.

  const SAMPLE_UI = [
    `<div class="fx-ui"><div class="fx-ui-bar"><i></i><i></i><i></i></div><b>Weekly views</b><div class="fx-ui-spark"><span style="height:30%"></span><span style="height:45%"></span><span style="height:38%"></span><span style="height:62%"></span><span style="height:58%"></span><span style="height:84%"></span><span style="height:100%"></span></div></div>`,
    `<div class="fx-ui"><b>Script</b><p class="fx-ui-line" style="width:92%"></p><p class="fx-ui-line" style="width:78%"></p><p class="fx-ui-line" style="width:85%"></p><p class="fx-ui-line" style="width:40%"></p></div>`,
    `<div class="fx-ui fx-ui-chat"><span class="fx-ui-bubble">Make it punchier</span><span class="fx-ui-bubble me">Hook rewritten ✓</span></div>`,
    `<div class="fx-ui"><b>Render</b><div class="fx-ui-progress"><span style="width:72%"></span></div><small>72% · 1080×1920</small></div>`,
    `<div class="fx-ui fx-ui-toggle"><b>Captions</b><span class="fx-ui-switch on"></span></div>`,
    `<div class="fx-ui fx-ui-thumb"><div class="fx-ui-img"></div><b>Title + thumbnail</b></div>`,
    `<div class="fx-ui"><b>Upload</b><div class="fx-ui-btn">Publish</div></div>`,
    `<div class="fx-ui fx-ui-big"><small>Subscribers</small><b>+1,204</b></div>`,
  ];
  const SAMPLE_PHOTOS = [
    "linear-gradient(160deg,#ffb36b,#e0476b)", "linear-gradient(160deg,#6be0c8,#2d6fd0)",
    "linear-gradient(160deg,#f6e27a,#f08a3c)", "linear-gradient(160deg,#c59bff,#5a3fd8)",
    "linear-gradient(160deg,#9be38b,#2a8f6a)", "linear-gradient(160deg,#ff9ad1,#b23a8f)",
    "linear-gradient(160deg,#8fd3ff,#3b5bdb)", "linear-gradient(160deg,#ffd39b,#c76b3a)",
  ];
  const photo = (i, label = "") =>
    `<div class="fx-photo" style="background:${SAMPLE_PHOTOS[i % SAMPLE_PHOTOS.length]}"><span>${label}</span></div>`;

  /** Hand-drawn doodle paths (viewBox 0 0 200 200, drawn as strokes) for Effects.doodleBoil. */
  const DOODLES = {
    circle: "M100 22 C 150 20 186 52 182 100 C 178 150 140 180 96 178 C 48 176 16 146 18 98 C 20 54 58 26 112 28",
    underline: "M10 120 C 60 108 120 112 190 104 M 30 136 C 80 128 130 130 176 124",
    arrow: "M20 170 C 60 150 110 110 160 40 M 120 44 L 162 38 L 168 82",
    star: "M100 18 L 122 76 L 184 78 L 134 116 L 152 178 L 100 142 L 48 178 L 66 116 L 16 78 L 78 76 Z",
    sparkle: "M100 30 L 100 170 M 30 100 L 170 100 M 52 52 L 148 148 M 148 52 L 52 148",
    heart: "M100 172 C 40 130 14 96 24 62 C 34 30 80 26 100 62 C 120 26 166 30 176 62 C 186 96 160 130 100 172 Z",
    squiggle: "M10 100 C 30 60 50 60 60 100 S 90 140 100 100 S 130 60 140 100 S 170 140 190 100",
    check: "M30 106 L 80 156 L 174 40",
  };

  /* ================================================================ 01 Orbit */

  /** Cards orbit a centre piece on a tilted ring, front cards large and bright, back cards small and dim.
   *  items: content for each card. center: content in the middle (a face, a logo, a product). */
  function orbit(el, { items = SAMPLE_PHOTOS.slice(0, 6).map((_, i) => photo(i)), center = null, at = 0, duration = 5,
    radius = 400, tilt = 16, turns = 0.6, cardW = 250, cardH = 330, perspective = 1500, enter = 0.8, cx, cy } = {}) {
    el = $(el);
    const root = node("div", "fx-orbit", el);
    const ctr = center != null ? fill(root, center, "fx-orbit-center") : null;
    const cards = items.map((it) => {
      const c = fill(root, it, "fx-orbit-card");
      c.style.width = cardW + "px"; c.style.height = cardH + "px";
      return c;
    });
    const n = cards.length;
    Studio.onSeek((t) => {
      const X = cx ?? W() / 2, Y = cy ?? H() / 2;
      const local = Math.max(0, t - at);
      const p = clamp01(local / duration);
      const grow = ease.outBack(range(local, 0, enter), 1.2);
      const spin = 2 * Math.PI * turns * ease.inOutSine(p) + local * 0.12; // a slow drift keeps it alive at the ends
      const tiltR = (tilt * Math.PI) / 180;
      cards.forEach((c, i) => {
        const a = spin + (2 * Math.PI * i) / n;
        const r = radius * grow;
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        const y = -Math.sin(tiltR) * z * 0.9;
        const s = perspective / (perspective - z);
        const depth = (z / radius + 1) / 2; // 0 back .. 1 front
        c.style.transform = `translate(${fmt(X + x * s - cardW / 2)}px,${fmt(Y + y * s - cardH / 2)}px) scale(${fmt(s * grow)}) rotate(${fmt(Math.sin(a) * -6)}deg)`;
        c.style.zIndex = String(Math.round(1000 + z));
        c.style.filter = `brightness(${fmt(0.55 + 0.45 * depth)}) blur(${fmt((1 - depth) * 3, 2)}px)`;
        c.style.opacity = String(fmt(clamp01(local / 0.15)));
      });
      if (ctr) {
        ctr.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%) scale(${fmt(0.9 + 0.1 * ease.outCubic(range(local, 0, 0.6)))})`;
        ctr.style.zIndex = "1000";
      }
    });
    return { root, cards, center: ctr };
  }

  /* ============================================================ 02 Couch wall */

  /** A living-room set: a couch under a salon-hung gallery wall. Frames drop onto the wall one by one with a swing,
   *  then the camera pushes into one of them (push: its index, or -1 for none). frames: content per frame. */
  function couchWall(el, { frames = SAMPLE_PHOTOS.slice(0, 7).map((_, i) => photo(i)), at = 0, duration = 5, push = 3,
    stagger = 0.18, wall = "#efe6d8", floor = "#b98a5e", couch = "#2f5d62", frameColor = "#1d1b19", mat = "#fbf8f2" } = {}) {
    el = $(el);
    const cam = node("div", "fx-room", el, `--wall:${wall};--floor:${floor};--couch:${couch};--frame:${frameColor};--mat:${mat}`);
    node("div", "fx-room-wall", cam);
    node("div", "fx-room-floor", cam);
    node("div", "fx-room-rug", cam);
    const sofa = node("div", "fx-couch", cam);
    for (const k of ["back", "seat", "cushion l", "cushion r", "arm l", "arm r", "leg l", "leg r", "pillow"]) node("div", "fx-couch-" + k.replace(" ", " fx-"), sofa);
    node("div", "fx-room-lamp", cam).appendChild(node("i"));
    node("div", "fx-room-plant", cam);
    // Salon layout in a 1080 × 1920 frame (scaled for other sizes): x, y, w, h of each frame's outer edge
    const SLOTS = [
      [150, 520, 300, 380], [480, 440, 330, 240], [480, 710, 200, 200], [710, 710, 240, 300],
      [840, 470, 150, 210], [170, 930, 210, 150], [400, 940, 260, 140], [60, 360, 70, 70],
    ];
    const items = frames.slice(0, SLOTS.length).map((f, i) => {
      const [x, y, w, h] = SLOTS[i];
      const fr = node("div", "fx-frame", cam, `left:${x}px;top:${y}px;width:${w}px;height:${h}px;`);
      fill(fr, f, "fx-frame-art");
      return { fr, x, y, w, h, rot: [-1.2, 0.8, -0.6, 1.1, -0.9, 0.5, -0.4, 0][i] };
    });
    Studio.onSeek((t) => {
      const sx = W() / 1080, sy = H() / 1920;
      const local = t - at;
      items.forEach((it, i) => {
        const k = range(local, i * stagger, i * stagger + 0.7);
        const drop = (1 - ease.spring(k, 5, 1.6)) * -140;
        const swing = Math.sin(k * Math.PI * 3) * (1 - k) * 7;
        it.fr.style.opacity = String(k > 0 ? 1 : 0);
        it.fr.style.transform = `translateY(${fmt(drop)}px) rotate(${fmt(it.rot + swing)}deg)`;
      });
      // Camera: a slow push all the time, then the dive into one frame over the last 40%
      const p = range(local, 0, duration);
      let s = 1 + 0.04 * p, tx = 0, ty = 0;
      const target = items[push];
      if (target) {
        const k = ease.inOutCubic(range(local, duration * 0.6, duration));
        const fs = Math.min(1080 / target.w, 1920 / target.h) * 1.02;
        const ccx = target.x + target.w / 2, ccy = target.y + target.h / 2;
        s = lerp(s, fs, k);
        tx = lerp(0, 540 - ccx * s, k) + (1 - k) * (540 - 540 * s);
        ty = lerp(0, 960 - ccy * s, k) + (1 - k) * (960 - 960 * s);
      } else { tx = 540 - 540 * s; ty = 960 - 960 * s; }
      cam.style.transform = `scale(${fmt(sx, 5)},${fmt(sy, 5)}) translate(${fmt(tx)}px,${fmt(ty)}px) scale(${fmt(s, 5)})`;
    });
    return { root: cam, frames: items.map((i) => i.fr) };
  }

  /* ============================================================== 03 UI world */

  /** Fly through a space of floating interface panels, then land in front of a hero panel.
   *  panels: content for the passing panels (repeated as needed). hero: content the camera stops at. */
  function uiWorld(el, { panels = SAMPLE_UI, hero = null, at = 0, duration = 5, count = 22, depth = 5200, seed = 7,
    focal = 1100, panelW = 420, ground = "radial-gradient(120% 80% at 50% 40%, #1d2340, #07080f)" } = {}) {
    el = $(el);
    const root = node("div", "fx-uiworld", el, `background:${ground}`);
    const rnd = Studio.random(seed);
    const list = [];
    for (let i = 0; i < count; i++) {
      const p = fill(root, panels[i % panels.length], "fx-uiworld-panel");
      p.style.width = panelW + "px";
      const side = i % 2 ? 1 : -1;
      list.push({ p, x: side * (260 + rnd() * 420), y: (rnd() - 0.5) * 1700, z: 300 + (i / count) * depth + rnd() * 200,
        r: (rnd() - 0.5) * 16 });
    }
    const heroEl = fill(root, hero ?? `<div class="fx-ui fx-ui-hero"><small>Your video</small><b>Ready to post</b><div class="fx-ui-btn">Upload</div></div>`, "fx-uiworld-panel fx-uiworld-hero");
    heroEl.style.width = 760 + "px";
    const heroZ = depth + 900;
    Studio.onSeek((t) => {
      const p = range(t, at, at + duration);
      const camZ = (heroZ - focal) * ease.inOutCubic(p);
      const swayX = Math.sin(t * 0.9) * 40 * (1 - p), swayY = Math.cos(t * 0.7) * 30 * (1 - p);
      const place = (o, x, y, z, rot) => {
        const d = z - camZ;
        if (d < 60) { o.style.opacity = "0"; return; }
        const s = focal / d;
        const fog = clamp01((5200 - d) / 2600) * clamp01((d - 60) / 400);
        o.style.opacity = String(fmt(fog));
        o.style.zIndex = String(Math.round(100000 - d));
        o.style.filter = `blur(${fmt(Math.max(0, (d - 2600) / 900), 2)}px)`;
        o.style.transform = `translate(${fmt(W() / 2 + (x - swayX) * s)}px,${fmt(H() / 2 + (y - swayY) * s)}px) translate(-50%,-50%) scale(${fmt(s, 4)}) rotate(${fmt(rot)}deg)`;
      };
      for (const o of list) place(o.p, o.x, o.y, o.z, o.r);
      place(heroEl, 0, 0, heroZ, 0);
    });
    return { root, panels: list.map((o) => o.p), hero: heroEl };
  }

  /* ============================================================ 04 Frame break */

  /** Out-of-bounds: the photo shrinks into a framed print while the subject stays big and breaks over the frame's
   *  top edge. photo: the background picture. subject: a cut-out of the subject (transparent PNG/SVG, or HTML).
   *  The subject is drawn twice: inside the frame, and over the border above its top edge. */
  function frameBreak(el, { photo: pic = photo(1), subject, at = 0, duration = 1.6, frame = [150, 760, 780, 820],
    border = 22, outside = "#e9e4dc", subjectBox = [140, 330, 800, 1300], lift = 60 } = {}) {
    el = $(el);
    const root = node("div", "fx-fbreak", el, `background:${outside}`);
    const shadow = node("div", "fx-fbreak-shadow", root);
    const card = node("div", "fx-fbreak-card", root);
    const art = fill(card, pic, "fx-fbreak-art");
    // clip-path works in an element's own box, so each copy is a full-stage clip holding a moving subject
    const insideClip = node("div", "fx-fbreak-clip", root), overClip = node("div", "fx-fbreak-clip fx-fbreak-over", root);
    const inside = fill(insideClip, subject, "fx-fbreak-subject");
    const over = fill(overClip, subject, "fx-fbreak-subject");
    Studio.onSeek((t) => {
      const k = ease.inOutCubic(range(t, at, at + duration));
      const pop = ease.outBack(range(t, at + duration * 0.55, at + duration + 0.3), 1.6);
      const [fx, fy, fw, fh] = frame;
      const x = lerp(0, fx, k), y = lerp(0, fy, k), w = lerp(W(), fw, k), h = lerp(H(), fh, k), b = border * k;
      card.style.cssText = `left:${fmt(x)}px;top:${fmt(y)}px;width:${fmt(w)}px;height:${fmt(h)}px;border-width:${fmt(b)}px;`;
      shadow.style.cssText = `left:${fmt(x)}px;top:${fmt(y)}px;width:${fmt(w)}px;height:${fmt(h)}px;opacity:${fmt(k)};`;
      // The art stays put on the stage while the frame closes in, like a window onto it
      art.style.cssText = `left:${fmt(-x - b)}px;top:${fmt(-y - b)}px;width:${W()}px;height:${H()}px;`;
      const [sx, sy, sw, sh] = subjectBox;
      const s = 1 + 0.06 * pop, dy = -lift * pop;
      const tf = `translate(${fmt(sx)}px,${fmt(sy + dy)}px) scale(${fmt(s, 4)})`;
      for (const e of [inside, over]) { e.style.width = sw + "px"; e.style.height = sh + "px"; e.style.transform = tf; }
      const ix = x + b, iy = y + b, ir = W() - (x + w - b), ib = H() - (y + h - b);
      insideClip.style.clipPath = `inset(${fmt(iy)}px ${fmt(ir)}px ${fmt(ib)}px ${fmt(ix)}px)`;
      // Over the border: everything above the frame's inner bottom edge but outside the window, i.e. what breaks out.
      // Kept to above the top edge, so feet and hands below the frame stay inside it.
      overClip.style.clipPath = `inset(0 0 ${fmt(H() - y - b - 1)}px 0)`;
      overClip.style.opacity = String(fmt(clamp01(k * 4 - 3)));
    });
    return { root, card, inside, over: over };
  }

  /* =========================================================== 05 Digital zoom */

  /** "Enhance": a target box locks onto a detail, then the picture punches in, step by step, each step landing
   *  pixelated and resolving, with a HUD readout. source: an image path or a canvas. target: [x, y, w, h] in stage
   *  px of the detail to end on. */
  function digitalZoom(el, { source, at = 0, duration = 3, target = [560, 700, 260, 460], steps = 3, hud = true,
    accent = "#3dff8f", label = "ZOOM" } = {}) {
    el = $(el);
    const root = node("div", "fx-dzoom", el);
    const c = canvas(root);
    const ctx = c.getContext("2d");
    const small = document.createElement("canvas");
    const sctx = small.getContext("2d");
    const img = typeof source === "string" ? loadImage(source) : source;
    const box = node("div", "fx-dzoom-box", root, `--fx-accent:${accent}`);
    for (const k of ["tl", "tr", "bl", "br"]) node("i", k, box);
    const read = node("div", "fx-dzoom-read", root, `--fx-accent:${accent}`);
    const rec = node("div", "fx-dzoom-rec", root);
    rec.innerHTML = "<i></i>REC";
    if (!hud) { read.style.display = rec.style.display = "none"; }
    const [tx, ty, tw, th] = target;
    const final = Math.min(W() / tw, H() / th);
    const lockEnd = 0.35 * duration / (steps + 1);
    Studio.onSeek((t) => {
      const local = t - at;
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      if (!iw) return;
      // Scale stepped in log space: each step is a fast punch (0.14 s) then a hold while the pixels resolve
      const stepLen = (duration - lockEnd) / steps;
      let s = 1, pix = 1;
      for (let i = 0; i < steps; i++) {
        const s0 = final ** (i / steps), s1 = final ** ((i + 1) / steps);
        const st = lockEnd + i * stepLen;
        if (local >= st) {
          const k = ease.outExpo(range(local, st, st + 0.14));
          s = s0 * (s1 / s0) ** k;
          const res = range(local, st + 0.1, st + stepLen * 0.75);
          pix = local < st + stepLen ? Math.max(1, Math.round(lerp(26, 1, ease.outCubic(res)))) : 1;
        }
      }
      // The box centre moves to the stage centre as we zoom
      const k = clamp01(Math.log(s) / Math.log(final));
      const fcx = tx + tw / 2, fcy = ty + th / 2;
      const ccx = lerp(fcx, W() / 2, k), ccy = lerp(fcy, H() / 2, k);
      // Cover-fit the image to the stage, then zoom about the focus
      const cover = Math.max(W() / iw, H() / ih);
      const dw = iw * cover * s, dh = ih * cover * s;
      const dx = ccx - (fcx - (W() - iw * cover) / 2) * s - ((W() - iw * cover) / 2) * 0, dy = ccy - (fcy - (H() - ih * cover) / 2) * s;
      ctx.imageSmoothingEnabled = true;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W(), H());
      if (pix > 1) {
        small.width = Math.ceil(W() / pix); small.height = Math.ceil(H() / pix);
        sctx.imageSmoothingEnabled = true;
        sctx.drawImage(img, dx / pix, dy / pix, dw / pix, dh / pix);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(small, 0, 0, small.width * pix, small.height * pix);
      } else ctx.drawImage(img, dx, dy, dw, dh);
      // Target box: draws on during the lock, then grows with the zoom and fades as it fills the frame
      const lock = ease.outCubic(range(local, 0, lockEnd));
      const bw = tw * s, bh = th * s;
      box.style.cssText += `;left:${fmt(ccx - bw / 2)}px;top:${fmt(ccy - bh / 2)}px;width:${fmt(bw)}px;height:${fmt(bh)}px;`;
      box.style.opacity = String(fmt(lock * (1 - range(k, 0.7, 1))));
      box.style.scale = String(fmt(lerp(1.6, 1, lock), 4));
      read.textContent = `${label} ${s.toFixed(1)}×  ·  ${Math.round(tx + tw / 2)}, ${Math.round(ty + th / 2)}`;
      read.style.opacity = String(fmt(clamp01(local / 0.2)));
      rec.style.opacity = String(frameOf(t, 2) % 2 ? 0.35 : 1);
    });
    return { root, canvas: c, box };
  }

  /* =========================================================== 06 Phone mock-up */

  /** A phone rises into frame with a 3D settle, its screen scrolls, a glint crosses the glass.
   *  screen: content for the screen (taller than the screen to scroll). scroll: px to scroll it by. */
  function phoneMockup(el, { screen = null, at = 0, duration = 4, scroll = 700, width = 560, color = "#111316",
    tiltFrom = [28, -22], float = true } = {}) {
    el = $(el);
    const root = node("div", "fx-phone-stage", el);
    const phone = node("div", "fx-phone", root, `width:${width}px;height:${Math.round(width * 2.07)}px;--fx-body:${color}`);
    for (const k of ["btn a", "btn b", "btn c"]) node("i", "fx-phone-" + k.replace(" ", " fx-"), phone);
    const glass = node("div", "fx-phone-screen", phone);
    const feed = fill(glass, screen ?? SAMPLE_FEED(), "fx-phone-feed");
    node("div", "fx-phone-island", glass);
    const glint = node("div", "fx-phone-glint", glass);
    Studio.onSeek((t) => {
      const local = t - at;
      const rise = ease.outCubic(range(local, 0, 0.9));
      const settle = ease.spring(range(local, 0, 1.4), 4.2, 1.4);
      const ry = lerp(tiltFrom[1], 0, settle) + (float ? Math.sin(local * 1.3) * 3 : 0);
      const rx = lerp(tiltFrom[0], 0, settle) + (float ? Math.cos(local * 1.1) * 2 : 0);
      const y = lerp(H() * 0.75, 0, rise) + (float ? Math.sin(local * 1.6) * 8 : 0);
      phone.style.transform = `translateY(${fmt(y)}px) rotateX(${fmt(rx)}deg) rotateY(${fmt(ry)}deg)`;
      const sc = ease.inOutCubic(range(local, 1.1, duration - 0.3));
      feed.style.transform = `translateY(${fmt(-scroll * sc)}px)`;
      const g = range(local, 0.5, 1.6);
      glint.style.transform = `translateX(${fmt(lerp(-140, 140, g))}%) rotate(20deg)`;
      glint.style.opacity = String(fmt(Math.sin(Math.PI * g) * 0.9));
    });
    return { root, phone, screen: glass, feed };
  }
  function SAMPLE_FEED() {
    let h = `<div class="fx-feed"><div class="fx-feed-head"><b>Studio</b><span></span></div>`;
    for (let i = 0; i < 6; i++) h += `<div class="fx-feed-card"><div class="fx-feed-img" style="background:${SAMPLE_PHOTOS[i]}"></div><p style="width:${70 + (i * 13) % 25}%"></p><p style="width:${40 + (i * 7) % 30}%"></p></div>`;
    return h + "</div>";
  }

  /* ============================================================= 07 Checklist */

  /** A card of items ticked off one by one: the row slides in, the box pops, the tick draws, the text strikes.
   *  items: strings. interval: seconds between items. strike: cross done items out. */
  function checklist(el, { items = ["Find the idea", "Write the hook", "Record the voice", "Build the video", "Upload"],
    title = "", at = 0, interval = 0.55, strike = true, accent = "#2fbf71", preview = true } = {}) {
    el = $(el);
    const card = node("div", "fx-check", el, `--fx-accent:${accent}`);
    if (title) node("div", "fx-check-title", card).textContent = title;
    const rows = items.map((txt) => {
      const r = node("div", "fx-check-row", card);
      const b = node("div", "fx-check-box", r);
      b.innerHTML = `<svg viewBox="0 0 40 40"><path d="M9 21 L17 29 L32 11" pathLength="1"/></svg>`;
      const l = node("div", "fx-check-text", r);
      l.textContent = txt;
      const line = node("i", "fx-check-strike", l);
      return { r, b, path: b.querySelector("path"), line, l };
    });
    Studio.onSeek((t) => {
      rows.forEach((o, i) => {
        const t0 = at + i * interval;
        // preview: every row is on the card (dimmed) from the start; otherwise each row slides in just before its tick
        const e0 = preview ? at - 0.45 + i * 0.07 : t0 - 0.35;
        const inK = ease.outCubic(range(t, e0, e0 + 0.35));
        const lit = preview ? 0.4 + 0.6 * range(t, t0 - 0.15, t0) : 1;
        o.r.style.opacity = String(fmt(inK * lit));
        o.r.style.transform = `translateX(${fmt((1 - inK) * -60)}px)`;
        const pop = range(t, t0, t0 + 0.3);
        o.b.style.transform = `scale(${fmt(pop > 0 ? ease.outBack(pop, 3) : 1, 4)})`;
        o.b.classList.toggle("on", pop > 0);
        o.path.style.strokeDashoffset = String(fmt(1 - ease.outCubic(range(t, t0 + 0.05, t0 + 0.3)), 4));
        const st = ease.inOutCubic(range(t, t0 + 0.15, t0 + 0.45));
        o.line.style.transform = `scaleX(${strike ? fmt(st, 4) : 0})`;
        o.l.style.opacity = String(strike ? fmt(1 - 0.45 * st) : 1);
      });
    });
    return { root: card, rows: rows.map((o) => o.r) };
  }

  /* ========================================================== 08 Headline wall */

  /** A wall of headline clippings, bigger than the frame, panning while they pop in; then one is pulled to the
   *  front and the rest fall back into blur. headlines: [{ title, source }] or strings. highlight: its index. */
  function headlineWall(el, { headlines, at = 0, duration = 4.5, highlight = 4, columns = 3, seed = 11,
    paper = "#f7f3ea", ink = "#151412", mark = "#ffe14d" } = {}) {
    el = $(el);
    headlines = headlines ?? [
      "Sample headline about your topic", "A second clipping goes here", "Creators are trying something new",
      "Short headline", "The one headline you want them to read", "Another source said this",
      "A long headline that wraps onto three lines in the clipping", "Numbers, quotes, receipts",
      "This is placeholder copy", "Swap these for real headlines", "With their real sources", "One more for the wall",
    ];
    const root = node("div", "fx-hwall", el, `--fx-paper:${paper};--fx-ink:${ink};--fx-mark:${mark}`);
    const wall = node("div", "fx-hwall-wall", root);
    const rnd = Studio.random(seed);
    const colW = 520, gap = 34;
    const heights = new Array(columns).fill(0);
    const cards = headlines.map((h, i) => {
      const item = typeof h === "string" ? { title: h, source: "SOURCE NAME" } : h;
      const c = node("div", "fx-hwall-card" + (i % 3 === 1 ? " serif" : ""), wall);
      c.innerHTML = `<small>${item.source ?? ""}</small><b>${item.title}</b><p></p><p></p>`;
      const col = heights.indexOf(Math.min(...heights));
      const hh = 220 + Math.min(3, Math.ceil(item.title.length / 22)) * 58;
      const o = { c, x: col * (colW + gap), y: heights[col], h: hh, rot: (rnd() - 0.5) * 5, delay: rnd() * 0.9 };
      heights[col] += hh + gap;
      c.style.cssText = `left:${o.x}px;top:${o.y}px;width:${colW}px;height:${hh}px;`;
      return o;
    });
    const wallW = columns * (colW + gap), wallH = Math.max(...heights);
    const hi = cards[highlight];
    Studio.onSeek((t) => {
      const local = t - at;
      const p = range(local, 0, duration);
      const pan = ease.inOutSine(p);
      const wx = lerp(-60, W() - wallW + 60, pan) , wy = lerp(80, H() - wallH - 40, pan);
      wall.style.transform = `translate(${fmt(wx)}px,${fmt(wy)}px)`;
      const focus = ease.inOutCubic(range(local, duration * 0.62, duration * 0.92));
      cards.forEach((o) => {
        const k = ease.outBack(range(local, o.delay, o.delay + 0.35), 1.8);
        const isHi = o === hi;
        let tf = `rotate(${fmt(o.rot)}deg) scale(${fmt(k, 4)})`;
        if (isHi && focus > 0) {
          // pull this card to the stage centre, upright and bigger, ignoring the wall's pan
          const cx = wx + o.x + colW / 2, cy = wy + o.y + o.h / 2;
          const dx = (W() / 2 - cx) * focus, dy = (H() / 2 - cy) * focus;
          tf = `translate(${fmt(dx)}px,${fmt(dy)}px) rotate(${fmt(o.rot * (1 - focus))}deg) scale(${fmt(k * (1 + 0.55 * focus), 4)})`;
        }
        o.c.style.transform = tf;
        o.c.style.opacity = String(fmt(clamp01(k)));
        o.c.style.zIndex = isHi ? "50" : "1";
        o.c.style.filter = isHi ? `drop-shadow(0 ${fmt(30 * focus)}px ${fmt(50 * focus)}px rgba(0,0,0,${fmt(0.45 * focus)}))` : `blur(${fmt(focus * 6, 2)}px) brightness(${fmt(1 - 0.45 * focus)})`;
        o.c.classList.toggle("marked", isHi && focus > 0.6);
      });
    });
    return { root, wall, cards: cards.map((o) => o.c) };
  }

  /* ========================================================= 09 Zoom-through cut */

  /** Dive into one detail of scene A until it fills the frame, then scene B opens from it with a short zoom-out.
   *  from / to: the two layers. focus: [x, y] in stage px of the detail in A. A constant octave rate (scale is
   *  exponential in time) keeps the dive smooth; B takes over on the last frames. focus may also be an element or
   *  selector inside A (its centre, or focusAt: [fx, fy] fractions of its box). */
  function zoomThrough({ from, to, at = 0, duration = 0.9, focus = [540, 960], focusAt, scale = 22, blank = 2, open = 0.55 }) {
    from = $(from); to = $(to);
    let F = null;
    for (const e of [from, to]) e.style.transformOrigin = "0 0";
    const fps = () => Studio.meta.fps;
    Studio.onSeek((t) => {
      const diveEnd = at + duration;
      const gap = blank / fps();
      if (t < at) { from.style.transform = ""; from.style.visibility = "visible"; from.style.opacity = "1"; to.style.visibility = "hidden"; return; }
      if (t < diveEnd) {
        const p = (t - at) / duration;
        const k = ease.inQuad(p) * 0.6 + p * 0.4; // a little ease-in, mostly constant octave rate
        const s = scale ** k;
        const [fx, fy] = (F ??= focusPoint(focus, from, focusAt));
        const px = lerp(fx, W() / 2, ease.inOutSine(p)), py = lerp(fy, H() / 2, ease.inOutSine(p));
        from.style.transform = `translate(${fmt(px - fx * s)}px,${fmt(py - fy * s)}px) scale(${fmt(s, 4)})`;
        from.style.visibility = "visible";
        // fade in place over the last 3 frames
        from.style.opacity = String(fmt(clamp01((diveEnd - t) / (3 / fps()))));
        to.style.visibility = "hidden";
        return;
      }
      from.style.visibility = "hidden";
      to.style.visibility = t < diveEnd + gap ? "hidden" : "visible";
      const k = ease.outCubic(range(t, diveEnd + gap, diveEnd + gap + open));
      const s = lerp(1.9, 1, k);
      to.style.transform = `translate(${fmt((W() / 2) * (1 - s))}px,${fmt((H() / 2) * (1 - s))}px) scale(${fmt(s, 4)})`;
    });
  }

  /* ============================================================= 10 Chart grow */

  /** Bars (or a line) grow from the baseline with counting labels; gridlines draw first.
   *  data: [{ label, value }]. type: "bar" | "line". highlight: index drawn in the accent colour. */
  function chartGrow(el, { data = [{ label: "Mon", value: 12 }, { label: "Tue", value: 19 }, { label: "Wed", value: 15 },
    { label: "Thu", value: 27 }, { label: "Fri", value: 34 }, { label: "Sat", value: 52 }], type = "bar", title = "",
    at = 0, duration = 2.2, max, unit = "", decimals = 0, highlight = -1, accent = "#ff5a36", ink = "#1b1a17",
    muted = "#c9c2b6", width = 900, height = 900 } = {}) {
    el = $(el);
    const root = node("div", "fx-chart", el, `width:${width}px;--fx-accent:${accent};--fx-ink:${ink};--fx-muted:${muted}`);
    if (title) node("div", "fx-chart-title", root).textContent = title;
    const plotH = height - 150;
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("width", width); svg.setAttribute("height", height);
    root.appendChild(svg);
    const mk = (tag, attrs, parent = svg) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    const top = Math.max(...data.map((d) => d.value));
    const M = max ?? niceMax(top);
    const base = plotH + 20, left = 20, right = width - 20;
    const grid = [0.25, 0.5, 0.75, 1].map((f) => mk("line", { x1: left, x2: right, y1: base - plotH * f, y2: base - plotH * f, class: "fx-chart-grid", pathLength: 1 }));
    mk("line", { x1: left, x2: right, y1: base, y2: base, class: "fx-chart-axis" });
    const n = data.length, slot = (right - left) / n, bw = slot * 0.62;
    const xs = data.map((_, i) => left + slot * (i + 0.5));
    const bars = [], labels = [], dots = [];
    let line = null, area = null;
    if (type === "line") {
      area = mk("path", { class: "fx-chart-area" });
      line = mk("path", { class: "fx-chart-line", pathLength: 1 });
    }
    data.forEach((d, i) => {
      if (type === "bar") bars.push(mk("rect", { x: xs[i] - bw / 2, width: bw, rx: 14, class: "fx-chart-bar" + (i === highlight ? " hi" : "") }));
      else dots.push(mk("circle", { cx: xs[i], r: 13, class: "fx-chart-dot" + (i === highlight ? " hi" : "") }));
      const tx = mk("text", { x: xs[i], y: base + 62, class: "fx-chart-label" }); tx.textContent = d.label;
      labels.push(mk("text", { x: xs[i], class: "fx-chart-value" + (i === highlight ? " hi" : "") }));
    });
    Studio.onSeek((t) => {
      const local = t - at;
      grid.forEach((g, i) => { g.style.strokeDashoffset = String(fmt(1 - ease.outCubic(range(local, i * 0.06, 0.4 + i * 0.06)), 4)); });
      const span = duration - 0.5;
      const pts = data.map((d, i) => {
        const k = type === "bar" ? ease.outBack(range(local, 0.3 + (i / n) * span * 0.6, 0.3 + (i / n) * span * 0.6 + span * 0.45), 1.3)
          : ease.outCubic(range(local, 0.3, 0.3 + span));
        const v = d.value * (type === "bar" ? Math.max(0, k) : 1);
        const hgt = (v / M) * plotH * (type === "line" ? clamp01(k * 1.4) : 1);
        return { k, v, y: base - hgt, hgt };
      });
      pts.forEach((p, i) => {
        if (type === "bar") { bars[i].setAttribute("y", fmt(p.y)); bars[i].setAttribute("height", fmt(Math.max(0, p.hgt))); }
        const shown = type === "bar" ? clamp01(p.k) : range(local, 0.3 + (i / n) * span, 0.3 + (i / n) * span + 0.2);
        labels[i].setAttribute("y", fmt(p.y - 24));
        labels[i].textContent = shown > 0 ? (data[i].value * clamp01(type === "bar" ? p.k : shown)).toFixed(decimals) + unit : "";
        labels[i].style.opacity = String(fmt(clamp01(shown * 3)));
        if (dots[i]) { dots[i].setAttribute("cy", fmt(p.y)); dots[i].style.opacity = String(fmt(shown)); }
      });
      if (line) {
        const d = pts.map((p, i) => `${i ? "L" : "M"}${fmt(xs[i])} ${fmt(p.y)}`).join(" ");
        line.setAttribute("d", d);
        const draw = ease.inOutCubic(range(local, 0.3, 0.3 + span));
        line.style.strokeDashoffset = String(fmt(1 - draw, 4));
        area.setAttribute("d", `${d} L${fmt(xs[n - 1])} ${base} L${fmt(xs[0])} ${base} Z`);
        area.style.clipPath = `inset(0 ${fmt((1 - draw) * 100)}% 0 0)`;
      }
    });
    return { root, svg };
  }
  function niceMax(v) {
    const p = 10 ** Math.floor(Math.log10(v));
    for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v * 1.1) return m * p;
    return 10 * p;
  }

  /* ========================================================== 11 Pull-back reveal */

  /** Start on one magnified fragment of a layer, then pull back to show the whole thing: a slow start, a one-frame
   *  snap, and a decelerating settle (measured from real product films). focus: [x, y] in stage px of the fragment,
   *  or an element / selector (focusAt: [fx, fy] fractions of its box).
   *  from: the starting magnification. */
  function pullBack(el, { at = 0, duration = 1.8, focus = [540, 760], focusAt, from = 3.3, snapAt = 0.55, snapRatio = 0.56,
    reveal = null, revealStagger = 0.035 } = {}) {
    el = $(el);
    let F = null;
    el.style.transformOrigin = "0 0";
    const kids = reveal ? [...el.querySelectorAll(reveal)] : [];
    Studio.onSeek((t) => {
      const p = range(t, at, at + duration);
      // log-scale: slow pull (ease-in) to 76% of `from`, a 1-frame snap by snapRatio, then an expo settle to 1
      const L0 = Math.log(from), L1 = Math.log(from * 0.76), L2 = L1 + Math.log(snapRatio);
      const snapLen = 1.2 / Studio.meta.fps / duration;
      let L;
      if (p < snapAt) L = lerp(L0, L1, ease.inCubic(p / snapAt));
      else if (p < snapAt + snapLen) L = lerp(L1, L2, (p - snapAt) / snapLen);
      else L = lerp(L2, 0, ease.outExpo((p - snapAt - snapLen) / (1 - snapAt - snapLen)));
      const s = Math.exp(L);
      const k = clamp01((from - s) / (from - 1));
      const [fx, fy] = (F ??= focusPoint(focus, el, focusAt));
      const px = lerp(W() / 2, fx, k), py = lerp(H() / 2, fy, k);
      el.style.transform = `translate(${fmt(px - fx * s)}px,${fmt(py - fy * s)}px) scale(${fmt(s, 4)})`;
      kids.forEach((c, i) => {
        const r = range(t, at + duration * snapAt + i * revealStagger, at + duration * snapAt + i * revealStagger + 0.05);
        c.style.opacity = String(r > 0 ? 1 : 0);
      });
    });
  }

  /* ============================================================= 12 Green screen */

  /** Chroma key: removes a key colour from a source (an <img>, <canvas>, <video> or a Studio.video plate) and draws
   *  the result on a canvas inside `el`, over whatever is behind it. Keyed in CbCr like a broadcast keyer, with a
   *  soft edge and green spill suppression. compare: { at, duration } sweeps a before/after split across. */
  function greenScreen(el, { source, key = [0, 177, 64], similarity = 0.12, smoothness = 0.08, spill = 0.8,
    compare = null, scale = 1, fit = "cover" } = {}) {
    el = $(el);
    const src = $(source);
    const c = canvas(el);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const cb = (r, g, b) => -0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = (r, g, b) => 0.5 * r - 0.418688 * g - 0.081312 * b;
    const kcb = cb(...key) / 255, kcr = cr(...key) / 255;
    const divider = compare ? node("div", "fx-gs-divider", el) : null;
    Studio.onSeek((t) => {
      const img = Studio.pixels(src) || src;
      const iw = img.naturalWidth || img.videoWidth || img.width, ih = img.naturalHeight || img.videoHeight || img.height;
      ctx.clearRect(0, 0, W(), H());
      if (!iw) return;
      const f = (fit === "cover" ? Math.max : Math.min)(W() / iw, H() / ih) * scale;
      const dw = iw * f, dh = ih * f;
      ctx.drawImage(img, (W() - dw) / 2, (H() - dh) / 2, dw, dh);
      const split = compare ? ease.inOutCubic(range(t, compare.at, compare.at + (compare.duration ?? 0.8))) : 1;
      const xMax = Math.round(W() * split);
      if (xMax <= 0) { if (divider) divider.style.left = "0px"; return; }
      const im = ctx.getImageData(0, 0, xMax, H());
      const d = im.data;
      const lo = similarity, hi = similarity + smoothness;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const dcb = cb(r, g, b) / 255 - kcb, dcr = cr(r, g, b) / 255 - kcr;
        const dist = Math.sqrt(dcb * dcb + dcr * dcr);
        const a = dist <= lo ? 0 : dist >= hi ? 1 : (dist - lo) / (hi - lo);
        // spill: pull green down toward the brighter of red and blue
        const m = Math.max(r, b);
        if (g > m) d[i + 1] = g - (g - m) * spill;
        d[i + 3] = d[i + 3] * a * a * (3 - 2 * a);
      }
      ctx.putImageData(im, 0, 0);
      if (divider) { divider.style.left = fmt(xMax) + "px"; divider.style.opacity = String(split > 0 && split < 1 ? 1 : 0); }
    }, { late: true });
    return { canvas: c };
  }

  /* =============================================================== 13 Paper cut */

  /** A papercraft scene: torn paper layers slide up one after another with real shadows, then drift in parallax,
   *  stepped at 12 fps for a stop-motion feel. colors: back to front. sun: a paper disc. title: a paper tag. */
  function paperCut(el, { colors = ["#f6d7a7", "#f2b880", "#e98a5d", "#c95f4a", "#7c3b3b"], sky = "#fbeedd",
    at = 0, duration = 3, stagger = 0.16, seed = 5, sun = "#ffcb47", title = "", fps = 12 } = {}) {
    el = $(el);
    const root = node("div", "fx-paper", el, `background:${sky}`);
    const rnd = Studio.random(seed);
    const sunEl = sun ? node("div", "fx-paper-sun", root, `background:${sun}`) : null;
    const layers = colors.map((col, i) => {
      const n = colors.length;
      const baseY = 0.42 + (i / n) * 0.42; // fraction of height where this ridge sits
      const amp = 40 + rnd() * 90, waves = 1.2 + rnd() * 1.8, ph = rnd() * 6.28;
      // torn edge: a smooth ridge plus small seeded jags
      const pts = [];
      for (let x = -60; x <= 1560; x += 30) {
        const y = 1920 * baseY + Math.sin((x / 1080) * waves * 6.28 + ph) * amp + (rnd() - 0.5) * 14; // torn jags
        pts.push(`${x},${fmt(y, 1)}`);
      }
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 1080 1920"); svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("class", "fx-paper-layer");
      const poly = document.createElementNS(svgNS, "polygon");
      poly.setAttribute("points", `-60,2100 ${pts.join(" ")} 1560,2100`);
      poly.setAttribute("fill", col);
      svg.appendChild(poly);
      root.appendChild(svg);
      return { svg, i, drift: (i + 1) * 9 };
    });
    const tag = title ? node("div", "fx-paper-tag", root) : null;
    if (tag) tag.textContent = title;
    node("div", "fx-paper-tooth", root);
    Studio.onSeek((t) => {
      const ts = Math.floor((t - at) * fps) / fps; // stepped time: paper moves in stop-motion steps
      layers.forEach((L) => {
        const k = ease.outBack(range(ts, L.i * stagger, L.i * stagger + 0.6), 1.1);
        const y = (1 - k) * 1000 + Math.sin(ts * 0.8 + L.i) * 4;
        const x = -L.drift * ts;
        L.svg.style.transform = `translate(${fmt(x)}px,${fmt(y)}px)`;
      });
      if (sunEl) {
        const k = ease.outCubic(range(ts, 0.2, 1.2));
        sunEl.style.transform = `translate(-50%,${fmt(lerp(500, 0, k))}px) rotate(${fmt(ts * 6)}deg)`;
      }
      if (tag) {
        const k = ease.outBack(range(ts, colors.length * stagger + 0.3, colors.length * stagger + 0.8), 2);
        tag.style.transform = `translate(-50%,-50%) rotate(${fmt(-3 + Math.sin(ts * 2) * 0.6)}deg) scale(${fmt(k, 4)})`;
      }
    });
    return { root, layers: layers.map((l) => l.svg), title: tag };
  }

  /* ============================================================= 14 Doodle boil */

  /** Hand-drawn doodles that draw themselves on, then "boil": the line wobbles to a new shape a few times a
   *  second, like frames of a hand-drawn animation. shapes: [{ d (a DOODLES name or a path in a 200×200 box), x, y,
   *  size, color, width, at, draw, rotate, fill }], or fitted to an element: { d: "circle", around: "#word", pad }
   *  or { d: "underline", under: "#word" }. boil: changes per second. amount: wobble in px. */
  function doodleBoil(el, { shapes = [{ d: "circle", x: 540, y: 960, size: 600 }], at = 0, boil = 8, amount = 3.2,
    color = "#ff3d5a", width = 7, seed = 3 } = {}) {
    el = $(el);
    const id = "fxboil" + (doodleBoil.n = (doodleBoil.n || 0) + 1);
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "fx-doodle");
    svg.setAttribute("viewBox", `0 0 ${W()} ${H()}`);
    svg.innerHTML = `<defs><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="${amount * 2}" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
    el.appendChild(svg);
    const turb = svg.querySelector("feTurbulence");
    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("filter", `url(#${id})`);
    svg.appendChild(g);
    const paths = shapes.map((s) => {
      const p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", DOODLES[s.d] ?? s.d);
      p.setAttribute("pathLength", "1");
      p.setAttribute("vector-effect", "non-scaling-stroke");
      p.setAttribute("class", "fx-doodle-path");
      p.style.stroke = s.color ?? color;
      p.style.strokeWidth = String(s.width ?? width);
      if (s.fill) p.style.fill = s.fill;
      g.appendChild(p);
      return { p, s, at: at + (s.at ?? 0), draw: s.draw ?? 0.5 };
    });
    // Place each shape: a size box at x, y, or fitted to an element ("around": ring it, "under": underline it).
    let placed = false;
    const place = () => {
      const stage = document.getElementById("stage").getBoundingClientRect();
      for (const { p, s } of paths) {
        let x = s.x ?? 540, y = s.y ?? 960, bw = s.size ?? 300, bh = bw;
        const ref = s.around ?? s.under;
        if (ref) {
          const r = $(ref).getBoundingClientRect(), pad = s.pad ?? (s.around ? 40 : 10);
          x = r.left - stage.left + r.width / 2;
          bw = r.width + pad * 2;
          if (s.around) { y = r.top - stage.top + r.height / 2; bh = r.height + pad * 2; }
          else { bh = 90; y = r.bottom - stage.top + pad - 0.1 * bh; } // the underline doodle sits at 0.6 of its box
        }
        p.setAttribute("transform", `translate(${fmt(x - bw / 2)} ${fmt(y - bh / 2)}) scale(${fmt(bw / 200, 4)} ${fmt(bh / 200, 4)}) rotate(${s.rotate ?? 0} 100 100)`);
      }
      placed = true;
    };
    Studio.onSeek((t) => {
      if (!placed) place();
      turb.setAttribute("seed", String(seed + (frameOf(t, boil) % 97)));
      for (const o of paths) o.p.style.strokeDashoffset = String(fmt(1 - ease.inOutCubic(range(t, o.at, o.at + o.draw)), 4));
    });
    return { svg, paths: paths.map((o) => o.p) };
  }
  /** Boil any element (text, a cut-out): the same stepped wobble, through an SVG filter. */
  function boil(target, { fps = 8, amount = 3, seed = 9 } = {}) {
    target = $(target);
    const id = "fxboilel" + (boil.n = (boil.n || 0) + 1);
    const holder = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    holder.setAttribute("width", "0"); holder.setAttribute("height", "0"); holder.style.position = "absolute";
    holder.innerHTML = `<filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="${amount * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    document.getElementById("stage").appendChild(holder);
    target.style.filter = `url(#${id})`;
    const turb = holder.querySelector("feTurbulence");
    Studio.onSeek((t) => turb.setAttribute("seed", String(seed + (frameOf(t, fps) % 97))));
  }

  /* ================================================================ 15 Vertigo */

  /** Dolly zoom: the subject keeps its size while the space behind it stretches away (or rushes in), because the
   *  camera pulls back as the lens zooms in. Draws a corridor (floor, walls, ceiling lights, a bright far end) on a
   *  canvas; subject: content held at the centre. direction: "out" (the far end rushes at you, the classic) or "in".
   *  strength: focal length ratio, end over start. colors: [walls, floor A, floor B, far-end light]. */
  function vertigo(el, { subject = null, at = 0, duration = 3, direction = "out", strength = 3.2,
    colors = ["#33306b", "#e9e3d6", "#b9b0a0", "#fff4d6"], accent = "#ff5a36", subjectHeight = 1050, rings = 18,
    spacing = 360 } = {}) {
    el = $(el);
    const root = node("div", "fx-vertigo", el);
    const c = canvas(root);
    const ctx = c.getContext("2d");
    const subj = subject != null ? fill(root, subject, "fx-vertigo-subject") : null;
    const zs = 1200; // the subject's depth in world units at the start
    const [wallC, floorA, floorB, lightC] = colors;
    const quad = (pts, col) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    Studio.onSeek((t) => {
      const p = ease.inOutSine(range(t, at, at + duration));
      const k = direction === "out" ? p : 1 - p;
      const f0 = 900, f = f0 * strength ** k;
      // keep the subject plane at the same screen scale: f / (zs - camZ) = f0 / zs
      const camZ = zs - (f * zs) / f0;
      const cx = W() / 2, cy = H() * 0.5;
      const hw = 560, hh = 820; // corridor half width / half height in world units
      const zFar = zs + rings * spacing;
      const R = (z) => { const s = f / Math.max(1, z - camZ); return { s, l: cx - hw * s, r: cx + hw * s, t: cy - hh * s, b: cy + hh * s }; };
      const fog = (z) => clamp01((z - camZ) / (zFar - camZ)) * 0.8;
      // the far end: a bright doorway
      const E = R(zFar);
      ctx.fillStyle = "#0b0a16"; ctx.fillRect(0, 0, W(), H());
      ctx.fillStyle = lightC; ctx.fillRect(E.l, E.t, E.r - E.l, E.b - E.t);
      // segments from far to near: each nearer one only paints outside the farther ones
      for (let i = rings - 1; i >= -6; i--) {
        const z0 = zs + i * spacing, z1 = z0 + spacing;
        if (z0 - camZ < 20) continue;
        const A = R(z0), B = R(z1), fg = fog(z0);
        const tone = (col) => mixHex(col, lightC, fg);
        quad([[A.l, A.b], [A.r, A.b], [B.r, B.b], [B.l, B.b]], tone(i % 2 ? floorA : floorB));      // floor
        quad([[A.l, A.t], [A.r, A.t], [B.r, B.t], [B.l, B.t]], tone(mixHex(wallC, "#000000", 0.25))); // ceiling
        quad([[A.l, A.t], [B.l, B.t], [B.l, B.b], [A.l, A.b]], tone(i % 2 ? wallC : mixHex(wallC, "#000000", 0.12))); // left
        quad([[A.r, A.t], [B.r, B.t], [B.r, B.b], [A.r, A.b]], tone(i % 2 ? mixHex(wallC, "#000000", 0.1) : wallC));  // right
        // ceiling light panel and a door on each wall every other segment
        const m = R(z0 + spacing * 0.5);
        const lw = (m.r - m.l) * 0.18;
        quad([[cx - lw, A.t + (B.t - A.t) * 0.3], [cx + lw, A.t + (B.t - A.t) * 0.3], [cx + lw * 0.8, A.t + (B.t - A.t) * 0.7], [cx - lw * 0.8, A.t + (B.t - A.t) * 0.7]], tone(lightC));
        if (i % 2 === 0) {
          const d0 = R(z0 + spacing * 0.25), d1 = R(z0 + spacing * 0.75);
          const door = (x0, x1) => quad([[x0(d0), d0.b], [x1(d1), d1.b], [x1(d1), d1.b - (d1.b - d1.t) * 0.62], [x0(d0), d0.b - (d0.b - d0.t) * 0.62]], tone(accent));
          door((r) => r.l, (r) => r.l);
          door((r) => r.r, (r) => r.r);
        }
      }
      if (subj) {
        subj.style.height = subjectHeight + "px";
        subj.style.transform = `translate(-50%,-100%) translate(${cx}px,${fmt(cy + (hh * f0) / zs)}px)`;
      }
    });
    return { root, canvas: c, subject: subj };
  }
  function mixHex(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (v, s) => (v >> s) & 255;
    const m = (s) => Math.round(lerp(ch(pa, s), ch(pb, s), k));
    return `rgb(${m(16)},${m(8)},${m(0)})`;
  }

  /* ============================================================== 16 Cover story */

  /** The subject becomes a magazine cover: the masthead drops in behind their head, cover lines slide in, then the
   *  cover pulls back onto a table. photo: the background. subject: a cut-out (drawn over the masthead).
   *  lines: cover lines. land: the pull-back onto a table at the end. */
  function coverStory(el, { photo: pic = photo(3), subject = null, masthead = "STUDIO", issue = "ISSUE 01 · SAMPLE",
    lines = ["The video you made with code", "17 effects inside", "No editor. No timeline."], at = 0, duration = 3.6,
    land = true, accent = "#ff3d2e", table = "#2a2522" } = {}) {
    el = $(el);
    const root = node("div", "fx-cover-room", el, `background:${table}`);
    const shadow = node("div", "fx-cover-shadow", root);
    const cover = node("div", "fx-cover", root, `--fx-accent:${accent}`);
    fill(cover, pic, "fx-cover-photo");
    const mast = node("div", "fx-cover-mast", cover);
    const letters = [...masthead].map((ch) => { const s = node("span", "", mast); s.textContent = ch; return s; });
    const subj = subject != null ? fill(cover, subject, "fx-cover-subject") : null;
    const iss = node("div", "fx-cover-issue", cover); iss.textContent = issue;
    const ls = lines.map((l, i) => { const e = node("div", "fx-cover-line" + (i === 0 ? " big" : ""), cover, `top:${i === 0 ? 44 : 56 + i * 9}%`); e.innerHTML = l; return e; });
    const bar = node("div", "fx-cover-barcode", cover);
    let fitted = false;
    Studio.onSeek((t) => {
      if (!fitted) { // shrink the masthead to fit the cover's width
        const room = cover.clientWidth * 0.92, wide = mast.scrollWidth;
        if (wide > room) mast.style.fontSize = (parseFloat(getComputedStyle(mast).fontSize) * room) / wide + "px";
        fitted = true;
      }
      const local = t - at;
      letters.forEach((s, i) => {
        const k = ease.spring(range(local, 0.15 + i * 0.05, 0.75 + i * 0.05), 6, 1.4);
        s.style.transform = `translateY(${fmt((1 - k) * -260)}px)`;
        s.style.opacity = String(local > 0.15 + i * 0.05 ? 1 : 0);
      });
      if (subj) subj.style.transform = `translateY(${fmt((1 - ease.outCubic(range(local, 0, 0.8))) * 60)}px) scale(${fmt(1 + 0.04 * (1 - ease.outCubic(range(local, 0, 1.2))), 4)})`;
      const lk = (i) => ease.outCubic(range(local, 0.8 + i * 0.14, 1.2 + i * 0.14));
      ls.forEach((e, i) => { e.style.transform = `translateX(${fmt((1 - lk(i)) * -120)}%)`; });
      iss.style.opacity = bar.style.opacity = String(fmt(range(local, 0.7, 1)));
      const L = land ? ease.inOutCubic(range(local, duration * 0.68, duration)) : 0;
      const s = lerp(1, 0.66, L);
      cover.style.transform = `translate(-50%,-50%) perspective(2400px) rotateX(${fmt(18 * L)}deg) rotateZ(${fmt(-6 * L)}deg) scale(${fmt(s, 4)})`;
      shadow.style.opacity = String(fmt(L));
      shadow.style.transform = `translate(-50%,-50%) translate(${fmt(30 * L)}px,${fmt(60 * L)}px) rotateZ(${fmt(-6 * L)}deg) scale(${fmt(s * 0.98, 4)})`;
    });
    return { root, cover, masthead: mast, subject: subj, lines: ls };
  }

  /* ============================================================== 17 Glass type */

  /** Type made of glass: each letter shows the scene behind it blurred, brightened and slightly magnified, with a
   *  lit rim, an inner shadow and a highlight that sweeps across. background: a layer to read pixels from (it is
   *  drawn by its own engine), or nothing for built-in drifting colour blobs. */
  function glassType(el, { text = "GLASS", at = 0, duration = 1.2, font = "900 300px Inter, 'Segoe UI', system-ui, sans-serif",
    lineHeight = 1.0, y, background = null, blobs = ["#ff4d6d", "#ffb347", "#4d7cff", "#29d8b0", "#b44dff"], blur = 26,
    magnify = 1.12, tint = "rgba(255,255,255,0.12)", seed = 4 } = {}) {
    el = $(el);
    const root = node("div", "fx-glass", el);
    const c = canvas(root);
    const ctx = c.getContext("2d");
    const q = 4; // blur at quarter size: same look, a fraction of the cost
    const bgc = document.createElement("canvas"), bctx = bgc.getContext("2d");
    const lowc = document.createElement("canvas"), lctx = lowc.getContext("2d");
    const glass = document.createElement("canvas"), gctx = glass.getContext("2d");
    const mask = document.createElement("canvas"), mctx = mask.getContext("2d");
    const rnd = Studio.random(seed);
    const bl = blobs.map((col) => ({ col, x: rnd(), y: rnd(), r: 0.35 + rnd() * 0.3, sx: 0.2 + rnd() * 0.4, sy: 0.2 + rnd() * 0.4, ph: rnd() * 6.28 }));
    const src = background ? $(background) : null;
    const textLines = String(text).split("\n");
    Studio.onSeek((t) => {
      const w = W(), h = H();
      for (const cv of [bgc, glass, mask]) if (cv.width !== w) { cv.width = w; cv.height = h; }
      lowc.width = Math.ceil(w / q); lowc.height = Math.ceil(h / q);
      // 1. the scene behind
      if (src) {
        const img = Studio.pixels(src) || src;
        bctx.clearRect(0, 0, w, h);
        try { bctx.drawImage(img, 0, 0, w, h); } catch (e) { /* not ready */ }
      } else {
        bctx.fillStyle = "#0d0b1a"; bctx.fillRect(0, 0, w, h);
        for (const b of bl) {
          const x = (b.x + Math.sin(t * b.sx + b.ph) * 0.25) * w, y = (b.y + Math.cos(t * b.sy + b.ph) * 0.2) * h;
          const g = bctx.createRadialGradient(x, y, 0, x, y, b.r * w * 1.2);
          g.addColorStop(0, b.col); g.addColorStop(1, b.col + "00");
          bctx.fillStyle = g; bctx.fillRect(0, 0, w, h);
        }
        // crisp things for the glass to bend and blur: thin stripes and a few solid discs drifting through
        bctx.save(); bctx.globalAlpha = 0.16; bctx.fillStyle = "#fff";
        const off = (t * 40) % 64;
        for (let x = -h; x < w + h; x += 64) { bctx.beginPath(); bctx.moveTo(x + off, 0); bctx.lineTo(x + off + 10, 0); bctx.lineTo(x + off + 10 - h * 0.5, h); bctx.lineTo(x + off - h * 0.5, h); bctx.fill(); }
        bctx.restore();
        bl.forEach((b, i) => {
          const x = ((b.x + t * 0.06 * (i % 2 ? 1 : -1) + 1) % 1) * w, y = (0.25 + 0.5 * b.y) * h;
          bctx.fillStyle = b.col; bctx.beginPath(); bctx.arc(x, y, 60 + 70 * b.r, 0, 6.283); bctx.fill();
        });
      }
      ctx.clearRect(0, 0, w, h);
      if (!src) ctx.drawImage(bgc, 0, 0);
      // 2. text geometry and entrance
      const k = ease.outCubic(range(t, at, at + duration));
      ctx.font = font; gctx.font = font; mctx.font = font;
      const size = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)[1]);
      const lh = size * lineHeight, cy = (y ?? h / 2) - ((textLines.length - 1) * lh) / 2 + (1 - k) * 160;
      const drawText = (g, fn) => textLines.forEach((ln, i) => fn.call(g, ln, w / 2, cy + i * lh));
      for (const g of [ctx, gctx, mctx]) { g.textAlign = "center"; g.textBaseline = "middle"; }
      // all lines in one mask (destination-in per line would keep only where the lines overlap)
      mctx.clearRect(0, 0, w, h); mctx.fillStyle = "#000"; drawText(mctx, mctx.fillText);
      // 3. drop shadow under the glass
      ctx.save(); ctx.globalAlpha = 0.45 * k; ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 26;
      ctx.fillStyle = "rgba(0,0,0,0.35)"; drawText(ctx, ctx.fillText); ctx.restore();
      // 4. glass fill: the scene blurred (at quarter size), magnified about the text centre, clipped to the letters
      lctx.filter = `blur(${blur / q}px) saturate(1.35) brightness(1.18)`;
      lctx.drawImage(bgc, 0, 0, lowc.width, lowc.height);
      gctx.globalCompositeOperation = "source-over";
      gctx.clearRect(0, 0, w, h);
      gctx.save(); gctx.translate(w / 2, cy); gctx.scale(magnify, magnify); gctx.translate(-w / 2, -cy);
      gctx.drawImage(lowc, 0, 0, w, h); gctx.restore();
      gctx.fillStyle = tint; gctx.fillRect(0, 0, w, h);
      // highlight sweep
      const sweep = lerp(-0.4, 1.4, range(t, at + duration * 0.6, at + duration + 0.9));
      const hg = gctx.createLinearGradient(w * (sweep - 0.25), 0, w * (sweep + 0.25), h * 0.2);
      hg.addColorStop(0, "rgba(255,255,255,0)"); hg.addColorStop(0.5, "rgba(255,255,255,0.45)"); hg.addColorStop(1, "rgba(255,255,255,0)");
      gctx.fillStyle = hg; gctx.fillRect(0, 0, w, h);
      gctx.globalCompositeOperation = "destination-in";
      gctx.drawImage(mask, 0, 0);
      // bevel inside the letters: a soft light edge from above, a soft dark edge from below
      gctx.globalCompositeOperation = "source-atop";
      gctx.lineWidth = size * 0.06;
      gctx.filter = `blur(${fmt(size * 0.02, 1)}px)`;
      gctx.save(); gctx.translate(0, size * 0.025); gctx.strokeStyle = "rgba(255,255,255,0.55)"; drawText(gctx, gctx.strokeText); gctx.restore();
      gctx.save(); gctx.translate(0, -size * 0.03); gctx.strokeStyle = "rgba(20,10,40,0.35)"; drawText(gctx, gctx.strokeText); gctx.restore();
      gctx.filter = "none";
      gctx.globalCompositeOperation = "source-over";
      ctx.save(); ctx.globalAlpha = k; ctx.drawImage(glass, 0, 0); ctx.restore();
      // 5. lit rim: bright on top, darker below
      const rg = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
      rg.addColorStop(0, "rgba(255,255,255,0.9)"); rg.addColorStop(0.5, "rgba(255,255,255,0.25)"); rg.addColorStop(1, "rgba(255,255,255,0.55)");
      ctx.save(); ctx.globalAlpha = k; ctx.lineWidth = 3; ctx.strokeStyle = rg; drawText(ctx, ctx.strokeText); ctx.restore();
    }, { late: !!background });
    return { root, canvas: c };
  }

  window.Effects = {
    orbit, couchWall, uiWorld, frameBreak, digitalZoom, phoneMockup, checklist, headlineWall, zoomThrough,
    chartGrow, pullBack, greenScreen, paperCut, doodleBoil, boil, vertigo, coverStory, glassType,
    DOODLES, SAMPLE_UI, sample: { photo, ui: SAMPLE_UI, feed: SAMPLE_FEED }, ease, range, clamp01, lerp,
  };
})();
