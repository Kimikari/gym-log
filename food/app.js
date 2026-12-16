'use strict';
/* Meal Prep: breakfast and lunch for the week. Data and numbers come from data.js. Everything the user types stays in this browser (localStorage). */
const KEY = 'mealprep.v1';
const DAYMS = 86400000;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = (n) => '$' + n.toFixed(2);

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

/* ---------- state ---------- */
function blank() { return { v: 1, anchor: null, notes: {}, general: '', have: {}, ate: {}, pick: {}, sent: 0 }; }
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  s = s && s.v === 1 ? Object.assign(blank(), s) : blank();
  Object.keys(s.notes).forEach((k) => { const n = s.notes[k] || {}; s.notes[k] = { text: String(n.text || ''), tags: Array.isArray(n.tags) ? n.tags : [], rev: n.rev, date: n.date }; });
  if (s.anchor == null) { const t = now(); s.anchor = dayIdx(t) === 0 ? dnum(t) : mondayNum(t) + 7; }
  return s;
}
let S = load();
let saveFailed = false;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch (e) { saveFailed = true; } }
save();

let tab = 'today';
let vw = null; /* week shown in Week, Shop and Cook */
/* Week of the plan for a date: 0–3, or -1 before the first Monday. */
function weekAt(d) { const n = Math.round((mondayNum(d) - S.anchor) / 7); return n < 0 ? -1 : n % WEEKS.length; }
function shownWeek() { if (vw != null) return vw; const t = now(), w = weekAt(t); if (w < 0) return 0; return dayIdx(t) >= 4 ? (w + 1) % WEEKS.length : w; }

/* Which turn of the 4-week plan the shown week is: 0 = the very first week. The shown week is this week or the next time it comes round. */
function absWeek(w) { const a = Math.max(0, Math.round((mondayNum(now()) - S.anchor) / 7)); return a + ((w - a) % WEEKS.length + WEEKS.length) % WEEKS.length; }
function haveKey() { return 'm' + (S.anchor + 7 * absWeek(shownWeek())); }
function hasNote(x) { return !!(x && ((x.text || '').trim() || (x.tags || []).length)); }

/* ---------- small pieces ---------- */
function grams(g) { return g >= 10 ? String(Math.round(g / 5) * 5) + ' g' : (Math.round(g * 10) / 10) + ' g'; }
function amount(k, g) {
  const f = FOODS[k];
  if (f.unit) { const n = Math.round(g / f.unit[0] * 10) / 10; return n + ' ' + f.unit[1] + (n === 1 ? '' : 's'); }
  if (f.ml) return (g >= 10 ? Math.round(g) : Math.round(g * 10) / 10) + ' ml';
  let t = grams(g);
  if (g >= 225 && !f.cooked) t += ' (' + (Math.round(g / 453.6 * 10) / 10) + ' lb)';
  return t;
}
function numsLine(id) {
  const m = MEALS[id], n = nutrition(id), t = TARGETS[m.kind], r = n.raw;
  const bad = (c) => (c ? ' class="off"' : '');
  return '<p class="nums"><span' + bad(r.kcal < t.kcal[0] || r.kcal > t.kcal[1]) + '>' + n.kcal + ' kcal</span><span' + bad(r.p < t.p) + '>' + n.p + ' g protein</span><span>' + n.c + ' g carbs</span><span' + bad(r.f < t.f) + '>' + n.f + ' g fiber</span><span' + bad(r.na > t.na) + '>' + n.na + ' mg sodium</span><span>about ' + usd(mealCost(id)) + '</span></p>';
}
function noteBox(id) {
  const m = MEALS[id], n = S.notes[id] || { text: '', tags: [] };
  const has = hasNote(n);
  const old = has && n.rev && n.rev < m.rev;
  return '<details class="notes"' + (has ? ' open' : '') + '><summary>' + (has ? '📝 My note' : '📝 Add a note for Genos') + '</summary>' +
    (old ? '<p class="tip">This recipe was changed after your note. Try the new version, then clear or update the note.</p>' : '') +
    '<div class="chips">' + TAGS.map((t) => '<button class="chip' + (n.tags.indexOf(t) >= 0 ? ' on' : '') + '" data-act="tag" data-id="' + id + '" data-v="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
    '<textarea data-note="' + id + '" rows="3" placeholder="What would you change? Example: chicken was dry on day 3, want more chili, could not find shelled edamame">\n' + esc(n.text) + '</textarea>' +
    '<p class="muted saved" data-saved="' + id + '">' + (has ? 'Saved on this phone. Send it from the Notes tab.' : '') + '</p></details>';
}
function recipe(id, openEat) {
  const m = MEALS[id];
  const rows = m.ing.map(([k, g, h]) => '<tr><td>' + esc(FOODS[k].name) + '</td><td>' + amount(k, g) + (h && !FOODS[k].unit ? '<br><span class="muted">' + esc(h) + '</span>' : '') + '</td><td>' + amount(k, g * m.n) + '</td></tr>').join('');
  const extra = m.also.map((k) => FOODS[k].name).concat(m.spice.map((k) => SPICES[k][0]));
  return '<details' + (openEat ? ' open' : '') + '><summary>On the day</summary><ol>' + m.eat.map((s) => '<li>' + s + '</li>').join('') + '</ol></details>' +
    '<details><summary>Ingredients</summary><table><tr><th></th><th>1 serving</th><th>Batch of ' + m.n + '</th></tr>' + rows + '</table>' +
    (extra.length ? '<p class="muted">Plus, in small amounts: ' + esc(extra.join(', ')) + '.</p>' : '') + '</details>' +
    '<details><summary>Sunday cook (makes ' + m.n + ')</summary><ol>' + m.prep.map((s) => '<li>' + s + '</li>').join('') + '</ol><p><b>Pack:</b> ' + m.pack + '</p></details>' +
    '<p class="muted"><b>Keeps:</b> ' + m.keeps + '</p>';
}
function mealCard(id, o) {
  o = o || {};
  const m = MEALS[id];
  return '<div class="card' + (o.done ? ' done' : '') + '" data-meal="' + id + '"><p class="muted">' + (o.label || (m.kind === 'B' ? 'Breakfast' : 'Lunch')) + ' · ' + (m.mode === 'cold' ? 'no cooking, eaten cold' : 'microwave') + '</p>' +
    '<h3>' + esc(m.name) + '</h3><p class="why">' + m.why + '</p>' + numsLine(id) + (o.actions || '') + recipe(id, o.openEat) + noteBox(id) + '</div>';
}
function weekPicker() {
  const cur = weekAt(now()), w = shownWeek();
  return '<div class="seg">' + WEEKS.map((x, i) => '<button class="' + (i === w ? 'on' : '') + '" data-act="vw" data-v="' + i + '">Week ' + (i + 1) + (i === cur ? ' •' : '') + '</button>').join('') + '</div>' +
    '<p class="muted">Week ' + (w + 1) + ': <b>' + WEEKS[w].title + '</b>' + (cur >= 0 ? ' · • = the week you are eating now' : '') + '</p>';
}

/* ---------- today ---------- */
function slots(date) {
  const w = weekAt(date);
  if (w < 0) return null;
  const W = WEEKS[w], d = W.days[dayIdx(date)], p = S.pick[dnum(date)] || {};
  const other = (k) => k.charAt(0) + (k.charAt(1) === '1' ? '2' : '1');
  const bk = p.b ? other(d[0]) : d[0], lk = p.l ? other(d[1]) : d[1];
  return { w, W, b: W[bk], l: W[lk], src: d[2], swapped: p };
}
function tonight(date) {
  const out = [], w = weekAt(date), i = dayIdx(date);
  const next = (w + 1) % WEEKS.length;
  if (w >= 0 && i < 6) {
    const W = WEEKS[w], t = W.days[i + 1];
    if (t[2] === 'freezer') out.push('Tonight: move tomorrow’s lunch (' + SHORT[W[t[1]]] + ') from the freezer to the fridge.');
    if (t[0] === 'b2' && MEALS[W.b2].freeze && i + 1 >= 3) out.push('Tonight: move tomorrow’s breakfast (' + SHORT[W.b2] + ') from the freezer to the fridge.');
    if (i === 3) out.push('Tonight: ' + W.thu);
  }
  const nw = w < 0 ? (S.anchor - mondayNum(date) === 7 ? 0 : -1) : next;
  if (nw >= 0) {
    if (i === 4 || i === 5) out.push('<b>Shop for week ' + (nw + 1) + '</b> (' + WEEKS[nw].title + ') before Sunday. <button class="small ghost" data-act="go" data-v="shop" data-w="' + nw + '">Shopping list</button>');
    WEEKS[nw].plan.forEach((p) => {
      if ((i === 4 && p[0] === 'Friday') || (i === 5 && p[0] === 'Saturday night')) out.push('Tonight, for Sunday’s cook: ' + p[1]);
      if (p[0] === 'Saturday morning' && (i === 4 || i === 5)) out.push((i === 4 ? 'Tomorrow morning' : 'This morning') + ', for Sunday’s cook: ' + p[1]);
    });
    if (i === 6) out.push('<b>Cook day</b> for week ' + (nw + 1) + ' (' + WEEKS[nw].title + '), about ' + WEEKS[nw].mins + ' min. <button class="small ghost" data-act="go" data-v="cook" data-w="' + nw + '">Open the cook plan</button>');
  }
  return out;
}
function viewToday() {
  const t = now(), s = slots(t), dn = dnum(t);
  let h = '<h1>Meal Prep</h1>';
  if (saveFailed) h += '<div class="warn">This browser is not saving. Notes will be lost when you close the page. Turn off private browsing.</div>';
  const tips = tonight(t).map((x) => '<div class="tip">' + x + '</div>').join('');
  if (!s) {
    h += '<p class="muted">Breakfast and lunch, cooked once on Sunday. Microwave or no cooking on the day.</p>' +
      '<div class="card"><h3>Your first week starts ' + nice(S.anchor) + '</h3><ol><li><b>Shop</b> by Saturday. <button class="small ghost" data-act="go" data-v="shop" data-w="0">Shopping list</button></li><li><b>Cook</b> on Sunday, about ' + WEEKS[0].mins + ' min. <button class="small ghost" data-act="go" data-v="cook" data-w="0">Cook plan</button></li><li><b>Eat</b> from Monday. This page then shows each day’s two meals.</li></ol>' +
      '<button class="small ghost" data-act="startnow">I already cooked: start this week</button></div>' + tips +
      '<div class="card"><h3>Until then, no cooking needed</h3><ul><li><b>Breakfast:</b> 2 boiled eggs + ¾ cup plain Greek yogurt + 1 cup berries + a small handful of walnuts.</li><li><b>Lunch:</b> microwave rice cup + frozen broccoli and edamame (microwaved as the bag says) + a can of no-salt-added salmon or tuna, lemon, chili.</li></ul></div>';
    return h;
  }
  const ate = S.ate[dn] || {};
  h += '<p class="muted">' + nice(dn) + ' · week ' + (s.w + 1) + ' of ' + WEEKS.length + ' · ' + s.W.title + '</p>' + tips;
  const W = s.W, otherL = MEALS[s.l === W.l1 ? W.l2 : W.l1];
  const noSwap = { b: false, l: !s.swapped.l && !otherL.freeze && dayIdx(t) > 2 };
  const act = (slot) => '<div class="row"><button class="' + (ate[slot] ? 'on' : '') + '" data-act="ate" data-v="' + slot + '">' + (ate[slot] ? '✓ Eaten' : 'Tick when eaten') + '</button>' + (noSwap[slot] ? '' : '<button class="ghost" data-act="swap" data-v="' + slot + '">Swap to the other one</button>') + '</div>' + (noSwap[slot] ? '<p class="muted">No swap today: the other lunch (' + SHORT[s.l === W.l1 ? W.l2 : W.l1] + ') only keeps until Wednesday.</p>' : '');
  if (s.swapped.b || s.swapped.l) h += '<div class="tip">Swapped today. You are eating a portion that was planned for another day, so eat today’s planned one on that day instead. The thaw reminders still follow the plan.' + (s.swapped.l && dayIdx(t) > 2 ? ' <b>Check where the box is:</b> a lunch cooked on Sunday and kept in the fridge is good until Wednesday' + (MEALS[s.l].freeze ? '; after that it must come from the freezer.' : ', and this one is not frozen.') : '') + '</div>';
  h += mealCard(s.b, { label: 'Breakfast today', actions: act('b'), done: ate.b, openEat: !ate.b });
  h += mealCard(s.l, { label: 'Lunch today' + (s.swapped.l ? '' : ' · from the ' + s.src), actions: act('l'), done: ate.l, openEat: !ate.l });
  const a = nutrition(s.b), b = nutrition(s.l);
  h += '<div class="card"><h3>After these two meals</h3><p class="nums"><span>' + (a.kcal + b.kcal) + ' kcal</span><span>' + (a.p + b.p) + ' g protein</span><span>' + (a.f + b.f) + ' g fiber</span><span>' + (a.na + b.na) + ' mg sodium</span></p>' +
    '<p class="muted"><b>Left for dinner and snacks</b>, on a 2,400 kcal day: about ' + (Math.round((2400 - a.kcal - b.kcal) / 50) * 50) + ' kcal, ' + Math.max(0, 130 - a.p - b.p) + '–' + (150 - a.p - b.p) + ' g protein, ' + Math.max(0, 30 - a.f - b.f) + ' g fiber or more. Sodium room: up to ' + (Math.floor((2300 - a.na - b.na) / 50) * 50) + ' mg (' + (Math.floor((1500 - a.na - b.na) / 50) * 50) + ' is better).</p></div>';
  return h;
}

/* ---------- week ---------- */
function viewWeek() {
  const w = shownWeek(), W = WEEKS[w], t = now(), cur = weekAt(t) === w ? dayIdx(t) : -1;
  const rows = W.days.map((d, i) => '<tr' + (i === cur ? ' class="now"' : '') + '><td>' + DAYNAMES[i] + '</td><td>' + SHORT[W[d[0]]] + '</td><td>' + SHORT[W[d[1]]] + '<br><span class="muted">' + d[2] + '</span></td></tr>').join('');
  const ids = ['b1', 'b2', 'l1', 'l2'].map((k) => W[k]);
  const eaten = ids.reduce((s, id) => s + mealCost(id) * MEALS[id].n, 0);
  let h = '<h1>The week</h1>' + weekPicker() +
    '<div class="card"><table><tr><th></th><th>Breakfast</th><th>Lunch</th></tr>' + rows + '</table><p class="muted">Swap any day on the Today tab. ' + (W.note ? W.note + ' ' : '') + 'The 14 meals cost about ' + usd(eaten) + ', or ' + usd(eaten / 14) + ' a meal.</p></div>';
  h += '<h2>Breakfast: two options</h2>' + mealCard(W.b1, { label: 'Breakfast 1 · ' + MEALS[W.b1].n + ' a week' }) + mealCard(W.b2, { label: 'Breakfast 2 · ' + MEALS[W.b2].n + ' a week' });
  h += '<h2>Lunch: two options</h2>' + mealCard(W.l1, { label: 'Lunch 1 · ' + MEALS[W.l1].n + ' a week' }) + mealCard(W.l2, { label: 'Lunch 2 · ' + MEALS[W.l2].n + ' a week' });
  h += GUIDE;
  return h;
}
const GUIDE = `<h2>The rules behind it</h2>
<details class="card"><summary><b>What each meal has to hit</b></summary><ul><li><b>Breakfast:</b> 450–530 kcal, 30 g protein or more, 8 g fiber or more, 400 mg sodium at most.</li><li><b>Lunch:</b> 580–660 kcal, 45 g protein or more, 9 g fiber or more, 500 mg sodium at most.</li><li>A number in orange is outside its target.</li><li>Whole day: about 2,400 kcal for slow fat loss, 130–150 g protein, 30 g fiber or more, under 2,300 mg sodium (nearer 1,500 is better for blood pressure).</li><li>The numbers are estimates from standard food tables and typical labels. They shift with the brand, how much fat you trim and how you cook the rice. Sodium varies most: check the labels of sauces, pastes and canned food.</li><li>These are example targets, not a prescription. Calorie needs differ from person to person.</li></ul></details>
<details class="card"><summary><b>Rice and blood sugar</b></summary><ul><li>100–120 g cooked rice (about ¾ cup) per meal, as listed. Weigh it once so you know what it looks like. Extra rice from the pot is for dinner.</li><li>Vegetables and protein first, rice last, may make the rise in blood sugar smaller.</li><li>So may a 15-minute walk after lunch.</li><li>Want fewer carbs in a lunch? Take out a third of the rice and add ⅓ cup more edamame.</li><li>Take any medicine exactly as prescribed, with the meal it belongs to. Ask your doctor or pharmacist before a big change in how you eat.</li></ul></details>
<details class="card"><summary><b>Salt</b></summary><ul><li>Measure soy sauce, fish sauce, hoisin and pastes with a teaspoon. They are where the sodium is.</li><li>Less-sodium soy sauce: about 200 mg per teaspoon. Regular: about 300.</li><li>MSG has about a third of the sodium of salt: it replaces some salt, it does not go on top.</li><li>Flavour without salt: vinegar, lime, garlic, ginger, scallion, chili, toasted sesame, a hard sear.</li><li>Avoid at Costco for these meals: rotisserie chicken (about 460 mg per 3 oz), smoked salmon, cottage cheese, tortillas, seasoned or “enhanced” raw meat.</li><li><b>No potassium salt substitutes</b> (NoSalt, Lite Salt) unless a doctor or pharmacist says they are safe with any medicine you take.</li></ul></details>
<details class="card"><summary><b>Keeping it safe</b></summary><ul><li>Cooked food: 3–4 days in the fridge. That is why the later days come from the freezer.</li><li>Rice: boxed and into the fridge or freezer within 1 hour of cooking. Reheat once, until steaming hot (165°F).</li><li>Move a frozen box to the fridge the night before. The Today tab reminds you. ${FROZEN}</li><li>Frozen broccoli and edamame go into the boxes uncooked and are cooked by the microwave on the day: heat until steaming, never eat a box cold.</li><li>Eggs: the official advice is to cook them until yolk and white are firm; those keep a week in the shell. Jammy eggs are a choice: eat them within 3 days.</li><li>Salmon: 145°F is the official safe temperature.</li><li>Fridge at 40°F or colder.</li></ul></details>
<details class="card"><summary><b>Dinner</b></summary><ul><li>Dinner and a snack need roughly 1,250 kcal and 45–60 g protein.</li><li>Two cups of vegetables, and beans, lentils or fruit for the last 10 g of fiber.</li><li>Steak, katsudon, braises: fine, with a measured 120–150 g of rice and a big green side.</li><li>Restaurant or all-you-can-eat tonight? Pick the lowest-sodium breakfast and lunch that day.</li><li>Training day: add ¾ cup Greek yogurt or a glass of milk as a snack.</li></ul></details>
<p class="muted">General guidance, not medical advice. Take any medicine exactly as prescribed.</p>`;

/* ---------- shopping ---------- */
/* Walks the weeks in order from week 1 with an empty kitchen, so a pack bought in week 1 is used up before another is bought. */
function shopFor(n) {
  const stock = {}, seen = {};
  let rows = [], spices = [];
  for (let j = 0; j <= n; j++) {
    const i = j % WEEKS.length;
    const need = {}; rows = []; spices = [];
    ['b1', 'b2', 'l1', 'l2'].forEach((k) => {
      const m = MEALS[WEEKS[i][k]];
      m.ing.forEach(([f, g]) => { need[f] = (need[f] || 0) + buyGrams(f, g) * m.n; });
      m.also.forEach((f) => { need[f] = (need[f] || 0) + 15; });
      m.spice.forEach((sp) => { if (!seen[sp]) { seen[sp] = 1; spices.push(sp); } });
    });
    Object.keys(need).forEach((f) => {
      const b = FOODS[f].buy;
      if (!b) { rows.push({ f, need: need[f], none: true }); return; }
      const have = b.keep === 'week' ? 0 : (stock[f] || 0);
      const packs = have >= need[f] ? 0 : Math.ceil((need[f] - have) / b.g);
      stock[f] = have + packs * b.g - need[f];
      rows.push({ f, need: need[f], packs, cost: packs * b.usd, left: stock[f], at: b.at, keep: b.keep, pack: b.pack });
    });
  }
  return { rows, spices };
}
function viewShop() {
  const w = shownWeek(), W = WEEKS[w], an = absWeek(w), L = shopFor(an), have = S.have[haveKey()] || {};
  const line = (key, name, sub, cost) => '<label class="item' + (have[key] ? ' got' : '') + '"><input type="checkbox" data-have="' + key + '"' + (have[key] ? ' checked' : '') + '><span><b>' + esc(name) + '</b><br><span class="muted">' + sub + '</span></span><span class="price">' + (cost ? usd(cost) : '') + '</span></label>';
  const row = (r) => {
    const f = FOODS[r.f];
    let sub = r.packs + ' × ' + esc(r.pack) + ' · you use ' + amount(r.f, r.need);
    if (r.keep !== 'week' && r.left > f.buy.g * 0.2) sub += ', the rest keeps for later weeks';
    else if (r.left > 300) sub += ', ' + grams(r.left) + ' left for dinners and snacks';
    return line(r.f, f.name, sub, r.cost);
  };
  const buy = L.rows.filter((r) => r.packs > 0), cost = buy.filter((r) => r.at === 'costco'), other = buy.filter((r) => r.at !== 'costco');
  const home = L.rows.filter((r) => !r.none && r.packs === 0), basics = L.rows.filter((r) => r.none);
  const sp = L.spices.map((k) => ({ k, n: SPICES[k][0], usd: SPICES[k][2] }));
  const sum = (a) => a.reduce((s, r) => s + (have[r.f || 'sp_' + r.k] ? 0 : (r.cost || r.usd || 0)), 0);
  const fresh = buy.filter((r) => r.keep === 'week'), last = buy.filter((r) => r.keep !== 'week');
  const ids = ['b1', 'b2', 'l1', 'l2'].map((k) => W[k]);
  const eaten = ids.reduce((s, id) => s + mealCost(id) * MEALS[id].n, 0);
  const till = sum(buy) + sum(sp);
  let h = '<h1>Shopping</h1>' + weekPicker() +
    '<p class="muted">For the week of ' + nice(S.anchor + 7 * an) + '.</p><div class="card"><p class="nums"><span>At the till: about <b>' + usd(till) + '</b></span><span>Food you eat this week: <b>' + usd(eaten) + '</b></span><span><b>' + usd(eaten / 14) + '</b> a meal</span></p>' +
    '<p class="muted">Of the till: ' + usd(sum(fresh)) + ' is fresh food for this week, ' + usd(sum(last) + sum(sp)) + ' is packs and pantry that last into later weeks. Tick what you already have and the total drops.' + (an === 0 ? ' The first shop is the big one: it fills the freezer and the cupboard.' : '') + '</p></div>';
  if (cost.length) h += '<div class="card"><h3>Costco</h3>' + cost.map(row).join('') + '</div>';
  if (other.length || sp.length) h += '<div class="card"><h3>Any grocery or H Mart</h3><p class="muted">Things Costco usually does not carry, or only in sizes too big to use up.</p>' + other.map(row).join('') + sp.map((x) => line('sp_' + x.k, x.n, 'spice jar, lasts months', x.usd)).join('') + '</div>';
  if (home.length) h += '<details class="card"><summary><b>Already at home</b> (' + home.length + ') if you shopped the earlier weeks. Tick to confirm; not there? Add it to your list.</summary>' + home.map((r) => line(r.f, FOODS[r.f].name, 'you use ' + amount(r.f, r.need) + ', bought in an earlier week', 0)).join('') + '</details>';
  h += '<div class="card"><h3>Before you go</h3><ul>' + (basics.length ? '<li>Check you have: ' + basics.map((r) => esc(FOODS[r.f].name.toLowerCase())).join(', ') + '.</li>' : '') +
    '<li>' + W.rice + '.</li><li>Meat: plain, not “seasoned”, “enhanced” or in a solution. That is hidden salt.</li><li>Split big packs of raw meat into week-size bags and freeze them the day you buy them.</li><li>Containers: 7 lunch boxes that go in the microwave and freezer, 4 jars, a few small tubs for sauces.</li></ul>' +
    '<p class="muted">Prices are estimates for a Chicago Costco in late 2026, not read from the shelf. Type the real price in a note if one is far off.</p></div>';
  return h;
}

/* ---------- cook ---------- */
function viewCook() {
  const w = shownWeek(), W = WEEKS[w];
  let h = '<h1>Sunday cook</h1>' + weekPicker() +
    '<div class="card"><h3>Timeline · about ' + W.mins + ' min</h3>' + (W.note ? '<p class="muted">' + W.note + '</p>' : '') + '<table>' + W.plan.map((p) => '<tr><td class="t">' + p[0] + '</td><td>' + p[1] + '</td></tr>').join('') + '</table>' +
    '<p class="muted"><b>Rice:</b> ' + W.rice + '. Cook it the way you usually do, soft and a little sticky. Weigh the portions into shallow boxes while hot, cool 20 min with the lids off, then fridge or freezer within the hour. Do not wait for the other dishes.</p>' +
    '<p class="muted"><b>Thursday night:</b> ' + W.thu + '</p></div>' +
    '<div class="tip">Frozen broccoli and edamame go into the boxes straight from the bag. They cook for the first time in the microwave on the day, so they stay green and tender-crisp. That is also why every box must be heated until steaming.</div>';
  ['b1', 'b2', 'l1', 'l2'].forEach((k) => { h += mealCard(W[k]); });
  return h;
}

/* ---------- notes ---------- */
function exportText() {
  const d = now(), lines = ['MEAL PREP NOTES for Genos (' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ')'];
  let n = 0;
  WEEKS.forEach((W, i) => ['b1', 'b2', 'l1', 'l2'].forEach((k) => {
    const id = W[k], x = S.notes[id];
    if (!hasNote(x)) return;
    n++;
    lines.push('', '[' + id + ' v' + (x.rev || MEALS[id].rev) + (x.rev && x.rev !== MEALS[id].rev ? ', recipe is now v' + MEALS[id].rev : '') + '] Week ' + (i + 1) + ' ' + (MEALS[id].kind === 'B' ? 'breakfast' : 'lunch') + ': ' + MEALS[id].name);
    if (x.tags.length) lines.push('Tags: ' + x.tags.join(', '));
    if (x.text.trim()) lines.push('Note: ' + x.text.trim());
  }));
  if (S.general.trim()) { n++; lines.push('', 'GENERAL: ' + S.general.trim()); }
  return n ? lines.join('\n') : '';
}
function viewNotes() {
  const cur = weekAt(now());
  const list = [];
  WEEKS.forEach((W, i) => ['b1', 'b2', 'l1', 'l2'].forEach((k) => { const id = W[k], x = S.notes[id]; if (hasNote(x)) list.push('<li><b>' + esc(SHORT[id]) + '</b> (week ' + (i + 1) + ')' + (x.tags.length ? ': ' + esc(x.tags.join(', ')) : '') + (x.text ? '<br><span class="muted">' + esc(x.text) + '</span>' : '') + '</li>'); }));
  let h = '<h1>Notes</h1><p class="muted">Write under any meal what you would change. Then send everything to Genos in one go, and the recipes get revised.</p>' +
    '<div class="card"><h3>Anything else</h3><textarea data-general rows="4" placeholder="About the whole plan. Example: Sunday cook is too long, I want more beef, I am still hungry at 4 pm, swap week 3 for something else">\n' + esc(S.general) + '</textarea></div>' +
    '<div class="card"><h3>Your notes so far</h3>' + (list.length ? '<ul>' + list.join('') + '</ul>' : '<p class="muted">None yet. Open a meal and tap “Add a note for Genos”.</p>') +
    '<button class="big" data-act="copy">Copy all notes</button><button class="ghost" data-act="share" id="shareb" hidden>Share…</button>' +
    '<p class="muted" id="copymsg">' + (S.sent ? 'Last copied ' + new Date(S.sent).toLocaleDateString() + '.' : 'Then paste them into the Food chat with Genos.') + '</p>' +
    '<textarea id="out" rows="6" readonly hidden></textarea>' +
    (list.length || S.general.trim() ? '<button class="small ghost" data-act="clearnotes">Clear all notes (after Genos has revised)</button>' : '') + '</div>' +
    '<div class="card"><h3>Which week are you on?</h3><p class="muted">' + (cur < 0 ? 'Not started: week 1 begins ' + nice(S.anchor) + '.' : 'This is week ' + (cur + 1) + ' (' + WEEKS[cur].title + '). After week 4 it starts again at week 1.') + ' Tap to change what this week is.</p><div class="seg">' +
    WEEKS.map((x, i) => '<button class="' + (i === cur ? 'on' : '') + '" data-act="setweek" data-v="' + i + '">' + (i + 1) + '</button>').join('') + '</div></div>' +
    '<p class="muted">Notes and ticks live only in this browser on this phone. On an iPhone, add the page to the Home Screen (Share → Add to Home Screen) and always open it from that icon.</p>';
  return h;
}

/* ---------- render and events ---------- */
let shownDay = dnum(now());
function render(keep) {
  const y = window.scrollY, open = keep ? [].map.call(document.querySelectorAll('#app details'), (d) => d.open) : [];
  shownDay = dnum(now());
  $('#app').innerHTML = tab === 'today' ? viewToday() : tab === 'week' ? viewWeek() : tab === 'shop' ? viewShop() : tab === 'cook' ? viewCook() : viewNotes();
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  const det = document.querySelectorAll('#app details');
  if (keep && det.length === open.length) det.forEach((d, i) => { d.open = open[i]; });
  const sb = $('#shareb'); if (sb && navigator.share) sb.hidden = false;
  window.scrollTo(0, keep ? y : 0);
}
function noteOf(id) { if (!S.notes[id]) S.notes[id] = { text: '', tags: [] }; return S.notes[id]; }
function touch(id) {
  const n = noteOf(id); n.rev = MEALS[id].rev; n.date = dnum(now());
  const gone = !hasNote(n);
  if (gone) delete S.notes[id];
  save();
  document.querySelectorAll('[data-saved="' + id + '"]').forEach((e) => { e.textContent = saveFailed ? 'Could not save on this phone.' : gone ? '' : 'Saved on this phone. Send it from the Notes tab.'; });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; if (tab === 'today' || tab === 'notes') vw = null; render(); return; }
  const a = b.dataset.act, v = b.dataset.v, dn = dnum(now());
  if (dn !== shownDay && (a === 'ate' || a === 'swap')) { render(); return; } /* the page was left open overnight */
  if (a === 'vw') { vw = +v; render(true); }
  else if (a === 'go') { tab = v; vw = +b.dataset.w; render(); }
  else if (a === 'tag') {
    const n = noteOf(b.dataset.id), i = n.tags.indexOf(v);
    if (i >= 0) n.tags.splice(i, 1); else n.tags.push(v);
    b.classList.toggle('on', i < 0); touch(b.dataset.id);
  }
  else if (a === 'ate') { const x = S.ate[dn] || (S.ate[dn] = {}); x[v] = !x[v]; Object.keys(S.ate).forEach((k) => { if (+k < dn - 60) delete S.ate[k]; }); save(); render(true); }
  else if (a === 'swap') { const x = S.pick[dn] || (S.pick[dn] = {}); x[v] = !x[v]; if (S.ate[dn]) delete S.ate[dn][v]; Object.keys(S.pick).forEach((k) => { if (+k < dn - 60) delete S.pick[k]; }); save(); render(true); }
  else if (a === 'startnow') { S.anchor = mondayNum(now()); S.pick = {}; save(); render(); }
  else if (a === 'setweek') { S.anchor = mondayNum(now()) - 7 * (+v); S.pick = {}; S.have = {}; save(); render(true); }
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
    const k = haveKey(), h = S.have[k] || (S.have[k] = {}), old = 'm' + (mondayNum(now()) - 14);
    if (t.checked) h[t.dataset.have] = 1; else delete h[t.dataset.have];
    Object.keys(S.have).forEach((x) => { if (x.charAt(0) !== 'm' || +x.slice(1) < +old.slice(1)) delete S.have[x]; });
    save(); render(true);
  }
});
render();
/* A Home Screen app is resumed, not reloaded: show the new day when it comes back. */
const wake = () => { if (!document.hidden && dnum(now()) !== shownDay) render(); };
document.addEventListener('visibilitychange', wake);
window.addEventListener('pageshow', wake);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
