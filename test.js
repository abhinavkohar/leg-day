// test.js: checks the physics, the learning, the links and the crew. Run: node test.js
// With a number, it also trains that many random scribbles: node test.js 30

const Walk = require('./walk.js'), Doodle = require('./doodle.js'), { CREW, SUBJECTS, FEASTS, NAMES } = require('./crew.js');
const { COURSES, FLAT, GENES, SECONDS, RATE } = Walk; let bad = 0;
const check = (what, ok, note = '') => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAILS ') + what + (note ? ': ' + note : '')); };
const ring = (x, y, r, n = 24) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(6.2832 * i / n), y + r * Math.sin(6.2832 * i / n)]);
const DOG = [[[22, 42], [66, 40], [68, 60], [22, 62], [22, 42]], [[28, 62], [25, 88]], [[36, 62], [38, 88]], [[54, 61], [52, 88]], [[64, 60], [67, 88]], ring(80, 32, 13), [[22, 44], [8, 26]]];
const train = (strokes, course, rounds, seed = 1) => { const b = Walk.body(strokes), l = Walk.learner(b, course, seed); l.work(Infinity, () => 0, rounds); return { b, l, best: l.best[0] }; };

// The crew runs what its flags say, on this machine too
const off = CREW.map(c => { const d = Doodle.unpack(c.code, GENES); return Math.abs(Walk.race(Walk.body(d.strokes), d.genes, FLAT) - c.far); });
check('Every crew member runs as far as its flag says', off.every(d => d < .006), 'largest difference ' + Math.max(...off).toFixed(4) + ' m');
check('The crew is in order, from the easiest to the hardest to beat', CREW.every((c, i) => !i || c.far > CREW[i - 1].far));

// Drawings
const dog = Doodle.tidy(DOG), body = Walk.body(dog), eye = Doodle.eyes(body);
check('The eyes land on the head', eye[0] > 330 && eye[1] < 200, 'at ' + eye.join(', ') + ' of 500');
check('Loose parts get joined', (() => { const b = Walk.body([[[0, 0], [20, 0]], [[300, 100], [310, 180]]]), seen = new Set([0]); for (let k = 0; k < b.K; k++) for (let e = 0; e < b.K; e++) if (seen.has(b.A[e]) !== seen.has(b.B[e])) { seen.add(b.A[e]); seen.add(b.B[e]); } return seen.size === b.N; })());
check('Big shapes stay cheap to simulate', Walk.body(Doodle.tidy([ring(50, 50, 45)])).cells <= 60);
check('A dot, a scribble and 100 dashes all make a body', [[[[5, 5]]], [Array.from({ length: 500 }, (_, i) => [(i * 37) % 300, (i * 91) % 280])], Array.from({ length: 100 }, (_, i) => [[(i * 53) % 300, (i * 29) % 200], [(i * 53) % 300 + 8, (i * 29) % 200 + 5]])].every(s => Number.isFinite(train(Doodle.tidy(s), FLAT, 2).best.far)));

// Learning
const flat = train(dog, FLAT, 40), first = flat.l.rounds[0].best.far;
check('A dog learns to run', flat.best.far > 6 && flat.best.far > first, first.toFixed(1) + ' m after one generation, ' + flat.best.far.toFixed(1) + ' m after 40');
check('The score is the distance the finished brain runs', Walk.race(flat.b, flat.best.genes, FLAT) === flat.best.far);
check('The best never gets worse while it learns', flat.l.rounds.every((r, i, a) => !i || r.best.score >= a[i - 1].best.score));
const slow = Walk.learner(body, FLAT, 1); let ticks = 0; while (!slow.work(1, () => 1, 6)) ticks++;
check('Training in small slices gives the same creature', String(slow.best[0].genes) === String(flat.l.rounds[5].best.genes), ticks + ' slices');
COURSES.forEach((c, i) => { const t = train(dog, c, 20); check('It learns on ' + (i === 7 ? 'flat ground' : c.name), t.best.far > 2.5, t.best.far.toFixed(1) + ' m'); });

// Links
const code = Doodle.pack({ course: 5, genes: flat.best.genes, eye, strokes: dog, name: 'Señor Knees 🦵' }), back = Doodle.unpack(code, GENES);
check('A link brings back the same creature', String(back.genes) === String(flat.best.genes) && JSON.stringify(back.strokes) === JSON.stringify(dog) && back.name === 'Señor Knees 🦵' && back.course === 5, code.length + ' characters');
check('It runs the same race on the other side', Walk.race(Walk.body(back.strokes), back.genes, FLAT) === flat.best.far);
check('Broken links are refused', ['', 'x', code.slice(0, 60), code.replace('a5', 'a9'), code.replace('.', '!'), code.slice(1), 'a7' + 'A'.repeat(90) + '.AAA./x', code.split('/')[0] + 'B/x'].every(c => Doodle.unpack(c, GENES) === null));
check('Names lose invisible characters and extra length', Doodle.clean('a' + String.fromCharCode(8238) + 'b' + 'c'.repeat(40)).length === 24);
check('The lists hold no doubles', [SUBJECTS, NAMES].every(l => new Set(l).size === l.length) && Object.keys(FEASTS).every(d => d.length === 5), SUBJECTS.length + ' subjects, ' + NAMES.length + ' names');

const n = +process.argv[2] || 0;
if (n) {
  const all = []; for (let i = 0; i < n; i++) { const roll = Walk.dice(i + 1), p = () => [roll() * 100, roll() * 100], s = Array.from({ length: 2 + Math.floor(roll() * 5) }, () => Array.from({ length: 2 + Math.floor(roll() * 5) }, p)); all.push(train(Doodle.tidy(s), FLAT, 40, i).best.far); }
  all.sort((a, b) => a - b); const share = k => all[Math.floor((n - 1) * k)].toFixed(1); check(n + ' random scribbles all learn to move', all[0] > 1, 'worst ' + share(0) + ' m, middle ' + share(.5) + ' m, best ' + share(1) + ' m');
  console.log('      A first drawing beats ' + CREW.filter(c => c.far < all[Math.floor(n / 2)]).length + ' of the crew half the time.');
}
console.log(bad ? bad + ' failed' : 'All good'); process.exitCode = bad ? 1 : 0;
