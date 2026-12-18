'use strict';
/* Meal Prep: breakfast and lunch for the week, for one or two people. Data and numbers come from data.js, meals.js, meals2.js.
   Tabs: Today, Meals (all meals + the week's four picks), Shop, Cook, More (nutrients, notes, setup). A meal opens as its own page.
   Everything the user types stays in this browser (localStorage). */
const KEY = 'mealprep.v1';
const DAYMS = 86400000;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = (n) => '$' + n.toFixed(2);
const num = (n) => Math.round(n).toLocaleString('en-US');

/* ---------- dates ---------- */
function now() {
  const m = /[?&]date=(\d{4})-(\d\d)-(\d\d)/.exec(location.search);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date();
}
const dnum = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAYMS);
const fromNum = (n) => { const u = new Date(n * DAYMS); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 12); };
const dayIdx = (d) => (d.getDay() + 6) % 7; /* 0 = Monday */
const mondayNum = (d) => dnum(d) - dayIdx(d);
const nice = (n) => fromNum(n).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const shortDate = (n) => fromNum(n).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/* ---------- state ---------- */
function blank() { return { v: 1, anchor: null, notes: {}, general: '', have: {}, ate: {}, pick: {}, sent: 0, people: 2, p2: 0.75, pills: { multi: true, fish: true }, pills2: { multi: false, fish: false }, sched: {}, setup: false, theme: 'auto' }; }
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  s = s && s.v === 1 ? Object.assign(blank(), s) : blank();
  Object.keys(s.notes).forEach((k) => { const n = s.notes[k] || {}; s.notes[k] = { text: String(n.text || ''), tags: Array.isArray(n.tags) ? n.tags : [], rev: n.rev, date: n.date }; });
  if (s.people !== 1) s.people = 2;
  if (s.p2 !== 1) s.p2 = 0.75;
  s.pills = Object.assign({ multi: true, fish: true }, s.pills); s.pills2 = Object.assign({ multi: false, fish: false }, s.pills2);
  if (!s.sched || typeof s.sched !== 'object') s.sched = {};
  if (['auto', 'light', 'dark'].indexOf(s.theme) < 0) s.theme = 'auto';
  if (s.anchor == null) { const t = now(); s.anchor = dayIdx(t) === 0 ? dnum(t) : mondayNum(t) + 7; }
  return s;
}
let S = load();
/* A week picked by hand replaces what was tapped together for that week before; later changes in the app stay. */
function applyPicks() {
  if (!S.seenPicks || typeof S.seenPicks !== 'object') S.seenPicks = {};
  Object.keys(HAND).forEach((iso) => {
    const sig = JSON.stringify(HAND[iso]), p = iso.split('-');
    if (S.seenPicks[iso] === sig) return;
    delete S.sched[Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAYMS - S.anchor) / 7)];
    S.seenPicks[iso] = sig;
  });
}
let saveFailed = false;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch (e) { saveFailed = true; } }
save();

let tab = 'today';
let sub = 'nutri';   /* part of the More tab: nutri | notes | setup */
let vw = null;       /* week shown in Meals, Shop, Cook and Nutrients: counted from the first week (0) */
let openId = null;   /* meal page that is open */
let seg = 'day';     /* part of the meal page: day | cook | nutri | note */
let filter = 'all';  /* Meals tab: all | B | L */
let backY = 0, backOpen = [], mealAbs = null; /* where to return to, and which week an open meal page is about */

/* ---------- who eats, and how much ---------- */
const food2 = () => (S.people === 2 ? 1 + S.p2 : 1);          /* how much food, in full portions */
const whoText = () => (S.people === 2 ? '2 people' + (S.p2 < 1 ? ' (one on ¾ portions)' : '') : '1 person');
/* Whole eggs are not cut down for a smaller portion. */
function facFor(k, g) { return k === 'egg' && g % 50 === 0 ? S.people : food2(); }

/* ---------- weeks ---------- */
const typeOf = (id) => MEALS[id].kind + MEALS[id].n;
/* Two lunches that only work together (fresh salmon early in the week, the other one after). */
const PAIRWEEK = WEEKS.findIndex((w) => MEALS[w.l1].pin);
const isPair = (id) => !!(MEALS[id] && MEALS[id].pin);
/* The slot a meal was written for. */
const slotOf = (id) => (isPair(id) ? (WEEKS[PAIRWEEK].l1 === id ? 'l1' : 'l2') : { B4: 'b1', B3: 'b2', L4: 'l1', L3: 'l2' }[typeOf(id)]);
/* The slots a meal can take. A lunch works as the 4-day or the 3-day one (the amounts follow the days),
   except one with a Thursday-night job, which is timed for the 4-day rhythm. */
function slotsFor(id) {
  const m = MEALS[id];
  if (!m) return [];
  const own = slotOf(id);
  if (m.kind !== 'L' || m.pin) return [own];
  return own === 'l1' && m.thu ? ['l1'] : ['l1', 'l2'];
}
const fits = (slot, id) => slotsFor(id).indexOf(slot) >= 0;
const curAbs = () => Math.round((mondayNum(now()) - S.anchor) / 7); /* negative before the first Monday */
const isoDay = (n) => new Date(n * DAYMS).toISOString().slice(0, 10);
const HAND = /[?&]plain=1/.test(location.search) ? {} : PICKS; /* ?plain=1 shows the planned weeks only (used by the tests) */
applyPicks(); save();
/* A week's four meals: the base ones, with the valid changes in o laid over them. */
function mix(base, o, extra) {
  const W = { b1: base.b1, b2: base.b2, l1: base.l1, l2: base.l2, days: base.days || ALT };
  ['b1', 'b2'].forEach((k) => { if (fits(k, o[k])) W[k] = o[k]; });
  const l1 = fits('l1', o.l1) ? o.l1 : null;
  let l2 = fits('l2', o.l2) ? o.l2 : null;
  if (l1 && l1 === l2) l2 = null;
  if (isPair(l1) || isPair(l2)) { const P = WEEKS[PAIRWEEK]; W.l1 = P.l1; W.l2 = P.l2; W.days = P.days || ALT; }
  else if (l1 || l2) {
    if (isPair(W.l1)) { W.days = ALT; W.l1 = WEEKS[0].l1; W.l2 = WEEKS[0].l2; } /* a pair that only works together */
    if (l1) W.l1 = l1;
    if (l2) W.l2 = l2;
    if (W.l1 === W.l2) { /* the same lunch twice: give the slot that was not asked for another one */
      const k = l1 ? 'l2' : 'l1', taken = W.l1; /* first the lunch that was pushed out, then the planned ones, then any */
      W[k] = [base[k === 'l2' ? 'l1' : 'l2']].concat(extra || [], Object.keys(MEALS)).find((id) => MEALS[id] && MEALS[id].kind === 'L' && !isPair(id) && fits(k, id) && id !== taken);
    }
  }
  return W;
}
/* The week with number a (0 = first week): the planned one, then a week picked by hand (PICKS), then what was changed in the app. */
function weekOf(a) {
  const plan = WEEKS[((a % WEEKS.length) + WEEKS.length) % WEEKS.length], B = mix(plan, HAND[isoDay(weekMonday(a))] || {});
  const picked = SLOTS.some((k) => B[k] !== plan[k]), pairNote = WEEKS[PAIRWEEK].note;
  const base = { title: picked ? 'Picked for this week' : plan.title, mins: plan.mins, plan: picked ? null : plan.plan, note: picked ? (isPair(B.l1) ? pairNote : null) : plan.note, days: B.days };
  SLOTS.forEach((k) => { base[k] = B[k]; });
  const M = mix(base, S.sched[a] || {}, [plan.l1, plan.l2]);
  const W = { abs: a, title: base.title, mins: base.mins, plan: base.plan, note: base.note, days: M.days, base };
  SLOTS.forEach((k) => { W[k] = M[k]; });
  W.custom = SLOTS.some((k) => W[k] !== base[k]);
  if (W.custom) { W.title = 'Your own mix'; W.plan = null; W.note = isPair(W.l1) ? pairNote : null; }
  return W;
}
/* Puts a meal into the shown week. Returns what to tell the user. */
function choose(id, a, want) {
  const W = weekOf(a), before = JSON.stringify(S.sched[a] || null), slot = want && fits(want, id) ? want : slotOf(id);
  if (W[slot] === id) return null;
  const o = Object.assign({}, S.sched[a] || {});
  let msg = 'Swapped ' + MEALS[W[slot]].short + ' → ' + MEALS[id].short + '.';
  if (isPair(id)) { const P = WEEKS[PAIRWEEK]; o.l1 = P.l1; o.l2 = P.l2; msg = null; }
  else if (slot.charAt(0) === 'l') {
    const other = slot === 'l1' ? 'l2' : 'l1';
    if (isPair(W.l1)) { delete o.l1; delete o.l2; o[slot] = id; msg = null; }
    else if (W[other] === id) { /* it is the other lunch already: the two trade places */
      if (!fits(other, W[slot])) return { text: MEALS[W[slot]].short + ' only works as the 4-day lunch, so these two cannot trade places.' };
      o[other] = W[slot]; o[slot] = id;
      msg = 'The two lunches traded places: ' + MEALS[id].short + ' is now for ' + daysOf(W, slot) + ' days.';
    } else o[slot] = id;
  } else o[slot] = id;
  SLOTS.forEach((k) => { if (o[k] === W.base[k]) delete o[k]; });
  if (Object.keys(o).length) S.sched[a] = o; else delete S.sched[a];
  const N = weekOf(a);
  if (!msg) msg = 'Both lunches changed: now ' + MEALS[N.l1].short + ' and ' + MEALS[N.l2].short + '.' + (isPair(id) ? ' They come as a pair.' : '');
  if (Object.keys(S.have['m' + weekMonday(a)] || {}).length) msg += ' Check the shopping list.';
  prune(); save();
  return { text: msg, undo: { a, before } };
}
function shownAbs() {
  const c = curAbs(), lo = Math.max(0, c);
  if (vw != null) return Math.min(Math.max(vw, lo), lo + 15);
  return c < 0 ? 0 : dayIdx(now()) >= 4 ? c + 1 : c;
}
const weekMonday = (a) => S.anchor + 7 * a;
const haveKey = () => 'm' + weekMonday(shownAbs());
function hasNote(x) { return !!(x && ((x.text || '').trim() || (x.tags || []).length)); }
function servings(W) { const c = {}; W.days.forEach((d) => { c[d[0]] = (c[d[0]] || 0) + 1; c[d[1]] = (c[d[1]] || 0) + 1; }); return c; }
const daysOf = (W, k) => servings(W)[k];
/* How much of a recipe to cook: the days it is eaten this week over the days it was written for. */
const ratio = (W, k) => daysOf(W, k) / MEALS[W[k]].n;
/* A lunch written for one rhythm (Mon, Wed, Fri, Sun or Tue, Thu, Sat) and eaten on the other: say the right days. */
function dayText(text, id, slot) {
  const own = slotOf(id);
  if (!slot || slot === own || MEALS[id].kind !== 'L' || MEALS[id].pin) return text;
  return own === 'l1'
    ? text.replace(/Monday and Wednesday in the fridge, Friday and Sunday in the freezer/g, 'Tuesday in the fridge, Thursday and Saturday in the freezer').replace(/Monday and Wednesday/g, 'Tuesday').replace(/Friday and Sunday/g, 'Thursday and Saturday')
    : text.replace(/Thursday and Saturday/g, 'Friday and Sunday').replace(/Tuesday in the fridge/g, 'Monday and Wednesday in the fridge').replace(/Tuesday/g, 'Monday and Wednesday');
}

/* ---------- amounts ---------- */
const FR = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
function frac(v) {
  let w = Math.floor(v + 1e-9), best = 0, bd = 9;
  const f = v - w;
  FR.forEach((x, i) => { if (i === 1 && w > 0) return; const d = Math.abs(x[0] - f); if (d < bd - 1e-9) { bd = d; best = i; } });
  if (best === FR.length - 1) { w += 1; best = 0; }
  if (w === 0 && best === 0) best = 1;
  return (w ? String(w) : '') + FR[best][1];
}
function grams(g) {
  if (g < 10) return (Math.round(g * 10) / 10) + ' g';
  return (g < 30 ? Math.round(g) : g < 100 ? Math.round(g / 5) * 5 : Math.round(g / 10) * 10) + ' g';
}
const PLURAL = { egg: 'eggs', clove: 'cloves', slice: 'slices', mushroom: 'mushrooms', can: 'cans', lemon: 'lemons', jar: 'jars', box: 'boxes', tub: 'tubs', portion: 'portions', wedge: 'wedges', cup: 'cups' };
const SINGLE = {}; Object.keys(PLURAL).forEach((k) => { SINGLE[PLURAL[k]] = k; });
const word = (u, n) => { const s = SINGLE[u] || u; return n === 1 || n === '1' || n === '½' || n === '¼' || n === '¾' || n === '⅓' || n === '⅔' ? s : (PLURAL[s] || s); };
/* Turns "{680 g}" and the like into the amount for the people who eat. f = food factor, p = people. */
function scaleOne(body, f, p) {
  const m = /^([\d.]+)\s*(.*)$/.exec(body);
  if (!m) return body;
  const n = +m[1], u = m[2].trim();
  if (u === 'g salt') { const t = n * f / 6; return t < 0.08 ? 'a small pinch of salt' : frac(t) + ' tsp salt'; }
  if (u === 'g') { const g = n * f; return grams(g) + (g >= 400 ? ' (' + (Math.round(g / 453.6 * 10) / 10) + ' lb)' : ''); }
  if (u === 'ml') { const v = n * f; return v >= 1000 ? (Math.round(v / 100) / 10) + ' L' : (v < 100 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10) + ' ml'; }
  if (u === 'L') return (Math.round(n * f * 10) / 10) + ' L';
  if (u === 'tsp' || u === 'Tbsp' || u === 'cup' || u === 'cups') {
    const t = n * f * (u === 'tsp' ? 1 : u === 'Tbsp' ? 3 : 48);
    if (t < 2.9) return frac(t) + ' tsp';
    const q = t / 3;
    if (t < 11.9 && Math.abs(q * 2 - Math.round(q * 2)) > 0.1) { /* not a whole or half tablespoon: spoons you can actually measure */
      const w = Math.floor(q + 1e-9), rem = t - 3 * w;
      return w === 0 ? frac(t) + ' tsp' : rem < 0.2 ? w + ' Tbsp' : w + ' Tbsp + ' + frac(rem) + ' tsp';
    }
    if (t < 11.9) return frac(q) + ' Tbsp';
    const c = frac(t / 48); return c + ' ' + word('cup', c);
  }
  if (u === 'egg' || u === 'eggs') { const c = Math.max(1, Math.round(n * p)); return c + ' ' + word('egg', c); }
  if (u === 'beaten eggs') { const c = Math.max(1, Math.round(n * f)); return c + ' ' + word('egg', c); }
  if (/^(jars?|boxes|box|tubs?|portions?|wedges?)$/.test(u)) { const c = Math.max(1, Math.round(n * p)); return c + ' ' + word(u, c); }
  if (/^cans?$/.test(u)) { const c = Math.ceil(n * f - 0.1); return c + ' ' + word(u, c); }
  if (/^lemons?$/.test(u)) { const c = frac(Math.round(n * f * 2) / 2); return c + ' ' + word(u, c); }
  const c = Math.max(1, Math.round(n * f));
  return c + (u ? ' ' + word(u, c) : '');
}
/* r = share of the written batch that is cooked (see ratio). */
const scaled = (text, r) => String(text).replace(/\{([^}]*)\}/g, (x, b) => '<b>' + scaleOne(b, food2() * (r || 1), S.people * (r || 1)) + '</b>');
function amount(k, g) {
  const f = FOODS[k];
  if (f.unit) { const n = Math.round(g / f.unit[0] * 10) / 10; return n + ' ' + f.unit[1] + (n === 1 ? '' : 's'); }
  if (f.ml) return (g >= 10 ? Math.round(g) : Math.round(g * 10) / 10) + ' ml';
  let t = grams(g);
  if (g >= 225 && !f.cooked) t += ' (' + (Math.round(g / 453.6 * 10) / 10) + ' lb)';
  return t;
}

/* ---------- nutrients ---------- */
function pillAdd(set) { const o = {}; Object.keys(PILLS).forEach((k) => { if (set[k]) Object.keys(PILLS[k].add).forEach((x) => { o[x] = (o[x] || 0) + PILLS[k].add[x]; }); }); return o; }
/* What the second person gets from a meal: the smaller portion, but whole eggs stay whole. */
function second(id) {
  const t = {}; NKEYS.forEach((k) => { t[k] = 0; });
  MEALS[id].ing.forEach(([f, g]) => { const x = facFor(f, g) - 1; FOODS[f].n.forEach((v, i) => { t[NKEYS[i]] += v * g * x / 100; }); });
  return t;
}
/* Food of an average day of the week (breakfast + lunch): one full portion, or the second person's. */
function weekAverage(W, two) {
  const t = {}; NKEYS.forEach((k) => { t[k] = 0; });
  W.days.forEach((d) => { [W[d[0]], W[d[1]]].forEach((id) => { const r = two ? second(id) : nutrition(id).raw; NKEYS.forEach((k) => { t[k] += r[k] / 7; }); }); });
  return t;
}
function bars(food, pills, T) {
  return NUTR.filter((x) => T[x[0]]).map((x) => {
    const k = x[0], f = food[k] || 0, p = pills[k] || 0, tot = f + p, pc = Math.round(tot / T[k] * 100);
    return '<div class="bar"><div class="bl"><span>' + x[1] + '</span><span>' + num(tot) + ' of ' + num(T[k]) + ' ' + x[2] + ' · <b>' + pc + '%</b></span></div>' +
      '<div class="bt"><i style="width:' + Math.min(100, f / T[k] * 100) + '%"></i><i class="pill" style="width:' + Math.max(0, Math.min(100 - f / T[k] * 100, p / T[k] * 100)) + '%"></i></div></div>';
  }).join('');
}
function gaps(food, pills, T) {
  return NUTR.filter((x) => T[x[0]] && x[3]).map((x) => { const left = T[x[0]] - (food[x[0]] || 0) - (pills[x[0]] || 0); return left > T[x[0]] * 0.05 ? '<li><b>' + x[1] + ':</b> about ' + num(left) + ' ' + x[2] + ' more. ' + x[3].charAt(0).toUpperCase() + x[3].slice(1) + '.</li>' : ''; }).join('');
}

/* ---------- small pieces ---------- */
const li = (s) => '<li>' + s + '</li>';
const em = (id, cls) => '<span class="em k-' + slotOf(id) + (cls ? ' ' + cls : '') + '">' + META[id][0] + '</span>';
const modeTag = (m) => (m.mode === 'cold' ? '🧊 Cold' : 'Microwave');
const pairOther = (id) => (WEEKS[PAIRWEEK].l1 === id ? WEEKS[PAIRWEEK].l2 : WEEKS[PAIRWEEK].l1);
const noteCount = () => Object.keys(MEALS).filter((id) => hasNote(S.notes[id])).length + (S.general.trim() ? 1 : 0);
function weekPicker() {
  const a = shownAbs(), c = curAbs(), lo = Math.max(0, c), W = weekOf(a);
  const when = a === c ? 'This week' : a === c + 1 ? 'Next week' : 'Week of ' + shortDate(weekMonday(a));
  return '<div class="wk"><button data-act="vw" data-v="' + (a - 1) + '"' + (a <= lo ? ' disabled' : '') + ' aria-label="Earlier week">‹</button><div><b>' + when + '</b><span class="meta">' + shortDate(weekMonday(a)) + ' – ' + shortDate(weekMonday(a) + 6) + ' · ' + esc(W.title) + '</span></div>' +
    '<button data-act="vw" data-v="' + (a + 1) + '"' + (a >= lo + 15 ? ' disabled' : '') + ' aria-label="Later week">›</button></div>';
}
function grid(cells) { return '<div class="grid4">' + cells.map((c) => '<div' + (c[2] ? ' class="off"' : '') + '><b>' + c[0] + '</b><span>' + c[1] + '</span></div>').join('') + '</div>'; }
function numGrid(id) {
  const m = MEALS[id], n = nutrition(id), t = TARGETS[m.kind], r = n.raw;
  return grid([[n.kcal, 'kcal', r.kcal < t.kcal[0] || r.kcal > t.kcal[1]], [n.p + ' g', 'protein', r.p < t.p], [n.na, 'mg sodium', r.na > t.na], [usd(mealCost(id)), 'a portion']]) +
    '<p class="meta' + (r.f < t.f ? ' off' : '') + '">' + n.f + ' g fiber · ' + n.c + ' g carbs · ' + n.sat + ' g saturated fat' + (S.people === 2 && S.p2 < 1 ? '<br>¾ portion: about ' + (Math.round(second(id).kcal / 5) * 5) + ' kcal, ' + Math.round(second(id).p) + ' g protein' : '') + '</p>';
}
/* One meal as a row: tap it to read it, Use puts it into the shown week. */
function tile(id, W, slot) {
  const m = MEALS[id], n = nutrition(id), on = W[slot] === id, there = on ? null : SLOTS.find((k) => W[k] === id);
  return '<div class="tile' + (on ? ' on' : '') + '" data-meal="' + id + '" data-slot="' + slot + '"><button class="tmain" data-act="open" data-v="' + id + '">' + em(id) +
    '<span class="tx"><b>' + esc(m.name) + '</b><span class="meta one">' + n.kcal + ' kcal · ' + n.p + ' g protein</span>' +
    (isPair(id) ? '<span class="meta">Comes as a pair with ' + esc(MEALS[pairOther(id)].short) + '</span>' : '') +
    (there ? '<span class="meta">Now your ' + daysOf(W, there) + '-day lunch</span>' : '') + '</span></button>' +
    (on ? '<span class="inweek" aria-label="In this week">✓</span>' : '<button class="use" data-act="use" data-slot="' + slot + '" data-v="' + id + '" aria-label="Use ' + esc(m.short) + ' this week">Use</button>') + '</div>';
}
function noteBox(id) {
  const m = MEALS[id], n = S.notes[id] || { text: '', tags: [] }, has = hasNote(n), old = has && n.rev && n.rev < m.rev;
  return '<div class="card"><h3>Note for Genos</h3><p class="muted">What would you change? Tap what fits, or write it.</p>' +
    (old ? '<p class="tip">This recipe was changed after your note. Try the new version, then clear or update the note.</p>' : '') +
    '<div class="chips">' + TAGS.map((t) => '<button class="chip' + (n.tags.indexOf(t) >= 0 ? ' on' : '') + '" data-act="tag" data-id="' + id + '" data-v="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
    '<textarea data-note="' + id + '" rows="4" placeholder="Example: chicken was dry on day 3, want more chili, could not find shelled edamame">\n' + esc(n.text) + '</textarea>' +
    '<p class="muted saved" data-saved="' + id + '">' + (has ? 'Saved on this phone. Send it from More → Notes.' : '') + '</p></div>';
}
function ingTable(id, days) {
  const m = MEALS[id];
  const rows = m.ing.map(([k, g, h]) => '<tr><td>' + esc(FOODS[k].name) + (h && !FOODS[k].unit ? '<span class="meta">' + esc(h) + '</span>' : '') + '</td><td>' + amount(k, g) + '</td><td>' + amount(k, g * days * facFor(k, g)) + '</td></tr>').join('');
  const extra = m.also.map((k) => FOODS[k].name).concat(m.spice.map((k) => SPICES[k][0]));
  return '<div class="card"><h3>Ingredients</h3><table class="ing"><tr><th></th><th>Each</th><th>' + days + ' days, for ' + S.people + '</th></tr>' + rows + '</table>' +
    (extra.length ? '<p class="muted">Plus a little: ' + esc(extra.join(', ')) + '.</p>' : '') + '</div>';
}
function cookBody(id, noThu, slot, r) {
  const m = MEALS[id], T = (x) => scaled(dayText(x, id, slot), r);
  return '<ol class="steps">' + m.prep.map((x) => li(T(x))).join('') + '</ol><p><b>Pack:</b> ' + T(m.pack) + '</p>' +
    (m.ahead || []).map((x) => '<p><b>' + x[0] + ':</b> ' + T(x[1]) + '</p>').join('') +
    (m.thu && !noThu ? '<p><b>Thursday night:</b> ' + T(m.thu) + '</p>' : '') + (m.two && S.people === 2 ? '<p class="tip">' + T(m.two) + '</p>' : '') +
    '<p class="muted"><b>Keeps:</b> ' + m.keeps + '</p>';
}
function microCard(id) {
  const r = nutrition(id).raw, T = DAILY.m;
  return '<div class="card"><h3>In one portion</h3><table><tr><th></th><th>Amount</th><th>Of a man’s day</th></tr>' +
    NUTR.filter((x) => x[0] !== 'p').map((x) => '<tr><td>' + x[1] + '</td><td>' + num(r[x[0]]) + ' ' + x[2] + '</td><td>' + Math.round(r[x[0]] / T[x[0]] * 100) + '%</td></tr>').join('') +
    '<tr><td>Saturated fat</td><td>' + (Math.round(r.sat * 10) / 10) + ' g</td><td></td></tr></table><p class="muted">From the food only. Pills and the whole day are under More → Nutrients.</p></div>';
}

/* ---------- one meal, as its own page ---------- */
function viewMeal(id) {
  const m = MEALS[id], a = mealAbs == null ? shownAbs() : mealAbs, W = weekOf(a), inSlot = SLOTS.find((k) => W[k] === id), can = slotsFor(id), wk = shortDate(weekMonday(a));
  const days = inSlot ? daysOf(W, inSlot) : m.n;
  const segs = [['day', 'Day'], ['cook', 'Cook'], ['nutri', 'Nutrients'], ['note', hasNote(S.notes[id]) ? 'Note ●' : 'Note']];
  const useBtn = (k) => '<button class="' + (inSlot ? 'ghost wide' : 'big') + '" data-act="use" data-slot="' + k + '" data-v="' + id + '">' + (can.length > 1 ? (inSlot ? 'Make it the ' + (k === 'l1' ? 4 : 3) + '-day lunch' : 'Use for ' + (k === 'l1' ? 4 : 3) + ' days, week of ' + wk) : 'Use in the week of ' + wk) + '</button>';
  let h = '<button class="back" data-act="back">‹ Back</button>' +
    '<div class="hero" data-meal="' + id + '">' + em(id, 'big') + '<div><p class="tag">' + (m.kind === 'B' ? 'Breakfast' : 'Lunch') + ' · ' + modeTag(m) + ' · ' + META[id][1] + '</p><h1>' + esc(m.name) + '</h1></div></div>' +
    numGrid(id) + '<p class="why">' + m.why + '</p>' +
    (inSlot ? '<p class="inweek wide">✓ In your week of ' + wk + ' · ' + days + ' days</p>' : '') +
    can.filter((k) => k !== inSlot).map(useBtn).join('') +
    (isPair(id) && !inSlot ? '<p class="muted">Comes as a pair with ' + esc(MEALS[pairOther(id)].short) + ': using it changes both lunches.</p>' : '') +
    '<div class="seg">' + segs.map((x) => '<button class="' + (seg === x[0] ? 'on' : '') + '" data-act="seg" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  if (seg === 'cook') h += '<div class="card"><h3>Sunday cook</h3><p class="muted">For ' + days + ' days, ' + whoText() + '.</p>' + cookBody(id, false, inSlot, days / m.n) + '</div>';
  else if (seg === 'nutri') h += microCard(id);
  else if (seg === 'note') h += noteBox(id);
  else h += '<div class="card"><h3>On the day</h3><ol class="steps">' + m.eat.map(li).join('') + '</ol><p class="muted"><b>Keeps:</b> ' + m.keeps + '</p></div>' + ingTable(id, days);
  return h;
}

/* ---------- today ---------- */
function slots(date) {
  const a = Math.round((mondayNum(date) - S.anchor) / 7);
  if (a < 0) return null;
  const W = weekOf(a), d = W.days[dayIdx(date)], p = S.pick[dnum(date)] || {};
  const other = (k) => k.charAt(0) + (k.charAt(1) === '1' ? '2' : '1');
  const bk = p.b ? other(d[0]) : d[0], lk = p.l ? other(d[1]) : d[1];
  return { a, W, b: W[bk], l: W[lk], bOther: W[other(bk)], lOther: W[other(lk)], src: d[2], swapped: p };
}
function aheadOf(W, label) { const out = []; SLOTS.forEach((k) => (MEALS[W[k]].ahead || []).forEach((x) => { if (x[0] === label) out.push(scaled(dayText(x[1], W[k], k), ratio(W, k))); })); return out; }
function thuOf(W) { return SLOTS.filter((k) => MEALS[W[k]].thu).map((k) => scaled(MEALS[W[k]].thu, ratio(W, k))); }
function tonight(date) {
  const out = [], a = Math.round((mondayNum(date) - S.anchor) / 7), i = dayIdx(date);
  if (a >= 0 && i < 6) {
    const W = weekOf(a), t = W.days[i + 1];
    if (t[2] === 'freezer') out.push('Tonight: move tomorrow’s lunch (' + MEALS[W[t[1]]].short + ') from the freezer to the fridge.');
    if (t[0] === 'b2' && MEALS[W.b2].freeze && i + 1 >= 3) out.push('Tonight: move tomorrow’s breakfast (' + MEALS[W.b2].short + ') from the freezer to the fridge.');
    if (i === 3) thuOf(W).forEach((x) => out.push('Tonight: ' + x));
  }
  const nw = a < 0 ? (a === -1 ? 0 : -1) : a + 1;
  if (nw >= 0) {
    const N = weekOf(nw);
    if (i === 4 || i === 5) out.push('<b>Shop for next week</b> (' + esc(N.title) + ') before Sunday. <button class="small ghost" data-act="go" data-v="shop" data-w="' + nw + '">Shopping list</button>');
    if (i === 4) { aheadOf(N, 'Friday').forEach((x) => out.push('Tonight, for Sunday’s cook: ' + x)); aheadOf(N, 'Saturday morning').forEach((x) => out.push('Tomorrow morning, for Sunday’s cook: ' + x)); }
    if (i === 5) { aheadOf(N, 'Saturday morning').forEach((x) => out.push('This morning, for Sunday’s cook: ' + x)); aheadOf(N, 'Saturday night').forEach((x) => out.push('Tonight, for Sunday’s cook: ' + x)); }
    if (i === 6) out.push('<b>Cook day</b> for next week (' + esc(N.title) + '), about ' + cookMins(N) + ' min. <button class="small ghost" data-act="go" data-v="cook" data-w="' + nw + '">Open the cook plan</button>');
  }
  return out;
}
function cookMins(W) { return (W.plan ? W.mins : 90) + (S.people === 2 ? 15 : 0); }
function setupCard() {
  return '<div class="card"><h3>Who is eating?</h3><div class="seg"><button class="' + (S.people === 1 ? 'on' : '') + '" data-act="people" data-v="1">Just me</button><button class="' + (S.people === 2 ? 'on' : '') + '" data-act="people" data-v="2">Two of us</button></div>' +
    (S.people === 2 ? '<p class="muted">The second person’s portion:</p><div class="seg"><button class="' + (S.p2 === 1 ? 'on' : '') + '" data-act="p2" data-v="1">Same size</button><button class="' + (S.p2 < 1 ? 'on' : '') + '" data-act="p2" data-v="0.75">Smaller (¾)</button></div>' +
      '<p class="muted">Smaller suits someone who is lighter or less active: about 370 kcal at breakfast and 470 at lunch. Hungry an hour later, or losing weight without wanting to? Switch to the same size.</p>' : '') +
    '<p class="muted">Recipes, the shopping list and the cost all follow this.</p></div>';
}

function todayCard(slot, s, ate, t) {
  const id = s[slot], m = MEALS[id], n = nutrition(id), done = !!ate[slot], other = slot === 'b' ? s.bOther : s.lOther;
  const noSwap = slot === 'l' && !s.swapped.l && !MEALS[s.lOther].freeze && dayIdx(t) > 2;
  return '<div class="card meal' + (done ? ' done' : '') + '" data-meal="' + id + '"><div class="mh">' + em(id) + '<div><p class="tag">' + (slot === 'b' ? 'Breakfast' : 'Lunch') + ' · ' + modeTag(m) + (slot === 'l' && !s.swapped.l ? ' · from the ' + s.src : '') + '</p><h3>' + esc(m.name) + '</h3>' +
    '<p class="meta">' + n.kcal + ' kcal · ' + n.p + ' g protein · ' + n.na + ' mg sodium</p></div></div>' +
    (done ? '' : '<ol class="steps">' + m.eat.map(li).join('') + '</ol>') +
    '<div class="row"><button class="' + (done ? 'on' : 'pri') + '" data-act="ate" data-v="' + slot + '">' + (done ? '✓ Eaten' : 'Eaten') + '</button>' +
    (done || noSwap ? '' : '<button class="ghost swap" data-act="swap" data-v="' + slot + '">Swap → ' + esc(MEALS[other].short) + '</button>') + '</div>' +
    (noSwap && !done ? '<p class="muted">No swap today: the other lunch (' + esc(MEALS[other].short) + ') only keeps until Wednesday.</p>' : '') +
    '<div class="links"><button class="link" data-act="open" data-v="' + id + '">Full recipe</button><button class="link" data-act="open" data-seg="note" data-v="' + id + '">' + (hasNote(S.notes[id]) ? '📝 My note' : '📝 Add a note') + '</button></div></div>';
}
function viewToday() {
  const t = now(), s = slots(t), dn = dnum(t);
  let h = '<h1>Today</h1><p class="sub">' + nice(dn) + '</p>';
  if (saveFailed) h += '<div class="warn">This browser is not saving. Notes will be lost when you close the page. Turn off private browsing.</div>';
  const tips = tonight(t).map((x) => '<div class="tip">' + x + '</div>').join('');
  if (!S.setup) h += setupCard() + '<button class="big" data-act="setupdone">That’s right</button>';
  if (!s) {
    const W = weekOf(0);
    h += '<div class="card"><p class="tag">Starts ' + nice(S.anchor) + '</p><h3>Your first week</h3><div class="slots">' + SLOTS.map((k) => '<button class="slot" data-act="open" data-v="' + W[k] + '">' + em(W[k]) + '<b>' + esc(MEALS[W[k]].short) + '</b></button>').join('') + '</div>' +
      '<ol class="steps"><li><b>Pick</b> your four meals, or keep these. <button class="small ghost" data-act="go" data-v="meals" data-w="0">All meals</button></li><li><b>Shop</b> by Saturday. <button class="small ghost" data-act="go" data-v="shop" data-w="0">Shopping list</button></li><li><b>Cook</b> on Sunday, about ' + cookMins(W) + ' min. <button class="small ghost" data-act="go" data-v="cook" data-w="0">Cook plan</button></li></ol>' +
      '<button class="link" data-act="startnow">I already cooked: start this week</button></div>' + tips +
      '<div class="card"><h3>Until then, no cooking needed</h3><ul><li><b>Breakfast:</b> 2 boiled eggs, ¾ cup plain Greek yogurt, 1 cup berries, a small handful of walnuts.</li><li><b>Lunch:</b> microwave rice cup, frozen broccoli and edamame (microwaved as the bag says), a can of no-salt-added salmon or tuna, lemon, chili.</li></ul></div>';
    return h;
  }
  const ate = S.ate[dn] || {};
  h += tips;
  if (s.swapped.b || s.swapped.l) h += '<div class="tip">Swapped today. Eat today’s planned one on the day you took this from. Thaw reminders still follow the plan.' + (s.swapped.l && dayIdx(t) > 2 ? ' <b>Check where the box is:</b> a lunch cooked on Sunday and kept in the fridge is good until Wednesday' + (MEALS[s.l].freeze ? '; after that it must come from the freezer.' : ', and this one is not frozen.') : '') + '</div>';
  h += todayCard('b', s, ate, t) + todayCard('l', s, ate, t);
  const a = nutrition(s.b), b = nutrition(s.l), food = {}; NKEYS.forEach((k) => { food[k] = a.raw[k] + b.raw[k]; });
  h += '<div class="card"><h3>After these two</h3>' + grid([[num(a.kcal + b.kcal), 'kcal'], [(a.p + b.p) + ' g', 'protein'], [(a.f + b.f) + ' g', 'fiber'], [num(a.na + b.na), 'mg sodium']]) +
    '<p class="muted"><b>Left for dinner</b> on a 2,400 kcal day: about ' + num(Math.round((2400 - a.kcal - b.kcal) / 50) * 50) + ' kcal and ' + Math.max(0, 130 - a.p - b.p) + '–' + (150 - a.p - b.p) + ' g protein. Sodium room: ' + num(Math.floor((2300 - a.na - b.na) / 50) * 50) + ' mg.</p>' +
    '<details><summary>Minerals and vitamins</summary><p class="muted">Full portion' + (S.pills.multi || S.pills.fish ? ', with the daily pills' : '') + '. Green is food, blue is pills.</p>' + bars(food, pillAdd(S.pills), DAILY.m) + '</details>' +
    '<button class="link" data-act="go" data-v="nutri" data-w="' + s.a + '">What dinner should add</button></div>';
  return h;
}

/* ---------- meals: the week's four picks, and every meal there is ---------- */
function viewMeals() {
  const a = shownAbs(), W = weekOf(a), cost = weekCost(W), meals = 14 * S.people, sv = servings(W), t = now(), cur = curAbs() === a ? dayIdx(t) : -1;
  const HEAD = { b1: 'Cold breakfasts · 4 days a week', b2: 'Microwave breakfasts · 3 days a week', l1: 'Lunch for 4 days · Mon, Wed, Fri, Sun', l2: 'Lunch for 3 days · Tue, Thu, Sat' };
  const rows = W.days.map((d, i) => '<tr' + (i === cur ? ' class="now"' : '') + '><td>' + DAYNAMES[i] + '</td><td>' + esc(MEALS[W[d[0]]].short) + '</td><td>' + esc(MEALS[W[d[1]]].short) + '<span class="meta">' + d[2] + '</span></td></tr>').join('');
  let h = '<h1>Meals</h1>' + weekPicker() +
    '<div class="slots">' + SLOTS.map((k) => '<button class="slot" data-act="open" data-v="' + W[k] + '" data-slot="' + k + '"><span class="tag">' + (k.charAt(0) === 'b' ? 'Breakfast' : 'Lunch') + ' · ' + sv[k] + ' days</span>' + em(W[k]) + '<b>' + esc(MEALS[W[k]].short) + '</b></button>').join('') + '</div>' +
    '<p class="muted">About ' + usd(cost) + ' this week · ' + usd(cost / meals) + ' a meal</p>' +
    (W.custom ? '<button class="small ghost" data-act="resetweek">Back to the planned week (' + esc(W.base.title) + ')</button>' : '') +
    '<details class="card"><summary><b>Which day is which</b></summary><table><tr><th></th><th>Breakfast</th><th>Lunch</th></tr>' + rows + '</table>' + (W.note ? '<p class="muted">' + W.note + '</p>' : '') + '</details>' +
    '<h2>All ' + Object.keys(MEALS).length + ' meals</h2><p class="muted">Tap a meal to read it. <b>Use</b> puts it into this week, in place of the one in that group. Most lunches work for 4 days or for 3, so they are listed under both.</p>' +
    '<div class="chips">' + [['all', 'All'], ['B', 'Breakfast'], ['L', 'Lunch']].map((x) => '<button class="chip' + (filter === x[0] ? ' on' : '') + '" data-act="filter" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  SLOTS.forEach((k) => {
    if (filter !== 'all' && filter.toLowerCase() !== k.charAt(0)) return;
    const ids = Object.keys(MEALS).filter((id) => !isPair(id) && MEALS[id].kind === (k.charAt(0) === 'b' ? 'B' : 'L') && fits(k, id));
    h += '<h3 class="sec" data-sec="' + k + '">' + HEAD[k] + '</h3>' + ids.map((id) => tile(id, W, k)).join('');
  });
  if (filter !== 'B') h += '<h3 class="sec" data-sec="pair">Lunch pair · salmon Mon–Wed, curry Thu–Sun</h3>' + Object.keys(MEALS).filter(isPair).map((id) => tile(id, W, slotOf(id))).join('');
  return h;
}

function weekCost(W) { const sv = servings(W); return SLOTS.reduce((s, k) => s + MEALS[W[k]].ing.reduce((x, [f, g]) => { const b = FOODS[f].buy; return x + (b ? buyGrams(f, g) * b.usd / b.g * sv[k] * facFor(f, g) : 0); }, 0), 0); }
const GUIDE = `<h2>The rules behind it</h2>
<details class="card"><summary><b>What each meal has to hit</b></summary><ul><li><b>Breakfast:</b> 450–530 kcal, 30 g protein or more, 8 g fiber or more, 400 mg sodium at most.</li><li><b>Lunch:</b> 580–660 kcal, 45 g protein or more, 9 g fiber or more, 500 mg sodium at most.</li><li>A number in orange is outside its target.</li><li>Those are for one full portion, sized for a man on about 2,400 kcal a day who is losing fat slowly and wants 130–150 g protein.</li><li>The numbers are estimates from standard food tables and typical labels. They shift with the brand, how much fat you trim and how you cook the rice. Sodium varies most: check the labels of sauces, pastes and canned food.</li><li>These are example targets, not a prescription. Calorie needs differ from person to person.</li></ul></details>
<details class="card"><summary><b>Rice and blood sugar</b></summary><ul><li>100–120 g cooked rice (about ¾ cup) per meal, as listed. Weigh it once so you know what it looks like. Extra rice from the pot is for dinner.</li><li>Vegetables and protein first, rice last, may make the rise in blood sugar smaller.</li><li>So may a 15-minute walk after lunch.</li><li>Want fewer carbs in a lunch? Take out a third of the rice and add ⅓ cup more edamame.</li><li>Take any medicine exactly as prescribed, with the meal it belongs to. Ask your doctor or pharmacist before a big change in how you eat.</li></ul></details>
<details class="card"><summary><b>Salt</b></summary><ul><li>Measure soy sauce, fish sauce, hoisin and pastes with a teaspoon. They are where the sodium is.</li><li>Less-sodium soy sauce: about 200 mg per teaspoon. Regular: about 300.</li><li>MSG has about a third of the sodium of salt: it replaces some salt, it does not go on top.</li><li>Flavour without salt: vinegar, lime, garlic, ginger, scallion, chili, toasted sesame, a hard sear.</li><li>Canned beans and canned fish: buy the ones that say no salt added.</li><li>Avoid at Costco for these meals: rotisserie chicken (about 460 mg per 3 oz), smoked salmon, cottage cheese, tortillas, seasoned or “enhanced” raw meat.</li><li><b>No potassium salt substitutes</b> (NoSalt, Lite Salt) unless a doctor or pharmacist says they are safe with any medicine you take.</li></ul></details>
<details class="card"><summary><b>Keeping it safe</b></summary><ul><li>Cooked food: 3–4 days in the fridge. That is why the later days come from the freezer.</li><li>Rice: boxed and into the fridge or freezer within 1 hour of cooking. Reheat once, until steaming hot (165°F).</li><li>Move a frozen box to the fridge the night before. The Today tab reminds you. ${FROZEN}</li><li>Frozen broccoli and edamame go into the boxes uncooked and are cooked by the microwave on the day: heat until steaming, never eat a box cold.</li><li>Two boxes in the microwave at once need about 1½ times as long. Stir both.</li><li>Eggs: the official advice is to cook them until yolk and white are firm; those keep a week in the shell. Jammy eggs are a choice: eat them within 3 days.</li><li>Salmon and steak: 145°F is the official safe temperature.</li><li>Fridge at 40°F or colder. A week for two means about 12 boxes in the freezer at once: check there is room.</li></ul></details>
<details class="card"><summary><b>Dinner</b></summary><ul><li>On a 2,400 kcal day, dinner and a snack have roughly 1,250 kcal left and should bring 45–60 g protein (full portion).</li><li>Two cups of vegetables, and beans, lentils or fruit for the last 10 g of fiber.</li><li>More → Nutrients shows which minerals dinner should bring.</li><li>Steak, katsudon, braises: fine, with a measured 120–150 g of rice and a big green side.</li><li>Restaurant or all-you-can-eat tonight? Pick the lowest-sodium breakfast and lunch that day.</li><li>Training day: add ¾ cup Greek yogurt or a glass of milk as a snack.</li></ul></details>
<p class="muted">General guidance, not medical advice. Take any medicine exactly as prescribed.</p>`;

/* ---------- shopping ---------- */
/* Walks the weeks in order from the first one with an empty kitchen, so a pack bought earlier is used up before another is bought. */
function shopFor(n) {
  const stock = {}, seen = {};
  let rows = [], spices = [];
  for (let j = 0; j <= n; j++) {
    const W = weekOf(j), need = {}, sv = servings(W); rows = []; spices = [];
    SLOTS.forEach((k) => {
      const m = MEALS[W[k]];
      m.ing.forEach(([f, g]) => { need[f] = (need[f] || 0) + buyGrams(f, g) * sv[k] * facFor(f, g); });
      m.also.forEach((f) => { need[f] = (need[f] || 0) + 15 * food2(); });
      m.spice.forEach((sp) => { if (!seen[sp]) { seen[sp] = 1; spices.push(sp); } });
    });
    Object.keys(need).forEach((f) => {
      const b = FOODS[f].buy;
      if (!b) { rows.push({ f, need: need[f], none: true }); return; }
      const have = b.keep === 'week' ? 0 : (stock[f] || 0);
      const packs = have >= need[f] ? 0 : Math.max(1, Math.ceil((need[f] - have) / b.g - 0.02));
      stock[f] = Math.max(0, have + packs * b.g - need[f]);
      rows.push({ f, need: need[f], packs, cost: packs * b.usd, left: stock[f], at: b.at, keep: b.keep, pack: b.pack });
    });
  }
  return { rows, spices };
}
function starch(W) {
  const out = [];
  ['rice', 'pasta'].forEach((f) => {
    let g = 0; SLOTS.forEach((k) => MEALS[W[k]].ing.forEach(([x, q]) => { if (x === f) g += q * servings(W)[k] * food2(); }));
    if (g) { const dry = g * FOODS[f].cooked; out.push(f === 'rice' ? grams(dry) + ' dry rice (' + frac(dry / 185) + ' US cups) makes the ' + grams(g) + ' of cooked rice for the week' : grams(dry) + ' dry pasta makes the ' + grams(g) + ' cooked for the week'); }
  });
  return out;
}
function viewShop() {
  const a = shownAbs(), W = weekOf(a), L = shopFor(a), have = S.have[haveKey()] || {};
  const line = (key, name, sub, cost) => '<label class="item' + (have[key] ? ' got' : '') + '"><input type="checkbox" data-have="' + key + '"' + (have[key] ? ' checked' : '') + '><span><b>' + esc(name) + '</b><br><span class="muted">' + sub + '</span></span><span class="price">' + (cost ? usd(cost) : '') + '</span></label>';
  const row = (r) => {
    const f = FOODS[r.f];
    let sub = r.packs + ' × ' + esc(r.pack) + ' · you use ' + amount(r.f, r.need);
    if (r.keep !== 'week' && r.left > f.buy.g * 0.2) sub += ', the rest keeps for later weeks';
    else if (r.left > 300) sub += ', ' + grams(r.left) + ' left for dinners and snacks';
    return line(r.f + ':' + r.packs, f.name, sub, r.cost);
  };
  const buy = L.rows.filter((r) => r.packs > 0), cost = buy.filter((r) => r.at === 'costco'), other = buy.filter((r) => r.at !== 'costco');
  const home = L.rows.filter((r) => !r.none && r.packs === 0), basics = L.rows.filter((r) => r.none);
  const sp = L.spices.map((k) => ({ k, n: SPICES[k][0], usd: SPICES[k][2] }));
  const sum = (x) => x.reduce((s, r) => s + (have[r.f ? r.f + ':' + r.packs : 'sp_' + r.k] ? 0 : (r.cost || r.usd || 0)), 0);
  const fresh = buy.filter((r) => r.keep === 'week'), last = buy.filter((r) => r.keep !== 'week');
  const eaten = weekCost(W), till = sum(buy) + sum(sp), meals = 14 * S.people;
  let h = '<h1>Shop</h1>' + weekPicker() +
    '<div class="card">' + grid([[usd(till), 'at the till'], [usd(eaten), 'food eaten this week'], [usd(eaten / meals), 'a meal']]) + '<p class="muted">For ' + whoText() + '.</p>' +
    '<p class="muted">' + usd(sum(fresh)) + ' is fresh food for this week. ' + usd(sum(last) + sum(sp)) + ' is packs and pantry that last into later weeks.' + (a === 0 ? ' The first shop is the big one.' : '') + ' Tick what you already have.</p></div>';
  if (cost.length) h += '<div class="card"><h3>Costco</h3>' + cost.map(row).join('') + '</div>';
  if (other.length || sp.length) h += '<div class="card"><h3>Any grocery or H Mart</h3><p class="muted">Things Costco usually does not carry, or only in sizes too big to use up.</p>' + other.map(row).join('') + sp.map((x) => line('sp_' + x.k, x.n, 'spice jar, lasts months', x.usd)).join('') + '</div>';
  if (home.length) h += '<details class="card"><summary><b>Already at home</b> (' + home.length + ') if you shopped the earlier weeks. Not there? Add it to your list.</summary>' + home.map((r) => line(r.f + ':0', FOODS[r.f].name, 'you use ' + amount(r.f, r.need) + ', bought in an earlier week', 0)).join('') + '</details>';
  h += '<div class="card"><h3>Before you go</h3><ul>' + (basics.length ? '<li>Check you have: ' + basics.map((r) => esc(FOODS[r.f].name.toLowerCase())).join(', ') + '.</li>' : '') +
    starch(W).map((x) => '<li>' + x + '.</li>').join('') + '<li>Meat: plain, not “seasoned”, “enhanced” or in a solution. That is hidden salt.</li><li>Split big packs of raw meat into week-size bags and freeze them the day you buy them.</li><li>Containers: ' + (10 * S.people) + ' boxes that go in the microwave and freezer (7 lunches and 3 breakfasts each), ' + (2 * S.people) + ' jars, a few small tubs for sauces.</li></ul>' +
    '<p class="muted">Prices are estimates for a Chicago Costco in late 2026, not read from the shelf. Type the real price in a note if one is far off. The list assumes you cooked the planned weeks before this one.</p></div>';
  return h;
}


/* ---------- cook ---------- */
function viewCook() {
  const a = shownAbs(), W = weekOf(a), thu = thuOf(W), sv = servings(W);
  const before = ['Friday', 'Saturday morning', 'Saturday night'].map((d) => aheadOf(W, d).map((x) => '<li><b>' + d + '</b><span>' + x + '</span></li>').join('')).join('');
  let h = '<h1>Cook</h1>' + weekPicker() +
    '<div class="card"><h3>Sunday · about ' + cookMins(W) + ' min</h3><p class="muted">Amounts are for ' + whoText() + '.' + (W.note ? ' ' + W.note : '') + '</p>' +
    '<ul class="tl">' + before + (W.plan ? W.plan.map((p) => '<li><b>' + p[0] + '</b><span>' + p[1] + '</span></li>').join('') : '') + '</ul>' +
    (W.plan ? '' : '<p class="muted">You picked your own meals for this week, so there is no ready-made timeline. Start the rice and whatever simmers or roasts longest, fill the gaps with jars and sauces, and box everything at the end.</p>') +
    starch(W).map((x) => '<p class="muted"><b>Starch:</b> ' + x + '.</p>').join('') + '</div>' +
    (thu.length ? '<div class="card"><h3>Thursday night · 10–20 min</h3><ul>' + thu.map(li).join('') + '</ul></div>' : '') +
    '<h2>The four recipes</h2>';
  SLOTS.forEach((k) => {
    const id = W[k], m = MEALS[id];
    h += '<details class="card rec" data-meal="' + id + '"><summary>' + em(id) + '<span class="tx"><b>' + esc(m.name) + '</b><span class="meta">' + (m.kind === 'B' ? 'Breakfast' : 'Lunch') + ' · ' + sv[k] + ' days</span></span></summary>' + cookBody(id, true, k, ratio(W, k)) +
      '<button class="link" data-act="open" data-v="' + id + '">Ingredients and the full recipe</button></details>';
  });
  h += '<details class="card"><summary><b>Rice, boxes and cooking for two</b></summary><ul><li>Rice: cook it the way you usually do, soft and a little sticky. Weigh the portions into shallow boxes while hot, cool 20 min with the lids off, then fridge or freezer within the hour. Do not wait for the other dishes.</li>' +
    '<li>Frozen broccoli and edamame go into the boxes straight from the bag. They cook for the first time in the microwave on the day, so they stay green and tender-crisp. That is also why every box must be heated until steaming.</li>' +
    (S.people === 2 ? '<li>The bold amounts are already for both of you.' + (S.p2 < 1 ? ' Fill the second box or jar about three-quarters as full as the first. Eggs stay whole.' : '') + ' Use your widest pan and brown meat in two batches: a crowded pan steams.</li>' : '') + '</ul></details>';
  return h;
}

/* ---------- more: nutrients, notes, setup ---------- */
function viewNutri() {
  const a = shownAbs(), W = weekOf(a), avg = weekAverage(W), mine = pillAdd(S.pills);
  const tog = (set, k, label) => '<button class="' + (S[set][k] ? 'on' : 'ghost') + '" data-act="pill" data-set="' + set + '" data-v="' + k + '">' + (S[set][k] ? '✓ ' : '') + label + '</button>';
  let h = '<div class="card"><h3>Daily pills</h3><p class="muted">Tick what is taken every day. The bars below count them in.</p><p class="muted">Full portion:</p><div class="row">' + tog('pills', 'multi', 'Multivitamin') + tog('pills', 'fish', 'Fish oil') + '</div>' +
    (S.people === 2 ? '<p class="muted">Second person:</p><div class="row">' + tog('pills2', 'multi', 'Multivitamin') + tog('pills2', 'fish', 'Fish oil') + '</div>' : '') +
    '<p class="muted">Counted as: ' + PILLS.multi.name + ' (210 mg calcium, 120 mg magnesium) and ' + PILLS.fish.name + ' (300 mg omega-3 in one softgel, 250 mg of it EPA + DHA).</p></div>' + weekPicker();
  const person = (title, about, food, pills, T, extra) => '<div class="card"><h3>' + title + '</h3><p class="muted">' + about + '</p>' +
    '<p><b>Dinner and snacks should add:</b></p><ul>' + (gaps(food, pills, T) || '<li>No large gaps among the nutrients tracked here.</li>') + '</ul>' + (extra || '') +
    '<details><summary>All the numbers</summary><p class="muted">Green is food, blue is pills.</p>' + bars(food, pills, T) +
    '<div class="bar"><div class="bl"><span>Sodium (a limit, not a goal)</span><span>' + num(food.na) + ' of 2,300 mg</span></div><div class="bt"><i class="na" style="width:' + Math.min(100, food.na / 23) + '%"></i></div></div></details></div>';
  h += person('Full portion: an average day', 'Breakfast + lunch of this week, plus the pills. Targets: a man aged 19–30; protein is this plan’s own 130 g.', avg, mine, DAILY.m);
  if (S.people === 2) {
    const hers = weekAverage(W, true);
    h += person('Second person: an average day', (S.p2 < 1 ? '¾ portions (eggs stay whole)' : 'Same portions') + '. Targets: a woman aged 19–30, not pregnant or breastfeeding. About ' + (Math.round(hers.kcal / 10) * 10) + ' kcal and ' + Math.round(hers.p) + ' g protein from these two meals.', hers, pillAdd(S.pills2), DAILY.f,
      '<p class="tip"><b>Iron is the one to watch.</b> With periods she needs 18 mg a day, and the men’s multivitamin counted here has none. Whether she needs a supplement is a question for her doctor.</p>');
  }
  h += `<div class="card"><h3>What the multivitamin does and does not cover</h3><ul><li><b>Covered at about 100% of the daily value:</b> ${MULTI_COVERS}. Food does not need to chase these.</li><li><b>Not in it at all:</b> iron, potassium, vitamin K, choline.</li><li><b>Only a little:</b> calcium (210 of 1,000 mg) and magnesium (120 of 400 mg).</li><li>So the meals are built around those: greens, beans and lentils, seeds, tofu, yogurt, eggs, and fish.</li><li><b>Fish oil:</b> one softgel has 300 mg omega-3, 250 mg of it EPA + DHA. There is no official US target; 250–500 mg a day, or fish twice a week, is the common advice. Weeks with a salmon meal go far beyond it.</li><li>Not tracked here, because the multivitamin covers them: vitamin D, iodine, folate, B12 and the rest. This is not a complete assessment of a diet.</li></ul></div>
<div class="tip"><b>Potassium:</b> more of it from food is good for blood pressure for most people. If you have kidney disease, were told to limit potassium, or take a blood pressure medicine that raises potassium, ask your doctor before adding more. No potassium pills or salt substitutes on your own.</div>
<div class="card"><h3>Easy fillers for dinner or a snack</h3><table>
<tr><td><b>Potassium</b></td><td>Baked potato with skin: 900 mg. 1 cup cooked lentils: 730. Banana: 420. ½ avocado: 350. Glass of milk: 370.</td></tr>
<tr><td><b>Calcium</b></td><td>Glass of milk: 300 mg. ¾ cup Greek yogurt: 190. Can of sardines with bones: 350. 200 g tofu set with calcium: about 400 (brands differ, check the label).</td></tr>
<tr><td><b>Magnesium</b></td><td>Small handful of pumpkin seeds (1 oz): 160 mg. Almonds (1 oz): 77. ½ cup black beans: 60.</td></tr>
<tr><td><b>Choline</b></td><td>1 egg: 147 mg. 6 oz chicken or beef: about 120. 6 oz salmon: about 130.</td></tr>
<tr><td><b>Vitamin K</b></td><td>1 cup raw spinach: 145 mcg. 1 cup broccoli: 90.</td></tr>
<tr><td><b>Omega-3</b></td><td>6 oz salmon: about 3,000 mg. Can of sardines: about 1,200.</td></tr>
<tr><td><b>Iron</b></td><td>6 oz lean beef: 4–5 mg. 1 cup cooked lentils: 6.6. ½ block of tofu: 4. Eat plant iron with lemon, tomato or peppers: vitamin C helps it in.</td></tr></table><p class="muted">Spinach counts for less than its numbers: the body takes up little of its calcium and iron. Its vitamin K, potassium and magnesium are fine.</p></div>
<details class="card"><summary><b>Good to know</b></summary><ul><li>Vitamin K: the weeks differ a lot in greens. That only matters for people on warfarin, who should keep their intake steady and talk to their clinician before a big change.</li><li>Insulin and some other glucose-lowering medicines can cause low blood sugar when meals or carbohydrates change. Ask your care team before a big change in how you eat.</li><li>Some long-term medicines, metformin among them, can lower vitamin B12 over years. The multivitamin has 6 mcg; a blood test now and then settles it.</li><li>Tea, coffee and calcium pills block some iron: keep them an hour away from the iron-rich meal if iron is the worry.</li><li>One multivitamin a day, not two different ones: vitamin A, zinc and folic acid add up.</li><li>Magnesium from food has no upper limit. From pills, 350 mg a day is the limit.</li><li>The targets are the US Dietary Reference Intakes for healthy adults. The amounts in the food come from standard tables: treat them as rough.</li></ul></details>
<p class="muted">General guidance, not medical advice.</p>`;
  return h;
}
function exportText() {
  const d = now(), lines = ['MEAL PREP NOTES for Genos (' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ')', 'Cooking for ' + whoText() + '.'];
  let n = 0;
  Object.keys(MEALS).forEach((id) => {
    const x = S.notes[id];
    if (!hasNote(x)) return;
    n++;
    lines.push('', '[' + id + ' v' + (x.rev || MEALS[id].rev) + (x.rev && x.rev !== MEALS[id].rev ? ', recipe is now v' + MEALS[id].rev : '') + '] ' + (MEALS[id].kind === 'B' ? 'Breakfast' : 'Lunch') + ': ' + MEALS[id].name);
    if (x.tags.length) lines.push('Tags: ' + x.tags.join(', '));
    if (x.text.trim()) lines.push('Note: ' + x.text.trim());
  });
  if (S.general.trim()) { n++; lines.push('', 'GENERAL: ' + S.general.trim()); }
  return n ? lines.join('\n') : '';
}

function viewNotes() {
  const list = [];
  Object.keys(MEALS).forEach((id) => { const x = S.notes[id]; if (hasNote(x)) list.push('<div class="tile"><button class="tmain" data-act="open" data-seg="note" data-v="' + id + '">' + em(id) + '<span class="tx"><b>' + esc(MEALS[id].short) + '</b>' + (x.tags.length ? '<span class="meta">' + esc(x.tags.join(', ')) + '</span>' : '') + (x.text.trim() ? '<span class="meta">' + esc(x.text) + '</span>' : '') + '</span></button></div>'); });
  return '<div class="card"><h3>Send to Genos</h3><p class="muted">Write a note under any meal. Then copy them all, paste them into the Food chat, and the recipes get revised.</p>' +
    (list.length ? list.join('') : '<p class="muted">No meal notes yet. Open a meal and tap <b>Note</b>.</p>') +
    '<button class="big" data-act="copy">Copy all notes</button><button class="ghost" data-act="share" id="shareb" hidden>Share…</button>' +
    '<p class="muted" id="copymsg">' + (S.sent ? 'Last copied ' + new Date(S.sent).toLocaleDateString() + '.' : '') + '</p>' +
    '<textarea id="out" rows="6" readonly hidden></textarea>' +
    (list.length || S.general.trim() ? '<button class="link" data-act="clearnotes">Clear all notes (after Genos has revised)</button>' : '') + '</div>' +
    '<div class="card"><h3>About the whole plan</h3><textarea data-general rows="4" placeholder="Example: Sunday cook is too long, I want more beef, still hungry at 4 pm, she does not like tofu">\n' + esc(S.general) + '</textarea></div>';
}
function viewSetup() {
  const c = curAbs(), cyc = ((c % WEEKS.length) + WEEKS.length) % WEEKS.length;
  return setupCard() +
    '<div class="card"><h3>Look</h3><div class="seg">' + [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map((x) => '<button class="' + (S.theme === x[0] ? 'on' : '') + '" data-act="theme" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><p class="muted">Auto follows your phone.</p></div>' +
    '<div class="card"><h3>Which planned week is this?</h3><p class="muted">' + (c < 0 ? 'Not started: week 1 begins ' + nice(S.anchor) + '.' : 'Week ' + (cyc + 1) + ' of ' + WEEKS.length + ' (' + esc(WEEKS[cyc].title) + '). After week ' + WEEKS.length + ' it starts again.') + ' Tap to change. Meals you picked yourself are reset.</p><div class="seg wrap">' +
    WEEKS.map((x, i) => '<button class="' + (c >= 0 && i === cyc ? 'on' : '') + '" data-act="setweek" data-v="' + i + '">' + (i + 1) + '</button>').join('') + '</div></div>' + GUIDE +
    '<p class="muted">Notes and ticks live only in this browser on this phone. On an iPhone, add the page to the Home Screen (Share → Add to Home Screen) and always open it from that icon. Two phones keep two separate sets of ticks.</p>';
}
function viewMore() {
  const nn = noteCount();
  return '<h1>More</h1><div class="seg">' + [['nutri', 'Nutrients'], ['notes', 'Notes' + (nn ? ' (' + nn + ')' : '')], ['setup', 'Setup']].map((x) => '<button class="' + (sub === x[0] ? 'on' : '') + '" data-act="sub" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    (sub === 'notes' ? viewNotes() : sub === 'setup' ? viewSetup() : viewNutri());
}

/* ---------- render and events ---------- */
function noteOf(id) { if (!S.notes[id]) S.notes[id] = { text: '', tags: [] }; return S.notes[id]; }
function touch(id) {
  const n = noteOf(id); n.rev = MEALS[id].rev; n.date = dnum(now());
  const gone = !hasNote(n);
  if (gone) delete S.notes[id];
  save();
  document.querySelectorAll('[data-saved="' + id + '"]').forEach((e) => { e.textContent = saveFailed ? 'Could not save on this phone.' : gone ? '' : 'Saved on this phone. Send it from More → Notes.'; });
}
function prune() {
  const c = curAbs(), dn = dnum(now()), oldM = mondayNum(now()) - 14;
  Object.keys(S.ate).forEach((k) => { if (+k < dn - 60) delete S.ate[k]; });
  Object.keys(S.pick).forEach((k) => { if (+k < dn - 60) delete S.pick[k]; });
  Object.keys(S.have).forEach((x) => { if (x.charAt(0) !== 'm' || +x.slice(1) < oldM) delete S.have[x]; });
}

let shownDay = dnum(now()), toastT = null, undoData = null;
function toast(text, undo) {
  const el = $('#toast');
  if (!el) return;
  undoData = undo || null;
  el.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? '<button data-act="undo">Undo</button>' : '');
  el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(dismissToast, 8000);
}
function dismissToast() { clearTimeout(toastT); undoData = null; const el = $('#toast'); if (el) el.hidden = true; }
function render(keep) {
  const y = window.scrollY, open = keep ? [].map.call(document.querySelectorAll('#app details'), (d) => d.open) : [];
  shownDay = dnum(now());
  document.documentElement.dataset.theme = S.theme;
  const tc = $('#tc'); if (tc) tc.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#FBF7F0';
  $('#app').innerHTML = openId ? viewMeal(openId) : tab === 'today' ? viewToday() : tab === 'meals' ? viewMeals() : tab === 'shop' ? viewShop() : tab === 'cook' ? viewCook() : viewMore();
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  const bd = $('#tabs .badge'), nn = noteCount(); if (bd) { bd.hidden = !nn; bd.textContent = nn || ''; }
  const det = document.querySelectorAll('#app details');
  if (keep && det.length === open.length) det.forEach((d, i) => { d.open = open[i]; });
  const sb = $('#shareb'); if (sb && navigator.share) sb.hidden = false;
  window.scrollTo(0, keep ? y : 0);
}
/* A meal page is one step in the phone's back history, so the back gesture closes it. */
function openMeal(id, s) {
  if (!MEALS[id]) return;
  const first = !openId;
  if (first) {
    backY = window.scrollY; backOpen = [].map.call(document.querySelectorAll('#app details'), (d) => d.open);
    mealAbs = tab === 'today' ? Math.max(0, curAbs()) : shownAbs(); /* from Today it is about this week, even on a Friday */
  }
  openId = id; seg = s || 'day';
  if (first) { try { history.pushState({ m: 1 }, ''); } catch (e) {} }
  render();
}
function closeMeal(viaHistory) {
  if (!openId) return;
  openId = null; mealAbs = null; render();
  const det = document.querySelectorAll('#app details');
  if (det.length === backOpen.length) det.forEach((d, i) => { d.open = backOpen[i]; });
  window.scrollTo(0, backY);
  if (!viaHistory) { try { if (history.state && history.state.m) history.back(); } catch (e) {} }
}
window.addEventListener('popstate', () => closeMeal(true));
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab) {
    dismissToast();
    if (openId) { openId = null; mealAbs = null; try { if (history.state && history.state.m) history.back(); } catch (er) {} }
    tab = b.dataset.tab; if (tab === 'today') vw = null;
    render(); return;
  }
  const a = b.dataset.act, v = b.dataset.v, dn = dnum(now());
  if (dn !== shownDay && (a === 'ate' || a === 'swap')) { render(); return; } /* the page was left open overnight */
  if (a === 'vw') { dismissToast(); vw = +v; render(true); }
  else if (a === 'go') { dismissToast(); if (v === 'nutri') { tab = 'more'; sub = 'nutri'; } else tab = v; vw = +b.dataset.w; render(); }
  else if (a === 'open') openMeal(v, b.dataset.seg);
  else if (a === 'back') closeMeal();
  else if (a === 'seg') { seg = v; render(true); }
  else if (a === 'sub') { sub = v; render(); }
  else if (a === 'filter') { filter = v; render(true); }
  else if (a === 'use') { const r = choose(v, openId && mealAbs != null ? mealAbs : shownAbs(), b.dataset.slot); render(true); if (r) toast(r.text, r.undo); }
  else if (a === 'undo') {
    if (undoData) { if (undoData.before === 'null') delete S.sched[undoData.a]; else S.sched[undoData.a] = JSON.parse(undoData.before); undoData = null; save(); }
    $('#toast').hidden = true; render(true);
  }
  else if (a === 'theme') { S.theme = v; save(); render(true); }
  else if (a === 'tag') {
    const n = noteOf(b.dataset.id), i = n.tags.indexOf(v);
    if (i >= 0) n.tags.splice(i, 1); else n.tags.push(v);
    b.classList.toggle('on', i < 0); touch(b.dataset.id);
  }
  else if (a === 'ate') { const x = S.ate[dn] || (S.ate[dn] = {}); x[v] = !x[v]; prune(); save(); render(true); }
  else if (a === 'swap') { const x = S.pick[dn] || (S.pick[dn] = {}); x[v] = !x[v]; if (S.ate[dn]) delete S.ate[dn][v]; prune(); save(); render(true); }
  else if (a === 'people') { S.people = +v; save(); render(true); }
  else if (a === 'p2') { S.p2 = +v === 1 ? 1 : 0.75; save(); render(true); }
  else if (a === 'setupdone') { S.setup = true; save(); render(true); }
  else if (a === 'pill') { S[b.dataset.set][v] = !S[b.dataset.set][v]; save(); render(true); }
  else if (a === 'resetweek') { dismissToast(); delete S.sched[shownAbs()]; save(); render(true); }
  else if (a === 'startnow') { dismissToast(); S.anchor = mondayNum(now()); S.pick = {}; S.have = {}; vw = null; save(); render(); } /* the meals picked for the first week stay */
  else if (a === 'setweek') { dismissToast(); S.anchor = mondayNum(now()) - 7 * (+v); S.pick = {}; S.have = {}; S.sched = {}; vw = null; save(); render(true); }
  else if (a === 'clearnotes') { if (confirm('Clear every note? Only do this after you have sent them.')) { S.notes = {}; S.general = ''; save(); render(); } }
  else if (a === 'copy' || a === 'share') {
    const t = exportText(), msg = $('#copymsg');
    if (!t) { msg.textContent = 'Nothing to send yet: write a note first.'; return; }
    const done = () => { S.sent = Date.now(); save(); const m = $('#copymsg'); if (m) m.textContent = a === 'share' ? 'Shared.' : 'Copied. Paste it into the Food chat with Genos.'; };
    const manual = () => { const o = $('#out'); if (!o) return; o.hidden = false; o.value = t; o.focus(); o.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {} if (ok) done(); else msg.textContent = 'Select the text below, copy it, and paste it to Genos.'; };
    if (a === 'share' && navigator.share) navigator.share({ text: t }).then(done, (er) => { if (!er || er.name !== 'AbortError') manual(); });
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, manual);
    else manual();
  }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.note) { noteOf(t.dataset.note).text = t.value; touch(t.dataset.note); }
  else if ('general' in t.dataset) { S.general = t.value; save(); if (saveFailed) { const m = $('#copymsg'); if (m) m.textContent = 'Could not save on this phone.'; } }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.have) {
    const k = haveKey(), h = S.have[k] || (S.have[k] = {});
    if (t.checked) h[t.dataset.have] = 1; else delete h[t.dataset.have];
    prune(); save(); render(true);
  }
});
render();
/* A Home Screen app is resumed, not reloaded: show the new day when it comes back. */
const wake = () => { if (!document.hidden && dnum(now()) !== shownDay) render(); };
document.addEventListener('visibilitychange', wake);
window.addEventListener('pageshow', wake);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
