'use strict';
/* Gym Log: one page, data stays in this browser (localStorage). */
const KEY = 'gymlog.v1';

const EX = [
  { id: 'legpress', name: 'Leg press', step: 10, lo: 8, hi: 12, main: true,
    cue: 'Feet shoulder-width. Lower until knees are about 90°. Hips and lower back stay on the pad. Do not lock the knees hard at the top.' },
  { id: 'row', name: 'Chest-supported row (machine)', start: 50, step: 5, lo: 8, hi: 12, main: true,
    cue: 'Chest on the pad. Pull the elbows back and squeeze the shoulder blades together. Do not shrug toward the ears.' },
  { id: 'press', name: 'Machine chest press', start: 40, step: 5, lo: 8, hi: 12, main: true,
    cue: 'Handles at mid-chest height. Shoulder blades back. No shrugging.' },
  { id: 'curl', name: 'Seated leg curl', start: 40, step: 5, lo: 8, hi: 12,
    cue: 'Pad just above the heels. Slow on the way back up.' },
  { id: 'pulldown', name: 'Lat pulldown (to the front)', start: 50, step: 5, lo: 8, hi: 12,
    cue: 'Pull the bar to the upper chest, never behind the neck. Lean back only a little. Do not shrug toward the ears.' },
  { id: 'latraise', name: 'Lateral raise (light dumbbells)', start: 5, step: 2.5, lo: 8, hi: 15,
    cue: 'Stand tall, a light dumbbell in each hand. Raise the arms out to the sides and a little forward, up to shoulder height or lower if it pinches, thumbs slightly up, then lower slowly. No swinging, no shrugging toward the ears. Weight is per hand. Go lighter or skip it if it makes the pain worse.' },
  { id: 'deadbug', name: 'Dead bug', noWeight: true, lo: 6, hi: 10,
    cue: 'On your back, lower opposite arm and leg slowly (3 seconds). Reps are per side. Lower back stays on the floor.' }
];
const LADDER = [
  { r: 6, h: 60, e: 120 }, { r: 4, h: 120, e: 120 }, { r: 3, h: 180, e: 180 },
  { r: 4, h: 180, e: 180 }, { r: 4, h: 240, e: 180 }
];
const CARDIO_DEF = { tread: { speed: 3.0, incline: 4 }, bike: { level: 5, watts: 80 } };
const DAY = 86400000;

let S = null; /* loaded at the bottom, after every helper exists */
let tab = 'today';
let tick = null, lastPhase = -1, audio = null, wake = null, waking = false, restBeeped = true;

/* ---------- storage ---------- */
function fresh() {
  return { v: 1, next: 'S', sessions: [], cur: null, checkins: [], walks: {}, notes: {}, steps: {}, lastBackup: 0,
    set: { legpress: 'plate', rest: 90, machine: 'tread', intStep: 0, hideTip: false } };
}
function num0(x, def, min, max) { x = Number(x); if (!isFinite(x)) return def; return Math.min(max, Math.max(min, x)); }
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const obj = (o) => o && typeof o === 'object' && !Array.isArray(o);
/* Rebuild saved or imported data field by field, so a bad file cannot crash the page or inject HTML. */
function clean(d) {
  if (!obj(d) || d.v !== 1 || !Array.isArray(d.sessions)) return null;
  const o = fresh();
  o.next = d.next === 'C' ? 'C' : 'S';
  o.lastBackup = num0(d.lastBackup, 0, 0, 4e12);
  const base = (s) => ({ type: s.type, t: num0(s.t, Date.now(), 0, 4e12), date: isDate(s.date) ? s.date : day(num0(s.t, Date.now(), 0, 4e12)),
    neck: s.neck == null ? null : Math.round(num0(s.neck, 0, 0, 10)), tingle: s.tingle === true ? true : (s.tingle === false ? false : null) });
  d.sessions.slice(-3000).forEach((s) => {
    if (!obj(s)) return;
    if (s.type === 'S' && obj(s.ex)) {
      const b = base(s); b.lp = s.lp === 'stack' ? 'stack' : 'plate'; b.ex = {};
      EX.forEach((ex) => {
        const a = s.ex[ex.id]; if (!Array.isArray(a)) return;
        const sets = a.slice(0, 6).filter(obj).map((x) => ({ w: num0(x.w, 0, 0, 2000), r: Math.round(num0(x.r, 0, 0, 200)) }))
          .filter((x) => x.r > 0 && (x.w > 0 || zeroOk(ex, b.lp)));
        if (sets.length) b.ex[ex.id] = sets;
      });
      if (Object.keys(b.ex).length) o.sessions.push(b);
    } else if (s.type === 'C') {
      const b = base(s);
      b.mode = s.mode === 'int' ? 'int' : 'easy'; b.machine = s.machine === 'bike' ? 'bike' : 'tread';
      b.min = Math.round(num0(s.min, 0, 0, 600)); b.feel = Math.round(num0(s.feel, 4, 1, 10));
      if (b.machine === 'tread') { b.speed = num0(s.speed, 3, 0, 15); b.incline = num0(s.incline, 0, 0, 40); }
      else { b.level = num0(s.level, 0, 0, 100); b.watts = num0(s.watts, 0, 0, 2000); }
      if (b.mode === 'int') b.intStep = Math.round(num0(s.intStep, 0, 0, LADDER.length - 1));
      if (b.min > 0) o.sessions.push(b);
    }
  });
  if (Array.isArray(d.checkins)) d.checkins.slice(-600).forEach((c) => {
    if (obj(c) && isDate(c.date) && num0(c.lb, 0, 0, 1500) > 0) o.checkins.push({ date: c.date, lb: num0(c.lb, 0, 0, 1500), waist: c.waist ? num0(c.waist, 0, 0, 120) : null });
  });
  if (obj(d.walks)) Object.keys(d.walks).slice(-3000).forEach((k) => { if (isDate(k)) o.walks[k] = 1; });
  EX.forEach((ex) => {
    if (obj(d.notes) && typeof d.notes[ex.id] === 'string') o.notes[ex.id] = d.notes[ex.id].slice(0, 80);
    if (obj(d.steps) && d.steps[ex.id] != null && num0(d.steps[ex.id], 0, 0, 100) > 0) o.steps[ex.id] = num0(d.steps[ex.id], 0, 0, 100);
  });
  if (obj(d.set)) {
    o.set.legpress = d.set.legpress === 'stack' ? 'stack' : 'plate';
    o.set.rest = [60, 90, 120].indexOf(Number(d.set.rest)) >= 0 ? Number(d.set.rest) : 90;
    o.set.machine = d.set.machine === 'bike' ? 'bike' : 'tread';
    o.set.intStep = Math.round(num0(d.set.intStep, 0, 0, LADDER.length - 1));
    o.set.hideTip = d.set.hideTip === true;
  }
  const c = d.cur;
  if (obj(c) && c.type === 'S' && obj(c.ex)) {
    const k = { type: 'S', start: num0(c.start, Date.now(), 0, 4e12), lp: c.lp === 'stack' ? 'stack' : 'plate', ex: {}, tips: {},
      neck: Math.round(num0(c.neck, 0, 0, 10)), tingle: c.tingle === true ? true : (c.tingle === false ? false : null), restEnd: num0(c.restEnd, 0, 0, 4e12) };
    let ok = true;
    EX.forEach((ex) => {
      const a = c.ex[ex.id];
      if (!Array.isArray(a) || !a.length) { /* an exercise added by an update: keep the running workout, add the new one */
        k.ex[ex.id] = [0, 1].map(() => ({ w: ex.noWeight ? 0 : (ex.start || 0), r: ex.lo + 2, done: false }));
        k.tips[ex.id] = 'New exercise in this version: the weight is a guess. Start light.'; return;
      }
      k.ex[ex.id] = a.slice(0, 6).filter(obj).map((x) => ({ w: num0(x.w, 0, 0, 2000), r: num0(x.r, 0, 0, 200), done: x.done === true }));
      k.tips[ex.id] = obj(c.tips) && typeof c.tips[ex.id] === 'string' ? c.tips[ex.id].slice(0, 400) : '';
      if (!k.ex[ex.id].length) ok = false;
    });
    if (ok) o.cur = k;
  } else if (obj(c) && c.type === 'C') {
    const t = obj(c.timer) ? c.timer : {};
    o.cur = { type: 'C', start: num0(c.start, Date.now(), 0, 4e12), mode: c.mode === 'int' ? 'int' : 'easy', lastWasInt: c.lastWasInt === true,
      machine: c.machine === 'bike' ? 'bike' : 'tread', min: c.min == null || c.min === '' ? null : num0(c.min, 0, 0, 600), feel: c.feel == null ? null : num0(c.feel, 4, 1, 10),
      speed: num0(c.speed, 3, 0, 15), incline: num0(c.incline, 4, 0, 40), level: num0(c.level, 5, 0, 100), watts: num0(c.watts, 80, 0, 2000),
      timer: { on: t.on === true, at: num0(t.at, Date.now(), 0, 4e12), acc: num0(t.acc, 0, 0, 1e9) },
      neck: Math.round(num0(c.neck, 0, 0, 10)), tingle: c.tingle === true ? true : (c.tingle === false ? false : null) };
    if (o.cur.mode === 'int') o.cur.machine = 'bike';
  }
  return o;
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); const d = clean(JSON.parse(raw)); if (d) return d; } catch (e) {}
  try { if (raw) localStorage.setItem(KEY + '.bad', raw); } catch (e) {} /* keep unreadable data instead of dropping it */
  return fresh();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch (e) { alert('Could not save on this phone (' + e.message + '). Do not close the page; free some space and try again.'); return false; }
}

const $ = (q) => document.querySelector(q);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
function day(t) { const d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function clock(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); }
const fmt = (n) => esc((Math.round(Number(n) * 100) / 100).toString());
const done = (type) => S.sessions.filter((x) => x.type === type);
const standalone = () => !!navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

/* ---------- plan logic ---------- */
const lpNow = () => (S.cur && S.cur.type === 'S' ? S.cur.lp : S.set.legpress);
function startOf(ex) { return ex.id === 'legpress' ? (lpNow() === 'plate' ? 90 : 100) : ex.start; }
function stepOf(ex) { return S.steps[ex.id] || ex.step; }
const BREAK = 10; /* days away after which the next workout is made lighter */
function away(type) {
  for (let i = S.sessions.length - 1; i >= 0; i--) if (!type || S.sessions[i].type === type) return (Date.now() - S.sessions[i].t) / DAY;
  return 0;
}
function setCount(ex) { if (!ex.main) return 2; return S.sessions.filter((s) => s.type === 'S' && s.ex[ex.id]).length < 4 ? 2 : 3; }
const zeroOk = (ex, lp) => !!ex.noWeight || (ex.id === 'legpress' && lp === 'plate'); /* the empty sled is a real load */
function lastOf(id) {
  for (let i = S.sessions.length - 1; i >= 0; i--) {
    const s = S.sessions[i];
    if (s.type !== 'S' || !s.ex[id] || !s.ex[id].length) continue;
    if (id === 'legpress' && s.lp !== lpNow()) continue;
    return s.ex[id];
  }
  return null;
}
function suggest(ex) {
  const last = lastOf(ex.id), n = setCount(ex), step = stepOf(ex);
  const fill = (v) => Array(n).fill(v);
  if (!last) {
    return { w: ex.noWeight ? 0 : startOf(ex), reps: fill(ex.noWeight ? ex.lo : ex.lo + 2),
      note: ex.noWeight ? 'Start with ' + ex.lo + ' slow reps per side.'
        : 'First time: this number is a guess, your machine may differ. Set 1 is a test. If you reach ' + ex.hi + ' with 4 or more reps left, go up one step. If you cannot reach ' + ex.lo + ' with good form, go down' + (ex.id === 'legpress' ? ' (the empty sled is fine)' : '') + '. Then log what you really did.' };
  }
  const reps = last.map((x) => x.r), low = Math.min.apply(null, reps);
  const plus = () => fill(0).map((_, i) => Math.max(ex.lo, Math.min(ex.hi, (reps[i] != null ? reps[i] : reps[reps.length - 1]) + (reps[i] != null ? 1 : 0))));
  if (ex.noWeight) {
    if (low >= ex.hi) return { w: 0, reps: fill(ex.hi), note: 'You are at ' + ex.hi + ' per side: stay there and make each rep slower.' };
    return { w: 0, reps: plus(), note: 'Aim for the reps shown: one more per side than last time.' };
  }
  const w = last[last.length - 1].w, same = last.every((x) => x.w === w);
  const fl = zeroOk(ex, lpNow()) ? -1 : 0;
  if (away('S') > BREAK && w - step <= fl) {
    return { w: w, reps: fill(ex.lo), note: 'Back after a break: same weight as last time (' + fmt(w) + ' lb), fewer reps today.' };
  }
  if (!same && away('S') <= BREAK) {
    return { w: w, reps: fill(Math.max(ex.lo, Math.min(ex.hi, reps[reps.length - 1]))), note: 'You changed weight during the last workout. Do every set at ' + fmt(w) + ' lb today.' };
  }
  if (away('S') > BREAK && w - step > fl) {
    return { w: w - step, reps: fill(ex.lo + 2), note: 'Back after a break: one step lighter today, on purpose (' + fmt(w) + ' lb last time).' };
  }
  if (low >= ex.hi && last.length >= n) {
    return { w: w + step, reps: fill(ex.lo),
      note: 'You hit ' + ex.hi + ' on every set at ' + fmt(w) + ' lb. If the form was clean and nothing hurt, go up to ' + fmt(w + step) + ' lb (or the smallest step you have) and aim for ' + ex.lo + ' or more. If not, repeat ' + fmt(w) + ' lb.' };
  }
  if (low >= ex.hi) {
    return { w: w, reps: fill(ex.hi).map((r, i) => (i < last.length ? r : ex.lo + 2)), note: ex.main && n === 3 && last.length === 2 ? 'Same weight (' + fmt(w) + ' lb), but now 3 sets. The new set will be harder: that is normal.'
        : 'Same weight (' + fmt(w) + ' lb). Do all ' + n + ' sets today before going heavier.' };
  }
  if (reps[0] <= ex.lo - 2 && w - step > fl) {
    return { w: w - step, reps: fill(ex.lo + 2), note: 'Set 1 was well under ' + ex.lo + ' reps at ' + fmt(w) + ' lb: go down one step today.' };
  }
  return { w: w, reps: plus(), note: 'Same weight as last time (' + fmt(w) + ' lb × ' + reps.join(', ') + '). Aim for the reps shown: one more per set.' };
}
function cardioTarget() {
  let t = 25, k = 0;
  S.sessions.forEach((s) => { if (s.type === 'C' && s.mode !== 'int' && s.min >= t) { k++; if (k % 2 === 0) t = Math.min(45, t + 5); } });
  return t;
}
function cardioGoal() { const t = cardioTarget(); return away('C') > BREAK ? Math.max(25, t - 10) : t; }
function intTotal(step) { return phases(step).reduce((a, p) => a + p.s, 0); }
function intervalsOpen() { return S.sessions.filter((x) => x.type === 'C' && x.min >= 25 && Date.now() - x.t < 56 * DAY).length >= 8; }
/* Hard minutes of an interval session: vigorous minutes count twice toward the weekly total. */
function hardMin(s) {
  if (s.type !== 'C' || s.mode !== 'int') return 0;
  let left = (s.min || 0) * 60, hard = 0;
  phases(s.intStep).forEach((p) => { const d = Math.min(left, p.s); if (p.k === 'hard') hard += d; left -= d; });
  return Math.round(hard / 60);
}
const WALK = 15;
function phases(step) {
  const L = LADDER[step] || LADDER[0], p = [{ n: 'Warm-up, easy', s: 600, k: 'easy' }];
  for (let i = 1; i <= L.r; i++) {
    p.push({ n: 'HARD ' + i + ' of ' + L.r, s: L.h, k: 'hard' });
    if (i < L.r) p.push({ n: 'Easy', s: L.e, k: 'easy' });
  }
  p.push({ n: 'Cool-down, easy', s: 300, k: 'easy' });
  return p;
}
const ladderName = (i) => { const L = LADDER[i] || LADDER[0]; return L.r + ' × ' + L.h / 60 + ' min hard, ' + L.e / 60 + ' min easy'; };
function lastCardio(machine, mode) {
  for (let i = S.sessions.length - 1; i >= 0; i--) { const s = S.sessions[i]; if (s.type === 'C' && s.machine === machine && s.mode === mode) return s; }
  return null;
}
function lastNeck() { for (let i = S.sessions.length - 1; i >= 0; i--) if (S.sessions[i].neck != null) return S.sessions[i].neck; return 0; }
function nextFromHistory() { const l = S.sessions[S.sessions.length - 1]; return l && l.type === 'S' ? 'C' : 'S'; }

/* ---------- sessions ---------- */
function startStrength() {
  const cur = { type: 'S', start: Date.now(), lp: S.set.legpress, ex: {}, tips: {}, neck: lastNeck(), tingle: null, restEnd: 0 };
  S.cur = cur;
  EX.forEach((ex) => {
    const g = suggest(ex);
    cur.tips[ex.id] = g.note;
    cur.ex[ex.id] = g.reps.map((r) => ({ w: g.w, r: r, done: false }));
  });
  save(); render(); window.scrollTo(0, 0); keepAwake();
}
function startCardio() {
  const lastWasInt = (done('C').slice(-1)[0] || {}).mode === 'int';
  if (away('C') > BREAK) S.set.intStep = Math.max(0, S.set.intStep - 1);
  S.cur = { type: 'C', start: Date.now(), mode: 'easy', lastWasInt: lastWasInt, machine: S.set.machine, min: null, feel: 5,
    timer: { on: false, at: 0, acc: 0 }, neck: lastNeck(), tingle: null };
  fillCardio(); save(); render(); window.scrollTo(0, 0); keepAwake();
}
function fillCardio() {
  const c = S.cur, l = lastCardio(c.machine, c.mode) || (c.mode === 'int' ? lastCardio('bike', 'easy') : null) || {}, d = CARDIO_DEF[c.machine];
  if (c.machine === 'tread') { c.speed = l.speed != null ? l.speed : d.speed; c.incline = l.incline != null ? l.incline : d.incline; }
  else { c.level = l.level != null ? l.level : d.level; c.watts = l.watts != null ? l.watts : d.watts; }
  c.feel = c.mode === 'int' ? null : 5;
}
function elapsed() { const t = S.cur && S.cur.timer; if (!t) return 0; return (t.acc + (t.on ? Date.now() - t.at : 0)) / 1000; }
function finish() {
  const c = S.cur; if (!c) return;
  const out = { type: c.type, date: day(c.start), t: c.start, neck: Math.round(num0(c.neck, 0, 0, 10)), tingle: c.tingle };
  if (c.type === 'S') {
    out.lp = c.lp; out.ex = {}; let any = false;
    EX.forEach((ex) => {
      const sets = c.ex[ex.id].filter((x) => x.done).map((x) => ({ w: num0(x.w, 0, 0, 2000), r: Math.round(num0(x.r, 0, 0, 200)) }))
        .filter((x) => x.r > 0 && (x.w > 0 || zeroOk(ex, c.lp)));
      if (sets.length) { out.ex[ex.id] = sets; any = true; }
    });
    if (!any) { if (confirm('No sets are ticked. Throw this workout away?')) { S.cur = null; S.next = nextFromHistory(); save(); stopAll(); render(); } return; }
  } else {
    const el = c.mode === 'int' ? Math.min(elapsed(), intTotal(S.set.intStep)) : elapsed();
    out.mode = c.mode; out.machine = c.machine;
    out.min = c.min != null && c.min !== '' ? Math.round(num0(c.min, 0, 0, 600)) : Math.floor(el / 60);
    if (!out.min) { alert('Enter the minutes you did (or use the timer).'); return; }
    if (c.mode === 'int' && c.feel == null) { alert('Enter how hard it felt (1–10) before you finish.'); return; }
    out.feel = Math.round(num0(c.feel == null ? 4 : c.feel, 4, 1, 10));
    if (c.machine === 'tread') { out.speed = num0(c.speed, 0, 0, 15); out.incline = num0(c.incline, 0, 0, 40); } else { out.level = num0(c.level, 0, 0, 100); out.watts = num0(c.watts, 0, 0, 2000); }
    if (c.mode === 'int') out.intStep = S.set.intStep;
  }
  const prevNext = S.next;
  S.sessions.push(out); S.next = c.type === 'S' ? 'C' : 'S'; S.cur = null;
  if (!save()) { S.sessions.pop(); S.next = prevNext; S.cur = c; return; }
  stopAll(); render(); window.scrollTo(0, 0);
}
function neckAlert() {
  const a = S.sessions[S.sessions.length - 1], b = S.sessions[S.sessions.length - 2];
  if (!a) return '';
  let ti = -1; for (let i = S.sessions.length - 1; i >= 0; i--) if (S.sessions[i].tingle === true) { ti = i; break; }
  if (ti >= 0 && S.sessions.slice(ti + 1).filter((x) => x.tingle === false).length < 2) return 'You logged tingling or numbness in the arm on ' + S.sessions[ti].date + '. Skip the upper-body lifts and see a doctor or physio before the next strength day. (This note stays until two later workouts are logged with "No".)';
  if (b && a.neck != null && b.neck != null && a.neck - b.neck >= 2) return 'Your neck/shoulder score went up from ' + b.neck + ' to ' + a.neck + '. Go lighter or use a shorter range on whatever set it off, and check again tomorrow. If it keeps rising or stays up, see a doctor or physio.';
  return '';
}

/* ---------- views ---------- */
function num(bind, val, step, min, max) {
  return '<div class="step"><button data-act="dec" aria-label="less">−</button>' +
    '<input type="number" inputmode="decimal" min="' + (min || 0) + '" max="' + (max || 2000) + '" step="any" data-bind="' + bind + '" data-step="' + step + '" data-min="' + (min || 0) + '" data-max="' + (max || 2000) + '" value="' + (val == null ? '' : esc(val)) + '">' +
    '<button data-act="inc" aria-label="more">+</button></div>';
}
function neckCard() {
  const c = S.cur;
  return '<div class="card"><h3>Left neck / shoulder right now</h3><p class="muted">0 = nothing, 10 = worst</p>' +
    '<div class="row"><input type="range" min="0" max="10" step="1" data-bind="neck" value="' + esc(c.neck) + '"><b id="neckv" style="width:34px;text-align:right">' + esc(c.neck) + '</b></div>' +
    '<div class="row"><span class="lab">Tingling or numbness in the arm?</span><div class="seg"><button class="small ' + (c.tingle === false ? 'on' : '') + '" data-act="tingle" data-v="0">No</button><button class="small ' + (c.tingle === true ? 'on' : '') + '" data-act="tingle" data-v="1">Yes</button></div></div>' +
    (c.tingle === true ? '<div class="warn">Stop the upper-body lifts for today. See a doctor or physio before the next strength day. New weakness, a clumsy hand, trouble walking, or bladder or bowel changes: get seen urgently. With chest pressure or unusual breathlessness: call 911.</div>' : '') + '</div>';
}
function viewHome() {
  const ws = weekStart(), wk = S.sessions.filter((x) => x.t >= ws);
  const mins = wk.filter((x) => x.type === 'C').reduce((a, x) => a + (x.min || 0) + hardMin(x), 0) +
    WALK * Object.keys(S.walks).filter((d) => new Date(d + 'T12:00').getTime() >= ws).length;
  const dots = [0, 1, 2, 3].map((i) => '<span class="dot ' + (i < wk.length ? 'f' : '') + '"></span>').join('');
  const nx = S.next, walked = !!S.walks[day()], al = neckAlert();
  const doneToday = S.sessions.some((x) => x.date === day());
  let h = '<h1>Gym Log</h1><div class="dots">' + dots + '<span class="muted">' + Math.min(wk.length, 4) + ' of 4 this week · ' + mins + ' heart min (goal 150+)</span></div>';
  if (al) h += '<div class="warn">' + esc(al) + '</div>';
  if (!standalone() && !S.set.hideTip) h += '<div class="tip"><b>Do this before your first workout:</b> iPhone: Share → <b>Add to Home Screen</b> (Android: menu → Add to Home screen). Then always open Gym Log from that icon. The icon keeps its own log, separate from the browser tab, and it is not cleared after a week.<br><button class="small ghost" data-act="hidetip" style="margin-top:6px">Got it</button></div>';
  if (S.sessions.length >= 3 && Date.now() - S.lastBackup > 14 * DAY) h += '<div class="tip">Your log lives only on this phone. <button class="small" data-act="export">Save a backup</button></div>';
  if (S.sessions.length && away() > BREAK) h += '<div class="tip"><b>Welcome back.</b> The next strength and cardio days are lighter on purpose. Build back up over a week or two.</div>';
  if (doneToday) h += '<div class="tip">Done for today. Next up: ' + (nx === 'S' ? 'Strength' : 'Cardio') + '.</div>';
  h += '<div class="card"><p class="muted">Next workout</p><h3>' + (nx === 'S' ? 'Strength (full body, about 45 min)' : 'Cardio (moderate, ' + cardioGoal() + ' min)') + '</h3>' +
    '<button class="big" data-act="start" data-v="' + nx + '">Start ' + (nx === 'S' ? 'strength' : 'cardio') + '</button>' +
    '<button class="ghost small" data-act="start" data-v="' + (nx === 'S' ? 'C' : 'S') + '">Do ' + (nx === 'S' ? 'cardio' : 'strength') + ' instead</button></div>';
  h += '<div class="card ' + (walked ? 'done' : '') + '"><div class="row"><span class="lab"><b style="color:#e8ecf1">' + WALK + '-minute brisk walk today</b><br>Brisk = breathing faster, you can talk but not sing. Indoors counts. After a meal is a handy time.</span><button class="' + (walked ? 'on' : '') + '" data-act="walk">' + (walked ? '✓ Done' : 'Tick') + '</button></div></div>';
  if (!S.sessions.length) h += '<div class="tip">New here? Open <b>Plan</b> for the whole plan and your starting weights.</div>';
  h += '<p class="muted">Missed a day? Just do the next one. No catching up needed.</p>';
  return h;
}
function viewStrength() {
  const c = S.cur, al = neckAlert();
  let h = '<h1>Strength</h1>' + (al ? '<div class="warn">' + esc(al) + '</div>' : '') +
    '<div class="tip">Warm up first: 5 min easy bike, then one light set of leg press and of the row (about half the weight). Stop every set with 1–3 reps left in you.<br>Arm tingling, numbness or weakness today? Skip the upper-body lifts and get it checked.<br><b>✓ logs the numbers shown.</b> Change them first if you did something else.</div>';
  EX.forEach((ex) => {
    const sets = c.ex[ex.id], all = sets.every((x) => x.done);
    h += '<div class="card ' + (all ? 'done' : '') + '"><h3>' + esc(ex.name) + '</h3><p class="muted">' + sets.length + ' sets of ' + ex.lo + '–' + ex.hi + (ex.noWeight ? ' per side' : '') +
      (ex.id === 'legpress' ? ' · ' + (c.lp === 'plate' ? 'plates added, sled not counted' : 'pin machine') : '') + '</p>' +
      '<div class="tip">' + esc(c.tips[ex.id]) + '</div>';
    sets.forEach((st, i) => {
      h += '<div class="set ' + (st.done ? 'done' : '') + '"><div class="cap">Set ' + (i + 1) + (ex.noWeight ? ' · reps per side' : ' · lb × reps') + '</div><div class="row">' +
        (ex.noWeight ? '' : num('ex.' + ex.id + '.' + i + '.w', st.w, stepOf(ex), 0, 2000)) +
        num('ex.' + ex.id + '.' + i + '.r', st.r, 1, 0, 200) +
        '<button class="ok" data-act="done" data-ex="' + ex.id + '" data-i="' + i + '" aria-label="set done">✓</button></div></div>';
    });
    h += '<details><summary class="muted">How to do it · machine settings</summary><p class="muted">' + esc(ex.cue) + '</p>' +
      '<input type="text" maxlength="80" data-note="' + ex.id + '" placeholder="Seat / pin setting, e.g. seat 4" value="' + esc(S.notes[ex.id] || '') + '" class="note">' +
      (ex.noWeight ? '' : '<div class="row"><span class="lab">One step on this machine (lb)</span>' + num('step.' + ex.id, stepOf(ex), 2.5, 2.5, 50) + '</div>') + '</details></div>';
  });
  h += neckCard() + '<button class="big" data-act="finish">Finish workout</button><button class="ghost small" data-act="discard">Throw away this workout</button>';
  return h;
}
function viewCardio() {
  const c = S.cur, tgt = cardioGoal(), int = c.mode === 'int';
  let h = '<h1>Cardio</h1>';
  const li0 = S.sessions.slice().reverse().filter((x) => hardMin(x) > 0)[0], soon = !int && li0 && Date.now() - li0.t < 6 * DAY;
  if (soon) h += '<div class="tip">You did intervals on ' + esc(li0.date) + '. Keep today moderate: intervals once a week at most.</div>';
  else if (int || intervalsOpen()) {
    h += '<div class="seg"><button class="' + (!int ? 'on' : '') + '" data-act="mode" data-v="easy">Steady</button><button class="' + (int ? 'on' : '') + '" data-act="mode" data-v="int">Intervals (optional)</button></div>';
  }
  if (!int) {
    h += '<div class="seg" style="margin-top:8px"><button class="' + (c.machine === 'tread' ? 'on' : '') + '" data-act="machine" data-v="tread">Incline walk</button><button class="' + (c.machine === 'bike' ? 'on' : '') + '" data-act="machine" data-v="bike">Bike</button></div>';
    h += '<div class="tip">Goal today: <b>' + tgt + ' min</b>, moderate: breathing faster, you can talk but could not sing (effort 5–6 of 10). Cannot talk → slow down. Could sing → speed up or add incline. ' + (c.machine === 'tread' ? 'Do not lean on the rails: lower the speed or incline instead.' : 'Pedal at 70–90 rpm.') + '</div>';
  } else {
    const li = lastCardio('bike', 'int');
    h += '<div class="tip">Bike only. 10 min warm-up, then the rounds, then 5 min cool-down. Hard = 7–8 of 10, only a few words at a time, never all-out. Repeat a step until it feels controlled.<br><b>Stop at once and call 911</b> for chest pressure, new pain spreading to the jaw, neck or arm, or unusual breathlessness, especially with sweating, nausea or light-headedness.</div>' +
      '<div class="row"><span class="lab">' + esc(ladderName(S.set.intStep)) + '</span><button class="small" data-act="ladder" data-v="-1">Easier</button><button class="small" data-act="ladder" data-v="1">Harder</button></div>';
    if (li && li.intStep === S.set.intStep && li.feel <= 6 && li.min >= intTotal(li.intStep) / 60 && S.set.intStep < LADDER.length - 1) h += '<div class="tip">Last time this step felt ' + fmt(li.feel) + '/10. You can tap <b>Harder</b> today.</div>';
    else if (li && li.feel >= 9) h += '<div class="tip">Last time felt ' + fmt(li.feel) + '/10: that is too hard. Lower the resistance or tap <b>Easier</b>.</div>';
  }
  h += '<div class="card"><div class="phase" id="phase"></div><div class="clock" id="clock">0:00</div>' +
    '<button class="big" data-act="timer" id="tbtn">Start timer</button><button class="ghost small" data-act="treset">Reset timer</button>' +
    '<p class="muted">Keep the screen on and this page open: phones often mute the beep, so the screen also flashes. If the screen still turns off, set Auto-Lock to 5 min in the display settings of the phone.</p></div>';
  h += '<div class="card"><h3>What you did</h3>';
  if (c.machine === 'tread' && !int) {
    h += '<div class="row"><span class="lab">Speed (mph)</span>' + num('c.speed', c.speed, 0.1, 0, 15) + '</div><div class="row"><span class="lab">Incline (%)</span>' + num('c.incline', c.incline, 0.5, 0, 40) + '</div>';
  } else {
    h += '<div class="row"><span class="lab">Resistance level' + (int ? ' (hard parts)' : '') + '</span>' + num('c.level', c.level, 1, 0, 100) + '</div><div class="row"><span class="lab">Watts, if shown' + (int ? ' (hard parts)' : '') + '</span>' + num('c.watts', c.watts, 5, 0, 2000) + '</div>';
  }
  h += '<div class="row"><span class="lab">Minutes (blank = use timer)</span>' + num('c.min', c.min, 1, 0, 600) + '</div>' +
    '<div class="row"><span class="lab">' + (int ? 'How hard the hard parts felt (1–10)' : 'How hard it felt (1–10)') + '</span>' + num('c.feel', c.feel, 1, 1, 10) + '</div></div>';
  h += neckCard() + '<button class="big" data-act="finish">Finish cardio</button><button class="ghost small" data-act="discard">Throw away this workout</button>';
  return h;
}
function viewPlan() {
  const rows = EX.map((ex) => '<tr><td>' + esc(ex.name) + '</td><td>' + (ex.main ? '2, then 3' : '2') + ' × ' + ex.lo + '–' + ex.hi + '</td><td>' +
    (ex.noWeight ? ex.lo + ' per side' : (ex.id === 'legpress' ? '90 lb of plates (sled not counted), or 100 lb on a pin machine' : ex.start + ' lb' + (ex.id === 'latraise' ? ' per hand' : ''))) + '</td></tr>').join('');
  return '<h1>The plan</h1><p class="muted">Goals: a very healthy heart, a healthy amount of muscle, slow fat loss, and a calmer neck and shoulder. Strength days take about 40–50 min, cardio days 25–45 min.</p>' +
    '<div class="card"><h3>The week</h3><ul><li><b>Strength</b>, 2 days (e.g. Mon, Thu)</li><li><b>Cardio</b>, 2 days (e.g. Tue, Sat)</li><li><b>' + WALK + '-min brisk walk</b>, every day</li></ul><p class="muted">The app goes strength → cardio → strength → cardio. A missed day just shifts. Leave a day between the two strength days.</p></div>' +
    '<div class="card"><h3>Heart minutes</h3><ul><li>The health guidelines ask for <b>150–300 moderate minutes a week</b>. 150 is the floor, and more keeps helping.</li><li>Moderate = breathing faster, you can talk but could not sing (5–6 of 10).</li><li>Hard minutes (intervals) count double. The counter on the first page is an estimate.</li><li>Two cardio days plus the daily walk give about 155 min at the start and about 195 once cardio reaches 45 min.</li><li>Want more? Longer walks are the easiest way.</li></ul></div>' +
    '<div class="card"><h3>Strength day</h3><table><tr><th>Exercise</th><th>Sets × reps</th><th>First try</th></tr>' + rows + '</table>' +
    '<ul><li>The first numbers are guesses: machines differ a lot. Set 1 is a test, then you log what you really did.</li><li>Main lifts: 2 sets for the first 4 times, then 3.</li><li>Stop each set with 1–3 reps left. Rest about 90 s, longer if you need it.</li><li>All sets at the top number, clean form, no pain flare → next time one step heavier, aim for the bottom number.</li><li>Bad day → repeat last time. No catching up.</li><li>More than 10 days away → the app starts you one step lighter.</li></ul></div>' +
    '<div class="card"><h3>Cardio day</h3><ul><li>Incline walk: try about <b>3.0 mph at 4%</b> without leaning on the rails. Or bike: a level where you pedal 70–90 rpm (about 80 W). These are examples: adjust until the talk rule fits.</li><li>The talk rule beats any number: you can talk, you could not sing.</li><li>Start at 25 min. After every 2 sessions that reach the goal, the goal grows 5 min, up to 45.</li><li><b>Intervals</b> open after 8 cardio sessions of 25 min or more within 8 weeks. They are optional, on the bike, once a week at most. Once steady cardio feels comfortable, they are the most time-efficient way to raise heart fitness: 6 × 1 min hard first, building to 4 × 4 min.</li></ul></div>' +
    '<div class="card"><h3>Neck and shoulder</h3><ul><li><b>The pain has lasted weeks: book a doctor or physio visit</b> (student health counts). Keep moving meanwhile.</li><li>In trials with office workers (mostly women), targeted neck and shoulder strength training clearly reduced this kind of pain; general fitness training such as cycling helped much less. That is why the rows and the light lateral raises are here.</li><li>Avoid what brings on or worsens the pain. Go lighter or shorten the range first.</li><li>Not yet: overhead press, upright rows, heavy carries, hard rowing machine, dumbbell deadlifts. Light shrugs can come later, ideally with a physio’s OK.</li><li>Pulldown to the front only.</li><li>Pain down the arm, tingling, numbness or weakness → see a doctor or physio before lifting with the arms.</li><li>New weakness, a clumsy hand, trouble walking, bladder or bowel changes → get seen urgently.</li></ul></div>' +
    '<div class="card"><h3>Stop and call 911</h3><p class="muted">Chest pressure, new pain spreading to the jaw, neck or arm during effort, fainting, or unusual breathlessness, especially with sweating, nausea or light-headedness.</p></div>' +
    '<div class="card"><h3>Food and sleep</h3><ul><li>Protein: about 150 g a day.</li><li>For fat loss: start about 300–500 kcal a day under what you burn. Aim for an average of 0.5–1 lb a week and adjust by the trend over a few weeks. Do not cut harder: it costs muscle.</li><li>Sleep 7–9 hours.</li><li>Once a week: weight and waist, in <b>Me</b>. Waist goal: under half your height (under 35.5 in at 5′11″).</li></ul></div>' +
    '<div class="card"><h3>Later (not in the app yet)</h3><p class="muted">When the neck is calmer, a light dumbbell Romanian deadlift and a landmine press can be added, one at a time. Ask first.</p></div>' +
    '<p class="muted">General fitness guidance, not medical advice.</p>';
}
function viewHistory() {
  if (!S.sessions.length) return '<h1>History</h1><p class="muted">Nothing logged yet.</p>';
  let h = '<h1>History</h1><div class="card"><h3>Progress</h3><table>';
  EX.forEach((ex) => {
    const lp = ex.id === 'legpress';
    const all = S.sessions.filter((s) => s.type === 'S' && s.ex[ex.id] && (!lp || s.lp === S.set.legpress)); if (!all.length) return;
    const top = (s) => ex.noWeight ? fmt(Math.max.apply(null, s.ex[ex.id].map((x) => x.r))) + ' reps' : fmt(Math.max.apply(null, s.ex[ex.id].map((x) => x.w))) + ' lb';
    h += '<tr><td>' + esc(ex.name) + (lp ? (S.set.legpress === 'plate' ? ' (plates)' : ' (pin)') : '') + '</td><td>' + top(all[0]) + ' → <b>' + top(all[all.length - 1]) + '</b></td></tr>';
  });
  const cs = done('C').filter((x) => x.mode !== 'int'); if (cs.length) h += '<tr><td>Steady cardio</td><td>' + fmt(cs[0].min) + ' min → <b>' + fmt(cs[cs.length - 1].min) + ' min</b></td></tr>';
  h += '</table></div>';
  for (let i = S.sessions.length - 1; i >= Math.max(0, S.sessions.length - 60); i--) {
    const s = S.sessions[i];
    h += '<div class="card"><div class="row"><h3 style="flex:1">' + esc(s.date) + ' · ' + (s.type === 'S' ? 'Strength' : (s.mode === 'int' ? 'Intervals' : 'Cardio')) + '</h3><button class="ghost small" data-act="del" data-i="' + i + '">Delete</button></div>';
    if (s.type === 'S') {
      h += EX.filter((ex) => s.ex[ex.id]).map((ex) => '<p class="muted">' + esc(ex.name) + (ex.id === 'legpress' ? (s.lp === 'stack' ? ' (pin)' : ' (plates)') : '') + ': ' + (ex.noWeight ? s.ex[ex.id].map((x) => fmt(x.r)).join(', ') + ' per side'
        : s.ex[ex.id].map((x) => fmt(x.w) + '×' + fmt(x.r)).join(', ')) + '</p>').join('');
    } else {
      h += '<p class="muted">' + fmt(s.min) + ' min · ' + (s.machine === 'tread' ? fmt(s.speed) + ' mph at ' + fmt(s.incline) + '%' : 'bike level ' + fmt(s.level) + (s.watts ? ', ' + fmt(s.watts) + ' W' : '')) +
        (s.mode === 'int' ? ' · ' + esc(ladderName(s.intStep)) : '') + ' · felt ' + fmt(s.feel) + '/10</p>';
    }
    if (s.neck != null || s.tingle) h += '<p class="muted">Neck ' + (s.neck == null ? '–' : fmt(s.neck)) + '/10' + (s.tingle ? ' · tingling' : '') + '</p>';
    h += '</div>';
  }
  return h;
}
let ci = null;
function viewMe() {
  const last = S.checkins[S.checkins.length - 1] || {};
  if (!ci) ci = { lb: last.lb || null, waist: last.waist || null };
  let h = '<h1>Me</h1><div class="card"><h3>Weekly check-in</h3><p class="muted">Same morning each week. Waist: tape level, midway between your lowest rib and the top of your hip bone, after breathing out normally.</p>' +
    '<div class="row"><span class="lab">Weight (lb)</span>' + num('ci.lb', ci.lb, 0.5, 0, 1500) + '</div>' +
    '<div class="row"><span class="lab">Waist (in)</span>' + num('ci.waist', ci.waist, 0.25, 0, 120) + '</div>' +
    '<button class="big" data-act="checkin">Save check-in</button>';
  if (S.checkins.length) h += '<table><tr><th>Date</th><th>Weight</th><th>Waist</th><th></th></tr>' + S.checkins.slice(-10).reverse().map((c) =>
    '<tr><td>' + esc(c.date) + '</td><td>' + fmt(c.lb) + ' lb</td><td>' + (c.waist ? fmt(c.waist) + ' in' : '–') + '</td><td><button class="ghost small" data-act="delci" data-d="' + esc(c.date) + '">×</button></td></tr>').join('') + '</table>';
  h += '</div><div class="card"><h3>Settings</h3><p class="muted">Leg press machine (each kind keeps its own weights)</p><div class="seg"><button class="' + (S.set.legpress === 'plate' ? 'on' : '') + '" data-act="lp" data-v="plate">Plates (sled)</button><button class="' + (S.set.legpress === 'stack' ? 'on' : '') + '" data-act="lp" data-v="stack">Pin stack</button></div>' +
    '<p class="muted">Rest timer</p><div class="seg">' + [60, 90, 120].map((r) => '<button class="' + (S.set.rest === r ? 'on' : '') + '" data-act="rest" data-v="' + r + '">' + r + ' s</button>').join('') + '</div></div>';
  h += '<div class="card"><h3>Backup</h3><p class="muted">Your log lives only in this browser on this phone. Nobody else can see it, and the Home Screen icon is not a backup. Save a file now and then (iPhone: choose "Save to Files").</p>' +
    '<button data-act="export">Save backup file</button> <button data-act="import">Load backup</button><input type="file" id="file" accept="application/json,.json" hidden>' +
    '<p class="muted">' + S.sessions.length + ' workouts logged.' + (S.lastBackup ? ' Last backup: ' + esc(day(S.lastBackup)) + '.' : ' No backup yet.') + '</p></div>';
  return h;
}
function render() {
  let h;
  if (tab === 'today') h = S.cur ? (S.cur.type === 'S' ? viewStrength() : viewCardio()) : viewHome();
  else if (tab === 'plan') h = viewPlan();
  else if (tab === 'history') h = viewHistory();
  else h = viewMe();
  $('#app').innerHTML = h;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  paintTimer(true); paintRest(); loop();
}

/* ---------- timers, sound ---------- */
function unlockAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') { const p = audio.resume(); if (p && p.catch) p.catch(() => {}); }
  } catch (e) {}
}
function cue(n) {
  try {
    unlockAudio();
    for (let i = 0; i < (n || 1); i++) {
      const o = audio.createOscillator(), g = audio.createGain(); o.connect(g); g.connect(audio.destination);
      o.frequency.value = 880; g.gain.value = 0.25; o.start(audio.currentTime + i * 0.3); o.stop(audio.currentTime + i * 0.3 + 0.18);
    }
  } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate(n > 1 ? [200, 100, 200] : 200); } catch (e) {}
  document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 1200);
}
async function keepAwake() {
  if (!navigator.wakeLock || !S.cur || document.visibilityState !== 'visible' || waking || (wake && !wake.released)) return;
  waking = true;
  try { wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  waking = false;
  if (!S.cur) releaseWake();
}
function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
function startRest() { S.cur.restEnd = Date.now() + S.set.rest * 1000; restBeeped = false; save(); paintRest(); loop(); }
function restOn() { return !!(S.cur && S.cur.type === 'S' && S.cur.restEnd); }
function paintRest() {
  const el = $('#rest'); if (!restOn()) { el.hidden = true; return; }
  const left = (S.cur.restEnd - Date.now()) / 1000;
  if (left <= 0 && !restBeeped) { restBeeped = true; cue(2); }
  if (left < -20) { S.cur.restEnd = 0; save(); el.hidden = true; return; }
  if (tab !== 'today') { el.hidden = true; return; }
  if (!el.firstChild) el.innerHTML = '<span></span><button data-act="rest30">+30 s</button><button data-act="restskip">Skip</button>'; /* built once, so a tap is never lost */
  el.hidden = false; el.classList.toggle('over', left <= 0);
  const txt = left > 0 ? 'Rest ' + clock(left) : 'Go: next set';
  if (el.firstChild.textContent !== txt) el.firstChild.textContent = txt;
}
/* Works out the cardio phase (and beeps on a change) even when another tab is showing. */
function paintTimer(quiet) {
  const c = S.cur; if (!c || c.type !== 'C') { lastPhase = -1; return; }
  let el = elapsed(), idx, big, label, kind = 'easy';
  if (c.mode !== 'int') {
    const tgt = cardioGoal() * 60; idx = el >= tgt ? 1 : 0; big = clock(el); label = idx ? 'Goal reached' : clock(tgt - el) + ' to go';
  } else {
    const P = phases(S.set.intStep), total = intTotal(S.set.intStep);
    if (el >= total) {
      if (c.timer.on || c.timer.acc !== total * 1000) { c.timer = { on: false, at: 0, acc: total * 1000 }; save(); }
      el = total; idx = P.length; big = clock(total); label = 'Done. Tap Finish.';
    } else {
      let t = el, i = 0; while (t >= P[i].s) { t -= P[i].s; i++; }
      idx = i; big = clock(P[i].s - t); label = P[i].n; kind = P[i].k;
    }
  }
  if (!quiet && lastPhase !== -1 && idx !== lastPhase) cue(kind === 'hard' || label.indexOf('Done') === 0 || label === 'Goal reached' ? 2 : 1);
  lastPhase = idx;
  const ck = $('#clock'); if (!ck) return;
  ck.textContent = big; $('#phase').className = 'phase ' + kind; $('#phase').textContent = label;
  $('#tbtn').textContent = c.timer.on ? 'Pause' : (el > 0 ? 'Resume' : 'Start timer');
}
function running() { return restOn() || !!(S.cur && S.cur.type === 'C' && S.cur.timer.on); }
function loop() {
  if (running() && !tick) tick = setInterval(() => { paintRest(); paintTimer(); if (!running()) { clearInterval(tick); tick = null; } }, 250);
}
function stopAll() { $('#rest').hidden = true; lastPhase = -1; releaseWake(); }
function resetTimer() { S.cur.timer = { on: false, at: 0, acc: 0 }; S.cur.min = null; lastPhase = -1; }

/* ---------- backup ---------- */
function exportData() {
  const name = 'gym-log-' + day() + '.json', json = JSON.stringify(S);
  const mark = () => { S.lastBackup = Date.now(); save(); render(); };
  const download = () => {
    const u = URL.createObjectURL(new Blob([json], { type: 'application/json' })), l = document.createElement('a');
    l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); mark();
  };
  try {
    const f = new File([json], name, { type: 'application/json' });
    if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: 'Gym Log backup' }).then(mark).catch((e) => { if (!e || e.name !== 'AbortError') download(); });
      return;
    }
  } catch (e) {}
  download();
}

/* ---------- input ---------- */
function setBind(bind, raw) {
  const v = raw === '' ? null : Number(raw);
  if (v != null && !isFinite(v)) return;
  if (bind.startsWith('ci.')) { ci[bind.slice(3)] = v; return; }
  if (bind.startsWith('step.')) {
    const id = bind.slice(5); if (v && v > 0) S.steps[id] = Math.min(100, v); else delete S.steps[id];
    const ex = EX.filter((e) => e.id === id)[0];
    document.querySelectorAll('input[data-bind^="ex.' + id + '."][data-bind$=".w"]').forEach((i) => { i.dataset.step = stepOf(ex); });
    save(); return;
  }
  if (!S.cur) return;
  if (bind === 'neck') { S.cur.neck = v || 0; const n = $('#neckv'); if (n) n.textContent = S.cur.neck; }
  else if (bind.startsWith('ex.')) {
    const p = bind.split('.'), sets = S.cur.ex[p[1]], i = Number(p[2]); if (!sets || !sets[i]) return;
    sets[i][p[3]] = v == null ? 0 : v;
    if (p[3] === 'w') for (let j = i + 1; j < sets.length; j++) if (!sets[j].done) {
      sets[j].w = sets[i].w; const o = document.querySelector('input[data-bind="ex.' + p[1] + '.' + j + '.w"]'); if (o) o.value = sets[i].w;
    }
  } else if (bind.startsWith('c.')) S.cur[bind.slice(2)] = v;
  save();
}
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.bind) setBind(t.dataset.bind, t.value);
  else if (t.dataset.note) { S.notes[t.dataset.note] = t.value.slice(0, 80); save(); }
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = clean(JSON.parse(r.result));
      if (!d) throw new Error('this is not a Gym Log backup');
      if (!confirm('Replace the log on this phone with the backup (' + d.sessions.length + ' workouts)?')) return;
      d.lastBackup = Date.now(); const old = S; S = d;
      if (!save()) { S = old; return; }
      ci = null; stopAll(); render();
    } catch (err) { alert('Could not load: ' + err.message); }
  };
  r.readAsText(e.target.files[0]);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; render(); window.scrollTo(0, 0); return; }
  const a = b.dataset.act, v = b.dataset.v, c = S.cur; if (!a) return;
  const keep = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  if (a === 'inc' || a === 'dec') {
    const inp = b.parentNode.querySelector('input'), st = Number(inp.dataset.step), mn = Number(inp.dataset.min), mx = Number(inp.dataset.max);
    const blank = { 'c.min': cardioGoal(), 'ci.waist': 38, 'ci.lb': 200, 'c.feel': 7 };
    let x = inp.value === '' ? (blank[inp.dataset.bind] != null ? blank[inp.dataset.bind] : mn) : Number(inp.value) + (a === 'inc' ? st : -st);
    x = Math.min(mx, Math.max(mn, Math.round(x * 100) / 100)); inp.value = x; setBind(inp.dataset.bind, String(x)); return;
  }
  if (a === 'start') { if (S.cur) return; if (v === 'S') startStrength(); else startCardio(); }
  else if (a === 'done' && c) {
    unlockAudio(); const st = c.ex[b.dataset.ex][Number(b.dataset.i)]; st.done = !st.done;
    if (st.done) startRest(); else { c.restEnd = 0; save(); }
    keep();
  }
  else if (a === 'tingle' && c) { c.tingle = v === '1'; save(); keep(); }
  else if (a === 'finish') finish();
  else if (a === 'discard') { if (confirm('Throw away this workout? Nothing from it is kept.')) { S.cur = null; S.next = nextFromHistory(); save(); stopAll(); render(); } }
  else if (a === 'walk') { if (S.walks[day()]) delete S.walks[day()]; else S.walks[day()] = 1; save(); render(); }
  else if (a === 'hidetip') { S.set.hideTip = true; save(); render(); }
  else if (a === 'mode' && c) {
    if (v === c.mode || (elapsed() >= 60 && !confirm('This resets the timer. Go on?'))) return;
    c.mode = v; if (v === 'int') c.machine = 'bike'; fillCardio(); resetTimer(); save(); render();
  }
  else if (a === 'machine' && c) { if (v === c.machine) return; c.machine = v; S.set.machine = v; fillCardio(); save(); keep(); }
  else if (a === 'ladder' && c) {
    const n = Math.max(0, Math.min(LADDER.length - 1, S.set.intStep + Number(v)));
    if (n === S.set.intStep || (elapsed() >= 60 && !confirm('This resets the timer. Go on?'))) return;
    S.set.intStep = n; resetTimer(); save(); keep();
  }
  else if (a === 'timer' && c) { unlockAudio(); const t = c.timer; if (t.on) { t.acc += Date.now() - t.at; t.on = false; } else { t.at = Date.now(); t.on = true; } save(); paintTimer(true); loop(); keepAwake(); }
  else if (a === 'treset' && c) { if (elapsed() < 60 || confirm('Reset the timer to 0:00?')) { resetTimer(); save(); keep(); } }
  else if (a === 'rest30' && c) { c.restEnd = Math.max(c.restEnd, Date.now()) + 30000; restBeeped = false; save(); paintRest(); loop(); }
  else if (a === 'restskip' && c) { c.restEnd = 0; save(); paintRest(); }
  else if (a === 'del') {
    const s = S.sessions[Number(b.dataset.i)];
    if (s && confirm('Delete the ' + s.date + ' workout?')) { S.sessions.splice(Number(b.dataset.i), 1); S.next = nextFromHistory(); save(); render(); }
  }
  else if (a === 'checkin') {
    if (!ci.lb || ci.lb <= 0) { alert('Enter your weight.'); return; }
    S.checkins = S.checkins.filter((x) => x.date !== day()); S.checkins.push({ date: day(), lb: ci.lb, waist: ci.waist || null }); save(); render();
  }
  else if (a === 'delci') { if (confirm('Delete the ' + b.dataset.d + ' check-in?')) { S.checkins = S.checkins.filter((x) => x.date !== b.dataset.d); save(); render(); } }
  else if (a === 'lp') { S.set.legpress = v === 'stack' ? 'stack' : 'plate'; save(); render(); }
  else if (a === 'rest') { S.set.rest = Number(v); save(); render(); }
  else if (a === 'export') exportData();
  else if (a === 'import') $('#file').click();
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(); paintRest(); paintTimer(true); loop(); } });
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' /* mixes with his music; the silent switch may mute the beep, the flash still shows */; } catch (e) {}
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
S = load();
window.addEventListener('storage', (e) => { /* another tab saved: take its data, never overwrite it with a stale copy */
  if (e.key !== KEY || !e.newValue) return;
  S = load(); ci = null; lastPhase = -1; render();
});
if (restOn() && S.cur.restEnd < Date.now()) restBeeped = true; else if (restOn()) restBeeped = false;
render(); keepAwake();
