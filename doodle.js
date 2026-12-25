// doodle.js: tidies a drawing, finds a place for the eyes and packs a creature into a link.

const Doodle = (() => {
  const { min, max, round, floor, hypot, acos } = Math, BOX = 500, MOST = 150;
  const span = s => { const x = s.map(p => p[0]), y = s.map(p => p[1]); return { x0: min(...x), x1: max(...x), y0: min(...y), y1: max(...y) }; };

  // Drops points that a straight line can do without
  const thin = (s, off) => {
    if (s.length < 3) return s;
    const [ax, ay] = s[0], [bx, by] = s[s.length - 1], L = hypot(bx - ax, by - ay); let far = 0, at = 0;
    for (let i = 1; i < s.length - 1; i++) { const [x, y] = s[i], t = L ? max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L / L)) : 0, d = hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d > far) { far = d; at = i; } }
    return far <= off ? [s[0], s[s.length - 1]] : [...thin(s.slice(0, at + 1), off).slice(0, -1), ...thin(s.slice(at), off)];
  };
  // Scales a drawing to whole numbers from 0 to 500 with as few points as it needs
  const tidy = strokes => {
    const b = span(strokes.flat()), k = BOX / max(b.x1 - b.x0, b.y1 - b.y0, 1), big = strokes.map(s => s.map(([x, y]) => [(x - b.x0) * k, (y - b.y0) * k]));
    let out, loose = 1; do { out = big.map(s => { const z = span(s); return thin(s, loose * max(1.5, min(4, .02 * max(z.x1 - z.x0, z.y1 - z.y0)))).map(p => [round(p[0]), round(p[1])]); }); loose *= 1.4; } while (out.reduce((n, s) => n + s.length, 0) > MOST && loose < 99);
    return out;
  };
  // Dense, smooth lines for drawing. Sharp corners stay sharp.
  const smooth = (s, gap = 9) => {
    if (s.length < 2) return s;
    const out = [], at = i => s[max(0, min(s.length - 1, i))], shut = s.length > 3 && hypot(s[0][0] - at(1e9)[0], s[0][1] - at(1e9)[1]) < 2;
    const sharp = s.map((p, i) => { const a = i ? s[i - 1] : shut ? s[s.length - 2] : null, b = i < s.length - 1 ? s[i + 1] : shut ? s[1] : null; if (!a || !b) return true; const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1]; return acos(max(-1, min(1, (ux * vx + uy * vy) / (hypot(ux, uy) * hypot(vx, vy) || 1)))) > .95; });
    for (let i = 0; i < s.length - 1; i++) {
      const p = s[i], q = s[i + 1], a = sharp[i] ? p : i ? s[i - 1] : s[s.length - 2], b = sharp[i + 1] ? q : i + 2 < s.length ? s[i + 2] : s[1], n = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / gap));
      for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, u = t * t, v = u * t; out.push([0, 1].map(d => .5 * (2 * p[d] + (q[d] - a[d]) * t + (2 * a[d] - 5 * p[d] + 4 * q[d] - b[d]) * u + (3 * p[d] - a[d] - 3 * q[d] + b[d]) * v))); }
    }
    return out;
  };
  // A line that ends where it began is a shape to color in
  const loop = s => { if (s.length < 4) return false; const z = span(s), size = hypot(z.x1 - z.x0, z.y1 - z.y0); return size > 40 && hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < .16 * size + 12; };

  // The head is wherever the drawing is highest, furthest right and thickest
  const eyes = b => {
    let top = -1e9, spot = [0, 0]; const S = max(b.W, b.H);
    for (let r = 0; r < b.H; r++) for (let c = 0; c < b.W; c++) if (b.on[r][c]) {
      let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (b.on[r + i] && b.on[r + i][c + j]) n++;
      const v = .75 * (2 * c + 1 - b.W) / S - .95 * (2 * r + 1 - b.H) / S + .16 * n; if (v > top) { top = v; spot = [c, r]; }
    }
    return [round(b.x0 + spot[0] / b.k), round(b.y0 + spot[1] / b.k)].map(v => max(0, min(BOX, v)));
  };

  // ---------- A creature as text ----------

  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', NAME = 24;
  const put = (v, n) => { let s = ''; while (n--) s += ABC[floor(v / 64 ** n) % 64]; return s; }, get = s => { let v = 0; for (const c of s) { const i = ABC.indexOf(c); if (i < 0) throw 0; v = v * 64 + i; } return v; };
  const spot = ([x, y]) => put(x * 512 + y, 3), unspot = s => { const v = get(s); return [floor(v / 512), v % 512]; };
  // Names keep letters and signs, and lose the invisible characters that can scramble a page
  const HIDDEN = [[0, 31], [127, 159], [8203, 8207], [8232, 8238], [8288, 8303], [65279, 65279]], clean = name => [...String(name)].filter(c => !HIDDEN.some(([a, b]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b)).slice(0, NAME).join('').trim();
  // Course, brain, eyes and strokes, then the name
  const pack = c => 'a' + c.course + [...c.genes].map(g => put(g + 2048, 2)).join('') + '.' + spot(c.eye) + '.' + c.strokes.map(s => s.map(spot).join('')).join('.') + '/' + encodeURIComponent(c.name);
  const unpack = (text, genes) => {
    try {
      const [body, name = ''] = text.split('/'), [head, eye, ...rest] = body.split('.');
      if (head[0] !== 'a' || head.length !== 2 + genes * 2 || eye.length !== 3 || !rest.length || rest.length > 150 || !/^[0-7]$/.test(head[1])) return null;
      const strokes = rest.map(s => { if (!s.length || s.length % 3) throw 0; return s.match(/.{3}/g).map(unspot); }); if (strokes.flat().length > 400) return null;
      return { course: +head[1], genes: Int16Array.from(head.slice(2).match(/../g), g => max(-2047, min(2047, get(g) - 2048))), eye: unspot(eye), strokes, name: clean(decodeURIComponent(name)) || 'Nobody' };
    } catch { return null; }
  };
  // The same drawing always gets the same luck
  const seed = (strokes, n = 0) => { let h = 2166136261 ^ n; for (const s of strokes) for (const p of s) for (const v of p) h = Math.imul(h ^ v, 16777619); return h | 0; };

  return { BOX, NAME, tidy, smooth, loop, eyes, pack, unpack, clean, seed, span };
})();
if (typeof module !== 'undefined') module.exports = Doodle;
