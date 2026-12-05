/* footer-crew.js — the sketchbook footer.
   AFHAM stamped across the last panel in dry-brush ink, with a crew of
   hand-drawn characters living on its letters: one leans against the A, one
   sits on the F, one rises from behind the second A, one sits in front of the
   M. Little ink doodles drift down around them.

   Self-contained, like journey-text.js: it measures the display face, builds
   its own SVG from those metrics, and owns a single requestAnimationFrame that
   runs only while the footer is on screen and the tab is visible. Nothing here
   is scroll-linked, so it never touches the scroll engine in script.js — do
   not hook it into that loop, and do not add a second loop here.

   Under reduced motion it draws the scene once, static: no storyboard, no
   drift, no line boil, no rAF at all. */
(function () {
  'use strict';

  var root = document.querySelector('.crew-footer');
  if (!root) return;

  var stage = root.querySelector('.crew-stage');
  var svg = root.querySelector('.crew-svg');
  var bubbles = root.querySelector('.crew-bubbles');
  var doodleLayer = root.querySelector('.crew-doodles');
  var world = root.querySelector('.crew-world');
  if (!stage || !svg || !bubbles || !doodleLayer || !world) return;

  var reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = reducedQuery.matches;

  /* A small deterministic hash, so the ground, the pebbles and the doodles land
     in the same places on every load. */
  function hash(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  var WORD = 'AFHAM';
  var FONT_SIZE = 200;
  var TRACKING = -0.02;
  var FACE = '400 ' + FONT_SIZE + 'px Baunk, Arial, sans-serif';

  /* ---- the crew's drawings -------------------------------------------------
     Each kind is drawn in its own units: base centre at (0, 0), up is negative,
     about 144 units to a letter's cap height. Eyes are listed apart from the
     body so the loop can aim and blink them. */
  var ART = {
    yeti: {
      k: 1, seat: 'front', box: { l: -72, r: 60, t: -140, b: 6 },
      eyes: [{ x: -15, y: -86, r: 8, pupil: 3.6, max: 3.6 }, { x: 13, y: -88, r: 8, pupil: 3.6, max: 3.6 }],
      body:
        '<ellipse class="crew-shadow" cx="0" cy="2" rx="54" ry="5"/>' +
        '<path d="M-40 -92 C-62 -92 -70 -76 -68 -56 L-66 -30 C-64 -18 -54 -16 -44 -20 Z"/>' +
        '<path d="M-40 -92 C-62 -92 -70 -76 -68 -56 L-66 -30 C-64 -18 -54 -16 -44 -20 Z" fill="HATCH" stroke="none"/>' +
        '<path class="n" d="M-67 -64 C-58 -59 -50 -59 -43 -64"/>' +
        '<path d="M-30 -104 C-40 -112 -44 -124 -40 -138 C-32 -129 -22 -122 -13 -114 Z"/>' +
        '<path d="M18 -114 C26 -124 36 -130 47 -133 C45 -120 41 -110 32 -101 Z"/>' +
        '<path class="n" d="M-38 -124 L-28 -119 M39 -125 L33 -116"/>' +
        '<path d="M-44 -2 C-54 -28 -54 -66 -42 -90 C-32 -110 -14 -118 2 -118 C22 -118 40 -108 48 -88 C58 -64 58 -28 48 -2 C30 4 -26 4 -44 -2 Z"/>' +
        '<path d="M40 -96 C54 -66 54 -30 46 -4 C40 -2 34 -1 30 0 C40 -30 42 -64 33 -101 Z" fill="HATCH" stroke="none"/>' +
        '<path class="n" d="M-7 -117 C-5 -126 1 -128 3 -120 C5 -127 11 -126 11 -116"/>' +
        '<path class="n" d="M-48 -62 C-22 -50 10 -32 49 -26 M-50 -52 C-24 -40 8 -22 49 -16"/>' +
        '<rect x="-12" y="-46" width="15" height="13" rx="2.5" transform="rotate(26 -4.5 -39.5)"/>' +
        '<path d="M-46 -60 C-62 -50 -63 -29 -51 -19 C-45 -15 -38 -19 -40 -28 C-43 -36 -40 -46 -36 -52"/>' +
        '<path d="M46 -58 C61 -46 61 -26 51 -18 C45 -14 38 -18 40 -26 C43 -34 41 -44 37 -50"/>' +
        '<path d="M-37 -2 C-41 -14 -23 -19 -16 -7 C-14 0 -26 4 -37 -2 Z"/>' +
        '<path d="M37 -2 C41 -14 23 -19 16 -7 C14 0 26 4 37 -2 Z"/>' +
        '<path class="n thin" d="M-30 -4 l1 -4 M-24 -3 l1 -4 M30 -4 l-1 -4 M24 -3 l-1 -4"/>' +
        '<path class="n" d="M-23 -98 L-9 -96 M6 -98 L20 -100"/>' +
        '<path class="n" d="M-12 -70 C-6 -64 6 -64 12 -71"/>' +
        '<path d="M3 -66.5 L5.5 -60 L8 -67.5 Z"/>'
    },
    bird: {
      k: 1.22, seat: 'top', box: { l: -34, r: 30, t: -62, b: 2 }, idle: 'crew-peck',
      eyes: [{ x: 3, y: -30, r: 4.6, pupil: 2.3, max: 2 }, { x: 12, y: -31, r: 4.6, pupil: 2.3, max: 2 }],
      body:
        '<path class="n" d="M-5 0 L-5 -7 M-9 0 L-1 0 M5 0 L5 -7 M1 0 L9 0"/>' +
        '<path d="M-17 -16 C-26 -18 -31 -14 -33 -9 C-26 -10 -20 -8 -15 -10 Z"/>' +
        '<path d="M-18 -14 C-20 -30 -10 -40 2 -40 C16 -40 22 -28 20 -16 C18 -6 8 -4 0 -4 C-10 -4 -17 -8 -18 -14 Z"/>' +
        '<path d="M-11 -25 C-3 -26 1 -18 -3 -13 C-9 -12 -15 -17 -11 -25 Z" fill="HATCH"/>' +
        '<path class="o" d="M19 -30 L29 -27 L19 -23 Z"/>' +
        '<path class="a" d="M-3 -38 L4 -59 L12 -37 Z"/>' +
        '<path class="n thin" d="M-1 -44 L10 -46 M1 -51 L8 -52"/>' +
        '<circle cx="4" cy="-60" r="2.8"/>'
    },
    ghost: {
      k: 1.3, seat: 'behind', box: { l: -26, r: 26, t: -70, b: 0 }, idle: 'crew-bob',
      eyes: [{ x: -8, y: -44, r: 6.5, pupil: 3.2, max: 3 }, { x: 9, y: -44, r: 6.5, pupil: 3.2, max: 3 }],
      body:
        '<path d="M-23 -14 L-23 -40 C-23 -59 -12 -67 0 -67 C12 -67 23 -59 23 -40 L23 -14 C12 -10 -12 -10 -23 -14 Z"/>' +
        '<path d="M13 -61 C21 -54 23 -46 23 -36 L23 -15 L15 -13 L15 -36 C15 -46 15 -54 13 -61 Z" fill="HATCH" stroke="none"/>' +
        '<path class="n thin" d="M-16 -56 C-12 -61 -6 -63 -2 -63"/>' +
        '<path class="k" d="M-5 -33 C-3 -27 4 -27 6 -33 Z"/>' +
        '<path class="n thin" d="M-17 -35 l3 -2 M-14 -34 l3 -2 M14 -35 l3 -2 M17 -34 l3 -2"/>',
      front:
        '<path d="M-25 -32 C-27 -38 -21 -42 -17 -38 C-15 -42 -10 -41 -10 -36 L-11 -30 C-15 -28 -22 -28 -25 -32 Z"/>' +
        '<path d="M25 -32 C27 -38 21 -42 17 -38 C15 -42 10 -41 10 -36 L11 -30 C15 -28 22 -28 25 -32 Z"/>'
    },
    cat: {
      k: 1.06, seat: 'front', box: { l: -30, r: 52, t: -110, b: 4 },
      eyes: [{ x: 10, y: -76, r: 6, pupil: 2.8, max: 2.6 }],
      body:
        '<ellipse class="crew-shadow" cx="4" cy="2" rx="32" ry="4"/>' +
        '<g class="crew-tail"><path d="M18 -4 C42 -4 52 -24 46 -44 C44 -51 36 -53 34 -46 C40 -30 34 -16 16 -14 Z"/>' +
        '<path class="n thin" d="M40 -16 l5 4 M45 -30 l6 1 M43 -42 l6 -3"/></g>' +
        '<path d="M-22 0 C-28 -18 -24 -42 -14 -52 L14 -52 C24 -42 28 -18 22 0 C10 3 -10 3 -22 0 Z"/>' +
        '<path d="M14 -46 C24 -36 26 -16 22 0 C18 1 14 2 12 2 C16 -14 16 -32 10 -46 Z" fill="HATCH" stroke="none"/>' +
        '<path class="n" d="M-8 -30 L-9 -1 M8 -30 L9 -1"/>' +
        '<path d="M-16 1 C-16 -5 -3 -5 -3 1 Z M3 1 C3 -5 16 -5 16 1 Z"/>' +
        '<path class="a" d="M-18 -55 C-6 -49 6 -49 18 -55 L17 -46 C6 -40 -6 -40 -17 -46 Z"/>' +
        '<path class="a" d="M9 -45 L18 -32 L6 -37 Z"/>' +
        '<path d="M-22 -86 L-25 -107 L-7 -96 Z"/>' +
        '<path d="M8 -96 L23 -108 L22 -86 Z"/>' +
        '<path class="n thin" d="M-20 -92 L-21 -101 M18 -101 L18 -92"/>' +
        '<path d="M-26 -70 C-28 -88 -16 -98 0 -98 C16 -98 28 -88 26 -70 C24 -56 12 -50 0 -50 C-12 -50 -24 -56 -26 -70 Z"/>' +
        '<path class="n thin" d="M-4 -97 L-3 -90 M3 -97 L3 -91"/>' +
        '<path class="n" d="M-26 -80 C-14 -83 4 -87 25 -93"/>' +
        '<ellipse class="k" cx="-10" cy="-76" rx="7.5" ry="6.5"/>' +
        '<path class="k" d="M-2.5 -68 L2.5 -68 L0 -64.5 Z"/>' +
        '<path class="n" d="M0 -64.5 C-1 -60.5 -5 -60.5 -6 -62.5 M0 -64.5 C1 -60.5 5 -60.5 6 -62.5"/>' +
        '<path class="n thin" d="M-15 -66 L-29 -68 M-15 -63 L-28 -59 M15 -66 L29 -68 M15 -63 L28 -59"/>'
    }
  };

  var CREW = [
    { kind: 'yeti', letter: 0, offset: -0.30, name: 'the one holding up the A', says: 'Still debugging. Always.' },
    { kind: 'bird', letter: 1, offset: 0.02, name: 'the bird on the F', says: 'Ship it, then fix it.' },
    { kind: 'ghost', letter: 3, offset: 0, name: 'the one behind the second A', says: 'I live in the console.' },
    { kind: 'cat', letter: 4, offset: 0.40, flip: true, name: 'the cat by the M', says: 'Nice cursor.' }
  ];

  /* Each doodle in a 32-unit box centred on (0, 0). */
  var DOODLE = {
    star: '<path class="fill-sand" d="M0 -13 L3.6 -4.4 L13 -4 L5.8 2.2 L8.2 12 L0 6.6 L-8.2 12 L-5.8 2.2 L-13 -4 L-3.6 -4.4 Z"/>',
    bolt: '<path class="fill-main" d="M3 -14 L-8 2 L-1 2 L-4 14 L8 -3 L1 -3 Z"/>',
    sparkle: '<path class="fill-blue" d="M0 -13 C1 -4 4 -1 13 0 C4 1 1 4 0 13 C-1 4 -4 1 -13 0 C-4 -1 -1 -4 0 -13 Z"/>',
    plane: '<path class="fill-paper" d="M-13 -1 L13 -10 L4 12 L0 3 Z"/><path class="n" d="M0 3 L13 -10 M0 3 L-2 9 L2 5"/>',
    spiral: '<path class="n" d="M0 0 C3 -3 6 0 4.5 4.5 C1.5 9 -6 7.5 -7.5 1.5 C-9 -6 -1.5 -12 6 -10.5 C13.5 -7.5 15 3 10.5 9"/>'
  };
  var DOODLE_ORDER = ['star', 'bolt', 'sparkle', 'plane', 'spiral', 'star', 'sparkle', 'bolt', 'plane', 'star'];

  /* ---- the wordmark's measurements ---------------------------------------- */
  function measureFace() {
    var estimate = {
      advances: WORD.split('').map(function (c) { return (/[IJ1]/.test(c) ? 0.42 : /[MW]/.test(c) ? 0.98 : 0.76) * FONT_SIZE; }),
      cap: 0.73 * FONT_SIZE
    };
    var ctx;
    try { ctx = document.createElement('canvas').getContext('2d'); } catch (e) { return estimate; }
    if (!ctx) return estimate;
    ctx.font = FACE;
    var advances = [], prev = 0, i, now;
    for (i = 0; i < WORD.length; i++) {
      now = ctx.measureText(WORD.slice(0, i + 1)).width;
      advances.push(now - prev);
      prev = now;
    }
    if (!(prev > 0)) return estimate;
    var m = ctx.measureText(WORD);
    return { advances: advances, cap: m.actualBoundingBoxAscent > 0 ? m.actualBoundingBoxAscent : 0.73 * FONT_SIZE };
  }

  /* Left edge of each letter, with tracking between them, and the total width. */
  function layoutWord(advances) {
    var x = [], w = [], at = 0, gap = TRACKING * FONT_SIZE, i, a;
    for (i = 0; i < advances.length; i++) {
      a = isFinite(advances[i]) && advances[i] > 0 ? advances[i] : 0;
      x.push(at); w.push(a);
      at += a + (i < advances.length - 1 ? gap : 0);
    }
    return { x: x, w: w, width: Math.max(0, at) };
  }

  /* Where a crew member stands, in wordmark units: on the ground in front of
     its letter, on the letter's top edge, or just behind its top edge. */
  function seatPoint(seat, letterX, letterW, cap, offset, scale) {
    var x = letterX + letterW * (0.5 + (isFinite(offset) ? offset : 0));
    if (seat === 'top') return { x: x, y: -cap };
    if (seat === 'behind') return { x: x, y: -cap + 30 * scale };
    return { x: x, y: 0 };
  }

  /* Where a pupil sits: pointed at the target, never further than max from the
     eye's centre, and easing off as the target comes close, so an eye does not
     snap when the pointer sits right on the face. */
  function lookAt(ex, ey, tx, ty, max, reach) {
    var dx = tx - ex, dy = ty - ey, d = Math.sqrt(dx * dx + dy * dy);
    if (!isFinite(d) || d < 1e-6 || max <= 0) return { x: 0, y: 0 };
    var k = max * Math.min(1, d / reach) / d;
    return { x: dx * k, y: dy * k };
  }

  /* ---- build ------------------------------------------------------------- */
  var uid = 'crew';
  var metrics, layout, cap, placed, view, tl, eyeRefs, boilLayers, hits;
  var floaters = [], doodleEls = [], simW = 0, simH = 0;
  var px = NaN, py = NaN, inside = false, visible = false, played = false;
  var gaze = [], seed = 1, startAt = 0, frame = 0, talkTimer = 0;

  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  function timeline(letters, crew, words) {
    var letter = function (i) { return 160 + i * 80; };
    var crewStart = letter(Math.max(0, letters - 1)) + 420;
    return {
      ground: 60,
      letter: letter,
      member: function (j) { return crewStart + j * 130; },
      doodles: crewStart + Math.max(0, crew - 1) * 65,
      word: function (k) { return crewStart + 260 + k * 45; }
    };
  }

  function place() {
    placed = [];
    for (var i = 0; i < CREW.length; i++) {
      var m = CREW[i], art = ART[m.kind];
      if (!art) continue;
      var li = clamp(m.letter, 0, WORD.length - 1);
      var scale = (cap / 144) * art.k * (m.scale || 1);
      var seat = m.seat || art.seat;
      var p = seatPoint(seat, layout.x[li], layout.w[li], cap, m.offset, scale);
      placed.push({ i: placed.length, m: m, art: art, seat: seat, scale: scale, x: p.x, y: p.y, flip: m.flip ? -1 : 1 });
    }
    /* The viewBox hugs the word, the crew and the ground. */
    var l = 0, r = layout.width, t = -cap, b = 30, pad = 24;
    for (var j = 0; j < placed.length; j++) {
      var q = placed[j], bx = q.flip > 0 ? [q.art.box.l, q.art.box.r] : [-q.art.box.r, -q.art.box.l];
      l = Math.min(l, q.x + bx[0] * q.scale);
      r = Math.max(r, q.x + bx[1] * q.scale);
      t = Math.min(t, q.y + q.art.box.t * q.scale);
      b = Math.max(b, q.y + q.art.box.b * q.scale);
    }
    view = { x: l - pad, y: t - pad, w: r - l + pad * 2, h: b - t + pad * 2 };
  }

  function groundArt() {
    var x0 = view.x + 6, x1 = view.x + view.w - 6, n = 14, k, x;
    var d = 'M' + x0.toFixed(1) + ' 6';
    for (k = 1; k <= n; k++) {
      x = x0 + (x1 - x0) * k / n;
      d += ' Q' + (x - (x1 - x0) / n / 2).toFixed(1) + ' ' + (6 + (hash(k * 3.1) - 0.5) * 5).toFixed(1) +
        ' ' + x.toFixed(1) + ' ' + (6 + (hash(k * 7.7) - 0.5) * 2).toFixed(1);
    }
    var tufts = '';
    for (k = 0; k < 22; k++) {
      x = x0 + 20 + hash(k * 11.3) * (x1 - x0 - 40);
      var s = 0.7 + hash(k * 5.9) * 0.6;
      tufts += 'M' + x.toFixed(1) + ' 6 l' + (2 * s).toFixed(1) + ' ' + (-9 * s).toFixed(1) +
        ' M' + (x + 3 * s).toFixed(1) + ' 6 l' + (1 * s).toFixed(1) + ' ' + (-12 * s).toFixed(1) +
        ' M' + (x + 6 * s).toFixed(1) + ' 6 l' + (-1 * s).toFixed(1) + ' ' + (-7 * s).toFixed(1) + ' ';
    }
    var pebbles = '';
    for (k = 0; k < 9; k++) {
      var r = 2 + hash(k * 9.4) * 2.6;
      pebbles += '<ellipse class="crew-pebble crew-fade" style="--d:' + (tl.ground + 600) + 'ms" cx="' +
        (x0 + 40 + hash(k * 17.1) * (x1 - x0 - 80)).toFixed(1) + '" cy="' + (14 + hash(k * 2.3) * 8).toFixed(1) +
        '" rx="' + (r * 1.5).toFixed(1) + '" ry="' + r.toFixed(1) + '"/>';
    }
    return '<g class="crew-ground">' +
      '<path class="crew-draw" pathLength="1" style="--d:' + tl.ground + 'ms" d="' + d + '"/>' +
      '<path class="crew-tufts crew-fade" style="--d:' + (tl.ground + 500) + 'ms" d="' + tufts + '"/>' +
      pebbles + '</g>';
  }

  var HATCH = 'url(#' + uid + '-hatch)';

  function memberArt(p, part) {
    var art = part === 'front' ? p.art.front : p.art.body;
    if (!art) return '';
    var inner = art.split('HATCH').join(HATCH);
    if (part === 'body') {
      for (var e = 0; e < p.art.eyes.length; e++) {
        var eye = p.art.eyes[e];
        inner += '<g class="crew-lid" data-crew="' + p.i + '" data-eye="' + e + '" data-ey="' + eye.y + '">' +
          (eye.r > 0 ? '<circle cx="' + eye.x + '" cy="' + eye.y + '" r="' + eye.r + '"/>' : '') +
          '<g class="crew-pupil" data-crew="' + p.i + '" data-eye="' + e + '">' +
          '<circle class="k" cx="' + eye.x + '" cy="' + eye.y + '" r="' + eye.pupil + '"/>' +
          '<circle class="crew-glint" cx="' + (eye.x + eye.pupil * 0.35) + '" cy="' + (eye.y - eye.pupil * 0.4) +
          '" r="' + (eye.pupil * 0.32) + '"/></g></g>';
      }
    }
    return '<g transform="translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') scale(' +
      (p.scale * p.flip).toFixed(4) + ' ' + p.scale.toFixed(4) + ')">' +
      '<g class="crew-arrive crew-arrive-' + p.seat + '" style="--d:' + tl.member(p.i) + 'ms">' +
      '<g class="crew-hopper" data-hop="' + p.i + '">' +
      '<g class="crew-art crew-boil' + (p.art.idle ? ' ' + p.art.idle : '') + '" style="--i:' + p.i + '">' +
      inner + '</g></g></g></g>';
  }

  function build() {
    metrics = measureFace();
    layout = layoutWord(metrics.advances);
    cap = metrics.cap;
    place();
    tl = timeline(WORD.length, placed.length, 0);

    var defs =
      '<defs>' +
      '<pattern id="' + uid + '-hatch" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">' +
      '<line x1="0" y1="0" x2="0" y2="4.6" class="crew-hatch-line" stroke-width="1.25"/></pattern>' +
      '<filter id="' + uid + '-boil0" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="' + uid + '-boil1" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="10" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="' + uid + '-boil2" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="17" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="' + uid + '-ink" x="-4%" y="-6%" width="108%" height="112%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="11" result="edge"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="edge" scale="5" xChannelSelector="R" yChannelSelector="G" result="rough"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.018 0.32" numOctaves="2" seed="4" result="streak"/>' +
      '<feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 5.6" result="streakA"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="9" result="speck"/>' +
      '<feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -24 7.0" result="speckA"/>' +
      '<feComposite in="streakA" in2="speckA" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="holes"/>' +
      '<feComposite in="rough" in2="holes" operator="out"/></filter>' +
      '</defs>';

    var behind = '', over = '', letters = '', hitAreas = '', i, p;

    for (i = 0; i < placed.length; i++) {
      p = placed[i];
      if (p.seat === 'behind') { behind += memberArt(p, 'body'); over += memberArt(p, 'front'); }
      else over += memberArt(p, 'body');
    }

    for (i = 0; i < WORD.length; i++) {
      letters += '<g class="crew-letter" style="--d:' + tl.letter(i) + 'ms;--r:' +
        ((hash(i * 2.3) - 0.5) * 9).toFixed(2) + 'deg">' +
        '<g class="crew-glyph"><text x="' + layout.x[i] + '" y="0" font-size="' + FONT_SIZE +
        '" filter="url(#' + uid + '-ink)">' + WORD.charAt(i) + '</text></g>' +
        '<path class="crew-dust" d="M' + (layout.x[i] - 6) + ' -6 l-16 -6 M' + (layout.x[i] - 4) +
        ' -16 l-12 -12 M' + (layout.x[i] + layout.w[i] + 6) + ' -6 l16 -6 M' +
        (layout.x[i] + layout.w[i] + 4) + ' -16 l12 -12"/></g>';
    }

    for (i = 0; i < placed.length; i++) {
      p = placed[i];
      var bx = p.flip > 0 ? [p.art.box.l, p.art.box.r] : [-p.art.box.r, -p.art.box.l];
      var bottom = p.seat === 'behind' ? -30 : p.art.box.b;
      hitAreas += '<rect class="crew-hit" data-hit="' + p.i + '" tabindex="0" role="button" data-cursor="Poke"' +
        ' aria-label="' + p.m.name + ': ' + p.m.says + '"' +
        ' x="' + (p.x + bx[0] * p.scale).toFixed(1) + '" y="' + (p.y + p.art.box.t * p.scale).toFixed(1) +
        '" width="' + ((bx[1] - bx[0]) * p.scale).toFixed(1) + '" height="' +
        ((bottom - p.art.box.t) * p.scale).toFixed(1) + '" rx="12"/>';
    }

    svg.setAttribute('viewBox', view.x.toFixed(1) + ' ' + view.y.toFixed(1) + ' ' + view.w.toFixed(1) + ' ' + view.h.toFixed(1));
    svg.innerHTML = defs +
      '<g>' + groundArt() + behind + '</g>' +
      letters +
      '<g>' + over + '</g>' +
      hitAreas;

    boilLayers = svg.querySelectorAll('.crew-boil');
    hits = svg.querySelectorAll('.crew-hit');

    eyeRefs = [];
    for (i = 0; i < placed.length; i++) eyeRefs.push([]);
    Array.prototype.forEach.call(svg.querySelectorAll('.crew-lid'), function (lid) {
      var c = +lid.getAttribute('data-crew'), e = +lid.getAttribute('data-eye');
      eyeRefs[c][e] = { lid: lid, ey: +lid.getAttribute('data-ey'), pupil: lid.querySelector('.crew-pupil') };
    });

    buildDoodles();
    wireHits();
    root.classList.add('is-ready');
    /* The SVG is taller than the placeholder it replaced, so the page just grew
       after the scroll engine took its measurements. Its damped scroller clamps
       to the height it measured, and without this the last 40-odd pixels of the
       footer cannot be reached. A resize event is all script.js needs to
       re-measure; do not reach into its internals. */
    dispatchEvent(new Event('resize'));
  }

  /* ---- the doodles -------------------------------------------------------- */
  function buildDoodles() {
    var html = '', k;
    for (k = 0; k < DOODLE_ORDER.length; k++) {
      var size = 22 + hash(k * 4.7) * 14;
      html += '<span class="crew-doodle" data-doodle="' + k + '" style="width:' + size.toFixed(1) +
        'px;height:' + size.toFixed(1) + 'px;margin-left:' + (-size / 2).toFixed(1) + 'px;margin-top:' +
        (-size / 2).toFixed(1) + 'px"><span class="crew-doodle-in" style="--d:' + (tl.doodles + k * 70) + 'ms">' +
        '<svg viewBox="-16 -16 32 32" width="' + size.toFixed(1) + '" height="' + size.toFixed(1) +
        '" aria-hidden="true">' + DOODLE[DOODLE_ORDER[k]] + '</svg></span></span>';
    }
    doodleLayer.innerHTML = html;
    doodleEls = doodleLayer.querySelectorAll('.crew-doodle');
    sizeDoodles();
    if (!reduced) {
      doodleLayer.addEventListener('pointerdown', function (ev) {
        var el = ev.target.closest ? ev.target.closest('.crew-doodle') : null;
        if (!el) return;
        var f = floaters[+el.getAttribute('data-doodle')];
        if (f && f.pop <= 0) { f.pop = 1.4; paintDoodles(); }
      });
    }
  }

  function sizeDoodles() {
    var r = world.getBoundingClientRect();
    var ow = simW, oh = simH, k;
    simW = r.width; simH = r.height;
    if (floaters.length !== doodleEls.length || !ow) {
      floaters = [];
      for (k = 0; k < doodleEls.length; k++) {
        floaters.push({
          x: (0.04 + 0.92 * ((k + hash(k * 9.1) * 0.8) / Math.max(1, doodleEls.length))) * simW,
          y: (0.02 + hash(k * 3.3) * 0.56) * simH,
          vx: 0, vy: 0,
          rot: (hash(k * 1.7) - 0.5) * 50,
          vr: (hash(k * 6.1) - 0.5) * 30,
          fall: 9 + hash(k * 2.9) * 16,
          phase: hash(k * 8.3) * Math.PI * 2,
          pop: 0
        });
      }
    } else if (oh) {
      for (k = 0; k < floaters.length; k++) { floaters[k].x *= simW / ow; floaters[k].y *= simH / oh; }
    }
    paintDoodles();
  }

  /* One step of a doodle's drift: it falls at its own speed and sways, the
     pointer pushes it away, it eases back when let go, and it wraps round the
     box so the sky never empties. A popped one waits out its timer and comes
     back in from the top. */
  function stepFloater(f, dt, t, mx, my) {
    var m = 40;
    if (f.pop > 0) {
      f.pop -= dt;
      if (f.pop <= 0) { f.pop = 0; f.x = rand() * simW; f.y = -m; f.vx = 0; f.vy = f.fall; }
      return;
    }
    var sway = Math.sin(t * 0.7 + f.phase) * 14;
    if (isFinite(mx) && isFinite(my)) {
      var dx = f.x - mx, dy = f.y - my, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 110 && d > 0.01) {
        var k = (1 - d / 110) * (1 - d / 110) * 2400;
        f.vx += dx / d * k * dt;
        f.vy += dy / d * k * dt;
        f.vr += (dx > 0 ? 1 : -1) * k * 0.004 * dt;
      }
    }
    var ease = Math.min(1, dt * 2.4);
    f.vx += (sway - f.vx) * ease;
    f.vy += (f.fall - f.vy) * ease;
    f.vr += (Math.sin(f.phase * 3) * 18 - f.vr) * Math.min(1, dt * 0.8);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.rot = (f.rot + f.vr * dt) % 360;
    if (f.y > simH + m) { f.y = -m; f.x = rand() * simW; }
    else if (f.y < -m * 3) { f.y = simH + m; }
    if (f.x < -m) f.x = simW + m; else if (f.x > simW + m) f.x = -m;
  }

  function paintDoodles() {
    var k = clamp(simW / 1100, 0.5, 1), i;
    for (i = 0; i < doodleEls.length; i++) {
      var f = floaters[i], el = doodleEls[i];
      if (!f || !el) continue;
      var sc = k, op = 1;
      if (f.pop > 0) {
        var age = 1.4 - f.pop;
        sc = k * (1 + Math.min(1, age / 0.3) * 0.7);
        op = Math.max(0, 1 - age / 0.3);
      }
      el.style.transform = 'translate3d(' + f.x.toFixed(1) + 'px,' + f.y.toFixed(1) + 'px,0) rotate(' +
        f.rot.toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
      el.style.opacity = op;
    }
  }

  /* ---- poking a character ------------------------------------------------- */
  var cursor = document.querySelector('.cursor');
  var cursorLabel = cursor ? cursor.querySelector('span') : null;

  function poke(c) {
    var p = placed[c];
    if (!p || !p.m.says) return;
    var hop = svg.querySelector('[data-hop="' + c + '"]');
    if (hop && !reduced) {
      hop.classList.remove('is-hop');
      void hop.getBoundingClientRect();
      hop.classList.add('is-hop');
    }
    var left = p.x > view.x + view.w * 0.72;
    bubbles.innerHTML = '<span class="crew-bubble' + (left ? ' is-left' : '') + '" style="left:' +
      ((p.x - view.x) / view.w * 100).toFixed(3) + '%;top:' +
      ((p.y + p.art.box.t * p.scale - 6 - view.y) / view.h * 100).toFixed(3) + '%">' + p.m.says + '</span>';
    clearTimeout(talkTimer);
    talkTimer = setTimeout(function () {
      bubbles.textContent = '';
      var h = svg.querySelector('.crew-hopper.is-hop');
      if (h) h.classList.remove('is-hop');
    }, 2600);
  }

  function wireHits() {
    Array.prototype.forEach.call(hits, function (hit) {
      var c = +hit.getAttribute('data-hit');
      hit.addEventListener('click', function () { poke(c); });
      hit.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); poke(c); }
      });
      if (cursor && cursorLabel) {
        hit.addEventListener('pointerenter', function () {
          cursor.classList.add('is-active');
          cursorLabel.textContent = 'Poke';
        });
        hit.addEventListener('pointerleave', function () { cursor.classList.remove('is-active'); });
      }
    });
  }

  /* ---- the living loop ---------------------------------------------------- */
  var boilAt = 0, boilIndex = 0, last = 0;

  function svgPoint(cx, cy) {
    var m = svg.getScreenCTM();
    if (!m) return null;
    var inv = m.inverse();
    return { x: inv.a * cx + inv.c * cy + inv.e, y: inv.b * cx + inv.d * cy + inv.f };
  }

  function tick(now) {
    frame = 0;
    if (reduced || !visible || document.hidden) { last = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var t = now / 1000;

    var target = inside ? svgPoint(px, py) : null;

    for (var c = 0; c < placed.length; c++) {
      var p = placed[c];
      var g = gaze[c] || (gaze[c] = { tx: 0, ty: 0, next: 0, blinkAt: t + 1 + hash(c * 3.7) * 3, blink: 0, o: [] });
      if (!target && t > g.next) {
        /* Idle: glance somewhere, and now and then at a neighbour. */
        var other = placed[(c + 1) % placed.length];
        if (other && rand() < 0.45) { g.tx = other.x; g.ty = other.y - 60 * other.scale; }
        else { g.tx = p.x + (rand() - 0.5) * 900; g.ty = p.y - 80 * p.scale + (rand() - 0.5) * 500; }
        g.next = t + 1.4 + rand() * 2.6;
      }
      if (t > g.blinkAt) { g.blink = 0.16; g.blinkAt = t + 2.2 + rand() * 4; }
      g.blink = Math.max(0, g.blink - dt);
      var lid = g.blink > 0 ? 0.12 + Math.abs(g.blink - 0.08) / 0.08 * 0.88 : 1;

      for (var e = 0; e < p.art.eyes.length; e++) {
        var eye = p.art.eyes[e], ref = eyeRefs[c] && eyeRefs[c][e];
        if (!ref) continue;
        var ex = p.x + eye.x * p.scale * p.flip, ey = p.y + eye.y * p.scale;
        var o = lookAt(ex, ey, target ? target.x : g.tx, target ? target.y : g.ty, eye.max, 220);
        var prev = g.o[e] || (g.o[e] = { x: 0, y: 0 });
        var ease = Math.min(1, dt * (target ? 14 : 6));
        prev.x += (o.x * p.flip - prev.x) * ease;
        prev.y += (o.y - prev.y) * ease;
        if (ref.pupil) ref.pupil.setAttribute('transform', 'translate(' + prev.x.toFixed(2) + ' ' + prev.y.toFixed(2) + ')');
        ref.lid.setAttribute('transform', 'translate(0 ' + (ref.ey * (1 - lid)).toFixed(2) + ') scale(1 ' + lid.toFixed(3) + ')');
      }
    }

    if (floaters.length && (played ? now - startAt > tl.doodles : false)) {
      var r = world.getBoundingClientRect();
      var mx = inside ? px - r.left : NaN, my = inside ? py - r.top : NaN;
      for (var k = 0; k < floaters.length; k++) stepFloater(floaters[k], dt, t, mx, my);
      paintDoodles();
    }

    /* Line boil: three hand-drawn takes swapped at 8 fps. It rides on each
       character rather than on the layer, so every filter region is one small
       box; over the whole layer the browser re-rasters the full footer eight
       times a second and visibly falls behind. */
    if (now - boilAt > 125) {
      boilAt = now;
      boilIndex = (boilIndex + 1) % 3;
      for (var b = 0; b < boilLayers.length; b++) {
        boilLayers[b].setAttribute('filter', 'url(#' + uid + '-boil' + boilIndex + ')');
      }
    }

    frame = requestAnimationFrame(tick);
  }

  function requestTick() {
    if (!frame && !reduced) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  /* ---- wiring ------------------------------------------------------------- */
  build();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      var before = metrics.advances.join(',');
      var now = measureFace();
      if (now.advances.join(',') !== before) { build(); if (played) root.classList.add('is-play'); requestTick(); }
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        visible = entries[i].isIntersecting;
        if (visible && entries[i].intersectionRatio > 0.12 && !played) {
          played = true;
          startAt = performance.now();
          root.classList.add('is-play');
        }
      }
      if (visible) requestTick();
    }, { threshold: [0, 0.12, 0.3] }).observe(root);
  } else {
    visible = played = true;
    startAt = performance.now();
    root.classList.add('is-play');
    requestTick();
  }

  root.addEventListener('pointermove', function (ev) { px = ev.clientX; py = ev.clientY; inside = true; }, { passive: true });
  root.addEventListener('pointerdown', function (ev) { px = ev.clientX; py = ev.clientY; inside = true; }, { passive: true });
  root.addEventListener('pointerleave', function () { inside = false; });

  var resizeTimer = 0;
  addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { sizeDoodles(); requestTick(); }, 160);
  }, { passive: true });

  reducedQuery.addEventListener('change', function () {
    reduced = reducedQuery.matches;
    if (reduced) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      for (var b = 0; b < boilLayers.length; b++) boilLayers[b].removeAttribute('filter');
      bubbles.textContent = '';
      sizeDoodles();
    } else {
      played = true;
      startAt = performance.now();
      root.classList.add('is-play');
      requestTick();
    }
  });
})();
