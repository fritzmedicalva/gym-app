// Turns a person's answers into a weekly workout plan.
// No screens or saving in here, only the rules, so it can be tested on its own.
(function (root) {
  // needs: d = dumbbells, b = bench, g = full gym
  // avoid: body areas this exercise can bother
  // level: 0 = new, 1 = under 1 year, 2 = 1 year or more (the lowest level it is offered to)
  // light: only offered when the person has no dumbbells or gym
  const X = (id, name, group, needs, avoid, level, how, more) =>
    Object.assign({ id, name, group, needs, avoid, level, how, weighted: /[dg]/.test(needs) }, more);
  const side = { perSide: true };
  const light = { light: true };

  const EXERCISES = [
    X('goblet-squat', 'Goblet squat', 'squat', 'd', ['knees'], 0, 'Hold one dumbbell upright at your chest. Sit down between your hips, chest tall, then stand.'),
    X('leg-press', 'Leg press', 'squat', 'g', ['knees'], 0, 'Feet shoulder-width on the plate. Lower until your knees are bent about 90 degrees, then push. Keep your hips on the seat.'),
    X('body-squat', 'Body weight squat', 'squat', '', ['knees'], 0, 'Feet shoulder-width apart. Sit back and down as if into a chair, then stand tall.', light),
    X('chair-squat', 'Slow chair squat', 'squat', '', ['knees'], 0, 'Take 3 seconds to lower until you touch a sturdy chair, then stand without rocking.', light),

    X('split-squat', 'Bulgarian split squat', 'lunge', 'db', ['knees'], 1, 'Back foot on the bench, a dumbbell in each hand. Lower straight down, then push through your front heel.', side),
    X('reverse-lunge-db', 'Reverse lunge', 'lunge', 'd', ['knees'], 0, 'A dumbbell in each hand. Step back, lower your back knee towards the floor, then return to standing.', side),
    X('reverse-lunge', 'Body weight reverse lunge', 'lunge', '', ['knees'], 0, 'Step back and lower your back knee towards the floor, then return. Hold a wall if you need balance.', { perSide: true, light: true }),
    X('side-lunge', 'Side lunge', 'lunge', '', ['knees'], 1, 'Step wide to one side and sit into that hip with the other leg straight. Push back to the middle.', { perSide: true, light: true }),

    X('bench-press', 'Dumbbell bench press', 'push', 'db', ['shoulders'], 0, 'Lie on the bench. Lower the dumbbells beside your chest, elbows slightly tucked, then press up.'),
    X('chest-machine', 'Chest press machine', 'push', 'g', ['shoulders'], 0, 'Handles level with mid-chest, back against the pad. Press forward, then return slowly.'),
    X('push-up', 'Push-up', 'push', '', ['shoulders', 'wrists'], 1, 'Hands just wider than your shoulders, body in one straight line. Lower your chest, then push. Drop to your knees if needed.'),
    X('incline-push-up', 'Raised push-up', 'push', '', ['shoulders', 'wrists'], 0, 'Hands on a sturdy, fixed surface such as a counter. Keep your body straight, lower your chest, then push.', light),
    X('floor-press', 'Dumbbell floor press', 'push', 'd', [], 0, 'Lie on the floor with knees bent, palms facing each other. Lower until your upper arms touch the floor, then press.'),

    X('shoulder-press', 'Seated shoulder press', 'press', 'db', ['shoulders', 'back'], 0, 'Sit tall with the dumbbells at ear height. Press up without arching your back, then lower slowly.'),
    X('standing-press', 'Standing shoulder press', 'press', 'd', ['shoulders', 'back'], 0, 'Squeeze your glutes and brace your belly. Press the dumbbells overhead, then lower slowly.'),
    X('pike-push-up', 'Pike push-up', 'press', '', ['shoulders', 'wrists'], 2, 'Hips high in an upside-down V. Lower the top of your head towards the floor, then push.', light),

    X('one-arm-row', 'One-arm row', 'pull', 'db', [], 0, 'One hand and knee on the bench. Pull the dumbbell towards your hip, then lower slowly.', side),
    X('two-arm-row', 'Two-arm bent-over row', 'pull', 'd', ['back'], 0, 'Lean forward from your hips with a flat back. Pull both dumbbells towards your hips.'),
    X('cable-row', 'Seated cable row', 'pull', 'g', [], 0, 'Sit tall and pull the handle to your belly. Squeeze your shoulder blades, then return slowly.'),
    X('chair-row', 'Supported one-arm row', 'pull', 'd', [], 0, 'Rest one hand on a sturdy chair. Pull the dumbbell towards your hip, then lower slowly.', side),
    X('prone-pull', 'Face-down arm pull', 'pull', '', ['back', 'shoulders'], 0, 'Lie face down, arms stretched ahead. Lift your chest slightly and pull your elbows to your ribs.', light),
    X('back-widow', 'Elbow back press', 'pull', '', [], 0, 'Lie on your back, elbows bent beside you. Press your elbows into the floor to lift your upper back slightly.', light),

    X('lat-pulldown', 'Lat pulldown', 'pulldown', 'g', ['shoulders'], 0, 'Pull the bar to your upper chest, elbows down. Return slowly until your arms are straight.'),
    X('pullover', 'Dumbbell pullover', 'pulldown', 'db', ['shoulders'], 0, 'Lie on the bench holding one dumbbell over your chest. Lower it behind your head with soft elbows, then bring it back.'),

    X('rdl', 'Romanian deadlift', 'hinge', 'd', ['back'], 0, 'Dumbbells at your thighs. Push your hips back with a flat back until you feel your hamstrings, then stand.'),
    X('leg-curl', 'Leg curl machine', 'hinge', 'g', ['knees'], 0, 'Line your knees up with the hinge. Curl your heels towards you, then return slowly.'),
    X('hip-hinge', 'Body weight hip hinge', 'hinge', '', ['back'], 0, 'Hands on hips, soft knees. Push your hips back with a flat back, then stand tall.', light),
    X('one-leg-hinge', 'One-leg hip hinge', 'hinge', '', ['back'], 1, 'Stand on one leg and tip forward from your hip with a flat back. Hold a wall for balance.', { perSide: true, light: true }),

    X('hip-thrust', 'Hip thrust on bench', 'glute', 'db', ['back'], 0, 'Upper back on the bench, a dumbbell across your hips. Lift until your body is flat like a table.'),
    X('glute-bridge-db', 'Dumbbell glute bridge', 'glute', 'd', [], 0, 'Lie on your back, knees bent, a dumbbell across your hips. Lift your hips and squeeze for 1 second.'),
    X('one-leg-bridge', 'One-leg glute bridge', 'glute', '', ['back'], 1, 'Lie on your back with one foot down and the other leg straight. Lift your hips without twisting.', side),
    X('glute-bridge', 'Glute bridge', 'glute', '', [], 0, 'Lie on your back with knees bent. Lift your hips and squeeze for 1 second.', light),

    X('lateral-raise', 'Lateral raise', 'shoulder', 'd', ['shoulders'], 0, 'Slight bend in your elbows. Raise the dumbbells out to shoulder height, then lower slowly.'),
    X('rear-raise', 'Rear shoulder raise', 'shoulder', 'd', ['shoulders', 'back'], 0, 'Lean forward with a flat back. Raise the dumbbells out to the sides, then lower slowly.'),

    X('curl', 'Biceps curl', 'biceps', 'd', ['wrists'], 0, 'Elbows still beside your ribs. Curl the dumbbells up, then take 2 seconds to lower.'),
    X('hammer-curl', 'Hammer curl', 'biceps', 'd', [], 0, 'Palms facing each other, elbows still. Curl up, then lower slowly.'),
    X('triceps-extension', 'Overhead triceps extension', 'triceps', 'd', ['shoulders'], 0, 'Hold one dumbbell overhead in both hands. Bend your elbows to lower it behind your head, then straighten.'),
    X('floor-triceps', 'Lying triceps extension', 'triceps', 'd', [], 0, 'Lie on your back, arms straight up. Bend only your elbows to lower the dumbbells beside your head, then straighten.'),
    X('close-push-up', 'Close push-up', 'triceps', '', ['shoulders', 'wrists'], 1, 'Hands under your shoulders, elbows close to your ribs. Drop to your knees if needed.', light),

    X('calf-raise-db', 'Dumbbell calf raise', 'calf', 'd', [], 0, 'Dumbbells at your sides. Rise onto your toes, pause for 1 second, then lower slowly.'),
    X('calf-raise', 'Calf raise', 'calf', '', [], 0, 'Hold a wall. Rise onto your toes, pause for 1 second, then lower slowly.', light),

    X('plank', 'Plank', 'core', '', ['shoulders', 'back'], 0, 'On your forearms and toes, body in one straight line. Keep breathing.', { hold: true }),
    X('dead-bug', 'Dead bug', 'core', '', [], 0, 'Lie on your back, arms and knees up. Lower the opposite arm and leg, keeping your lower back on the floor.', side),
    X('side-plank', 'Side plank', 'core', '', ['shoulders', 'back'], 1, 'On one forearm, body straight, hips high. Keep breathing.', { hold: true, perSide: true }),
    X('bird-dog', 'Bird dog', 'core', '', ['wrists', 'knees'], 0, 'On hands and knees, stretch out the opposite arm and leg. Pause, then switch.', side),
  ];

  const FULL_A = ['Full body A', ['squat', 'push', 'pull', 'hinge', 'core', 'shoulder', 'biceps']];
  const FULL_B = ['Full body B', ['lunge', 'press', 'pulldown', 'glute', 'biceps', 'core', 'triceps']];
  const FULL_C = ['Full body C', ['lunge', 'push', 'pull', 'hinge', 'shoulder', 'triceps', 'core']];
  const UPPER_A = ['Upper body A', ['push', 'pull', 'press', 'pulldown', 'biceps', 'triceps', 'core']];
  const UPPER_B = ['Upper body B', ['pull', 'push', 'pulldown', 'shoulder', 'triceps', 'biceps', 'core']];
  const LOWER_A = ['Lower body A', ['squat', 'hinge', 'lunge', 'glute', 'calf', 'core']];
  const LOWER_B = ['Lower body B', ['lunge', 'glute', 'squat', 'hinge', 'core', 'calf']];
  const WEEKS = {
    2: [FULL_A, FULL_B],
    3: [FULL_A, FULL_B, FULL_C],
    4: [UPPER_A, LOWER_A, UPPER_B, LOWER_B],
    5: [UPPER_A, LOWER_A, UPPER_B, LOWER_B, FULL_A],
  };

  // Where to look when nothing in a group suits the person.
  const INSTEAD = {
    squat: ['glute', 'hinge'], lunge: ['glute', 'hinge'], hinge: ['glute'], glute: ['hinge'],
    push: ['triceps'], press: ['shoulder', 'push'], pulldown: ['pull'], pull: ['pulldown'],
    shoulder: ['push', 'pull'], biceps: ['pull'], triceps: ['push'], calf: [], core: [],
  };

  const GOALS = {
    muscle:  { label: 'Build muscle', reps: '8–12', rest: 90, cardio: 0.09 },
    fat:     { label: 'Lose fat', reps: '10–15', rest: 60, cardio: 0.25 },
    strong:  { label: 'Get stronger', reps: '5–8', rest: 150, cardio: 0 },
    general: { label: 'A bit of everything', reps: '8–12', rest: 90, cardio: 0.17 },
  };

  function suits(x, a) {
    const gym = a.equipment.includes('gym');
    const have = { d: gym || a.equipment.includes('dumbbells'), b: gym || a.equipment.includes('bench'), g: gym };
    return [...x.needs].every(n => have[n]) && x.level <= a.level && !x.avoid.some(p => a.protect.includes(p));
  }

  function pick(group, a, today, week) {
    const loaded = a.equipment.includes('gym') || a.equipment.includes('dumbbells');
    for (const g of [group, ...INSTEAD[group], 'core', 'glute', 'calf']) {
      const all = EXERCISES.filter(x => x.group === g && suits(x, a) && !today.has(x.id));
      const strong = all.filter(x => !(loaded && x.light));
      const list = strong.length ? strong : all;
      if (list.length) return list.find(x => !week.has(x.id)) || list[0];
    }
    return null;
  }

  function buildPlan(a) {
    const goal = GOALS[a.goal];
    const short = a.minutes === 30;
    let sets = a.level === 0 ? 2 : a.goal === 'strong' && a.level === 2 ? 4 : 3;
    let rest = goal.rest;
    if (short) { sets = a.goal === 'strong' ? Math.min(sets, 3) : 2; rest = Math.min(rest, a.goal === 'strong' ? 90 : 60); }
    // Beginners learn with moderate reps before going heavy.
    const reps = a.level === 0 && a.goal === 'strong' ? '8–10' : goal.reps;
    const walker = a.equipment.includes('gym') || a.equipment.includes('treadmill');
    const cardioMin = Math.round(a.minutes * goal.cardio);
    const budget = (a.minutes - 5 - cardioMin) * 60;
    const days = [...a.days].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7)); // Monday first
    const week = new Set();

    const makeDay = (weekday, i, sets) => {
      const [name, groups] = WEEKS[days.length][i];
      const today = new Set();
      let used = 0;
      const items = [{ id: 'warm-up', name: 'Warm-up', kind: 'time', sets: 1, seconds: 300,
        how: walker ? 'Walk at an easy pace on the treadmill.' : 'March on the spot, circle your arms and loosen your hips.' }];
      for (const g of groups) {
        const x = pick(g, a, today, week);
        if (!x) continue;
        const pause = x.weighted ? rest : Math.min(rest, 90);
        const cost = sets * ((x.perSide ? 80 : 45) + pause) + 60;
        if (today.size >= 3 && used + cost > budget) break;
        used += cost; today.add(x.id);
        items.push({ id: x.id, name: x.name, how: x.how, kind: x.hold ? 'hold' : 'reps', sets, rest: pause,
          reps: x.hold ? '30–45 seconds' : (x.light ? '10–15' : !x.weighted && a.goal === 'strong' ? '8–12' : reps) + ' reps', perSide: !!x.perSide, weighted: x.weighted, seconds: x.hold ? 45 : 0 });
      }
      if (cardioMin) items.push({ id: 'cardio', name: walker ? 'Brisk walk' : 'Brisk walk or march', kind: 'time', sets: 1, seconds: cardioMin * 60,
        how: walker ? 'Treadmill, fast enough that talking takes some effort.' : 'Outside or on the spot, fast enough that talking takes some effort.' });
      return { weekday, name, items, minutes: Math.round((300 + used + cardioMin * 60) / 60) };
    };

    return days.map((weekday, i) => {
      let n = sets, day = makeDay(weekday, i, n);
      while (day.minutes > a.minutes && n > 2) day = makeDay(weekday, i, --n); // fewer sets if it runs long
      day.items.forEach(x => week.add(x.id));
      return day;
    });
  }

  // Estimated calories for the sets done so far of one exercise.
  // Effort levels (METs) are based on the Compendium of Physical Activities. For strength work they
  // describe the whole session, so rest between sets counts as time. Calories = effort x body weight in kg x hours.
  const EFFORT = { squat: 5, lunge: 5, hinge: 5, core: 2.8 };
  const GROUP = Object.fromEntries(EXERCISES.map(x => [x.id, x.group]));
  function calories(i, kg) {
    const done = Math.min(Math.max(Number(i.done) || 0, 0), i.sets);
    const effort = i.id === 'warm-up' ? 3 : i.id === 'cardio' ? 4.3 : EFFORT[GROUP[i.id]] || 3.5;
    const seconds = i.kind === 'time' ? Number(i.seconds) || 0 : (i.perSide ? 80 : 45) + (Number(i.rest) || 0);
    return Math.round(effort * (Number(kg) || 0) * done * seconds / 3600);
  }

  const api = { EXERCISES, GOALS, buildPlan, suits, calories };
  if (typeof module !== 'undefined') module.exports = api; else root.FitPlan = api;
})(this);
