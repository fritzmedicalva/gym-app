// The screens. Everything a person enters is saved only on their own phone (localStorage).
(() => {
  const KEY = 'fritz-fitplan-v1';
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEK = [1, 2, 3, 4, 5, 6, 0];
  const LB = 2.20462;

  // ---------- Saving ----------
  const blank = () => ({ v: 1, profile: null, answers: null, plan: null, active: null, log: [], time: '18:00' });
  // Used for saved data and for backup files, so a damaged file can't break the app.
  function check(s) {
    const A = Array.isArray, a = s && s.answers;
    const items = l => A(l) && l.every(i => i && typeof i.id === 'string' && typeof i.name === 'string' && i.sets > 0 && i.sets < 10);
    const session = x => x && items(x.items) && /^\d{4}-\d\d-\d\d$/.test(x.date) && /^\d{4}-\d\d-\d\d$/.test(x.on);
    if (!s || s.v !== 1 || !A(s.log) || !s.log.every(session) || (s.active && !session(s.active))) return null;
    if (s.profile) {
      if (!a || !A(a.days) || a.days.length < 2 || a.days.length > 5 || !a.days.every(d => d in DAYS) || !A(a.equipment) || !A(a.protect) || !FitPlan.GOALS[a.goal]) return null;
      if (!A(s.plan) || !s.plan.length || !s.plan.every(d => items(d.items) && d.weekday in DAYS)) return null;
    }
    return Object.assign(blank(), s);
  }
  let S = blank(), broken = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const ok = check(JSON.parse(raw)); if (ok) S = ok; else { broken = true; localStorage.setItem(KEY + '-damaged', raw); } }
  } catch (e) { broken = true; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('Your phone could not save this. Check that you are not in a private or secret tab.'); }
  }
  let toastT;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4000); }

  // ---------- Dates and numbers ----------
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const from = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nice = s => from(s).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
  const age = dob => { const b = from(dob), n = new Date(); return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0); };
  const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const unit = () => S.profile?.units === 'imperial' ? 'lb' : 'kg';
  const convert = (w, a, b) => a === b ? w : Math.round((a === 'kg' ? w * LB : w / LB) * 2) / 2;
  const pct = x => { const t = x.items.reduce((n, i) => n + i.sets, 0); return Math.floor(x.items.reduce((n, i) => n + (i.done || 0), 0) / t * 100); };

  // Each workout remembers the body weight it was done at, so changing it later doesn't change old estimates.
  const burnedOne = (x, i) => FitPlan.calories(i, Number(x.kg) || S.profile.kg);
  const burned = x => x.items.reduce((n, i) => n + burnedOne(x, i), 0);
  const cal = n => `about ${n.toLocaleString('en')} ${n === 1 ? 'calorie' : 'calories'}`;
  const burnedSince = day => S.log.filter(l => l.on >= day).reduce((n, l) => n + burned(l), 0);

  // The next scheduled day that has not been finished yet.
  function next() {
    const t = new Date(), done = new Set(S.log.map(l => l.date));
    for (let n = 0; n < 21; n++) {
      const d = plus(t, n), day = S.plan.find(p => p.weekday === d.getDay());
      if (day && !done.has(ymd(d))) return { date: ymd(d), day, away: n };
    }
  }
  const when = (n, date) => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : nice(date);

  const dose = i => i.kind === 'time' ? Math.round(i.seconds / 60) + ' minutes' : `${i.sets} sets of ${i.reps}${i.perSide ? ' each side' : ''}`;
  const doseHtml = i => esc(dose(i));
  const listHtml = items => `<ul class="list">${items.map(i => `<li>${FitPics.pic(i)}<span>${esc(i.name)}</span><span>${doseHtml(i)}</span></li>`).join('')}</ul>`;

  // A dumbbell that fills up as the workout is completed.
  function bell(p) {
    const shape = '<rect x="96" y="42" width="128" height="16" rx="4"/><rect x="0" y="40" width="16" height="20" rx="4"/><rect x="304" y="40" width="16" height="20" rx="4"/><rect x="18" y="20" width="24" height="60" rx="6"/><rect x="46" y="6" width="22" height="88" rx="6"/><rect x="72" y="0" width="24" height="100" rx="6"/><rect x="224" y="0" width="24" height="100" rx="6"/><rect x="252" y="6" width="22" height="88" rx="6"/><rect x="278" y="20" width="24" height="60" rx="6"/>';
    return `<svg class="bell" viewBox="0 0 320 100" aria-hidden="true"><defs><clipPath id="c"><rect class="fill" x="0" y="0" height="100" width="${p * 3.2}"/></clipPath></defs><g fill="#8f0d13">${shape}</g><g fill="#ffd23f" clip-path="url(#c)">${shape}</g></svg>`;
  }

  // ---------- Setup questions ----------
  let d = null;
  function draft() {
    if (d) return d;
    try { d = JSON.parse(sessionStorage.getItem(KEY + '-draft')); } catch (e) { d = null; }
    const p = S.profile || {}, a = S.answers || {};
    return d = d || { name: p.name || '', dob: p.dob || '', units: p.units || 'metric', cm: p.cm || '', kg: p.kg || '',
      goal: a.goal, level: a.level, days: a.days || [], minutes: a.minutes, equipment: a.equipment || [], protect: a.protect || [], safety: null, ok: false };
  }
  const keep = () => { try { sessionStorage.setItem(KEY + '-draft', JSON.stringify(d)); } catch (e) {} };
  const dropDraft = () => { d = null; try { sessionStorage.removeItem(KEY + '-draft'); } catch (e) {} };

  const radio = (key, list, cls = '') => `<fieldset class="opts ${cls}" aria-label="Choose one">${list.map(([v, t, s]) =>
    `<label><input type="radio" name="${key}" value="${v}" ${String(d[key]) === String(v) ? 'checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</fieldset>`;
  const ticks = (key, list, cls = '') => `<fieldset class="opts ${cls}" aria-label="Choose all that apply">${list.map(([v, t, s]) =>
    `<label><input type="checkbox" name="${key}" value="${v}" ${d[key].map(String).includes(String(v)) ? 'checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</fieldset>`;
  const picked = key => [...app.querySelectorAll(`[name=${key}]:checked`)].map(i => i.value);

  const STEPS = [
    { title: 'About you', note: 'This stays on your phone. Nobody else can see it.',
      html() {
        const imp = d.units === 'imperial', inch = d.cm ? Math.round(d.cm / 2.54) : '';
        return `<label class="f">Full name<input id="name" type="text" autocomplete="name" maxlength="80" value="${esc(d.name)}"></label>
        <label class="f">Date of birth<input id="dob" type="date" min="1920-01-01" max="${ymd(new Date())}" value="${esc(d.dob)}"></label>
        ${radio('units', [['metric', 'kg and cm'], ['imperial', 'lb and feet']], 'two')}
        ${imp ? `<div class="row"><label class="f">Height, feet<input id="ft" type="number" inputmode="numeric" value="${inch === '' ? '' : Math.floor(inch / 12)}"></label><label class="f">Inches<input id="inch" type="number" inputmode="numeric" value="${inch === '' ? '' : inch % 12}"></label></div>`
          : `<label class="f">Height in cm<input id="cm" type="number" inputmode="decimal" value="${d.cm ? Math.round(d.cm) : ''}"></label>`}
        <label class="f">Body weight in ${imp ? 'lb' : 'kg'}<input id="kg" type="number" inputmode="decimal" step="0.1" value="${d.kg ? Math.round(d.kg * (imp ? LB : 1) * 10) / 10 : ''}"></label>`;
      },
      read(units = d.units) {
        const n = id => parseFloat($(id)?.value) || 0;
        d.name = $('#name').value.trim(); d.dob = $('#dob').value;
        d.cm = units === 'imperial' ? (n('#ft') * 12 + n('#inch')) * 2.54 : n('#cm');
        d.kg = units === 'imperial' ? n('#kg') / LB : n('#kg');
      },
      check() {
        if (!d.name) return 'Please type your name.';
        if (!d.dob || !(age(d.dob) >= 0 && age(d.dob) < 110)) return 'Please choose your date of birth.';
        if (age(d.dob) < 18) return 'This app is only for adults aged 18 and over.';
        if (!(d.cm >= 100 && d.cm <= 250)) return 'Please check your height.';
        if (!(d.kg >= 30 && d.kg <= 350)) return 'Please check your body weight.';
      } },
    { title: 'What is your main goal?', key: 'goal', html: () => radio('goal', [['muscle', 'Build muscle', 'Medium reps, longer rests'], ['fat', 'Lose fat', 'More reps, short rests, more walking'], ['strong', 'Get stronger', 'Fewer reps, long rests'], ['general', 'A bit of everything', 'Muscle, fat loss and general fitness']]) },
    { title: 'How long have you been training?', key: 'level', num: true, html: () => radio('level', [[0, 'I am new'], [1, 'Under 1 year'], [2, '1 year or more']]) },
    { title: 'Which days can you train?', note: 'Pick 2 to 5 days. A rest day in between helps you recover.', html: () => ticks('days', WEEK.map(n => [n, DAYS[n]]), 'two'),
      read() { d.days = picked('days').map(Number); }, check: () => d.days.length < 2 || d.days.length > 5 ? 'Please pick 2 to 5 days.' : '' },
    { title: 'How long is each workout?', key: 'minutes', num: true, html: () => radio('minutes', [[30, '30 minutes'], [45, '45 minutes'], [60, '60 minutes']]) },
    { title: 'What equipment do you have?', note: 'Tick everything you can use. Leave all empty to train with body weight only.', html: () => ticks('equipment', [['dumbbells', 'Dumbbells'], ['bench', 'Bench'], ['treadmill', 'Treadmill'], ['gym', 'Full gym', 'Machines, cables, dumbbells and benches']]),
      read() { d.equipment = picked('equipment'); } },
    { title: 'Any areas to protect?', note: 'I will leave out exercises that often bother these areas. Leave all empty if you have none.', html: () => ticks('protect', [['knees', 'Knees'], ['shoulders', 'Shoulders'], ['back', 'Lower back'], ['wrists', 'Wrists']], 'two'),
      read() { d.protect = picked('protect'); } },
    { title: 'A quick safety check', note: 'Do any of these apply to you: a heart condition, chest pain, dizziness or fainting, pregnancy, or recent surgery?',
      html: () => radio('safety', [['no', 'No, none of these'], ['yes', 'Yes, at least one']]) + (d.safety === 'yes' ? `<p><b>Please talk to your doctor before starting.</b> These plans are not adjusted for medical conditions.</p><label class="check"><input id="ok" type="checkbox" ${d.ok ? 'checked' : ''}><span>My doctor has said I can do this kind of exercise.</span></label>` : '') + '<p class="soft small">This app is not medical advice. Stop and get help if you feel chest pain, faint or unusually short of breath.</p>',
      read() { d.safety = picked('safety')[0] || null; d.ok = !!$('#ok')?.checked; },
      check: () => !d.safety ? 'Please choose an answer.' : d.safety === 'yes' && !d.ok ? 'Please get your doctor\'s okay first. Your answers will wait while this tab stays open.' : '' },
  ];

  function setup(n) {
    draft();
    n = Math.min(Math.max(n || 1, 1), STEPS.length);
    const s = STEPS[n - 1], last = n === STEPS.length;
    const read = s.read ? () => s.read() : () => { const v = picked(s.key)[0]; d[s.key] = v === undefined ? undefined : s.num ? Number(v) : v; };
    app.innerHTML = `<header class="hero"><div class="in"><p>Question ${n} of ${STEPS.length}</p><h1>${s.title}</h1>${s.note ? `<p>${s.note}</p>` : ''}<div class="steps"><i style="width:${n / STEPS.length * 100}%"></i></div></div></header>
      <form class="in" novalidate>${s.html()}<p class="err" role="alert"></p><div class="row">${n > 1 || S.profile ? `<button type="button" id="back">${n > 1 ? 'Back' : 'Cancel'}</button>` : ''}<button class="main">${last ? 'Make my plan' : 'Next'}</button></div></form>${n === 1 && !S.profile ? '<div class="in"><p class="soft" style="margin-top:28px">Used this app before?</p><button class="wide" id="in">Restore backup</button><input id="pick" type="file" hidden></div>' : ''}`;
    if ($('#in')) restoreButton();
    const f = $('form');
    f.onchange = e => {
      $('.err').textContent = '';
      if (e.target.name === 'units') { s.read(d.units); d.units = e.target.value; keep(); setup(n); $('[name=units]:checked').focus(); return; }
      read(); keep();
      if (e.target.name === 'safety') { setup(n); $('[name=safety]:checked').focus(); }
    };
    if ($('#back')) $('#back').onclick = () => { if (n > 1) { read(); keep(); go('setup/' + (n - 1)); } else { dropDraft(); go('me'); } };
    f.onsubmit = e => {
      e.preventDefault(); read(); keep();
      const err = s.check ? s.check() : s.key && d[s.key] === undefined ? 'Please choose an answer.' : '';
      if (err) { $('.err').textContent = err; return; }
      if (!last) return go('setup/' + (n + 1));
      const bad = STEPS.findIndex(x => x.check ? x.check() : x.key && d[x.key] === undefined);
      if (bad >= 0) return go('setup/' + (bad + 1));
      if (S.active) finish(true);
      const { name, dob, units, cm, kg, goal, level, days, minutes, equipment, protect } = d;
      if (S.profile) S.log.forEach(l => { l.kg = Number(l.kg) || S.profile.kg; });
      S.profile = { name, dob, units, cm, kg };
      S.answers = { goal, level, days, minutes, equipment, protect };
      S.plan = FitPlan.buildPlan(S.answers);
      save(); dropDraft(); go('today'); toast('Your plan is ready.');
    };
  }

  // ---------- Today ----------
  function today() {
    const a = S.active;
    if (a) {
      app.innerHTML = `<header class="hero"><div class="in"><p>Workout in progress</p><h1>${esc(a.name)}</h1>${bell(pct(a))}<p>${pct(a)}% complete, ${cal(burned(a))} burned</p><div class="row"><button class="main" id="go">Continue workout</button></div></div></header><div class="in"><h2>Exercises</h2>${listHtml(a.items)}</div>`;
      $('#go').onclick = () => go('workout'); return;
    }
    const n = next();
    const full = n.day.items.reduce((c, i) => c + FitPlan.calories({ ...i, done: i.sets }, S.profile.kg), 0), so = burnedSince(ymd(new Date()));
    const first = S.profile.name.split(' ')[0];
    app.innerHTML = `<header class="hero"><div class="in"><p>Hi ${esc(first)}, your next workout is</p><h1>${when(n.away, n.date)}</h1>${bell(0)}
      <p>${esc(n.day.name)}, about ${n.day.minutes} minutes and ${full.toLocaleString('en')} calories</p>${so ? `<p><b>Already burned today: ${cal(so)}</b></p>` : ''}<div class="row"><button class="main" id="go">${n.away ? 'Do it today instead' : 'Start workout'}</button></div></div></header>
      <div class="in"><h2>Exercises</h2>${listHtml(n.day.items)}</div>`;
    $('#go').onclick = () => {
      const last = {};
      S.log.forEach(l => l.items.forEach(i => { if (i.weight) last[i.id] = convert(i.weight, i.unit, unit()); }));
      S.active = { date: n.date, on: ymd(new Date()), kg: S.profile.kg, name: n.day.name,
        items: n.day.items.map(i => Object.assign({}, i, { done: 0, weight: last[i.id] || '', last: last[i.id] || '', unit: unit() })) };
      save(); go('workout');
    };
  }

  // ---------- Workout ----------
  function workout() {
    const a = S.active;
    if (!a) return go('today');
    app.innerHTML = `<header class="hero"><div class="in"><h1>${esc(a.name)}</h1>${bell(pct(a))}<div class="pct" role="status"><span class="num" id="pct"></span><span>of today's workout done<br><b id="cal"></b></span></div></div></header>
      <div class="in">${a.items.map((i, x) => `<section class="ex" data-x="${x}"><div class="head-row">${FitPics.pic(i)}<div><div class="top"><h3>${esc(i.name)}</h3><span class="tick"></span></div><p>${doseHtml(i)}${i.rest ? `, rest ${i.rest} seconds` : ''}</p><p class="burn small"></p></div></div>
        <details><summary>How to do it</summary><p>${esc(i.how)}</p></details>
        ${i.weighted ? `<label class="kg"><input type="number" inputmode="decimal" min="0" max="999" step="0.5" id="w${x}" value="${esc(i.weight)}"> ${esc(i.unit)}${i.last ? `<span class="soft small">Last time: ${esc(i.last)} ${esc(i.unit)}</span>` : '<span class="soft small">Weight you used</span>'}</label>` : ''}
        ${i.kind === 'time' ? '' : `<div class="sets">${Array.from({ length: i.sets }, (_, s) => `<button data-set="${s + 1}">Set ${s + 1}</button>`).join('')}</div>`}
        <div class="row">${i.seconds ? `<button data-time>Start ${clock(i.seconds)} timer</button>` : ''}<button data-all></button></div></section>`).join('')}
        <p class="soft small" style="margin-top:20px">Tap a set when you finish it and your rest timer starts by itself. Stop if anything hurts.</p>
        <button class="main wide" id="end">Finish workout</button></div>`;
    const paint = () => {
      const p = pct(a); $('#pct').textContent = p + '%'; $('#cal').textContent = `${cal(burned(a))} burned`; $('.bell .fill').setAttribute('width', p * 3.2); $('.bell .fill').style.width = p * 3.2 + 'px';
      app.querySelectorAll('.ex').forEach((el, x) => {
        const i = a.items[x], full = i.done >= i.sets;
        el.classList.toggle('done', full); el.querySelector('.tick').textContent = full ? 'Done' : '';
        el.querySelector('.burn').textContent = i.done ? `${cal(burnedOne(a, i))} burned` : '';
        el.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', i.done >= +b.dataset.set));
        const b = el.querySelector('[data-all]'); b.textContent = full ? 'Undo complete' : 'Complete'; b.className = full ? '' : 'main';
      });
    };
    app.querySelectorAll('.ex').forEach((el, x) => {
      const i = a.items[x];
      const set = n => {
        const more = n > i.done; i.done = n; save(); paint();
        if (pct(a) === 100) { hideTimer(); toast('100%. You finished everything!'); }
        else if (more && i.rest) startTimer(i.rest, 'Rest');
      };
      el.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.set) set(i.done === +b.dataset.set ? i.done - 1 : +b.dataset.set);
        else if ('all' in b.dataset) set(i.done >= i.sets ? 0 : i.sets);
        else startTimer(i.seconds, i.name);
      };
      const w = el.querySelector('input');
      if (w) w.oninput = () => { const v = parseFloat(w.value); i.weight = v > 0 && v < 1000 ? v : ''; save(); };
    });
    $('#end').onclick = () => {
      const p = pct(a);
      if (p < 100 && !confirm(`You are at ${p}%. Finish now and save it?`)) return;
      finish(); go('records'); toast(`Saved. You completed ${p}% and burned ${cal(burned(a))}.`);
    };
    paint(); awake();
  }
  function finish(skipEmpty) {
    const a = S.active; S.active = null; hideTimer();
    if (a && !(skipEmpty && !pct(a))) S.log.push(a);
    save();
  }

  // ---------- Timer ----------
  let T = null, tick, audio, lock;
  async function awake() { // keep the screen on during a workout, where the phone allows it
    try { if (S.active && !document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  function beep() {
    try { [0, .3, .6].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .18); }); } catch (e) {}
    try { navigator.vibrate?.([300, 150, 300]); } catch (e) {}
  }
  const left = () => T.end ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : T.left;
  function startTimer(sec, label) {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
    T = { total: sec, label, left: sec, end: Date.now() + sec * 1000, over: false };
    clearInterval(tick); tick = setInterval(drawTimer, 250); showTimer();
  }
  function showTimer() {
    const el = $('#timer'); el.hidden = false; document.body.classList.add('timing');
    el.innerHTML = '<div><div class="t"><span id="tl"></span><span class="num" id="tn" role="timer"></span></div><button id="ts" class="main"></button><button id="tr">Reset</button><button id="tx" aria-label="Close timer">Close</button></div>';
    $('#ts').onclick = () => {
      if (T.over) return startTimer(T.total, T.label);
      if (T.end) { T.left = left(); T.end = 0; } else T.end = Date.now() + T.left * 1000;
      drawTimer();
    };
    $('#tr').onclick = () => { T.left = T.total; T.end = 0; T.over = false; drawTimer(); };
    $('#tx').onclick = hideTimer;
    drawTimer();
  }
  function drawTimer() {
    if (!T) return;
    if (T.end && left() === 0) { T.over = true; T.end = 0; T.left = 0; beep(); }
    $('#timer').classList.toggle('over', T.over);
    $('#tl').textContent = T.over ? "Time's up" : T.label;
    $('#tn').textContent = clock(left());
    $('#ts').textContent = T.end ? 'Stop' : 'Start';
  }
  function hideTimer() { T = null; clearInterval(tick); $('#timer').hidden = true; document.body.classList.remove('timing'); }

  // ---------- Week, Records, Me ----------
  function week() {
    app.innerHTML = `<header class="hero"><div class="in"><h1>Your week</h1><p>${esc(FitPlan.GOALS[S.answers.goal].label)}, ${S.plan.length} days a week</p></div></header>
      <div class="in">${S.plan.map(p => `<h2>${DAYS[p.weekday]}</h2><p class="soft">${esc(p.name)}, about ${p.minutes} minutes</p>${listHtml(p.items)}`).join('')}
      <p class="soft" style="margin-top:22px">When you can do every set at the top of the rep range with good form, use a slightly heavier weight next time.</p>
      <h2>Calendar reminders</h2><p>This app can't alert you while it is closed. Your phone's calendar can. This makes a calendar file with your workout days and exercises, with an alert 30 minutes before.</p>
      <label class="f">Workout time<input id="time" type="time" value="${esc(S.time)}"></label><button class="main wide" id="ics">Get calendar file</button>
      <p class="soft small">If you change your plan later, delete the old calendar events and get a new file.</p></div>`;
    $('#time').onchange = e => { if (e.target.value) { S.time = e.target.value; save(); } };
    $('#ics').onclick = () => file('fitplan-reminders.ics', calendar(), 'text/calendar');
  }
  function calendar() {
    const t = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const fold = l => { let out = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
    const stamp = d => ymd(d).replace(/-/g, '') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
    const [h, m] = S.time.split(':').map(Number), now = new Date();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fritz FitPlan//EN'];
    S.plan.forEach(p => {
      let s = plus(now, (p.weekday - now.getDay() + 7) % 7); s.setHours(h, m, 0, 0);
      if (s < now) { s = plus(s, 7); s.setHours(h, m, 0, 0); }
      const e = new Date(s.getTime() + S.answers.minutes * 60000);
      lines.push('BEGIN:VEVENT', `UID:fitplan-${p.weekday}-${now.getTime()}@fitplan`, 'DTSTAMP:' + now.toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + stamp(s), 'DTEND:' + stamp(e),
        'RRULE:FREQ=WEEKLY;BYDAY=' + ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][p.weekday], 'SUMMARY:' + t('Workout: ' + p.name),
        'DESCRIPTION:' + t(p.items.map(i => `${i.name}: ${dose(i)}`).join('\n')), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Workout soon', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT');
    });
    return lines.concat('END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
  }
  function file(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('Saved to your Downloads folder.');
  }

  // ---------- Graph ----------
  let shown = 'calories', span = 'workouts', redraw = null;
  // Everything that can be shown: calories, percentage, and the weight for each exercise that has one saved.
  function measures() {
    const u = unit(), out = {
      calories: { name: 'Calories burned', unit: 'calories', mode: 'sum', weekly: 'total each week', list: S.log.map(l => ({ on: l.on, value: burned(l) })) },
      percent: { name: 'Workout completed', unit: '%', mode: 'average', weekly: 'average each week', max: 100, list: S.log.map(l => ({ on: l.on, value: pct(l) })) } };
    S.log.forEach(l => l.items.forEach(i => {
      const w = Number(i.weight);
      if (!(w > 0) || !(i.done > 0)) return;
      const m = out['w:' + i.id] = out['w:' + i.id] || { name: i.name, weight: true, unit: u, mode: 'max', weekly: 'heaviest each week', line: true, list: [] };
      m.list.push({ on: l.on, value: convert(w, i.unit, u) });
    }));
    return out;
  }
  function graph() {
    const all = measures(), box = $('#graph');
    if (!all[shown]) shown = 'calories';
    const opt = (v, t, on) => `<option value="${esc(v)}" ${v === on ? 'selected' : ''}>${esc(t)}</option>`, lifts = Object.keys(all).filter(k => all[k].weight);
    $('#show').innerHTML = opt('calories', all.calories.name, shown) + opt('percent', all.percent.name, shown) + (lifts.length ? `<optgroup label="Weight used">${lifts.map(k => opt(k, all[k].name, shown)).join('')}</optgroup>` : '');
    $('#span').innerHTML = opt('workouts', 'Last 10 workouts', span) + opt('weeks', 'Last 12 weeks', span);
    let m, points, sel, o;
    const value = v => v === null ? 'No workout' : v.toLocaleString('en') + (m.unit === '%' ? '%' : ' ' + m.unit);
    const draw = () => {
      if (!points.some(p => p.value !== null)) { box.innerHTML = ''; $('#read').textContent = 'Nothing saved for this time.'; return; }
      const v = n => `var(--${n})`;
      o = { w: Math.round(box.clientWidth), h: 240, size: 13, line: m.line, max: m.max, sel, dim: true, c: { mark: v('chart'), dim: v('chart-dim'), ink: v('ink'), soft: v('soft'), line: v('line'), bg: v('bg') } };
      box.innerHTML = FitGraph.svg(points, o);
      $('#read').innerHTML = `<b>${esc(value(points[sel].value))}</b> <span class="soft">${span === 'weeks' ? 'week of ' : ''}${esc(points[sel].label)}</span>`;
    };
    const load = () => {
      m = all[shown]; points = span === 'weeks' ? FitGraph.weeks(m.list, m.mode) : FitGraph.lastWorkouts(m.list);
      sel = points.map(p => p.value !== null).lastIndexOf(true);
      $('#rows').innerHTML = points.slice().reverse().map(p => `<li><span>${span === 'weeks' ? 'Week of ' : ''}${esc(p.label)}</span><span>${esc(value(p.value))}</span></li>`).join('');
      $('#png').disabled = sel < 0; if ($('#share')) $('#share').disabled = sel < 0;
      draw();
    };
    const choose = n => { if (sel >= 0 && points[n] && n !== sel) { sel = n; draw(); } };
    box.onclick = box.onpointermove = e => { if (sel >= 0 && (e.type === 'click' || e.pointerType === 'mouse')) choose(FitGraph.at(points, o, e.clientX - box.getBoundingClientRect().left)); };
    box.onkeydown = e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); choose(sel + by); } };
    $('#show').onchange = e => { shown = e.target.value; load(); };
    $('#span').onchange = e => { span = e.target.value; load(); };
    const picture = async () => {
      const total = S.log.reduce((n, l) => n + burned(l), 0), one = S.log.length === 1;
      const text = FitGraph.poster(points, { ...o, sel: points.map(p => p.value !== null).lastIndexOf(true) }, { title: m.name + (m.weight ? ` (${m.unit})` : m.unit === '%' ? ' (%)' : ''),
        sub: span === 'weeks' ? `Last 12 weeks, ${m.weekly}` : 'Last 10 workouts',
        foot: `${S.log.length} ${one ? 'workout' : 'workouts'} so far, ${cal(total)} burned (estimate)` });
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text); await img.decode();
      const cv = document.createElement('canvas'); cv.width = cv.height = 1080; cv.getContext('2d').drawImage(img, 0, 0);
      const blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
      if (!blob) throw new Error('no picture');
      return new File([blob], `fitplan-progress-${ymd(new Date())}.png`, { type: 'image/png' });
    };
    const failed = e => { if (e.name !== 'AbortError') toast('Your phone could not make the picture. Please try again.'); };
    $('#png').onclick = () => picture().then(f => file(f.name, f, f.type)).catch(failed);
    if ($('#share')) $('#share').onclick = () => picture().then(f => navigator.share({ files: [f] })).catch(failed);
    redraw = draw; load();
  }
  addEventListener('resize', () => { if ($('#graph') && redraw) redraw(); });
  const canShare = () => { try { return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch (e) { return false; } };

  function records() {
    const now = new Date(), week = burnedSince(ymd(plus(now, -((now.getDay() + 6) % 7))));
    app.innerHTML = `<header class="hero"><div class="in"><h1>Your records</h1><p>${S.log.length === 1 ? '1 workout saved' : S.log.length + ' workouts saved'}</p>${S.log.length ? `<p>This week: ${cal(week)} burned</p>` : ''}</div></header><div class="in">${S.log.length ? `<h2>Your progress</h2>
      <div class="row picks"><label class="f">Show<select id="show"></select></label><label class="f">Time<select id="span"></select></label></div>
      <p id="read" role="status"></p><div id="graph" tabindex="0" role="group" aria-label="Progress graph. Use the left and right arrow keys to read each value."></div>
      <details><summary>See the numbers</summary><ul class="list" id="rows"></ul></details>
      <div class="row">${canShare() ? '<button class="main" id="share">Share graph</button>' : ''}<button id="png" ${canShare() ? '' : 'class="main"'}>Save graph as picture</button></div>
      <p class="soft small">Calories are estimates from your body weight and the sets you completed. The real number can be quite different.</p><h2>All workouts</h2>` : ''}${S.log.length ? S.log.slice().reverse().map(l =>
      `<h3 class="day">${pct(l)}% complete, ${cal(burned(l))}</h3><p class="soft">${nice(l.on)}, ${esc(l.name)}</p><ul class="list">${l.items.filter(i => i.kind !== 'time' || i.done).map(i => `<li><span>${esc(i.name)}</span><span>${i.kind === 'time' ? 'Done' : `${Number(i.done) || 0} of ${Number(i.sets)} sets${i.weight ? `, ${esc(i.weight)} ${esc(i.unit)}` : ''}`}</span></li>`).join('')}</ul>`).join('')
      : '<h2>Nothing here yet</h2><p>When you finish a workout, it is saved here with the weights you used, your calories and a graph.</p>'}</div>`;
    if (S.log.length) graph();
  }
  function me() {
    const p = S.profile, a = S.answers, imp = p.units === 'imperial', inch = Math.round(p.cm / 2.54);
    const names = { dumbbells: 'Dumbbells', bench: 'Bench', treadmill: 'Treadmill', gym: 'Full gym', knees: 'Knees', shoulders: 'Shoulders', back: 'Lower back', wrists: 'Wrists' };
    const rows = [['Date of birth', from(p.dob).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })], ['Age', age(p.dob)],
      ['Height', imp ? `${Math.floor(inch / 12)} ft ${inch % 12} in` : Math.round(p.cm) + ' cm'], ['Body weight', Math.round(p.kg * (imp ? LB : 1) * 10) / 10 + ' ' + unit()],
      ['Goal', FitPlan.GOALS[a.goal].label], ['Experience', ['New', 'Under 1 year', '1 year or more'][a.level]], ['Workout length', a.minutes + ' minutes'],
      ['Equipment', a.equipment.map(x => names[x]).join(', ') || 'Body weight only'], ['Areas to protect', a.protect.map(x => names[x]).join(', ') || 'None']];
    app.innerHTML = `<header class="hero"><div class="in"><h1>${esc(p.name)}</h1><p>Your details stay on this phone.</p></div></header><div class="in"><ul class="list">${rows.map(([k, v]) => `<li><span>${k}</span><span>${esc(v)}</span></li>`).join('')}</ul>
      <p><button class="main wide" id="edit">Change my details or plan</button></p>
      <h2>Backup</h2><p>Clearing your browser data erases everything here. Save a backup file now and then. It holds your personal details, so keep it private.</p>
      <div class="row"><button id="out">Save backup</button><button id="in">Restore backup</button></div><input id="pick" type="file" hidden>
      <h2>Start over</h2><button class="wide" id="wipe">Erase everything on this phone</button>
      <p class="soft small" style="margin-top:28px">For adults 18 and over. Not medical advice.</p></div>`;
    $('#edit').onclick = () => { dropDraft(); go('setup/1'); };
    $('#out').onclick = () => file(`fitplan-backup-${ymd(new Date())}.json`, JSON.stringify(S), 'application/json');
    restoreButton();
    $('#wipe').onclick = () => {
      if (!confirm('Erase your details, plan and all records? This cannot be undone.')) return;
      hideTimer(); S = blank(); localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-damaged'); dropDraft(); go('setup/1');
    };
  }

  function restoreButton() {
    $('#in').onclick = () => $('#pick').click();
    $('#pick').onchange = async e => {
      e.stopPropagation();
      let s = null; try { s = check(JSON.parse(await e.target.files[0].text())); } catch (x) {}
      e.target.value = '';
      if (!s || !s.profile) return toast('That file is not a FitPlan backup.');
      if (S.profile && !confirm('Replace everything in the app now with this backup?')) return;
      S = s; hideTimer(); save(); dropDraft(); go('today'); toast('Backup restored.');
    };
  }

  // ---------- Moving between screens ----------
  const VIEWS = { today, workout, week, records, me };
  function go(r) { if (location.hash === '#' + r) show(); else location.hash = r; }
  function show() {
    let [r, n] = location.hash.slice(1).split('/');
    if (r !== 'setup' && !S.profile) { r = 'setup'; n = 1; }
    if (r !== 'setup' && !VIEWS[r]) r = 'today';
    const nav = $('#nav'); nav.hidden = r === 'setup';
    nav.innerHTML = [['today', 'Today'], ['week', 'Week'], ['records', 'Records'], ['me', 'Me']].map(([k, t]) => `<a href="#${k}" ${k === r || (k === 'today' && r === 'workout') ? 'aria-current="page"' : ''}>${t}</a>`).join('');
    r === 'setup' ? setup(Number(n)) : VIEWS[r]();
    scrollTo(0, 0); app.focus({ preventScroll: true });
  }
  // A workout left open from an earlier day is saved as it was.
  function tidy() { if (S.active && S.active.on < ymd(new Date())) { finish(true); return true; } }
  addEventListener('hashchange', show);
  let seen = ymd(new Date());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    awake(); drawTimer();
    const t = ymd(new Date());
    if (t !== seen) { seen = t; if (!location.hash.startsWith('#setup')) { tidy(); show(); } }
  });
  tidy(); show();
  if (broken) toast('Your saved data could not be read. If you have a backup, set up again and then restore it.');
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
