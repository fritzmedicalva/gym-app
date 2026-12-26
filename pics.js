// Small drawings that show the position for each exercise, beside its name.
// A pose gives the shoulder (s), hip (h), hands (a) and ankles (l) on a 100 x 100 square.
// Elbows and knees are worked out from those, so every figure has the same body.
(function (root) {
  const ARM = 13, LEG = 19;
  const n = v => Math.round(v * 10) / 10;
  const line = (cls, ...p) => `<path class="${cls}" d="M${p.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}"/>`;

  // Finds the elbow or knee. bend: 1 or -1 picks the side it points to.
  function joint(from, to, len, bend) {
    let dx = to[0] - from[0], dy = to[1] - from[1];
    const dist = Math.hypot(dx, dy) || 1, d = Math.min(dist, len * 2 - .1);
    dx /= dist; dy /= dist;
    const out = Math.sqrt(len * len - d * d / 4) * bend;
    return [[from[0] + dx * d / 2 + dy * out, from[1] + dy * d / 2 - dx * out], [from[0] + dx * d, from[1] + dy * d]];
  }

  // Things in the picture. Dumbbells: "end" is seen from the end, a number is its angle.
  const bench = (x, y, w) => line('kit', [x, y], [x + w, y]) + line('thin', [x + 6, y], [x + 6, 92]) + line('thin', [x + w - 6, y], [x + w - 6, 92]);
  const chair = (x, y, w, back) => line('kit', [x, y], [x + w, y]) + line('thin', [x, y], [x, 92]) + line('thin', [x + w, y], [x + w, 92]) + line('kit', [back, y], [back, y - 24]);
  const block = (x, y, w) => `<rect class="block" x="${x}" y="${y}" width="${w}" height="${92 - y}" rx="2"/>`;
  const bell = ([x, y], turn) => turn === 'end'
    ? `<circle class="halo2" cx="${n(x)}" cy="${n(y)}" r="5.5"/><circle class="bar" cx="${n(x)}" cy="${n(y)}" r="1.6"/>`
    : `<g transform="translate(${n(x)} ${n(y)}) rotate(${turn})"><path class="grip" d="M-6 0H6"/><path class="plate" d="M-7 -3.5V3.5M7 -3.5V3.5"/></g>`;
  function arrow([x1, y1, x2, y2, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2]) {
    const head = (x, y, fx, fy) => { const t = Math.atan2(y - fy, x - fx), p = k => [x - 6 * Math.cos(t + k), y - 6 * Math.sin(t + k)]; return line('arrow', p(.65), [x, y], p(-.65)); };
    return `<path class="arrow" d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}"/>` + head(x1, y1, cx, cy) + head(x2, y2, cx, cy);
  }

  function draw(p) {
    const two = v => Array.isArray(v[0]) ? v : [v, v];
    const [s1, s2] = two(p.s), [h1, h2] = two(p.h), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = mid(s1, s2), h = mid(h1, h2), t = Math.hypot(s[0] - h[0], s[1] - h[1]);
    const head = p.head || [s[0] + (s[0] - h[0]) / t * 12.5, s[1] + (s[1] - h[1]) / t * 12.5];
    const front = s1 !== s2;
    const limb = (list, at, len, cls, foot) => list.map(([x, y, bend, turn = foot], i) => {
      const [m, e] = joint(i ? at[1] : at[0], [x, y], len, bend), pts = [i ? at[1] : at[0], m, e];
      if (turn !== undefined && len === LEG) pts.push([e[0] + 7 * Math.cos(turn * Math.PI / 180), e[1] + 7 * Math.sin(turn * Math.PI / 180)]);
      const far = i === 1 && !front ? ' far' : '';
      return { end: e, svg: (far ? '' : line(cls + ' halo', ...pts)) + line(cls + far, ...pts) };
    });
    const arms = limb(p.a, [s1, s2], ARM, 'arm'), legs = limb(p.l, [h1, h2], LEG, 'leg', front ? undefined : 8);
    const body = front ? `<path class="trunk" d="M${s1}L${s2}L${h2}L${h1}Z"/>` : line('torso', s, h);
    const skull = `<circle class="head" cx="${n(head[0])}" cy="${n(head[1])}" r="6.5"/>`;
    const held = i => p.w === undefined || !arms[i] ? '' : bell(arms[i].end, p.w);
    const far = i => arms[i] && !front ? held(i) + arms[i].svg : '';
    return `<svg class="pic" viewBox="${p.view || '0 0 100 100'}" aria-hidden="true"><path class="ground" d="M-20 92.5H120"/>${p.kit || ''}${far(1)}${legs[1] ? legs[1].svg : ''}${body}${legs[0].svg}${skull}${arms[0].svg}${held(0)}${front && arms[1] ? arms[1].svg + held(1) : ''}${p.top || ''}${p.go ? arrow(p.go) : ''}</svg>`;
  }

  // Shared positions
  const TALL = '-6 -8 108 108';
  const stand = { s: [46, 23], h: [46, 51], l: [[46, 88, 1]] };
  const facing = { s: [[40, 25], [60, 25]], h: [[45, 51], [55, 51]], l: [[43, 88, -1], [57, 88, 1]] };
  const seated = { s: [[40, 40], [60, 40]], h: [[45, 66], [55, 66]], l: [[37, 88, -1], [63, 88, 1]] };
  const squat = { s: [48, 42], h: [36, 67], l: [[46, 88, 1]], go: [84, 42, 84, 68] };
  const lunge = { s: [44, 38], h: [44, 66], l: [[60, 88, 1], [18, 83, 1, 55]], go: [82, 40, 82, 64] };
  const bridge = { s: [22, 84], h: [47, 72], l: [[66, 87, 1]], go: [84, 84, 84, 62] };
  const hinge = { s: [57, 39], h: [32, 52], l: [[38, 88, 1]] };
  const supine = { s: [30, 85], h: [58, 85], l: [[80, 87, 1]] };
  const onBench = { s: [30, 56], h: [58, 56], l: [[70, 87, 1]], kit: bench(12, 65, 50) };
  const row = { s: [60, 43], h: [34, 53] };

  const POSES = {
    'goblet-squat': { ...squat, a: [[58, 50, -1]], top: bell([61, 47], 90) },
    'leg-press': { s: [16, 53], h: [36, 72], a: [[33, 77, 1]], l: [[57, 53, 1, -132]], kit: line('kit', [8, 60], [32, 84], [46, 84]) + line('thin', [34, 84], [34, 92]) + line('kit', [50, 38], [70, 60]), go: [70, 42, 84, 29], view: '-4 -4 104 104' },
    'body-squat': { ...squat, a: [[74, 43, -1]] },
    'chair-squat': { ...squat, h: [34, 65], s: [46, 40], a: [[72, 41, -1]], kit: chair(18, 76, 22, 18) },
    'split-squat': { ...lunge, l: [[58, 88, 1], [18, 67, 1, 180]], a: [[44, 64, -1]], w: 0, kit: bench(2, 74, 24) },
    'reverse-lunge-db': { ...lunge, a: [[44, 64, -1]], w: 0 },
    'reverse-lunge': { ...lunge, a: [[47, 59, -1]] },
    'side-lunge': { s: [[31, 41], [51, 41]], h: [[36, 67], [46, 67]], a: [[40, 54, -1], [42, 54, 1]], l: [[25, 88, -1], [76, 88, 1]], go: [64, 36, 86, 36] },
    'bench-press': { ...onBench, a: [[30, 30, -1]], w: 'end', go: [48, 28, 48, 45] },
    'chest-machine': { s: [32, 39], h: [34, 67], a: [[56, 44, -1]], l: [[54, 88, 1]], kit: line('kit', [22, 34], [24, 76], [44, 76]) + line('thin', [34, 76], [34, 92]) + line('kit', [59, 32], [59, 56]), go: [68, 44, 90, 44] },
    'push-up': { s: [70, 62], h: [44, 72], a: [[70, 88, -1]], l: [[9, 85, 1, 60]], go: [97, 54, 97, 76], view: '1 -1 101 101' },
    'close-push-up': { s: [68, 74], h: [41, 79], a: [[69, 89, -1]], l: [[5, 86, 1, 60]], go: [95, 56, 95, 78] },
    'incline-push-up': { s: [60, 37], h: [43, 59], a: [[74, 54, -1]], l: [[20, 87, 1, 30]], kit: block(68, 58, 26), go: [32, 28, 48, 42] },
    'floor-press': { ...supine, a: [[30, 59, -1]], w: 'end', go: [48, 56, 48, 72] },
    'shoulder-press': { ...seated, a: [[34, 16, -1], [66, 16, 1]], w: 0, kit: bench(30, 75, 40), go: [90, 16, 90, 38] },
    'standing-press': { ...facing, a: [[34, 1, -1], [66, 1, 1]], w: 0, view: '-6 -12 112 112', go: [90, 2, 90, 24] },
    'pike-push-up': { s: [65, 73], h: [45, 54], head: [71, 83], a: [[84, 88, 1]], l: [[25, 86, 1, 35]], go: [76, 48, 90, 62] },
    'one-arm-row': { s: [60, 43], h: [34, 51], a: [[50, 57, -1], [70, 66, 1]], l: [[38, 88, 1], [18, 66, 1, 180]], kit: bench(10, 72, 72), top: bell([50, 57], 0), go: [90, 40, 90, 62] },
    'two-arm-row': { ...row, l: [[38, 88, 1]], a: [[50, 58, -1]], w: 0, go: [66, 62, 66, 82] },
    'cable-row': { s: [28, 39], h: [28, 67], a: [[46, 52, -1]], l: [[62, 72, 1, -80]], kit: line('kit', [16, 76], [42, 76]) + line('thin', [30, 76], [30, 92]) + line('thin', [46, 52], [90, 52]) + line('kit', [90, 26], [90, 92]) + line('kit', [68, 60], [68, 82]), top: line('kit', [47, 48], [47, 56]), go: [56, 40, 80, 40] },
    'chair-row': { ...row, l: [[36, 88, 1], [24, 87, 1]], a: [[50, 58, -1], [74, 63, 1]], kit: chair(68, 68, 22, 90), top: bell([50, 58], 0), go: [54, 68, 54, 86] },
    'prone-pull': { s: [66, 79], h: [39, 85], head: [77, 71], a: [[88, 88, -1]], l: [[3, 86, 1, 170]], go: [62, 56, 90, 56], view: '-8 -4 104 104' },
    'back-widow': { s: [32, 78], h: [58, 84], head: [20, 76], a: [[41, 79, -1]], l: [[80, 87, 1]], go: [32, 48, 32, 64] },
    'lat-pulldown': { ...seated, a: [[26, 18, -1], [74, 18, 1]], kit: bench(32, 75, 36) + line('thin', [50, 0], [50, 14]), top: line('kit', [14, 18], [26, 14], [74, 14], [86, 18]), go: [92, 28, 92, 50] },
    'pullover': { s: [42, 56], h: [70, 56], a: [[23, 39, 1]], l: [[80, 87, 1]], kit: bench(24, 65, 50), top: bell([22, 39], 90), go: [14, 27, 44, 20, 26, 12] },
    'rdl': { ...hinge, a: [[54, 65, -1]], w: 'end', go: [74, 50, 74, 74] },
    'leg-curl': { s: [24, 55], h: [52, 56], a: [[20, 74, 1]], l: [[74, 38, -1, -120]], kit: bench(14, 65, 58) + '<circle class="block" cx="81" cy="40" r="4.5"/>', go: [94, 56, 86, 26, 97, 38], view: '4 0 100 100' },
    'hip-hinge': { ...hinge, a: [[38, 51, -1]], go: [8, 52, 24, 52] },
    'one-leg-hinge': { s: [72, 45], h: [45, 52], a: [[73, 70, -1]], l: [[45, 88, 1], [8, 50, 1, 110]], go: [20, 40, 14, 74, 6, 58] },
    'hip-thrust': { s: [26, 66], h: [54, 67], a: [[46, 58, 1]], l: [[72, 87, 1]], kit: block(6, 73, 26), top: bell([54, 56], 'end'), go: [92, 58, 92, 80] },
    'glute-bridge-db': { ...bridge, a: [[42, 65, 1]], top: bell([48, 61], 'end') },
    'one-leg-bridge': { ...bridge, a: [[46, 89, -1]], l: [[66, 87, 1], [82, 58, 1, -90]], go: [92, 86, 92, 68] },
    'glute-bridge': { ...bridge, a: [[46, 89, -1]] },
    'lateral-raise': { ...facing, a: [[14, 27, -1], [86, 27, 1]], w: 'end', go: [88, 38, 72, 56, 86, 50] },
    'rear-raise': { s: [[39, 47], [61, 47]], h: [[45, 54], [55, 54]], head: [50, 57], a: [[14, 42, -1], [86, 42, 1]], w: 'end', l: [[42, 88, -1], [58, 88, 1]], go: [88, 54, 72, 72, 86, 66] },
    'curl': { ...stand, a: [[59, 30, -1]], w: 'end', go: [74, 28, 66, 50, 77, 42] },
    'hammer-curl': { ...stand, a: [[59, 30, -1]], w: 70, go: [76, 28, 66, 50, 78, 42] },
    'triceps-extension': { ...stand, head: [51, 11], a: [[33, 15, -1]], view: '-6 -12 112 112', top: bell([31, 16], 90), go: [22, 8, 40, -4, 26, -4] },
    'floor-triceps': { ...supine, s: [34, 85], h: [62, 85], l: [[84, 87, 1]], a: [[21, 67, -1]], w: 'end', go: [16, 56, 36, 46, 20, 46] },
    'calf-raise-db': { ...stand, s: [46, 18], h: [46, 46], l: [[46, 83, 1, 50]], a: [[46, 44, -1]], w: 0, view: TALL, go: [26, 86, 26, 66] },
    'calf-raise': { ...stand, s: [46, 18], h: [46, 46], l: [[46, 83, 1, 50]], a: [[69, 26, -1]], view: TALL, kit: line('kit', [74, -20], [74, 92]), go: [26, 86, 26, 66] },
    'plank': { s: [68, 74], h: [41, 79], a: [[80, 88, -1]], l: [[5, 85, 1, 60]] },
    'dead-bug': { s: [32, 85], h: [58, 85], a: [[32, 60, -1], [8, 78, 1]], l: [[94, 78, 1, -70], [76, 65, 1, -60]], go: [92, 60, 82, 46, 92, 51], view: '0 -6 106 106' },
    'side-plank': { s: [68, 72], h: [42, 79], a: [[66, 46, 1], [75, 89, -1]], l: [[6, 86, 1, 60]] },
    'bird-dog': { s: [64, 62], h: [37, 67], a: [[90, 58, 1], [64, 88, -1]], l: [[1, 61, 1, 100], [19, 88, 1, 170]], view: '-10 -8 108 108' },
    'warm-up': { ...stand, a: [[59, 34, -1], [36, 44, -1]], l: [[52, 69, 1, 20], [45, 88, 1]], go: [76, 46, 76, 68] },
    'cardio': { ...stand, h: [46, 53], s: [48, 25], a: [[60, 44, -1], [36, 46, -1]], l: [[60, 87, 1, -8], [30, 84, 1, 45]] },
  };
  POSES.treadmill = { ...POSES.cardio, h: [46, 49], s: [48, 21], a: [[60, 40, -1], [36, 42, -1]], l: [[60, 82, 1, -5], [30, 79, 1, 45]], view: '-2 -4 104 104',
    kit: line('kit', [12, 88], [88, 88]) + line('kit', [82, 88], [88, 42], [76, 42]) };

  // The picture for one line of a plan, or nothing if there is none.
  function pic(item) {
    const id = item.kind === 'time' && /treadmill/i.test(item.how) ? 'treadmill' : item.id;
    return Object.prototype.hasOwnProperty.call(POSES, id) ? draw(POSES[id]) : '';
  }

  const api = { pic, POSES };
  if (typeof module !== 'undefined') module.exports = api; else root.FitPics = api;
})(this);
