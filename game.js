// game.js: drawing, learning, racing and sharing.

(() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), { min, max, floor, hypot, random } = Math, { COURSES, SECONDS, RATE, clamp } = Walk, clock = () => performance.now();
  const PAGE = 'https://abhinavkohar.github.io/leg-day/', PRACTICE = 7, ROUNDS = 40, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, TOUCH = matchMedia('(pointer: coarse)').matches;
  const canvas = $('.stage'), pen = canvas.getContext('2d'), say = $('.say'), more = $('.more'), named = $('.name input'), m = d => d.toFixed(2) + ' m', count = n => n.toLocaleString('en-US');

  // ---------- What this browser remembers ----------

  const KEY = 'leg-day', save = (() => { try { return Object(JSON.parse(localStorage.getItem(KEY))); } catch { return {}; } })();
  save.mine = Array.isArray(save.mine) ? save.mine.filter(e => e && typeof e.code === 'string') : []; save.days = Object(save.days); save.best = +save.best || 0; save.beaten = +save.beaten || 0;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play on without saving */ } };
  const address = code => { try { history.replaceState(null, '', code ? '#' + code : location.pathname + location.search); } catch { /* a sandboxed preview */ } };

  // ---------- Today ----------

  const at = new Date(), day = at.getDay(), date = [at.getFullYear(), at.getMonth() + 1, at.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const subject = FEASTS[date.slice(5)] || SUBJECTS[floor(Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / 864e5) % SUBJECTS.length];

  // ---------- State ----------

  // idle and draw, then drop, learn, race and done. Someone who opens a link starts at visit.
  let mode = 'idle', track = PRACTICE, me = null, foe = null, learner = null, goal = 0, tick = 0, time = 0, cam = { x: 0, y: 0 }, view = null, actors = [], marks = [];
  const course = () => COURSES[track], hero = () => actors[actors.length - 1], best = () => track === PRACTICE ? save.best : track === day && save.days[date] || 0;
  const look = (W = view.W, H = view.H) => { view = Stage.view(W, H, cam, { foot: W < 600 ? 52 : 64 }); };
  const fit = () => { const r = canvas.getBoundingClientRect(), d = min(2, devicePixelRatio || 1), W = max(280, r.width), H = max(240, r.height); canvas.width = W * d; canvas.height = H * d; pen.setTransform(d, 0, 0, d, 0, 0); look(W, H); };

  const front = () => canvas.scrollIntoView({ block: 'nearest', behavior: CALM ? 'auto' : 'smooth' }); // brings the stage back into view

  // Someone's code, checked, dressed and timed
  const known = new Map(), load = code => {
    if (!known.has(code)) { let c = Doodle.unpack(code, Walk.GENES); try { if (c) { c.code = code; c.look = Stage.dress(c); c.far = Walk.race(c.look.b, c.genes, COURSES[c.course]); if (!Number.isFinite(c.far)) c = null; } } catch { c = null; } known.set(code, c); }
    return known.get(code);
  };

  // ---------- The parade, while nobody draws ----------

  let queue = [], turn = 0;
  const march = early => { // each one enters on the left and runs on today’s ground
    const c = queue[turn++ % queue.length], on = course(), off = view.left - 1.1, a = Stage.actor(c.look, Walk.runner(c.look.b, c.genes, on.land === Walk.FLAT.land ? on : { ...on, land: x => on.land(x + off) })); a.off = off; for (let i = 0; i < 900 && a.run.middle() < early; i++) a.run.step(); return a;
  };
  const idle = () => {
    cam = { x: view.W * .42 / view.Z - 1, y: 0 }; look(); marks = [];
    queue = [...save.mine.map(e => load(e.code)).filter(c => c && c.course === PRACTICE).slice(0, 6), ...CREW.map(c => load(c.code))]; for (let i = queue.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
    const n = view.W < 600 ? 3 : 5, wide = view.right - view.left; actors = Array.from({ length: n }, (_, i) => march(.4 + wide * i / n)); set('idle');
  };

  // ---------- Drawing ----------

  const sketch = { strokes: [], eye: null, actor: null }; let line = null, held = null, moving = false, gaze = null;
  const drawing = () => mode === 'idle' || mode === 'draw', wipe = () => { sketch.strokes = []; sketch.eye = sketch.actor = line = held = null; moving = false; };
  const enough = () => sketch.strokes.reduce((n, s) => n + s.reduce((k, p, i) => i ? k + hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : k, 0), 0) > 40;

  // The body, held where it was drawn
  const pose = () => {
    const { look: { b }, box } = sketch.actor, x = new Float64Array(b.N), y = new Float64Array(b.N);
    for (let i = 0; i < b.N; i++) { x[i] = view.x(box.x0 + (b.x0 + (b.x[i] / b.cell - .5) / b.k) / box.k); y[i] = view.y(box.y0 + (b.y0 + (b.H - b.y[i] / b.cell - .5) / b.k) / box.k); }
    return { x, y };
  };
  // Every line you add becomes part of the creature, eyes and all
  const rebuild = () => {
    const raw = sketch.strokes, had = sketch.actor; sketch.actor = null; if (!raw.length) return;
    const b = Doodle.span(raw.flat()), box = { x0: b.x0, y0: b.y0, k: Doodle.BOX / max(b.x1 - b.x0, b.y1 - b.y0, 1) }, strokes = Doodle.tidy(raw), body = Walk.body(strokes), e = sketch.eye;
    const eye = e ? [(e[0] - box.x0) * box.k, (e[1] - box.y0) * box.k].map(v => clamp(Math.round(v), 0, 511)) : Doodle.eyes(body), a = Stage.actor(Stage.dress({ strokes, eye }, body), null);
    sketch.actor = Object.assign(a, { box, strokes, eye, size: clamp(Doodle.BOX / box.k / Walk.SIZE / view.Z, .55, 1.6) }); a.run = pose(); if (had) had.eyes.forEach((q, i) => { a.eyes[i].x = q.x; a.eyes[i].y = q.y; });
  };
  const spot = e => { const r = canvas.getBoundingClientRect(); return [clamp(e.clientX - r.left, 5, view.W - 5), clamp(e.clientY - r.top, 5, view.G - 5)]; };

  canvas.addEventListener('pointerdown', e => {
    if (!drawing() || line || held || e.button > 0) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger already left */ }
    const p = gaze = spot(e); if (moving) { held = e.pointerId; sketch.eye = p; rebuild(); return; }
    line = { id: e.pointerId, s: [p] }; if (mode === 'idle') set('draw');
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing()) return; gaze = spot(e);
    if (held === e.pointerId) { sketch.eye = gaze; rebuild(); }
    if (line && line.id === e.pointerId) for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const p = spot(q), l = line.s[line.s.length - 1]; if (hypot(p[0] - l[0], p[1] - l[1]) > 2) line.s.push(p); }
  });
  const lift = e => { if (held === e.pointerId) { held = null; moving = false; tools(); told(''); } if (line && line.id === e.pointerId) { if (sketch.strokes.length < 120) sketch.strokes.push(line.s); line = null; rebuild(); tools(); } };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { if (!line) gaze = null; });

  // A drawing from the crew, laid out in the middle of the page
  const borrow = c => {
    if (!drawing()) begin(track, foe); const b = Doodle.span(c.strokes.flat()), k = min(view.W * .5, view.G * .62) / Doodle.BOX, put = p => [view.W / 2 + (p[0] - (b.x0 + b.x1) / 2) * k, view.G * .5 + (p[1] - (b.y0 + b.y1) / 2) * k];
    wipe(); sketch.strokes = c.strokes.map(s => s.map(put)); sketch.eye = put(c.eye); rebuild(); set('draw'); front(); $('.teach').focus({ preventScroll: true });
  };

  // ---------- Learning ----------

  // Trains in a worker where the browser allows one, and between frames where it doesn't. Both come out the same.
  const coach = (c, seed, elders = []) => {
    const here = () => Walk.learner(c.look.b, course(), seed, elders); let hand = null; const far = { rounds: [], best: [], done: 0, tries: 0, spent: 0 };
    try {
      hand = new Worker('walk.js'); hand.onmessage = ({ data }) => { far.rounds.push(data); far.best = [data.best]; far.tries = data.tries; far.spent = data.spent; far.done++; };
      hand.onerror = e => { e.preventDefault(); if (learner === far) learner = here(); hand.terminate(); }; far.ask = goal => { hand.postMessage(far.asked ? { goal } : { goal, seed, elders, strokes: c.strokes, course: track }); far.asked = true; }; far.stop = () => hand.terminate(); return far;
    } catch { return here(); }
  };
  const practice = n => { goal = n; if (learner.ask) learner.ask(n); }, dismiss = () => { if (learner && learner.stop) learner.stop(); learner = null; };

  let fall = null, cuts = [], scene = -1, hurry = false;
  const newborn = (c, extra) => ({ name: c.name, course: track, strokes: c.strokes, eye: c.eye, look: c.look, genes: new Int16Array(Walk.GENES), far: null, before: null, id: Date.now(), past: { tries: 0, spent: 0 }, ...extra });
  const teach = () => {
    const a = sketch.actor; if (!a || !enough()) return; named.value = Doodle.clean(named.value) || surprise(); me = newborn({ ...a, name: named.value });
    dismiss(); learner = coach(me, Doodle.seed(me.strokes, track)); practice(ROUNDS); const from = pose(), run = Walk.runner(me.look.b, me.genes, course(), { up: .55, awake: 0 });
    fall = { from, run, size: a.size, cam: { ...cam } }; a.run = { x: from.x.slice(), y: from.y.slice() }; actors = [a]; marks = []; tick = 0; front(); set('drop'); Clip.start(picture());
  };
  // The show skips most generations and lingers on the first ones
  const plan = first => { cuts = (first ? [[2, 1.2], [6, 1.1], [14, 1.1], [26, 1.1], [40, 1.6]] : [[1, 2.6], [2, 1.4], [4, 1.3], [7, 1.2], [12, 1.1], [20, 1.1], [30, 1.1], [40, 1.7]]).map(([g, s]) => [first + g, s]); scene = -1; hurry = false; set('learn'); };
  const cut = () => {
    const [g] = cuts[++scene], { kids, best: top } = learner.rounds[g - 1], lead = kids.reduce((a, k, i) => k.score > kids[a].score ? i : a, 0);
    actors = kids.map((k, i) => { const a = Stage.actor(me.look, Walk.runner(me.look.b, k.genes, course()), i === lead ? 'me' : 'ghost'); for (let t = g === 1 ? 0 : min(190, 30 + 4 * g); t > 0; t--) a.run.step(); return a; }); // later ones are already under way
    actors.push(actors.splice(lead, 1)[0]);
    aim(); tick = 0; me.gen = g; me.top = top.far; me.shown = learner.rounds[g - 1];
    say.textContent = g === 1 ? 'Fifteen copies try random moves. The six that get furthest stay.' : g < 12 ? 'Fifteen new ones copy those six, with small changes.' : g < 30 ? 'And again, with the best six so far. That’s evolution.' : 'Nobody showed it how to walk. It gets graded on distance.';
  };
  const aim = () => { cam.x = hero().run.middle(); cam.y = course().land(cam.x); };

  // ---------- Racing ----------

  const plant = () => { // flags along the track, nearest first
    marks = track === PRACTICE ? CREW.map(c => ({ at: c.far, text: c.name + ' ' + c.far.toFixed(1) })) : []; if (best() > 1) marks.push({ at: best(), text: 'Your best ' + best().toFixed(1), mine: true });
    if (foe) marks.push({ at: foe.far, text: brief(foe.name) + ' ' + foe.far.toFixed(1) }); marks.sort((a, b) => a.at - b.at);
  };
  const race = () => {
    const next = CREW[CREW.findIndex((c, i) => i >= save.beaten)], rival = me.rival = foe || (track === PRACTICE && next ? load(next.code) : null); me.before = me.far; me.genes = learner.best[0].genes; me.tries = me.past.tries + learner.tries; me.spent = me.past.spent + learner.spent;
    plant(); actors = [Stage.actor(me.look, Walk.runner(me.look.b, me.genes, course()))]; if (rival) actors.unshift(Stage.actor(rival.look, Walk.runner(rival.look.b, rival.genes, course()), 'rival')); aim(); tick = 0; set('race');
  };
  const finish = () => {
    const far = me.far = hero().run.far(), was = best(), beaten = track === PRACTICE ? CREW.filter(c => far > c.far).length : 0; for (const a of actors) a.run.sleep(); marks = marks.filter(f => !f.mine); marks.push({ at: hero().run.middle(), text: brief(me.name) + ' ' + m(far), mine: true, hit: .01 });
    me.passed = CREW.slice(save.beaten, beaten); me.record = far > was; if (track === PRACTICE) { save.best = max(was, far); save.beaten = max(save.beaten, beaten); } else if (track === day && me.record) save.days = { [date]: far };
    const entry = { id: me.id, code: Doodle.pack(me), far, tries: me.tries, spent: me.spent }; save.mine = [entry, ...save.mine.filter(e => e.id !== me.id && e.code !== entry.code)].slice(0, 24); keep(); address(entry.code); tick = 0; set('done'); lists();
  };

  // ---------- Words ----------

  const the = c => c.name + ' the ' + c.what, join = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], where = t => t === PRACTICE ? '' : ' on ' + COURSES[t].name;
  const effort = (tries, spent) => count(tries) + ' tries' + (spent ? ', ' + count(Math.round(spent / RATE / 60)) + ' min of practice' : ''); // simulated time, not yours
  const brief = n => [...n].length > 14 ? [...n].slice(0, 13).join('').trim() + '…' : n, surprise = () => NAMES[floor(random() * NAMES.length)];
  const verdict = () => {
    const { far, before, passed } = me, out = [];
    if (before !== null) out.push(far > before + .005 ? 'More practice added ' + m(far - before) + '.' : 'No gain this time. Evolution gets stuck, and another round can shake it loose.');
    if (foe) out.push(far > foe.far ? 'That beats ' + foe.name + ' by ' + m(far - foe.far) + '.' : foe.name + ' is still ' + m(foe.far - far) + ' ahead.');
    else if (track === PRACTICE) {
      if (far <= 0) out.push('That’s the wrong way. Keep training, or give it some legs.'); else if (passed.length) out.push('It passed ' + (passed.length > 3 ? passed.length + ' rivals, up to ' + the(passed[passed.length - 1]) : join(passed.map(the))) + '.');
      const next = CREW.find(c => c.far >= far); out.push(next ? the(next) + ' got ' + m(next.far - max(0, far)) + ' further.' : 'You have beaten the whole crew.');
    } else if (track === day) out.push(me.record ? 'That’s your best on ' + course().name + ' so far.' : 'Your best today is ' + m(best()) + '.');
    return out.join(' ');
  };

  // ---------- What shows when ----------

  const show = (s, on) => { for (const e of $$(s)) e.hidden = !on; };
  const tools = () => { $('.teach').disabled = !enough(); show('.undo, .clear, .flip, .eyes', sketch.strokes.length > 0); $('.eyes').setAttribute('aria-pressed', String(moving)); };
  const LABELS = { idle: 'An empty track. Draw on it with a mouse or a finger, or borrow a drawing from the crew below.', draw: 'Your drawing', drop: 'Your drawing drops onto the track', learn: 'Fifteen copies of your drawing learn to move', race: 'The race', done: 'Your creature rests beside its flag', visit: 'A creature runs along the track' };
  const set = next => {
    mode = document.body.dataset.mode = next; show('.drawing', drawing()); show('.after', next === 'done'); show('.visit', next === 'visit'); show('.skip', next === 'learn'); show('.film', false); more.textContent = ''; canvas.setAttribute('aria-label', LABELS[next]);
    if (drawing()) { tools(); say.textContent = foe ? 'Beat ' + foe.name + ': ' + m(foe.far) + where(foe.course) + '.' : track === PRACTICE ? 'Draw a dog, a chair or your initials. Anything works.' : 'Draw ' + subject + ' and get it moving. The twist today: ' + course().about + '.'; }
    if (next === 'drop') say.textContent = 'It has muscles and no idea how to use them.';
    if (next === 'race') say.textContent = 'Ten seconds. Go.';
    if (next === 'done') { say.textContent = me.name + ' ran ' + m(me.far) + '.'; more.textContent = verdict(); $('.share').textContent = foe ? 'Send it back' : 'Challenge a friend'; $('.share').focus({ preventScroll: true }); }
    if (next === 'visit') { say.textContent = foe.name + ' ran ' + m(foe.far) + ' in ten seconds' + where(foe.course) + '.'; more.textContent = 'Somebody drew it, and an AI taught it to walk. Can you draw something faster?'; }
  };

  // ---------- Each frame ----------

  // The camera eases after the leader, and up when it jumps
  const follow = () => { const r = hero().run, x = r.middle(), g = course().land(x); let low = 1e9; for (let i = 0; i < r.y.length; i++) low = min(low, r.y[i]); cam.x += (x - cam.x) * .14; cam.y += (g + max(0, low - g - 1) - cam.y) * .1; };
  const step = () => { // one sixtieth of a second
    tick++; time += 1 / 60; const s = tick / RATE;
    if (drawing()) {
      if (mode === 'draw') actors = actors.filter(a => { for (let i = 0; i < 4; i++) a.run.step(); a.fade -= .02; return a.fade > 0; }); // they clear the track for you
      else if (!CALM) actors = actors.map(a => { a.run.step(); return a.run.middle() + a.off < view.right + 1.4 && a.run.tick < 2400 ? a : march(0); });
      if (sketch.actor) Stage.roll(sketch.actor, gaze && [view.x(gaze[0]), view.y(gaze[1])]);
    } else if (mode === 'drop') {
      const { from, run, size, cam: was } = fall, k = min(1, s / .5), e = k * k * (3 - 2 * k), a = hero(); cam.x = was.x * (1 - e);
      if (k < 1) { for (let i = 0; i < run.x.length; i++) { a.run.x[i] = from.x[i] + (run.x[i] - from.x[i]) * e; a.run.y[i] = from.y[i] + (run.y[i] - from.y[i]) * e; } a.size = size + (1 - size) * e; } else { a.run = run; a.size = 1; run.step(); }
      if (s > 2) plan(0);
    } else {
      const quick = mode === 'learn' && me.gen > 1 && scene < cuts.length - 1 ? 2 : 1; for (const a of actors) for (let i = 0; i < quick; i++) a.run.step(); follow(); for (const f of marks) if (f.hit) f.hit += .05; else if (!f.mine && hero().run.far() > f.at) f.hit = .01;
      if (mode === 'learn') {
        const next = cuts[scene + 1]; if (hurry && learner.done >= goal) race(); else if (scene < 0 || s > cuts[scene][1]) { if (next && learner.done >= next[0]) cut(); else if (!next && learner.done >= goal) race(); }
      } else if (mode === 'race' && hero().run.tick === SECONDS * RATE) finish();
      else if (mode === 'done' && tick === 150) wrap();
      else if (mode === 'visit') { const t = hero().run.tick; if (t === SECONDS * RATE) { hero().run.sleep(); marks.push({ at: hero().run.middle(), text: brief(foe.name) + ' ' + m(foe.far), mine: true, hit: .01 }); } if (t > (SECONDS + 3) * RATE) visit(); }
    }
    for (const a of actors) if (a.tone !== 'ghost' && a !== sketch.actor || mode === 'drop') Stage.roll(a);
  };

  const picture = () => {
    let hud = null; const run = !drawing() && hero().run;
    if (mode === 'drop') hud = { title: 'I drew this' };
    if (mode === 'learn' && me.gen) { const curve = learner.rounds.slice(0, me.gen).map(r => r.best.far); curve.span = max(ROUNDS, curve.length); hud = { title: 'Generation ' + me.gen, small: effort(me.past.tries + me.shown.tries, me.past.spent + me.shown.spent), right: 'Best ' + max(0, me.top).toFixed(1) + ' m', curve }; }
    if (mode === 'race') hud = { title: m(max(0, run.far())), small: max(0, SECONDS - run.time).toFixed(1) + ' s left', right: brief(me.name) + (me.rival ? ' vs. ' + brief(me.rival.name) : '') };
    if (mode === 'done') hud = { title: me.name + ': ' + m(me.far), small: effort(me.tries, me.spent) };
    if (mode === 'visit') hud = { title: m(run.tick < SECONDS * RATE ? max(0, run.far()) : foe.far), small: foe.name };
    return { cam, course: course(), day: track, time, actors, marks, hud };
  };
  const render = () => {
    look(); const now = picture(); Stage.draw(pen, view, now); Clip.frame(now); if (!drawing()) return;
    if (sketch.actor) { sketch.actor.run = pose(); Stage.paint(pen, view, sketch.actor); }
    if (line) { pen.beginPath(); pen.moveTo(line.s[0][0], line.s[0][1]); for (const p of line.s) pen.lineTo(p[0], p[1] + .01); pen.lineCap = pen.lineJoin = 'round'; pen.lineWidth = Stage.LINE * view.Z; pen.strokeStyle = Stage.BLUE; pen.stroke(); }
    if (!sketch.actor && !line) Stage.text(pen, 'Draw here', view.W / 2, max(40, view.G - 2.55 * view.Z), clamp(view.W * .034, 22, 36), { align: 'center', halo: 10 });
  };
  let last = 0, owed = 0, lag = 16;
  const loop = t => {
    const dt = min(100, t - last || 16); last = t; lag += (dt - lag) * .05; owed += dt; let n = 0; while (owed > 16 && n < 5) { step(); owed -= 1000 / 60; n++; } if (n === 5) owed = 0;
    if (learner && learner.work && learner.done < goal) learner.work(clock() + clamp(dt * .55, 4, 18), clock, goal);
    if (Clip.on && lag > 45) Clip.drop(); // filming would slow this device down too much
    render(); requestAnimationFrame(loop);
  };

  // ---------- Sharing ----------

  let film = null; const told = s => { more.textContent = s; };
  const share = async () => {
    const text = me.name + ' ran ' + m(me.far) + ' in ten seconds' + where(track) + '. ' + (foe ? 'Your turn.' : 'I drew it and an AI taught it to walk. Can you draw something faster?'), url = PAGE + '#' + Doodle.pack(me);
    if (navigator.share && TOUCH) { try { await navigator.share({ title: 'Leg day', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text + ' ' + url); told('Copied. Whoever opens the link sees ' + me.name + ' run.'); } catch { told('Copy the address of this page. Whoever opens it sees ' + me.name + ' run.'); }
  };
  const wrap = async () => { if (!Clip.on) return; const who = me, f = await Clip.stop('leg-day-' + ([...me.name.normalize('NFD').toLowerCase()].filter(c => c < '{').join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'creature')); if (f && who === me && mode === 'done') { film = f; show('.film', true); } };
  const give = async () => {
    if (TOUCH && navigator.canShare && navigator.canShare({ files: [film] })) { try { await navigator.share({ files: [film] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(film); a.download = film.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); told('Saved as ' + film.name + '.');
  };

  // ---------- Coming and going ----------

  const begin = (t, by = null) => { track = t; foe = by; me = null; dismiss(); Clip.drop(); wipe(); address(); press(); idle(); }, press = () => { for (const b of $$('.tracks button')) b.setAttribute('aria-pressed', String(+b.value === track)); };
  const visit = () => { plant(); marks = marks.filter(f => !f.mine && f.at !== foe.far); actors = [Stage.actor(foe.look, Walk.runner(foe.look.b, foe.genes, course()))]; aim(); if (mode !== 'visit') set('visit'); };
  const open = code => {
    const c = load(code), own = save.mine.find(e => e.code === code); if (!c) return false; Clip.drop(); wipe(); track = c.course; press(); address(code); front();
    dismiss(); if (!own) { me = null; foe = c; visit(); return true; }
    foe = null; me = newborn(c, { id: own.id, past: { tries: +own.tries || 0, spent: +own.spent || 0 } }); named.value = c.name; learner = { best: [{ genes: c.genes, far: c.far }], rounds: [], tries: 0, spent: 0, done: 0, rest: [Doodle.seed(c.strokes, +own.tries || 0), [c.genes]] }; goal = 0; race(); return true;
  };
  const arrive = () => { const code = location.hash.slice(1); if (!code) return false; if (open(code)) return true; begin(PRACTICE); told('That link lost a piece on the way here, so its creature can’t run. Draw your own.'); return true; };

  const item = (c, title, note, act, done) => { const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('b'), n = document.createElement('span'); b.type = 'button'; t.textContent = title; n.textContent = note; b.append(Stage.badge(c), t, n); if (done) b.className = 'done'; b.addEventListener('click', act); li.append(b); return li; };
  const lists = () => {
    $('.crew ul').replaceChildren(...CREW.map((c, i) => item(load(c.code), the(c), m(c.far) + (i < save.beaten ? ', beaten' : ''), () => borrow(load(c.code)), i < save.beaten)));
    const mine = save.mine.filter(e => load(e.code)); $('.mine').hidden = !mine.length; $('.mine ul').replaceChildren(...mine.map(e => { const c = load(e.code); return item(c, c.name, m(c.far) + where(c.course), () => open(e.code)); }));
  };

  // ---------- Buttons ----------

  const on = (s, f) => $(s).addEventListener('click', f);
  on('.teach', teach); on('.undo', () => { sketch.strokes.pop(); if (!sketch.strokes.length) sketch.eye = null; rebuild(); tools(); }); on('.clear', () => { wipe(); idle(); });
  on('.flip', () => { const b = Doodle.span(sketch.strokes.flat()), f = p => [b.x0 + b.x1 - p[0], p[1]]; sketch.strokes = sketch.strokes.map(s => s.map(f)); if (sketch.eye) sketch.eye = f(sketch.eye); rebuild(); });
  on('.eyes', () => { moving = !moving; tools(); told(moving ? 'Tap where the eyes should go.' : ''); }); on('.skip button', () => { hurry = true; }); on('.share', share); on('.film', give); on('.train', () => { if (learner.rest) learner = coach(me, ...learner.rest); const from = learner.done; practice(from + ROUNDS); front(); plan(from); Clip.start(picture()); });
  on('.new', () => begin(track, foe)); on('.answer', () => begin(foe.course, foe)); for (const b of $$('.tracks button')) b.addEventListener('click', () => begin(+b.value));

  // ---------- Go ----------

  $('.day').value = day; $('.day').textContent = 'Today: ' + COURSES[day].name; named.value = surprise(); fit(); lists(); if (!arrive()) idle();
  addEventListener('resize', () => { const was = view.W; fit(); if (sketch.strokes.length) { const d = (view.W - was) / 2; sketch.strokes = sketch.strokes.map(s => s.map(p => [p[0] + d, p[1]])); if (sketch.eye) sketch.eye[0] += d; rebuild(); } });
  addEventListener('hashchange', arrive); if (document.fonts) document.fonts.load('600 40px "Mona Sans"').catch(() => { /* the system font does too */ }); requestAnimationFrame(loop);
})();
