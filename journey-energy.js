/* Neo-brutalist braid for the Journey timeline. Five flat-coloured strands with
   black outlines and hard offset shadows weave over and under one another. The
   braid hangs from a clasp, grows down the page as you scroll, splays loose at
   its growing tip and tightens above it, and twists slowly while on screen.
   Colours follow the page palette: cobalt, two tints and white.
   The portfolio's render loop owns scheduling: it calls resize() on layout
   changes and draw(time, progress) each frame while the section is visible,
   or draw(0, 1) once under reduced motion. */
window.createJourneyEnergy = function (canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.classList.add('energy-fallback'); return {draw(){}, resize(){}}; }

  const COLORS = ['#2846b8', '#9fb2ea', '#e3c98f', '#a3c4aa', '#ffffff'];
  const INK = '#14161a';
  const TURN = 280;     // px of height per full twist of the braid
  const STEP = 5;       // px between samples along each strand
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  let w = 0, h = 0, dpr = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const budget = 4e6;   // cap the backing store: the timeline can be very tall
    if (w * h * dpr * dpr > budget) dpr = Math.max(1, Math.sqrt(budget / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function trace(pts, dx, dy) {
    ctx.beginPath();
    ctx.moveTo(pts[0] + dx, pts[1] + dy);
    for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k] + dx, pts[k + 1] + dy);
    ctx.stroke();
  }

  function disc(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  function box(x, y, bw, bh, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, r); else ctx.rect(x, y, bw, bh);
    ctx.fill();
  }

  function draw(time, progress) {
    if (w <= 1 || h <= 1) resize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const narrow = w < 100;
    const thick = clamp(w * 0.07, 7, 16);         // coloured core of a strand
    const edge = narrow ? 2.5 : 3;                // black outline, each side
    const outline = thick + edge * 2;
    const drop = narrow ? 3 : 4;                  // hard shadow offset
    const cx = w / 2;
    const tight = Math.min(w * 0.2, 46);          // bundle radius once formed
    const loose = Math.max(tight, Math.min(w * 0.5 - outline - drop, 96));
    const claspW = tight * 2 + outline + 16;
    const claspH = narrow ? 20 : 28;
    const top = 8 + claspH / 2;                   // strands start under the clasp
    const bottom = h - (thick + edge + drop + 10);
    const tipY = mix(top, bottom, clamp(progress, 0, 1));
    const t = time * 0.001;

    if (tipY > top + STEP) {
      const items = [];
      for (let i = 0; i < COLORS.length; i++) {
        const phase = i * Math.PI * 2 / COLORS.length;
        let run = null, sign = 0, x = cx;
        for (let y = top; ; y += STEP) {
          const yy = Math.min(y, tipY);
          const formed = smooth(0, 140, tipY - yy);            // loose at the tip
          const anchored = smooth(top, top + 120, yy);         // still at the clasp
          const radius = mix(loose, tight, formed) * mix(.35, 1, anchored);
          const angle = (yy - top) / TURN * Math.PI * 2 + phase + t * 0.8 + progress * 5;
          const sway = Math.sin(yy * 0.005 + t * 0.4) * w * 0.06 * formed * anchored;
          x = cx + sway + radius * Math.sin(angle);
          const depth = Math.cos(angle);
          const s = depth >= 0 ? 1 : -1;
          // A new run starts each time the strand passes from behind to in front.
          if (!run || s !== sign) {
            const prev = run;
            run = { color: COLORS[i], pts: [], sum: 0, n: 0 };
            if (prev) run.pts.push(prev.pts[prev.pts.length - 2], prev.pts[prev.pts.length - 1]);
            items.push(run);
            sign = s;
          }
          run.pts.push(x, yy);
          run.sum += depth;
          run.n++;
          if (yy >= tipY) break;
        }
        // The bead at the tip sits just in front of the run it ends.
        items.push({ bead: true, color: COLORS[i], x, y: tipY, key: run.sum / run.n + 0.001 });
      }

      // Back to front: each strand passes over the ones behind it and casts its
      // shadow on them.
      items.sort((a, b) => (a.bead ? a.key : a.sum / a.n) - (b.bead ? b.key : b.sum / b.n));
      ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';
      const beadR = thick * 0.85 + edge;
      for (const it of items) {
        if (it.bead) {
          ctx.fillStyle = INK;
          disc(it.x + drop, it.y + drop, beadR);
          disc(it.x, it.y, beadR);
          ctx.fillStyle = it.color;
          disc(it.x, it.y, beadR - edge);
          continue;
        }
        if (it.pts.length < 4) continue;
        ctx.strokeStyle = INK;
        ctx.lineWidth = outline;
        trace(it.pts, drop, drop);   // hard shadow
        trace(it.pts, 0, 0);         // outline
        ctx.strokeStyle = it.color;
        ctx.lineWidth = thick;
        trace(it.pts, 0, 0);         // flat fill
      }
    }

    // The clasp the braid hangs from: a small neutral card, drawn last.
    const left = cx - claspW / 2;
    ctx.fillStyle = INK;
    box(left + drop, 8 + drop, claspW, claspH, 8);
    box(left, 8, claspW, claspH, 8);
    ctx.fillStyle = '#fff';
    box(left + 2, 10, claspW - 4, claspH - 4, 6.5);
    ctx.fillStyle = INK;
    box(cx - claspW * 0.22, 8 + claspH / 2 - 1.5, claspW * 0.44, 3, 1.5);
  }

  return { resize, draw };
};
