// Run with: node tests/plan.test.js
const assert = require('assert');
const { EXERCISES, GOALS, buildPlan, suits } = require('../plan.js');
const byId = Object.fromEntries(EXERCISES.map(x => [x.id, x]));
const subsets = l => l.reduce((acc, v) => acc.concat(acc.map(s => [...s, v])), [[]]);
let n = 0, over = 0, few = 0;
for (const goal of Object.keys(GOALS)) for (const level of [0, 1, 2]) for (const minutes of [30, 45, 60])
for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5]])
for (const equipment of subsets(['dumbbells', 'bench', 'treadmill', 'gym']))
for (const protect of subsets(['knees', 'shoulders', 'back', 'wrists'])) {
  const a = { goal, level, minutes, days, equipment, protect };
  const plan = buildPlan(a);
  assert.equal(plan.length, days.length);
  for (const day of plan) {
    n++;
    const ex = day.items.filter(i => byId[i.id]);
    assert(ex.length >= 3, 'too few: ' + JSON.stringify(a));
    assert.equal(new Set(ex.map(i => i.id)).size, ex.length, 'repeat in one day');
    ex.forEach(i => assert(suits(byId[i.id], a), i.id + ' does not suit ' + JSON.stringify(a)));
    if (day.minutes > minutes) over++;
    assert(day.minutes <= minutes + 3, day.minutes + ' min: ' + JSON.stringify(a));
  }
}
const plan = buildPlan({ goal: 'general', level: 2, minutes: 60, days: [5, 1, 3], equipment: ['dumbbells', 'bench', 'treadmill'], protect: [] });
assert.deepEqual(plan.map(d => d.items.map(i => i.name)), [
  ['Warm-up', 'Goblet squat', 'Dumbbell bench press', 'One-arm row', 'Romanian deadlift', 'Plank', 'Brisk walk'],
  ['Warm-up', 'Bulgarian split squat', 'Seated shoulder press', 'Dumbbell pullover', 'Hip thrust on bench', 'Biceps curl', 'Brisk walk'],
  ['Warm-up', 'Reverse lunge', 'Push-up', 'Two-arm bent-over row', 'Romanian deadlift', 'Lateral raise', 'Brisk walk'],
]);
const { pic } = require('../pics.js');
for (const x of [...EXERCISES, { id: 'warm-up' }, { id: 'cardio' }]) assert(pic(x).startsWith('<svg') && !/NaN|undefined/.test(pic(x)), 'no picture: ' + x.id);
assert.equal(pic({ id: 'constructor' }), '');

// Calories
const { calories } = require('../plan.js');
const squat = { id: 'goblet-squat', kind: 'reps', sets: 3, rest: 75 };
assert.equal(calories({ ...squat, done: 0 }, 80), 0);
assert.equal(calories({ ...squat, done: 3 }, 80), 40); // 5 METs x 80 kg x 0.1 hour
assert.equal(calories({ ...squat, done: 99 }, 80), 40);
assert.equal(calories({ id: 'cardio', kind: 'time', sets: 1, done: 1, seconds: 600 }, 60), 43);
assert.equal(calories({ ...squat, done: 'x' }, 'y'), 0);

// Graph
const G = require('../graph.js');
const log = [{ on: '2026-01-05', value: 100 }, { on: '2026-01-11', value: 50 }, { on: '2026-01-19', value: 80 }];
const wk = mode => G.weeks(log, mode, new Date(2026, 0, 21)).map(p => p.value);
assert.deepEqual(wk('sum'), [150, 0, 80]); // Monday to Sunday is one week
assert.deepEqual(wk('average'), [75, null, 80]);
assert.deepEqual(wk('max'), [100, null, 80]);
assert.deepEqual(G.scale([0, 0], {}).slice(0, 1), [0]);
assert.deepEqual(G.scale([40, 100], { max: 100 }), [0, 25, 50, 75, 100]);
const c = { mark: 'red', ink: 'red', soft: 'red', line: 'red', bg: 'red' };
for (const line of [true, false]) for (const v of [[0], [20], [20, null, 20], [2.5, 3], [900, 1200, 15000]]) {
  const points = v.map(value => ({ label: '<b>', value })), out = G.svg(points, { w: 300, h: 200, size: 13, line, sel: 0, c });
  assert(out && !/NaN|undefined|Infinity|<b>/.test(out), 'bad graph: ' + v);
}
console.log('OK:', n, 'workouts checked,', over, 'slightly over time');
