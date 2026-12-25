// stage.js: draws the track, the creatures and their googly eyes.

const Stage = (() => {
  const { min, max, floor, ceil, abs, hypot, sin, PI } = Math, { clamp } = Walk;
  const INK = '#1c2b2a', MUTED = '#586765', QUIET = '#8a9793', PALE = '#dfe5e2', BLUE = '#2446e0', TINT = '#e3e9fd', FONT = '"Mona Sans", system-ui, sans-serif';
  const LINE = .095, EYE = .1, PUPIL = .046, REACH = .044, APART = 27;
  const chance = n => Walk.dice(n * 7919 + 13)();

  // ---------- Creatures ----------

  // Ink is pinned to the body, so it bends along
  const dress = ({ strokes, eye }, b = Walk.body(strokes)) => {
    const pins = list => { const at = new Int32Array(list.length * 4), much = new Float32Array(list.length * 4); list.forEach((p, i) => { const q = Walk.pin(b, p); for (let j = 0; j < 4; j++) { at[i * 4 + j] = q[j * 2]; much[i * 4 + j] = q[j * 2 + 1]; } }); return { n: list.length, at, much }; };
    return { b, lines: strokes.map(s => ({ ...pins(Doodle.smooth(s)), full: Doodle.loop(s) })), eyes: pins([[eye[0] - APART, eye[1]], [eye[0] + APART, eye[1]]]) };
  };
  const actor = (look, run, tone = 'me') => ({ look, run, tone, off: 0, size: 1, fade: 1, eyes: [0, 1].map(() => ({ x: 0, y: -REACH, u: 0, v: 0, was: null, vx: 0, vy: 0 })), blink: 1 + 3 * Math.random() });
  const px = (s, k, x) => x[s.at[k]] * s.much[k] + x[s.at[k + 1]] * s.much[k + 1] + x[s.at[k + 2]] * s.much[k + 2] + x[s.at[k + 3]] * s.much[k + 3];

  // Pupils are loose discs. They fall, slide around the rim and lag behind when the head jerks.
  const roll = (a, look) => {
    a.blink -= 1 / 60; if (a.blink < -.13) a.blink = 1.5 + 4 * Math.random();
    a.eyes.forEach((e, i) => {
      const x = px(a.look.eyes, i * 4, a.run.x), y = px(a.look.eyes, i * 4, a.run.y), vx = e.was ? (x - e.was[0]) * 60 : 0, vy = e.was ? (y - e.was[1]) * 60 : 0;
      if (look) { const d = hypot(look[0] - x, look[1] - y) || 1, k = REACH * min(1, d / .3); e.x += ((look[0] - x) / d * k - e.x) * .3; e.y += ((look[1] - y) / d * k - e.y) * .3; e.u = e.v = 0; }
      else { e.u += (-clamp((vx - e.vx) * 60, -60, 60) * .5 - 5 * e.u) / 60; e.v += (-9 - clamp((vy - e.vy) * 60, -60, 60) * .5 - 5 * e.v) / 60; e.x += e.u / 60; e.y += e.v / 60; }
      const d = hypot(e.x, e.y); if (d > REACH) { e.x *= REACH / d; e.y *= REACH / d; const out = (e.u * e.x + e.v * e.y) / REACH / REACH; e.u -= 1.3 * out * e.x; e.v -= 1.3 * out * e.y; }
      e.was = [x, y]; e.vx = vx; e.vy = vy;
    });
  };

  const trace = (c, v, line, run, off) => {
    const { n, at, much } = line, { x, y } = run;
    for (let i = 0; i < n; i++) {
      const k = i * 4, X = v.X(x[at[k]] * much[k] + x[at[k + 1]] * much[k + 1] + x[at[k + 2]] * much[k + 2] + x[at[k + 3]] * much[k + 3] + off), Y = v.Y(y[at[k]] * much[k] + y[at[k + 1]] * much[k + 1] + y[at[k + 2]] * much[k + 2] + y[at[k + 3]] * much[k + 3]);
      if (i) c.lineTo(X, Y); else c.moveTo(X, Y); if (n === 1) c.lineTo(X + .1, Y);
    }
    if (line.full) c.closePath();
  };
  const TONES = { me: [BLUE, TINT, 1], rival: ['#95a29e', '#eef1f0', 1], ghost: [BLUE, null, .13] };
  const paint = (c, v, a, wide = LINE * v.Z) => {
    if (a.fade <= 0) return; const [color, fill, tone] = TONES[a.tone], alpha = tone * a.fade, { lines, eyes } = a.look, off = a.off; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = alpha;
    if (fill) {
      c.beginPath(); for (const l of lines) trace(c, v, l, a.run, off); c.strokeStyle = '#fff'; c.lineWidth = wide + max(4, .05 * v.Z); c.stroke();
      c.beginPath(); for (const l of lines) if (l.full) trace(c, v, l, a.run, off); c.fillStyle = fill; c.fill();
    }
    c.beginPath(); for (const l of lines) trace(c, v, l, a.run, off); c.strokeStyle = color; c.lineWidth = wide; c.stroke();
    if (!fill) { c.globalAlpha = 1; return; }
    const shut = a.blink < 0; c.lineWidth = max(1.25, .016 * v.Z); c.strokeStyle = INK;
    a.eyes.forEach((e, i) => {
      const z = v.Z * a.size, X = v.X(px(eyes, i * 4, a.run.x) + off), Y = v.Y(px(eyes, i * 4, a.run.y)), R = EYE * z;
      c.beginPath(); c.arc(X, Y, R, 0, 2 * PI); c.fillStyle = shut ? fill : '#fff'; c.fill(); c.stroke();
      if (shut) { c.beginPath(); c.moveTo(X - R, Y); c.lineTo(X + R, Y); c.stroke(); return; }
      c.beginPath(); c.arc(X + e.x * z, Y - e.y * z, PUPIL * z, 0, 2 * PI); c.fillStyle = INK; c.fill();
    }); c.globalAlpha = 1;
  };

  // ---------- The track ----------

  // How meters become pixels. The camera stands at cam.x, a share of the way across.
  const view = (W, H, cam, { foot = 60, share = .42 } = {}) => { const G = H - foot, Z = min(W / 4, G / 3.15); return { W, H, G, Z, X: x => (x - cam.x) * Z + W * share, Y: y => G - (y - cam.y) * Z, left: cam.x - W * share / Z, right: cam.x + W * (1 - share) / Z, x: X => (X - W * share) / Z + cam.x, y: Y => (G - Y) / Z + cam.y }; };

  // The scoreboard's margin and letter size, and where it ends
  const big = v => ({ p: clamp(v.W * .045, 16, 72), s: clamp(min(v.W * .062, v.G * .16), 28, 58) }), roof = v => big(v).p + big(v).s * .72 + 38;
  const cloud = (c, x, y, s) => { c.beginPath(); c.moveTo(x - 1.1 * s, y); c.bezierCurveTo(x - 1.5 * s, y - .5 * s, x - .8 * s, y - .8 * s, x - .55 * s, y - .5 * s); c.bezierCurveTo(x - .4 * s, y - 1.1 * s, x + .4 * s, y - 1.1 * s, x + .5 * s, y - .55 * s); c.bezierCurveTo(x + 1 * s, y - .85 * s, x + 1.4 * s, y - .3 * s, x + 1.05 * s, y); c.closePath(); c.stroke(); };
  const text = (c, s, x, y, size, { weight = 600, color = INK, align = 'left', halo = 5 } = {}) => { c.font = weight + ' ' + size + 'px ' + FONT; c.textAlign = align; c.textBaseline = 'alphabetic'; if (halo) { c.strokeStyle = '#fff'; c.lineWidth = halo; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = color; c.fillText(s, x, y); };

  // Things that repeat along the track, each a little different, drawn at a share of the camera's speed
  const strew = (v, cam, every, speed, draw) => { const from = cam.x * speed - v.W * .6 / v.Z, to = from + v.W * 1.3 / v.Z; for (let i = floor(from / every) - 1; i <= to / every + 1; i++) draw(v.W * .42 + ((i + .6 * chance(i + every * 31)) * every - cam.x * speed) * v.Z, chance(i * 3 + 1), i); };
  const scenery = (c, v, cam, day, time) => {
    c.lineWidth = 2; c.strokeStyle = PALE; c.lineCap = c.lineJoin = 'round'; const S = min(34, v.Z * .3), rise = cam.y * v.Z * .3, sky = v.G * .62;
    if (day === 1) {
      strew(v, cam, .9, .1, (x, r, i) => { const y = 14 + sky * chance(i + 500), q = 2 + 3 * r; c.beginPath(); c.moveTo(x - q, y); c.lineTo(x + q, y); c.moveTo(x, y - q); c.lineTo(x, y + q); c.stroke(); });
      const x = v.W * .78 - cam.x * .04 * v.Z, y = v.G * .3; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, S * 1.3, 0, 2 * PI); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x, y, S * 2.2, S * .5, -.35, .25, PI - .1); c.stroke();
    } else strew(v, cam, 3.4, .3, (x, r, i) => cloud(c, x, max(roof(v) + 58, v.G * (.2 + .26 * chance(i + 90))) + rise, S * (.7 + .6 * r)));
    if (day === 3) { c.strokeStyle = '#c3cdca'; strew(v, cam, .8, 1, (x, r, i) => { const w = v.W + 300, X = ((x - time * (500 + 300 * r)) % w + w) % w - 150, y = v.G * (.12 + .8 * chance(i + 40)); c.beginPath(); c.moveTo(X, y); c.lineTo(X + 40 + 50 * r, y); c.stroke(); }); }
    if (day === 5) { c.fillStyle = '#c9d3f8'; strew(v, cam, .3, .7, (x, r, i) => { const y = (chance(i + 60) * v.G + time * (26 + 30 * r)) % v.G; c.beginPath(); c.arc(x + 9 * sin(time * 1.3 + i), y, 1.6 + 1.8 * r, 0, 2 * PI); c.fill(); }); }
  };
  const ground = (c, v, cam, course, day, actors) => { // returns the part that goes in front of the creatures
    // The trampoline sags under whoever stands on it
    const dents = []; if (course.soft) for (const a of actors) for (let i = 0; i < a.run.x.length; i++) if (a.run.y[i] < -.01) dents.push([a.run.x[i] + a.off, a.run.y[i]]);
    const land = x => { let g = course.land(x); for (const [d, y] of dents) g = min(g, y * max(0, 1 - abs(x - d) / .8)); return g; };
    const edge = () => { for (let X = -4; X <= v.W + 4; X += 4) { const Y = v.Y(land(v.x(X))); if (X < 0) c.moveTo(X, Y); else c.lineTo(X, Y); } };
    if (day !== 7 && day !== 3) { c.beginPath(); edge(); c.lineTo(v.W + 4, v.H + 4); c.lineTo(-4, v.H + 4); c.closePath(); c.fillStyle = day === 5 ? '#e6ecfd' : '#f3f6f5'; c.fill(); }
    c.lineCap = 'round'; c.lineWidth = 2;
    if (day === 5) { c.strokeStyle = '#fff'; strew(v, cam, 1.3, 1, (x, r) => { c.beginPath(); c.moveTo(x, v.G + 14 + 20 * r); c.lineTo(x + 26, v.G + 5 + 20 * r); c.moveTo(x + 14, v.G + 20 + 18 * r); c.lineTo(x + 32, v.G + 14 + 18 * r); c.stroke(); }); }
    if (day === 1) { c.strokeStyle = '#c3cdca'; strew(v, cam, 1.5, 1, (x, r) => { c.beginPath(); c.ellipse(x, v.G + 22 + 14 * r, 12 + 12 * r, 3 + 2 * r, 0, 0, 2 * PI); c.stroke(); }); }
    if (day === 2) { c.strokeStyle = QUIET; for (let i = ceil(v.left / .9) - 1; i <= v.right / .9 + 1; i++) { const x = (i + .5) * .9, top = v.Y(land(x)), h = v.G + 44 - top; c.beginPath(); c.moveTo(v.X(x), top); for (let k = 1; k < 8; k++) c.lineTo(v.X(x) + (k % 2 ? 7 : -7), top + h * k / 8); c.lineTo(v.X(x), top + h); c.stroke(); } }
    return () => {
      c.beginPath(); edge(); c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
      for (let m = max(0, ceil(v.left)); m <= v.right; m++) {
        const X = v.X(m), Y = v.Y(land(m)), five = m % 5 === 0; c.beginPath(); c.moveTo(X, Y + 1); c.lineTo(X, Y + (five ? 13 : 7)); c.lineWidth = 1.5; c.stroke();
        if (five) text(c, m ? m + ' m' : 'Start', X, Y + 31, 14, { weight: 500, color: MUTED, align: 'center', halo: day === 5 ? 0 : 4 }); c.strokeStyle = INK;
      }
    };
  };
  const flags = (c, v, course, list, top0) => list.forEach((f, i) => { // they stay below the score
    if (f.at < v.left - 2 || f.at > v.right + 2) return;
    const X = v.X(f.at), Y = v.Y(course.land(f.at)), hop = f.hit ? sin(PI * min(1, f.hit)) * 10 : 0, top = max(top0 + (f.mine ? 0 : i % 2 ? 50 : 25), Y - v.Z * (f.mine ? 2.36 : i % 2 ? 1.62 : 1.99)) - hop, won = f.hit || f.mine;
    c.beginPath(); c.moveTo(X, Y); c.lineTo(X, top); c.strokeStyle = won ? INK : QUIET; c.lineWidth = 1.75; c.stroke();
    c.font = '600 13px ' + FONT; const w = c.measureText(f.text).width + 14; c.beginPath(); c.rect(X, top - 1, w, 22); c.fillStyle = f.mine ? INK : f.hit ? BLUE : '#fff'; c.fill(); c.stroke();
    text(c, f.text, X + 7, top + 14.5, 13, { color: won ? '#fff' : INK, halo: 0 });
  });

  // ---------- A whole picture ----------

  // The numbers on top: a big one on the left, a small one and the learning curve on the right
  const board = (c, v, { title, small, right, curve }) => {
    const { p, s } = big(v);
    c.font = '600 ' + s + 'px ' + FONT; const wide = title ? c.measureText(title).width : 0, squeeze = min(1, (v.W - 2 * p) / (wide || 1)); if (title) text(c, title, p, p + s * .72, s * squeeze, { halo: 7 }); if (small) text(c, small, p, p + s * .72 + 24, 16, { weight: 500, color: MUTED });
    if (right) { c.font = '600 16px ' + FONT; text(c, right, v.W - p, p + 13, clamp(16 * (v.W - 2 * p - wide * squeeze - 20) / c.measureText(right).width, 11, 16), { align: 'right' }); }
    if (curve && curve.length > 1) { const w = min(230, v.W * .32), h = clamp(v.W * .04, 34, 54), top = max(1, ...curve), y0 = p + 32; c.beginPath(); curve.forEach((d, i) => { const X = v.W - p - w + w * i / (curve.span - 1), Y = y0 + h - h * max(0, d) / top; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.strokeStyle = BLUE; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); const X = v.W - p - w + w * (curve.length - 1) / (curve.span - 1), Y = y0 + h - h * max(0, curve[curve.length - 1]) / top; c.beginPath(); c.arc(X, Y, 4, 0, 2 * PI); c.fillStyle = BLUE; c.fill(); }
  };
  const draw = (c, v, { cam, course, day, time = 0, actors = [], marks = [], hud }) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, v.W, v.H); scenery(c, v, cam, day, time); const front = ground(c, v, cam, course, day, actors); flags(c, v, course, marks, hud ? roof(v) : 0);
    for (const a of actors) paint(c, v, a); front(); if (hud) board(c, v, hud);
  };

  // A small still picture for the lists
  const NS = 'http://www.w3.org/2000/svg', make = (name, set) => { const e = document.createElementNS(NS, name); for (const k in set) e.setAttribute(k, set[k]); return e; };
  const badge = ({ strokes, eye }) => {
    const b = Doodle.span(strokes.flat()), w = b.x1 - b.x0, h = b.y1 - b.y0, S = 580, svg = make('svg', { viewBox: [b.x0 + w / 2 - S / 2, b.y0 + h / 2 - S / 2, S, S].join(' '), 'aria-hidden': 'true' });
    for (const s of strokes) { const p = Doodle.smooth(s), d = 'M' + (p.length > 1 ? p : [p[0], p[0]]).map(q => q.map(n => n.toFixed(0)).join(' ')).join('L'); svg.append(make('path', { d: d + (Doodle.loop(s) ? 'Z' : ''), fill: Doodle.loop(s) ? TINT : 'none', stroke: 'currentColor', 'stroke-width': 30, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); }
    for (const k of [-1, 1]) { svg.append(make('circle', { cx: eye[0] + k * APART, cy: eye[1], r: 32, fill: '#fff', stroke: INK, 'stroke-width': 6 }), make('circle', { cx: eye[0] + k * APART + 8, cy: eye[1] + 8, r: 15, fill: INK })); }
    return svg;
  };

  return { INK, MUTED, BLUE, LINE, dress, actor, roll, view, draw, paint, text, badge, board };
})();
