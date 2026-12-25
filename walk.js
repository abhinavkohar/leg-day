// walk.js: a scribble becomes a soft body full of muscles, and evolution finds out how to move it.
// Everything that decides a race uses only + - * / and square roots, so a creature runs the same distance on each device.

const Walk = (() => {
  const { abs, min, max, floor, round, ceil, sqrt, imul } = Math;
  const SIZE = 1.76, SPAN = 11, ROOM = 60, RATE = 60, SUB = 4, SECONDS = 10, DT = 1 / RATE / SUB;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, bend = v => v / (1 + abs(v));
  // A sine wave made of parabolas, right to a thousandth
  const wave = t => { t -= floor(t + .5); const y = 8 * t - 16 * t * abs(t); return .225 * (y * abs(y) - y) + y; };
  // Numbers that look random but come out the same each time
  const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = imul(seed ^ seed >>> 15, 1 | seed); t = t + imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------- The body ----------

  // Lay the scribble on a grid. Lines become a row of squares, loops fill in, and loose parts get a neck.
  const grid = (strokes, span) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const s of strokes) for (const [x, y] of s) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    const k = (span - 1) / max(x1 - x0, y1 - y0, 1), W = round((x1 - x0) * k) + 1, H = round((y1 - y0) * k) + 1, on = Array.from({ length: H }, () => new Uint8Array(W));
    for (const s of strokes) {
      let last = null;
      s.forEach((b, i) => {
        const a = s[max(0, i - 1)], n = max(1, ceil(sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) * k * 4));
        for (let j = 0; j <= n; j++) {
          const c = clamp(round((a[0] + (b[0] - a[0]) * j / n - x0) * k), 0, W - 1), r = clamp(round((a[1] + (b[1] - a[1]) * j / n - y0) * k), 0, H - 1);
          on[r][c] = 1; if (last && last[0] !== c && last[1] !== r) on[last[1]][c] = 1; last = [c, r];
        }
      });
    }
    const near = (r, c) => [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]], has = (r, c) => r >= 0 && c >= 0 && r < H && c < W && on[r][c] === 1;
    // Air creeps in from outside. Whatever it can't reach is inside a loop.
    const air = Array.from({ length: H + 2 }, () => new Uint8Array(W + 2)), queue = [[0, 0]]; air[0][0] = 1;
    while (queue.length) { const [r, c] = queue.pop(); for (const [a, b] of near(r, c)) if (a >= 0 && b >= 0 && a < H + 2 && b < W + 2 && !air[a][b] && !has(a - 1, b - 1)) { air[a][b] = 1; queue.push([a, b]); } }
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (!air[r + 1][c + 1]) on[r][c] = 1;
    for (;;) {
      const seen = new Set(), parts = []; let cells = 0;
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (on[r][c]) {
        cells++; if (seen.has(r * 99 + c)) continue;
        const p = [[r, c]]; seen.add(r * 99 + c); for (let i = 0; i < p.length; i++) for (const [a, b] of near(...p[i])) if (has(a, b) && !seen.has(a * 99 + b)) { seen.add(a * 99 + b); p.push([a, b]); } parts.push(p);
      }
      if (parts.length < 2) return { on, W, H, x0, y0, k, cells, cell: SIZE / span };
      parts.sort((a, b) => b.length - a.length); let best = 1e9, from, to;
      for (const a of parts[0]) for (const p of parts.slice(1)) for (const b of p) { const d = abs(a[0] - b[0]) + abs(a[1] - b[1]); if (d < best) { best = d; from = a; to = b; } }
      let [r, c] = from; while (r !== to[0] || c !== to[1]) { if (r !== to[0]) r += r < to[0] ? 1 : -1; else c += c < to[1] ? 1 : -1; on[r][c] = 1; }
    }
  };

  // Corners carry the weight. Sides are muscles that squeeze and stretch, and diagonals hold the shape.
  const GIVE = [2e-6, 2e-6, 8e-6].map(v => v / DT / DT), POWER = .32;
  const body = strokes => {
    let g, span = SPAN; do g = grid(strokes, span--); while (g.cells > ROOM && span > 5); // Big solid shapes get bigger squares
    const { on, W, H, cell } = g, ids = new Map(), X = [], Y = [], M = [], links = [], quads = [], seen = new Set();
    const corner = (c, r) => { const k = r * 99 + c; if (!ids.has(k)) { ids.set(k, X.length); X.push(c * cell); Y.push((H - r) * cell); M.push(0); } return ids.get(k); };
    const link = (a, b, kind) => { const k = min(a, b) * 999 + max(a, b); if (!seen.has(k)) { seen.add(k); links.push([a, b, kind]); } };
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (on[r][c]) {
      const a = corner(c, r), b = corner(c + 1, r), d = corner(c, r + 1), e = corner(c + 1, r + 1); quads.push(a, b, d, e);
      for (const i of [a, b, d, e]) M[i] += .25; link(a, b, 0); link(d, e, 0); link(a, d, 1); link(b, e, 1); link(a, e, 2); link(b, d, 2);
    }
    links.sort((p, q) => min(Y[p[0]], Y[p[1]]) - min(Y[q[0]], Y[q[1]]) || p[0] - q[0] || p[1] - q[1]);
    const height = Y.reduce((s, y, i) => s + y * M[i], 0) / g.cells, f = a => Float64Array.from(a), at = i => Int32Array.from(links, l => l[i]);
    return { ...g, ids, N: X.length, K: links.length, x: f(X), y: f(Y), m: f(M), w: f(M.map(m => 1 / m)), A: at(0), B: at(1), kind: Uint8Array.from(links, l => l[2]), quads: Int32Array.from(quads),
      len: f(links.map(([a, b]) => sqrt((X[a] - X[b]) * (X[a] - X[b]) + (Y[a] - Y[b]) * (Y[a] - Y[b])))), pull: f(links.map(([a, b, k]) => 1 / (1 / M[a] + 1 / M[b] + GIVE[k]))),
      wide: W * cell, high: H * cell, height, power: POWER * min(1, sqrt(32 / g.cells)) };
  };

  // Where a point of the drawing sits: four corners and how much of each
  const pin = (b, [px, py]) => {
    const u = (px - b.x0) * b.k + .5, v = (py - b.y0) * b.k + .5; let c = clamp(floor(u), 0, b.W - 1), r = clamp(floor(v), 0, b.H - 1);
    if (!b.on[r][c]) { let best = 1e9, C = c, R = r; for (let i = 0; i < b.H; i++) for (let j = 0; j < b.W; j++) if (b.on[i][j]) { const d = abs(j + .5 - u) + abs(i + .5 - v); if (d < best) { best = d; C = j; R = i; } } c = C; r = R; }
    const f = clamp(u - c, -1, 2), g = clamp(v - r, -1, 2), id = (q, p) => b.ids.get(p * 99 + q);
    return [id(c, r), (1 - f) * (1 - g), id(c + 1, r), f * (1 - g), id(c, r + 1), (1 - f) * g, id(c + 1, r + 1), f * g];
  };

  // ---------- The brain ----------

  // 45 whole numbers for a small network. It looks at where a muscle sits and answers with how hard and when to squeeze.
  const HIDDEN = 5, GENES = HIDDEN * 4 + 4 * (HIDDEN + 1) + 1, UNIT = 512, TOP = 2047;
  const rhythm = (b, genes) => {
    const { K, A, B, kind, x, y } = b, p = Float64Array.from(genes, g => g / UNIT), amp = new Float64Array(K), when = new Float64Array(K), h = new Float64Array(HIDDEN);
    for (let e = 0; e < K; e++) {
      const k = kind[e]; if (k === 2) continue; const u = ((x[A[e]] + x[B[e]]) / 2 - b.wide / 2) / .9, v = ((y[A[e]] + y[B[e]]) / 2 - b.high / 2) / .9;
      for (let j = 0, q = 0; j < HIDDEN; j++, q += 4) h[j] = bend(1.6 * (p[q] * u + p[q + 1] * v + p[q + 2] + (k ? p[q + 3] : -p[q + 3])));
      const o = HIDDEN * 4 + k * 2 * (HIDDEN + 1); let a = p[o + HIDDEN], t = p[o + 2 * HIDDEN + 1]; for (let j = 0; j < HIDDEN; j++) { a += p[o + j] * h[j]; t += p[o + HIDDEN + 1 + j] * h[j]; }
      amp[e] = b.power * clamp(.45 + .6 * a, 0, 1); when[e] = .5 * t;
    }
    return { amp, when, beat: clamp(1.6 + .5 * p[GENES - 1], .7, 2.4) };
  };

  // ---------- The run ----------

  const flat = () => 0, fade = x => clamp((x - 1.5) / 2, 0, 1), step = x => { const n = floor(x / 1.7), f = x / 1.7 - n; return n + clamp((f - .78) / .22, 0, 1); };
  // One track for each day of the week, Sunday first, and flat ground for practice
  const COURSES = [
    { name: 'Slope Sunday', about: 'downhill all the way', land: x => -.11 * max(0, x - 1.5) },
    { name: 'Moon Monday', about: 'a fifth of the gravity', pull: 1.9 },
    { name: 'Trampoline Tuesday', about: 'the ground throws you back', soft: 45 },
    { name: 'Windy Wednesday', about: 'a headwind', wind: -.9 },
    { name: 'Thumpy Thursday', about: 'bumps', land: x => fade(x) * .07 * (1 + wave(x / 1.1)) },
    { name: 'Frozen Friday', about: 'ice', grip: .14 },
    { name: 'Stairs Saturday', about: 'all upstairs', land: x => .15 * step(max(0, x - 1.5)) },
    { name: 'The practice track', about: 'flat ground' }
  ].map(c => ({ land: flat, grip: .9, pull: 9.8, ...c })), FLAT = COURSES[7];

  // Moves a creature a sixtieth of a second at a time
  const runner = (b, genes, course = FLAT, { up = 0, awake = 1 } = {}) => {
    const { N, K, A, B, kind, len, pull, w, m, quads, cell, cells } = b, Q = quads.length, r = rhythm(b, genes), x = b.x.slice(), y = b.y.slice(), L = len.slice(), { land, grip } = course, level = land === flat;
    const fall = course.pull * DT * DT, wind = (course.wind || 0) * DT * DT, soft = (course.soft || 0) * DT * DT, thick = course.thick || .2, least = .8 * cell * cell, sides = []; for (let e = 0; e < K; e++) if (kind[e] !== 2) sides.push(e);
    // The middle of the body starts over the start line, with the lowest corner on the ground
    let mid = 0; for (let i = 0; i < N; i++) mid += x[i] * m[i] / cells; for (let i = 0; i < N; i++) x[i] -= mid; const px = x.slice();
    let lift = -1e9; for (let i = 0; i < N; i++) lift = max(lift, land(x[i]) - y[i]); for (let i = 0; i < N; i++) y[i] += lift + up; const py = y.slice(); let tick = 0;
    const middle = () => { let s = 0; for (let i = 0; i < N; i++) s += x[i] * m[i]; return s / cells; }, start = middle();
    const step = () => {
      const t = tick / RATE, ease = min(1, 2 * t) * awake;
      for (const e of sides) L[e] = len[e] * (1 + ease * r.amp[e] * wave(r.beat * t + r.when[e]));
      for (let s = 0; s < SUB; s++) {
        for (let i = 0; i < N; i++) { const vx = x[i] - px[i], vy = y[i] - py[i]; px[i] = x[i]; py[i] = y[i]; x[i] += vx * (.9995 - thick * abs(vx)) + wind; y[i] += vy * .9995 - fall; }
        for (let e = 0; e < K; e++) {
          const i = A[e], j = B[e]; let dx = x[j] - x[i], dy = y[j] - y[i]; const d = sqrt(dx * dx + dy * dy) + 1e-9, c = (d - L[e]) * pull[e] / d, wi = w[i], wj = w[j]; dx *= c; dy *= c;
          x[i] += dx * wi; y[i] += dy * wi; x[j] -= dx * wj; y[j] -= dy * wj;
        }
        // A square that is about to flip inside out gets pushed open
        for (let q = 0; q < Q; q += 4) {
          const a = quads[q], c = quads[q + 1], d = quads[q + 2], e = quads[q + 3], ex = x[e] - x[a], ey = y[e] - y[a], bx = x[c] - x[d], by = y[c] - y[d], area = ex * by - bx * ey;
          if (area < least) { const k = .5 * (least - area) / ((w[a] + w[e]) * (by * by + bx * bx) + (w[c] + w[d]) * (ey * ey + ex * ex) + 1e-9); x[a] -= k * w[a] * by; y[a] += k * w[a] * bx; x[e] += k * w[e] * by; y[e] -= k * w[e] * bx; x[c] -= k * w[c] * ey; y[c] += k * w[c] * ex; x[d] += k * w[d] * ey; y[d] -= k * w[d] * ex; }
        }
        for (let i = 0; i < N; i++) {
          const g = level ? 0 : land(x[i]); if (y[i] >= g) continue;
          const slip = x[i] - px[i], push = (g - y[i]) * (soft ? min(.8, soft * cells * w[i]) : 1), hold = grip * push; y[i] += push; x[i] -= slip > hold ? hold : slip < -hold ? -hold : slip; if (!soft) py[i] = min(py[i], g);
        }
      }
      tick++;
    };
    const rise = () => { let s = 0; for (let i = 0; i < N; i++) s += (level ? y[i] : y[i] - land(x[i])) * m[i]; return s / cells / b.height; };
    return { x, y, L, step, middle, rise, far: () => middle() - start, beat: r.beat, sleep: () => { awake = 0; }, get tick() { return tick; }, get time() { return tick / RATE; } };
  };

  // How far it gets in ten seconds
  const race = (b, genes, course) => { const r = runner(b, genes, course); for (let t = 0; t < SECONDS * RATE; t++) r.step(); return r.far(); };

  // ---------- The learning ----------

  // Evolution: fifteen children a round, each a changed copy of one of the best so far. The best six stay.
  const KIDS = 15, KEEP = 6, HOPELESS = -9;
  const learner = (b, course, seed, elders = []) => {
    const roll = dice(seed), bell = () => { let s = -6; for (let i = 0; i < 12; i++) s += roll(); return s; }, fix = v => clamp(round(v), -TOP, TOP), fresh = () => Int16Array.from({ length: GENES }, () => fix(bell() * UNIT));
    const child = () => {
      if (best.length < KEEP && !elders.length || roll() < .06) return fresh();
      const u = roll(), a = best[floor(u * sqrt(u) * best.length)].genes, o = best[floor(roll() * best.length)].genes, few = roll() < .5;
      // After eight rounds without progress it tries finer changes
      const n = rounds.length, stuck = n > 12 && rounds[n - 1].best === rounds[n - 9].best, size = (stuck ? [.02, .05, .12, .8] : [.12, .25, .45, .8])[floor(roll() * 4)] * UNIT;
      return Int16Array.from(a, (v, i) => fix((roll() < .15 ? o[i] : v) + (few && roll() < .7 ? 0 : size * bell())));
    };
    // Distance is the grade, with points off for lying down
    const grade = (far, up) => far !== far || far > 200 ? HOPELESS : far > 0 ? far * (.5 + .5 * min(1, up)) : far;
    const best = [], rounds = []; let now = elders.map(e => e), done = 0, run = null, kid = 0, up = 0, tries = 0, spent = 0;
    const next = () => { if (kid === 0 && !now.length) now = Array.from({ length: KIDS }, child); run = runner(b, now[kid], course); up = 0; };
    const finish = (far, score) => {
      tries++; now[kid] = { genes: now[kid], far, score }; run = null;
      if (++kid < now.length) return;
      for (const k of now) best.push(k); best.sort((p, q) => q.score - p.score); if (best.length > KEEP) best.length = KEEP;
      rounds.push({ kids: now, best: best[0], tries, spent }); now = []; kid = 0; done++;
    };
    // Runs tries until the clock says stop, and picks up there next time
    const work = (until, clock, goal) => {
      while (done < goal) {
        if (!run) next();
        for (let i = 0; i < 30; i++) {
          run.step(); spent++; up += run.rise(); const t = run.tick, top = best.length ? best[0].score : 0;
          // It gives up on hopeless tries, which leaves more time for good ones
          if (t === 150 && run.far() < top * .08 || t === 270 && run.far() < top * .22) { finish(run.far(), run.far() - 5); break; }
          if (t === SECONDS * RATE) { finish(run.far(), grade(run.far(), up / t)); break; }
        }
        if (clock() >= until) return false;
      }
      return true;
    };
    return { work, rounds, best, get done() { return done; }, get tries() { return tries; }, get spent() { return spent; } };
  };

  return { SIZE, RATE, SECONDS, GENES, KIDS, KEEP, TOP, COURSES, FLAT, clamp, wave, dice, body, pin, rhythm, runner, race, learner };
})();
if (typeof module !== 'undefined') module.exports = Walk;
// The page also starts this file as a worker, which trains on a second processor core and reports each round
else if (typeof document === 'undefined') {
  let pupil = null;
  onmessage = ({ data }) => { if (data.strokes) pupil = Walk.learner(Walk.body(data.strokes), Walk.COURSES[data.course], data.seed, data.elders); while (pupil.done < data.goal) { pupil.work(Infinity, () => 0, pupil.done + 1); postMessage(pupil.rounds[pupil.done - 1]); } };
}
