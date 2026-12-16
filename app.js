'use strict';
/* Gym Log: one page, data stays in this browser (localStorage). */
const KEY = 'gymlog.v1';

const EX = [
  { id: 'legpress', name: 'Leg press', step: 10, lo: 8, hi: 12,
    cue: 'Feet shoulder-width. Lower until knees are about 90°. Hips and lower back stay on the pad. Do not lock the knees hard at the top.' },
  { id: 'row', name: 'Seated cable row', start: 50, step: 5, lo: 8, hi: 12,
    cue: 'Sit down first, then take the handle. Sit tall, chin level, eyes straight ahead, feet on the plate, knees a little bent, close-grip (V) handle. Pull the handle to your belly button, elbows close to your sides, and squeeze the shoulder blades together. Let the arms go long again without rounding the back. Keep the body still: no rocking back to move the weight, no shrugging toward the ears. Breathe out as you pull. Cable row taken? Do the next exercise first and come back to it.' },
  { id: 'press', name: 'Machine chest press', start: 40, step: 5, lo: 8, hi: 12,
    cue: 'Handles at mid-chest height. Shoulder blades back. No shrugging.' },
  { id: 'curl', name: 'Seated leg curl', start: 40, step: 5, lo: 8, hi: 12,
    cue: 'Pad just above the heels. Slow on the way back up.' },
  { id: 'pulldown', name: 'Lat pulldown (to the front)', start: 50, step: 5, lo: 8, hi: 12,
    cue: 'Pull the bar to the upper chest, never behind the neck. Lean back only a little. Do not shrug toward the ears.' },
  { id: 'latraise', name: 'Lateral raise (light dumbbells)', start: 5, step: 2.5, lo: 8, hi: 15,
    cue: 'Stand tall, a light dumbbell in each hand. Raise the arms out to the sides and a little forward, up to shoulder height or lower if it pinches, thumbs slightly up, then lower slowly. No swinging, no shrugging toward the ears. Weight is per hand. Go lighter or skip it if it makes the pain worse.' },
  { id: 'pallof', name: 'Cable core press (Pallof press)', start: 10, step: 5, lo: 8, hi: 12, side: true,
    cue: 'Set a cable handle at chest height. Stand side-on to the machine, one or two steps away so the weight lifts off the stack, feet shoulder-width, knees soft, both hands holding the handle against your chest. Press it straight out in front of you, hold 2 seconds without letting the cable turn you, bring it back. Do all the reps, then turn around and do the other side. Keep breathing the whole time: out as you press, never hold your breath. Shoulders relaxed, no shrugging. You should feel the belly and the sides working, not the neck. If the neck or left shoulder hurts, press only halfway out or go lighter. Reps are per side: if one side gets fewer, log the lower number.' },
  { id: 'deadbug', name: 'Dead bug', noWeight: true, lo: 6, hi: 10,
    cue: 'On your back, lower opposite arm and leg slowly (3 seconds). Reps are per side. Lower back stays on the floor.' },
  { id: 'hipthrust', name: 'Glute bridge or hip-thrust machine', start: 0, step: 10, lo: 8, hi: 12, zero: true,
    cue: 'Shoulders on a bench or the floor, feet flat. Push the hips up until the body is straight, squeeze, lower slowly. 0 lb means body weight only; later hold a plate or dumbbell on the hips.' },
  { id: 'calf', name: 'Calf raise (machine)', start: 50, step: 10, lo: 10, hi: 15,
    cue: 'Balls of the feet on the edge. All the way up, pause, slowly all the way down.' },
  { id: 'legext', name: 'Leg extension', start: 40, step: 5, lo: 10, hi: 15,
    cue: 'Pad on the lower shin. Straighten the knees, pause, lower slowly. No swinging.' },
  { id: 'press2', name: 'Incline machine press or pec deck', start: 30, step: 5, lo: 10, hi: 15,
    cue: 'Pick the one that feels best on the shoulder. Shoulder blades back, smooth reps, no shrugging.' },
  { id: 'bicep', name: 'Cable curl', start: 20, step: 5, lo: 10, hi: 15,
    cue: 'Elbows stay at your sides. Curl up, lower slowly. No leaning back.' },
  { id: 'tricep', name: 'Triceps pressdown', start: 20, step: 5, lo: 10, hi: 15,
    cue: 'Elbows stay at your sides. Push down until the arms are straight, come back up slowly.' }
];
const EXID = {}; EX.forEach((e) => { EXID[e.id] = e; });
/* Workouts: [exercise, sets]. A lift new to you runs at 2 sets for its first 4 times. */
const TPL = {
  F: { name: 'Full body', ex: [['legpress', 3], ['row', 3], ['press', 3], ['curl', 2], ['pulldown', 2], ['latraise', 2], ['pallof', 2]] },
  A: { name: 'Full body A', ex: [['legpress', 3], ['row', 3], ['press', 3], ['curl', 3], ['pulldown', 2], ['latraise', 2], ['pallof', 2]] },
  B: { name: 'Full body B', ex: [['legpress', 3], ['press', 3], ['pulldown', 3], ['hipthrust', 3], ['row', 2], ['calf', 2], ['pallof', 2]] },
  U: { name: 'Upper body', ex: [['press', 3], ['row', 3], ['pulldown', 3], ['press2', 2], ['latraise', 2], ['bicep', 2], ['tricep', 2]] },
  L: { name: 'Lower body', ex: [['legpress', 3], ['hipthrust', 3], ['curl', 3], ['legext', 2], ['calf', 3], ['pallof', 2]] }
};
const LEVELS = {
  1: { name: 'Level 1 · Foundation', per: 4, cap: 45, walk: 15, week: '2 strength days, 2 cardio days' },
  2: { name: 'Level 2 · Build', per: 6, cap: 45, walk: 15, week: '3 strength days (A, B, A), 3 cardio days' },
  3: { name: 'Level 3 · Athlete', per: 6, cap: 60, walk: 25, week: '4 strength days (upper, lower, twice), 2 long cardio days' }
};
const validTpl = (k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(TPL, k);
const inR = (x, lo, hi) => typeof x === 'number' && isFinite(x) && x >= lo && x <= hi;
const tplOf = (k) => (validTpl(k) ? TPL[k] : TPL.F);
const tplEx = (k) => tplOf(k).ex.map((p) => EXID[p[0]]);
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
    level: 1, maxLevel: 1, levelAt: 0, bp: [], a1c: [], tests: [], checks: {},
    set: { legpress: 'plate', rest: 90, machine: 'tread', intStep: 0, hideTip: false } };
}
function num0(x, def, min, max) { if (typeof x !== 'number' && typeof x !== 'string') return def; x = Number(x); if (!isFinite(x)) return def; return Math.min(max, Math.max(min, x)); }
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
      const b = base(s); b.lp = s.lp === 'stack' ? 'stack' : 'plate'; b.ex = {}; b.tpl = validTpl(s.tpl) ? s.tpl : 'F';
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
  if (obj(d.walks)) Object.keys(d.walks).slice(-3000).forEach((k) => { const v = d.walks[k]; if (isDate(k) && (v === 1 || v === true || inR(v, 5, 180))) o.walks[k] = inR(v, 5, 180) ? Math.round(v) : 15; });
  o.maxLevel = Math.round(num0(d.maxLevel, 1, 1, 3)); o.level = Math.min(o.maxLevel, Math.round(num0(d.level, 1, 1, 3))); o.levelAt = num0(d.levelAt, 0, 0, 4e12);
  if (Array.isArray(d.bp)) d.bp.slice(-400).forEach((b) => {
    if (obj(b) && inR(b.sys, 50, 300) && inR(b.dia, 30, 200) && b.sys > b.dia) o.bp.push({ t: num0(b.t, Date.now(), 0, 4e12), date: isDate(b.date) ? b.date : day(num0(b.t, Date.now(), 0, 4e12)),
      sys: Math.round(num0(b.sys, 0, 50, 300)), dia: Math.round(num0(b.dia, 0, 30, 200)), pulse: inR(b.pulse, 30, 220) ? Math.round(b.pulse) : null });
  });
  if (Array.isArray(d.a1c)) d.a1c.slice(-100).forEach((b) => { if (obj(b) && isDate(b.date) && inR(b.v, 3, 20) && !o.a1c.some((x) => x.date === b.date)) o.a1c.push({ date: b.date, v: b.v }); });
  if (Array.isArray(d.tests)) d.tests.slice(-200).forEach((b) => {
    if (obj(b) && inR(b.sec, 240, 7200)) o.tests.push({ t: num0(b.t, Date.now(), 0, 4e12), date: isDate(b.date) ? b.date : day(num0(b.t, Date.now(), 0, 4e12)), kind: b.kind === 'run' ? 'run' : 'walk', sec: Math.round(b.sec) });
  });
  if (obj(d.checks)) CHECKS.forEach((c) => { if (isDate(d.checks[c[0]])) o.checks[c[0]] = d.checks[c[0]]; });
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
    const k = { type: 'S', start: num0(c.start, Date.now(), 0, 4e12), lp: c.lp === 'stack' ? 'stack' : 'plate', tpl: validTpl(c.tpl) ? c.tpl : 'F', ex: {}, tips: {},
      neck: Math.round(num0(c.neck, 0, 0, 10)), tingle: c.tingle === true ? true : (c.tingle === false ? false : null), restEnd: num0(c.restEnd, 0, 0, 4e12) };
    let ok = true;
    tplEx(k.tpl).forEach((ex) => {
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
function lastTpl() { for (let i = S.sessions.length - 1; i >= 0; i--) if (S.sessions[i].type === 'S') return S.sessions[i].tpl; return ''; }
function nextTpl() { return S.level === 1 ? 'F' : S.level === 2 ? (lastTpl() === 'A' ? 'B' : 'A') : (lastTpl() === 'U' ? 'L' : 'U'); }
const curTpl = () => (S.cur && S.cur.type === 'S' ? S.cur.tpl : nextTpl());
function setCount(ex) {
  const p = tplOf(curTpl()).ex.filter((x) => x[0] === ex.id)[0], n = p ? p[1] : 2;
  return S.sessions.filter((s) => s.type === 'S' && s.ex[ex.id]).length < 4 ? Math.min(2, n) : n;
}
const zeroOk = (ex, lp) => !!ex.noWeight || !!ex.zero || (ex.id === 'legpress' && lp === 'plate'); /* the empty sled and body weight are real loads */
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
    return { w: w, reps: fill(ex.hi).map((r, i) => (i < last.length ? r : ex.lo + 2)), note: n === 3 && last.length === 2 ? 'Same weight (' + fmt(w) + ' lb), but now 3 sets. The new set will be harder: that is normal.'
        : 'Same weight (' + fmt(w) + ' lb). Do all ' + n + ' sets today before going heavier.' };
  }
  if (reps[0] <= ex.lo - 2 && w - step > fl) {
    return { w: w - step, reps: fill(ex.lo + 2), note: 'Set 1 was well under ' + ex.lo + ' reps at ' + fmt(w) + ' lb: go down one step today.' };
  }
  return { w: w, reps: plus(), note: 'Same weight as last time (' + fmt(w) + ' lb × ' + reps.join(', ') + '). Aim for the reps shown: one more per set.' };
}
function cardioTarget() {
  let t = 25, k = 0;
  S.sessions.forEach((s) => { if (s.type === 'C' && s.mode !== 'int' && s.min >= t) { k++; if (k % 2 === 0) t = Math.min(LEVELS[S.level].cap, t + 5); } });
  return t;
}
function cardioGoal() { const t = cardioTarget(); return away('C') > BREAK ? Math.max(25, t - 10) : t; }
function intTotal(step) { return phases(step).reduce((a, p) => a + p.s, 0); }
function intervalsOpen() { return S.sessions.filter((x) => x.type === 'C' && x.min >= 25 && x.t <= Date.now() && Date.now() - x.t < 56 * DAY).length >= 8; }
/* Hard minutes of an interval session: vigorous minutes count twice toward the weekly total. */
function hardMin(s) {
  if (s.type !== 'C' || s.mode !== 'int') return 0;
  let left = (s.min || 0) * 60, hard = 0;
  phases(s.intStep).forEach((p) => { const d = Math.min(left, p.s); if (p.k === 'hard') hard += d; left -= d; });
  return Math.round(hard / 60);
}
const walkMin = () => LEVELS[S.level].walk;
/* Heart minutes between two times: cardio minutes, hard interval minutes once more, and the walks. */
function shiftDays(t, n) { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
function dayEnd() { const d = new Date(); d.setHours(0, 0, 0, 0); return shiftDays(d.getTime(), 1); } /* tomorrow 00:00, local */
function heartMin(from, to) {
  return S.sessions.filter((x) => x.type === 'C' && x.t >= from && x.t < to).reduce((a, x) => a + (x.min || 0) + hardMin(x), 0) +
    Object.keys(S.walks).filter((d) => { const t = new Date(d + 'T12:00').getTime(); return t >= from && t < to; }).reduce((a, d) => a + S.walks[d], 0);
}
/* What the next level asks for, worked out from the log. Levels are offered, never forced, never taken away. */
function levelReady() {
  const to = S.level + 1; if (to > 3) return null;
  const now = Date.now(), end = dayEnd(), L2 = to === 2, since = L2 ? (S.sessions[0] ? S.sessions[0].t : now) : (S.levelAt || now);
  const wk = L2 ? 8 : 12, need = L2 ? 6 : 9, hm = L2 ? 150 : 225;
  const rec = S.sessions.filter((x) => x.t > shiftDays(end, -28) && x.t <= now), days = (ty) => { const m = {}; rec.forEach((x) => { if (x.type === ty) m[x.date] = 1; }); return Object.keys(m).length; };
  const nS = days('S'), nC = days('C');
  let good = 0; for (let k = 0; k < 4; k++) if (heartMin(shiftDays(end, -7 * (k + 1)), shiftDays(end, -7 * k)) >= hm) good++;
  const l4 = S.sessions.slice(-4), neck = l4.length ? l4.reduce((a, x) => a + (x.neck || 0), 0) / l4.length : 0;
  const bps = S.bp.filter((b) => b.t > now - 42 * DAY && b.t <= now), bs = bps.length ? bps.reduce((a, b) => a + b.sys, 0) / bps.length : 0, bd = bps.length ? bps.reduce((a, b) => a + b.dia, 0) / bps.length : 0;
  const weeksIn = Math.floor((now - since) / (7 * DAY));
  const items = [
    { t: wk + ' weeks at ' + LEVELS[S.level].name.split(' · ')[0] + ' (' + Math.min(weeksIn, wk) + ' so far)', ok: weeksIn >= wk },
    { t: need + ' strength and ' + need + ' cardio days in the last 4 weeks (' + nS + ' and ' + nC + ')', ok: nS >= need && nC >= need },
    { t: hm + '+ heart minutes in 3 of the last 4 weeks (' + good + ')', ok: good >= 3 },
    { t: 'Neck calm: average 3 or less over the last 4 workouts, no tingling in 4 weeks', ok: l4.length >= 4 && neck <= 3 && !rec.some((x) => x.tingle === true) },
    { t: 'Blood pressure logged in the last 6 weeks' + (L2 ? '' : ', average under 140/90') + ', no very high reading today' + (bps.length ? ' (' + Math.round(bs) + '/' + Math.round(bd) + ')' : ''), ok: bps.length > 0 && !bpHigh() && (L2 || (bs < 140 && bd < 90)) },
    { t: 'Doctor knows about your training (tick it in Goals)', ok: !!S.checks.doc_plan }
  ];
  return { to: to, items: items, ok: items.every((i) => i.ok) };
}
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
function nextFromHistory() {
  const l = S.sessions[S.sessions.length - 1]; if (!l) return 'S';
  if (S.level === 3) return l.type === 'S' && l.tpl === 'U' ? 'S' : (l.type === 'S' ? 'C' : 'S'); /* upper, lower, cardio */
  return l.type === 'S' ? 'C' : 'S';
}

/* ---------- sessions ---------- */
function startStrength() {
  const cur = { type: 'S', start: Date.now(), lp: S.set.legpress, tpl: nextTpl(), ex: {}, tips: {}, neck: lastNeck(), tingle: null, restEnd: 0 };
  S.cur = cur;
  tplEx(cur.tpl).forEach((ex) => {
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
    out.lp = c.lp; out.tpl = c.tpl; out.ex = {}; let any = false;
    tplEx(c.tpl).forEach((ex) => {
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
  S.sessions.push(out); S.next = nextFromHistory(); S.cur = null;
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

const BPWARN = '<div class="warn">Today’s blood pressure reading is 180/110 or higher. Stop, rest 5 minutes and measure again. Still that high: no training today, and call your doctor.</div>';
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
  const ws = weekStart(), wk = S.sessions.filter((x) => x.t >= ws && x.t <= Date.now()), per = LEVELS[S.level].per;
  const mins = heartMin(ws, shiftDays(ws, 7));
  const dots = Array(per).fill(0).map((_, i) => '<span class="dot ' + (i < wk.length ? 'f' : '') + '"></span>').join('');
  const nx = S.next, walked = !!S.walks[day()], al = neckAlert(), lr = levelReady();
  const doneToday = S.sessions.some((x) => x.date === day());
  let h = '<h1>Gym Log</h1><div class="dots">' + dots + '<span class="muted">' + Math.min(wk.length, per) + ' of ' + per + ' this week · ' + mins + ' heart min (goal ' + (S.level === 1 ? '150+' : S.level === 2 ? '225+' : '300') + ')</span></div>';
  if (bpHigh()) h += '<div class="warn">Today’s blood pressure reading is 180/110 or higher. Rest 5 minutes and measure again. Still that high: no training today, and call your doctor.</div>';
  if (al) h += '<div class="warn">' + esc(al) + '</div>';
  if (!standalone() && !S.set.hideTip) h += '<div class="tip"><b>Do this before your first workout:</b> iPhone: Share → <b>Add to Home Screen</b> (Android: menu → Add to Home screen). Then always open Gym Log from that icon. The icon keeps its own log, separate from the browser tab, and it is not cleared after a week.<br><button class="small ghost" data-act="hidetip" style="margin-top:6px">Got it</button></div>';
  if (!S.checks.doc_plan) h += '<div class="tip"><b>One message to your doctor:</b> “I’m starting machine strength training twice a week, moderate cardio twice a week and daily walks. Anything I should avoid?” You can start right away.<br><button class="small ghost" data-act="check" data-v="doc_plan" style="margin-top:6px">Done, I told them</button></div>';
  if (S.sessions.length >= 3 && Date.now() - S.lastBackup > 14 * DAY) h += '<div class="tip">Your log lives only on this phone. <button class="small" data-act="export">Save a backup</button></div>';
  if (S.sessions.length && away() > BREAK) h += '<div class="tip"><b>Welcome back.</b> The next strength and cardio days are lighter on purpose. Build back up over a week or two.</div>';
  if (lr && lr.ok && !S.cur && lr.to > S.maxLevel) h += '<div class="card done"><h3>' + LEVELS[lr.to].name + ' is open</h3><p class="muted">You earned it: ' + LEVELS[lr.to].week + '. Staying at your level is fine too, and you can switch back any time in Me.</p><button class="big" data-act="levelup">Move to Level ' + lr.to + '</button></div>';
  if (doneToday) h += '<div class="tip">Done for today. Next up: ' + (nx === 'S' ? 'Strength' : 'Cardio') + '.</div>';
  h += '<div class="card"><p class="muted">Next workout · ' + LEVELS[S.level].name + '</p><h3>' + (nx === 'S' ? 'Strength: ' + tplOf(nextTpl()).name + ' (about 45 min)' : 'Cardio (moderate, ' + cardioGoal() + ' min)') + '</h3>' +
    '<button class="big" data-act="start" data-v="' + nx + '">Start ' + (nx === 'S' ? 'strength' : 'cardio') + '</button>' +
    '<button class="ghost small" data-act="start" data-v="' + (nx === 'S' ? 'C' : 'S') + '">Do ' + (nx === 'S' ? 'cardio' : 'strength') + ' instead</button></div>';
  h += '<div class="card ' + (walked ? 'done' : '') + '"><div class="row"><span class="lab"><b style="color:#e8ecf1">' + walkMin() + '-minute brisk walk today</b><br>Best right after lunch or dinner: it lowers the blood sugar rise. Brisk = you can talk but not sing. Indoors counts.</span><button class="' + (walked ? 'on' : '') + '" data-act="walk">' + (walked ? '✓ Done' : 'Tick') + '</button></div></div>';
  h += foodToday();
  if (!S.sessions.length) h += '<div class="tip">New here? Open <b>Plan</b> for the training plan, <b>Goals</b> for your numbers, and the <b>Meal Prep</b> app for breakfast and lunch.</div>';
  h += '<p class="muted">Missed a day? Just do the next one. No catching up needed.</p>';
  return h;
}
function viewStrength() {
  const c = S.cur, al = neckAlert();
  let h = '<h1>' + esc(tplOf(c.tpl).name) + '</h1>' + (bpHigh() ? BPWARN : '') + (al ? '<div class="warn">' + esc(al) + '</div>' : '') +
    '<div class="tip">Warm up first: 5 min easy bike, then one light set of the first two lifts (about half the weight). Stop every set with 1–3 reps left in you.<br><b>Breathe out as you push or pull. Never hold your breath</b>: that spikes blood pressure. Get up slowly after each lift; dizzy means sit down.<br>Arm tingling, numbness or weakness today? Skip the upper-body lifts and get it checked.<br><b>✓ logs the numbers shown.</b> Change them first if you did something else.</div>';
  tplEx(c.tpl).forEach((ex) => {
    const sets = c.ex[ex.id], all = sets.every((x) => x.done);
    h += '<div class="card ' + (all ? 'done' : '') + '"><h3>' + esc(ex.name) + '</h3><p class="muted">' + sets.length + ' sets of ' + ex.lo + '–' + ex.hi + (ex.noWeight || ex.side ? ' per side' : '') +
      (ex.id === 'legpress' ? ' · ' + (c.lp === 'plate' ? 'plates added, sled not counted' : 'pin machine') : '') + '</p>' +
      '<div class="tip">' + esc(c.tips[ex.id]) + '</div>';
    sets.forEach((st, i) => {
      h += '<div class="set ' + (st.done ? 'done' : '') + '"><div class="cap">Set ' + (i + 1) + (ex.noWeight ? ' · reps per side' : ex.side ? ' · lb × reps per side' : ' · lb × reps') + '</div><div class="row">' +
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
  let h = '<h1>Cardio</h1>' + (bpHigh() ? BPWARN : '');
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
    h += '<div class="tip">Bike only. 10 min warm-up, then the rounds, then 5 min cool-down. Hard = 7–8 of 10, only a few words at a time, never all-out. Repeat a step until it feels controlled. <b>Breathe steadily, no straining.</b><br><b>Stop at once and call 911 for chest pressure, new pain spreading to the jaw, neck or arm, or unusual breathlessness, especially with sweating, nausea or light-headedness.</div>' +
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
function tplTable(k) {
  return '<p><b>' + tplOf(k).name + '</b></p><table><tr><th>Exercise</th><th>Sets × reps</th><th>First try</th></tr>' + tplOf(k).ex.map((p) => {
    const ex = EXID[p[0]];
    return '<tr><td>' + esc(ex.name) + '</td><td>' + p[1] + ' × ' + ex.lo + '–' + ex.hi + (ex.side ? ' per side' : '') + '</td><td>' +
      (ex.noWeight ? ex.lo + ' per side' : ex.id === 'legpress' ? '90 lb of plates (sled not counted), or 100 lb on a pin machine' : ex.zero ? 'body weight' : ex.start + ' lb' + (ex.id === 'latraise' ? ' per hand' : '')) + '</td></tr>';
  }).join('') + '</table>';
}
function viewPlan() {
  const lv = S.level, L = LEVELS[lv], lr = levelReady();
  const tables = (lv === 1 ? ['F'] : lv === 2 ? ['A', 'B'] : ['U', 'L']).map(tplTable).join('');
  const hm = lv === 1 ? 'about 155 min at the start and about 195 once cardio reaches 45 min' : lv === 2 ? 'about 240 min' : 'about 295 min, plus the hard minutes';
  let h = '<h1>The plan</h1><p class="muted">Goals: blood sugar and blood pressure in the normal range, a very fit heart, real muscle, slow fat loss, a calmer neck and shoulder.</p>' +
    '<div class="card"><h3>' + L.name + '</h3><ul><li>' + L.week + '</li><li><b>' + L.walk + '-min brisk walk</b> every day, best right after lunch or dinner</li><li>Strength days take about 45–55 min, cardio days ' + (lv === 3 ? '45–60' : '25–45') + ' min.</li></ul><p class="muted">The app picks the next workout for you. A missed day just shifts. ' + (lv === 3 ? 'Upper and lower can be on back-to-back days.' : 'Leave a day between strength days.') + '</p></div>';
  h += '<div class="card"><h3>The three levels</h3><ul><li><b>Level 1 · Foundation:</b> 2 strength + 2 cardio. Builds the habit and the base.</li><li><b>Level 2 · Build:</b> 3 strength + 3 cardio. About 9 hard sets per muscle a week.</li><li><b>Level 3 · Athlete:</b> 4 strength (upper/lower) + 2 long cardio, about 300 heart minutes. This is what top-tier fitness takes.</li></ul>';
  if (lr && lr.to <= S.maxLevel) h += '<p class="muted">Level ' + lr.to + ' is already open for you. Switch in <b>Me</b>.</p>';
  else if (lr) h += '<p><b>To open Level ' + lr.to + ':</b></p>' + lr.items.map((i) => '<p class="muted">' + (i.ok ? '✅ ' : '⬜ ') + esc(i.t) + '</p>').join('') + '<p class="muted">A level is offered when every box is ticked. It is never taken away, and Level 2 is a fine place to stay.</p>';
  else h += '<p class="muted">You are at the top level. Keep it steady: no more than 6 training days a week.</p>';
  h += '</div>' +
    '<div class="card"><h3>Heart minutes</h3><ul><li>The health guidelines ask for <b>150–300 moderate minutes a week</b>. 150 is the floor, and more keeps helping.</li><li>Moderate = breathing faster, you can talk but could not sing (5–6 of 10).</li><li>Hard minutes (intervals) count double. The counter on the first page is an estimate.</li><li>At this level the plan gives ' + hm + '.</li><li>Regular cardio lowers blood pressure and makes the body handle sugar better. For you it is medicine as well as fitness.</li></ul></div>' +
    '<div class="card"><h3>Strength day</h3>' + tables +
    '<ul><li>The first numbers are guesses: machines differ a lot. Set 1 is a test, then you log what you really did.</li><li>A lift that is new to you runs at 2 sets for its first 4 times.</li><li>Stop each set with 1–3 reps left. Rest about 90 s, longer if you need it.</li><li><b>Breathe out on the effort. Never hold your breath, and no all-out single lifts</b>: both spike blood pressure.</li><li>All sets at the top number, clean form, no pain flare → next time one step heavier, aim for the bottom number.</li><li>Bad day → repeat last time. No catching up.</li><li>More than 10 days away → the app starts you one step lighter.</li></ul></div>' +
    '<div class="card"><h3>Cardio day</h3><ul><li>Incline walk: try about <b>3.0 mph at 4%</b> without leaning on the rails. Or bike: a level where you pedal 70–90 rpm (about 80 W). These are examples: adjust until the talk rule fits.</li><li>The talk rule beats any number: you can talk, you could not sing. It also works if a blood pressure pill slows your pulse.</li><li>Start at 25 min. After every 2 sessions that reach the goal, the goal grows 5 min, up to ' + L.cap + '.</li><li>End with 5 easy minutes. Do not stop suddenly.</li><li><b>Intervals</b> open after 8 cardio sessions of 25 min or more within 8 weeks: that is a fitness base, not a medical lock. Bike, once a week at most: 6 × 1 min hard first, building to 4 × 4 min. They are the most time-efficient way to raise heart fitness. Skip them on a day your blood pressure reads high or you feel unwell.</li></ul></div>' +
    '<div class="card"><h3>Blood pressure and blood sugar rules</h3><ul><li>Take your pills exactly as prescribed. Never change or skip one because of this plan. As you lose weight your doctor may lower a dose: that is their call.</li><li>Resting blood pressure 180/110 or higher: no training that day, call your doctor.</li><li>Dizzy or light-headed: stop, sit, drink water. Tell your doctor if it keeps happening.</li><li>Shaky, sweaty or confused: stop and take 15 g of fast sugar (½ cup juice or 4 glucose tablets), wait 15 min. Metformin alone rarely causes this, so tell your doctor if it happens.</li><li>Drink water before and after training. Dress warm in the Chicago cold: cold raises blood pressure.</li></ul></div>' +
    '<div class="card"><h3>Neck and shoulder</h3><ul><li><b>The pain has lasted weeks: book a doctor or physio visit</b> (student health counts). Keep moving meanwhile.</li><li>In trials with office workers (mostly women), targeted neck and shoulder strength training clearly reduced this kind of pain; general fitness training such as cycling helped much less. That is why the rows and the light lateral raises are here.</li><li>Avoid what brings on or worsens the pain. Go lighter or shorten the range first.</li><li>Not yet: overhead press, upright rows, heavy carries, hard rowing machine, barbell squats and deadlifts. Free weights come after a doctor or physio has cleared the neck.</li><li>Pulldown to the front only.</li><li>Pain down the arm, tingling, numbness or weakness → see a doctor or physio before lifting with the arms.</li><li>New weakness, a clumsy hand, trouble walking, bladder or bowel changes → get seen urgently.</li></ul></div>' +
    '<div class="card"><h3>Stop and call 911</h3><p class="muted">Chest pressure, new pain spreading to the jaw, neck or arm during effort, fainting, or unusual breathlessness, especially with sweating, nausea or light-headedness.</p></div>' +
    '<div class="card"><h3>Food and sleep</h3><ul><li>Breakfast and lunch are planned in the <a href="food/">Meal Prep</a> app.</li><li>Protein 130–150 g a day, about 2,400 kcal for slow fat loss.</li><li>Aim for an average of 0.5–1 lb a week and adjust by the trend over a few weeks. Do not cut harder: it costs muscle.</li><li>Sleep 7–9 hours.</li><li>Once a week: weight and waist, in <b>Me</b>. Your numbers and tests are in <b>Goals</b>.</li></ul></div>' +
    '<p class="muted">General fitness guidance, not medical advice.</p>';
  return h;
}
function viewHistory() {
  if (!S.sessions.length) return '<h1>History</h1><p class="muted">Nothing logged yet.</p>';
  let h = '<h1>History</h1><div class="card"><h3>Progress</h3><table>';
  EX.forEach((ex) => {
    const lp = ex.id === 'legpress';
    const all = S.sessions.filter((s) => s.type === 'S' && s.ex[ex.id] && (!lp || s.lp === S.set.legpress)); if (!all.length) return;
    const top = (s) => ex.noWeight ? fmt(Math.max.apply(null, s.ex[ex.id].map((x) => x.r))) + ' reps' : fmt(Math.max.apply(null, s.ex[ex.id].map((x) => x.w))) + ' lb';
    h += '<tr><td>' + esc(ex.id === 'row' ? 'Row' : ex.name) + (lp ? (S.set.legpress === 'plate' ? ' (plates)' : ' (pin)') : '') + '</td><td>' + top(all[0]) + ' → <b>' + top(all[all.length - 1]) + '</b></td></tr>';
  });
  const cs = done('C').filter((x) => x.mode !== 'int'); if (cs.length) h += '<tr><td>Steady cardio</td><td>' + fmt(cs[0].min) + ' min → <b>' + fmt(cs[cs.length - 1].min) + ' min</b></td></tr>';
  h += '</table></div>';
  for (let i = S.sessions.length - 1; i >= Math.max(0, S.sessions.length - 60); i--) {
    const s = S.sessions[i];
    h += '<div class="card"><div class="row"><h3 style="flex:1">' + esc(s.date) + ' · ' + (s.type === 'S' ? 'Strength' : (s.mode === 'int' ? 'Intervals' : 'Cardio')) + '</h3><button class="ghost small" data-act="del" data-i="' + i + '">Delete</button></div>';
    if (s.type === 'S') {
      h += EX.filter((ex) => s.ex[ex.id]).map((ex) => '<p class="muted">' + esc(ex.id === 'row' ? 'Row' : ex.name) + (ex.id === 'legpress' ? (s.lp === 'stack' ? ' (pin)' : ' (plates)') : '') + ': ' + (ex.noWeight ? s.ex[ex.id].map((x) => fmt(x.r)).join(', ') + ' per side'
        : s.ex[ex.id].map((x) => fmt(x.w) + '×' + fmt(x.r)).join(', ') + (ex.side ? ' per side' : '')) + '</p>').join('');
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
function form() {
  if (!ci) { const last = S.checkins[S.checkins.length - 1] || {}; ci = { lb: last.lb || null, waist: last.waist || null, sys: null, dia: null, pulse: null, a1c: null, tmin: null, tsec: 0, tkind: 'walk' }; }
  return ci;
}
function viewMe() {
  form();
  let h = '<h1>Me</h1><div class="card"><h3>Weekly check-in</h3><p class="muted">Same morning each week. Waist: tape level, midway between your lowest rib and the top of your hip bone, after breathing out normally.</p>' +
    '<div class="row"><span class="lab">Weight (lb)</span>' + num('ci.lb', ci.lb, 0.5, 0, 1500) + '</div>' +
    '<div class="row"><span class="lab">Waist (in)</span>' + num('ci.waist', ci.waist, 0.25, 0, 120) + '</div>' +
    '<button class="big" data-act="checkin">Save check-in</button>';
  if (S.checkins.length) h += '<table><tr><th>Date</th><th>Weight</th><th>Waist</th><th></th></tr>' + S.checkins.slice(-10).reverse().map((c) =>
    '<tr><td>' + esc(c.date) + '</td><td>' + fmt(c.lb) + ' lb</td><td>' + (c.waist ? fmt(c.waist) + ' in' : '–') + '</td><td><button class="ghost small" data-act="delci" data-d="' + esc(c.date) + '">×</button></td></tr>').join('') + '</table>';
  h += '</div><div class="card"><h3>Level</h3><div class="seg">' + [1, 2, 3].map((n) => '<button class="' + (S.level === n ? 'on' : '') + '" data-act="level" data-v="' + n + '"' + (n > S.maxLevel ? ' disabled' : '') + '>' + n + '</button>').join('') + '</div><p class="muted">' + esc(LEVELS[S.level].name) + '. Higher levels open in <b>Plan</b> when your log shows you are ready.</p>';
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
  else if (tab === 'goals') h = viewGoals();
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
  if (bind.startsWith('ci.')) { form()[bind.slice(3)] = v; return; }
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
    const blank = { 'c.min': cardioGoal(), 'ci.waist': 40, 'ci.lb': 210, 'c.feel': 7, 'ci.sys': 125, 'ci.dia': 80, 'ci.pulse': 70, 'ci.a1c': 5.9, 'ci.tmin': 15 };
    let x = inp.value === '' ? (blank[inp.dataset.bind] != null ? blank[inp.dataset.bind] : mn) : Number(inp.value) + (a === 'inc' ? st : -st);
    x = Math.min(mx, Math.max(mn, Math.round(x * 100) / 100)); inp.value = x; setBind(inp.dataset.bind, String(x)); return;
  }
  if (a === 'start') { if (S.cur) return; if (bpHigh() && !confirm('Today’s blood pressure reading is 180/110 or higher. Rest and measure again first. Start anyway?')) return; if (v === 'S') startStrength(); else startCardio(); }
  else if (a === 'done' && c) {
    unlockAudio(); const st = c.ex[b.dataset.ex][Number(b.dataset.i)]; st.done = !st.done;
    if (st.done) startRest(); else { c.restEnd = 0; save(); }
    keep();
  }
  else if (a === 'tingle' && c) { c.tingle = v === '1'; save(); keep(); }
  else if (a === 'finish') finish();
  else if (a === 'discard') { if (confirm('Throw away this workout? Nothing from it is kept.')) { S.cur = null; S.next = nextFromHistory(); save(); stopAll(); render(); } }
  else if (a === 'walk') { if (S.walks[day()]) delete S.walks[day()]; else S.walks[day()] = walkMin(); save(); render(); }
  else if (a === 'check') { if (S.checks[v]) delete S.checks[v]; else if (CHECKS.some((x) => x[0] === v)) S.checks[v] = day(); save(); keep(); }
  else if (a === 'levelup') { const lr = levelReady(); if (lr && lr.ok && !S.cur) { S.level = lr.to; S.maxLevel = Math.max(S.maxLevel, lr.to); S.levelAt = Date.now(); S.next = nextFromHistory(); save(); render(); window.scrollTo(0, 0); } }
  else if (a === 'level') { const n = Number(v); if (n >= 1 && n <= S.maxLevel && n !== S.level && !S.cur) { S.level = n; S.levelAt = Date.now(); S.next = nextFromHistory(); save(); render(); } else if (S.cur) alert('Finish the workout that is open first.'); }
  else if (a === 'bpsave') {
    const f = form(); if (!inR(f.sys, 50, 300) || !inR(f.dia, 30, 200) || f.sys <= f.dia) { alert('Enter both numbers. The top one is the larger (for example 128 over 82).'); return; }
    if (f.pulse != null && !inR(f.pulse, 30, 220)) { alert('That pulse does not look right. Leave it empty or fix it.'); return; }
    S.bp.push({ t: Date.now(), date: day(), sys: Math.round(f.sys), dia: Math.round(f.dia), pulse: f.pulse ? Math.round(f.pulse) : null }); f.sys = f.dia = f.pulse = null; save(); keep();
  }
  else if (a === 'bpdel') { if (confirm('Delete this reading?')) { S.bp.splice(Number(b.dataset.i), 1); save(); keep(); } }
  else if (a === 'a1csave') { const f = form(); if (!inR(f.a1c, 3, 20)) { alert('Enter the A1c number, for example 5.9.'); return; } S.a1c = S.a1c.filter((x) => x.date !== day()); S.a1c.push({ date: day(), v: f.a1c }); f.a1c = null; save(); keep(); }
  else if (a === 'a1cdel') { if (confirm('Delete this result?')) { S.a1c = S.a1c.filter((x) => x.date !== b.dataset.d); save(); keep(); } }
  else if (a === 'tkind') { form().tkind = v === 'run' ? 'run' : 'walk'; keep(); }
  else if (a === 'testsave') {
    const f = form(), sec = Math.round((f.tmin || 0) * 60 + (f.tsec || 0)); if (!inR(f.tmin, 0, 120) || !inR(f.tsec || 0, 0, 59) || !inR(sec, 240, 7200)) { alert('Enter your time in minutes and seconds.'); return; }
    S.tests.push({ t: Date.now(), date: day(), kind: f.tkind, sec: sec }); f.tmin = null; f.tsec = 0; save(); keep();
  }
  else if (a === 'testdel') { if (confirm('Delete this test?')) { S.tests.splice(Number(b.dataset.i), 1); save(); keep(); } }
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
    form(); if (!ci.lb || ci.lb <= 0) { alert('Enter your weight.'); return; }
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
