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
console.log('OK:', n, 'workouts checked,', over, 'slightly over time');
