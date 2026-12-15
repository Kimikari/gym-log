'use strict';
/* Gym Log content: food plan, goals and health checks. Helpers (S, esc, fmt, num, form, day) live in app.js. */

const MEALS = {
  oats: { name: 'Black sesame berry oats', when: 'made ahead, 0 min', macro: '~490 kcal · 31 g protein · 57 g carbs · 12 g fiber · ~85 mg sodium',
    how: `<ul><li>200 g plain nonfat Greek yogurt (about ¾ cup)</li><li>40 g rolled oats (½ cup)</li><li>100 g blueberries (⅔ cup, frozen is fine)</li><li>10 g chia seeds (1 Tbsp), a splash of water, cinnamon</li><li>Kept apart for crunch: 15 g unsalted almonds (about 12), 5 g toasted black sesame (2 tsp)</li></ul><p class="muted">Stir everything except the crunchy bits in a jar, fridge overnight. Add the crunch when you eat. Keeps 3 days.</p>` },
  tomegg: { name: 'Tomato-egg rice with edamame', when: '5 min', macro: '~490 kcal · 29 g protein · 49 g carbs · 7 g fiber · ~380 mg sodium',
    how: `<ul><li>120 g cooked rice (¾ cup), from the fridge</li><li>2 eggs</li><li>100 g shelled edamame (⅔ cup, frozen)</li><li>150 g tomato (1 medium, or a handful of grape tomatoes, halved)</li><li>1 tsp oil, 1 tsp less-sodium soy sauce, a pinch of MSG, white pepper, scallion</li></ul><p class="muted">Microwave rice and edamame together, covered, with 1 Tbsp water, 2 min. Hot nonstick pan, oil, eggs in, big folds, out while soft. Same pan: tomatoes 1–2 min until they slump, soy, a splash of water, eggs back in. Over the rice.<br>Swap: 2 soy eggs (below) for the scramble, tomatoes just blistered.</p>` },
  chicken: { name: 'Garlic-ginger chicken thigh bowl', when: 'prepped, 5 min to reheat', macro: '~610 kcal · 48 g protein · 51 g carbs · 9 g fiber · ~400 mg sodium',
    how: `<p class="muted"><b>Base</b> + 130 g cooked boneless skinless thigh (about 170 g raw).</p><ul><li>Rub per portion: 1 chopped garlic clove, 1 tsp grated ginger, white pepper, 1 tsp oil. No salt.</li><li>Roast on a rack at 425°F for 20–25 min, to 175°F inside (thigh is most tender there).</li><li>Sauce, added after reheating: 1 tsp less-sodium soy + 2 tsp plain rice vinegar + scallion + chili.</li></ul><p class="muted">Reheat: chicken in the air fryer at 375°F for 4–5 min so the edges crisp again. Rice and vegetables in the microwave, covered, with 1 Tbsp water. Only a microwave? It will be softer: bring cucumber or toasted sesame for crunch.</p>` },
  tofu: { name: 'Chili-crisp tofu bowl with kimchi', when: 'prepped, 5 min to reheat', macro: '~600 kcal · 38 g protein · 58 g carbs · 11 g fiber · ~310 mg sodium (check the tofu label)',
    how: `<p class="muted"><b>Base</b> + 175 g extra-firm tofu (half a block).</p><ul><li>Press dry, tear into bite-size pieces (torn edges crisp better).</li><li>Toss with 2 tsp potato or corn starch, 1 tsp oil, chili flakes, garlic powder.</li><li>Air fryer 400°F for 12–16 min, shake once.</li><li>Finish: ½ tsp less-sodium soy + 1 tsp rice vinegar + 20 g chopped kimchi (1 heaped Tbsp), kept cold.</li></ul><p class="muted">Reheat: tofu in the air fryer at 375°F for 4 min. Add the kimchi last.</p>` },
  salmon: { name: 'Crisp-skin salmon bowl', when: 'cooked fresh, 12 min', macro: '~630 kcal · 43 g protein · 50 g carbs · 9 g fiber · ~435 mg sodium',
    how: `<p class="muted"><b>Base</b> + 125 g cooked salmon (a 150 g / 5 oz raw fillet).</p><ul><li>Dry the skin very well. ⅛ tsp salt, nothing else.</li><li>Skin down in a medium-hot oiled pan, press for the first 20 s, 6–7 min. Flip for 1 min.</li><li>Cook to your usual doneness (the official safe temperature is 145°F).</li></ul><p class="muted">Salmon reheats badly, so cook it on the day. Keep fillets frozen one by one and move one to the fridge the night before.</p>` }
};
/* 0 = Sunday. Sunday-cooked food is eaten Mon–Wed; Thursday and Friday come out of the freezer. */
const WEEK = [
  { b: 'oats', l: 'salmon', note: 'Prep day: cook for the week this afternoon.' },
  { b: 'oats', l: 'chicken', note: '' },
  { b: 'tomegg', l: 'tofu', note: '' },
  { b: 'oats', l: 'chicken', note: 'Tonight: move Thursday’s frozen tofu and rice to the fridge, and make Friday’s oat jar.' },
  { b: 'tomegg', l: 'tofu', note: 'Tonight: move Friday’s frozen chicken and rice to the fridge.' },
  { b: 'oats', l: 'chicken', note: 'Tonight: move Saturday’s salmon and rice to the fridge.' },
  { b: 'tomegg', l: 'salmon', note: 'Tonight: move Sunday’s salmon and rice to the fridge, and make Sunday’s oat jar.' }
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function foodToday() {
  const d = WEEK[new Date().getDay()];
  return '<div class="card"><p class="muted">Food today</p><p><b>Breakfast:</b> ' + MEALS[d.b].name + '<br><b>Lunch:</b> ' + MEALS[d.l].name + '</p>' +
    (d.note ? '<p class="muted">' + d.note + '</p>' : '') + '<button class="ghost small" data-tab="food">Recipes and prep</button></div>';
}
function mealCard(label, id) {
  const m = MEALS[id];
  return '<div class="card"><p class="muted">' + label + ' · ' + m.when + '</p><h3>' + m.name + '</h3><p class="muted">' + m.macro + '</p><details><summary>How to make it</summary>' + m.how + '</details></div>';
}
function viewFood() {
  const dn = new Date().getDay(), d = WEEK[dn];
  const rows = [1, 2, 3, 4, 5, 6, 0].map((i) => '<tr' + (i === dn ? ' class="now"' : '') + '><td>' + DAYS[i] + '</td><td>' + MEALS[WEEK[i].b].name + '</td><td>' + MEALS[WEEK[i].l].name + '</td></tr>').join('');
  return '<h1>Food</h1><p class="muted">Breakfast and lunch for every day, built for blood sugar, blood pressure, fat loss and muscle. Dinner is yours.</p>' +
    (d.note ? '<div class="tip">' + d.note + '</div>' : '') +
    mealCard('Breakfast today', d.b) + mealCard('Lunch today', d.l) +
    `<div class="card"><h3>Pills</h3><p class="muted">Pills that go with a meal: take them exactly as prescribed, with that meal. So never skip breakfast. Keep the pill box next to the oat jars. Not sure whether you took one? Do not double up: ask your pharmacist.</p></div>` +
    '<div class="card"><h3>The week</h3><table><tr><th></th><th>Breakfast</th><th>Lunch</th></tr>' + rows + '</table></div>' +
    `<div class="card"><h3>The base for every lunch</h3><ul><li>120 g cooked rice (¾ cup). Mix 2 parts white with 1 part brown if you like it.</li><li>150 g broccoli or other greens (about 2 cups), steamed, no salt</li><li>75 g shelled edamame (½ cup)</li><li>1 tsp oil, used in the cooking</li></ul><p class="muted">Then one topping: chicken, tofu or salmon.</p></div>
<div class="card"><h3>Sunday prep (about 75 min)</h3><ol><li><b>0–10 min:</b> start 2¼ cups dry rice. Oven to 425°F. Eggs into the egg cooker.</li><li><b>10–30:</b> rub and roast 3 chicken portions. Tear and coat 2 tofu portions. Fill 2 oat jars (Mon, Wed).</li><li><b>30–50:</b> air-fry the tofu. Steam broccoli and edamame, or keep them frozen and microwave them each day.</li><li><b>50–65:</b> spread the rice out so it cools fast, then make 10 portions of 120 g: one a day for lunch, plus one more on Tue, Thu and Sat for breakfast. Make the soy eggs.</li><li><b>65–75:</b> box Mon–Wed for the fridge. <b>Freeze Thursday’s and Friday’s boxes.</b> The 6 rice portions for Thu–Sun go in the freezer too; move tomorrow’s to the fridge each night.</li></ol><p class="muted">Short on energy? Cook only the chicken and the rice. That alone covers three lunches.</p></div>
<div class="card"><h3>Keep it safe</h3><ul><li>Cooked chicken, tofu and rice: 3–4 days in the fridge, no longer. That is why Thursday and Friday are frozen.</li><li>Rice: into the fridge within 1 hour of cooking. Reheat once, until steaming hot.</li><li>Fridge at 40°F or colder.</li></ul></div>
<details class="card"><summary><b>All recipes</b></summary>` + ['oats', 'tomegg', 'chicken', 'tofu', 'salmon'].map((k) => '<h3 style="margin-top:14px">' + MEALS[k].name + '</h3><p class="muted">' + MEALS[k].macro + '</p>' + MEALS[k].how).join('') +
    `<h3 style="margin-top:14px">Lower-salt soy eggs</h3><p class="muted">About 170 mg sodium per egg (a classic soak is several times that).</p><ul><li>Boil eggs 7 min for jammy, 10 min for firm. Ice bath, peel, halve.</li><li>Per 2 eggs: 1 tsp less-sodium soy + 2 tsp water + 1 tsp rice vinegar + grated ginger + chili. Spoon over the cut sides.</li><li>Fridge 2–12 hours. Eat jammy eggs within 2 days, firm ones within a week.</li></ul></details>
<div class="card"><h3>Dinner: your favourites, lighter</h3><ul><li><b>Steak:</b> about 8 oz, salt only, with 120 g rice and a big green side.</li><li><b>Katsudon:</b> air-fry the cutlet, half the sauce, 1 egg, 150 g rice, cucumber on the side.</li><li><b>Salmon, tomato-egg, soy eggs:</b> any night.</li><li><b>Hong shao rou and other braises:</b> once a week, a small portion, lots of greens, and measure the soy.</li><li><b>All-you-can-eat:</b> protein and vegetables first, one plate of carbs, no sauce refills, water.</li><li><b>The day after a salty dinner:</b> oats for breakfast and the lowest-salt lunch.</li><li>Dinner needs 50–70 g protein to reach your day’s total.</li></ul></div>
<div class="card"><h3>Salt: your budget</h3><ul><li>Whole day: under 2,300 mg sodium, and nearer 1,500 is better for blood pressure.</li><li>Breakfast up to 400 mg, lunch up to 500 mg. That leaves 600–1,400 mg for dinner.</li><li>A restaurant dinner is often 1,500–2,500 mg on its own. Eating out tonight? Pick the oats and go light on the lunch sauce.</li><li>Soy sauce: about 900 mg per Tbsp regular, about 590 mg less-sodium. Measure it with a teaspoon.</li><li>MSG is fine: it has about a third of the sodium of salt. Use it in place of some salt, not on top.</li><li>Kimchi: 20 g is about 130 mg. A spoonful, not a bowl.</li><li>Flavour without salt: vinegar, lemon, garlic, ginger, scallion, chili, toasted sesame, a hard sear.</li><li><b>No potassium salt substitutes</b> (NoSalt, Lite Salt) until a doctor or pharmacist says they are safe with any blood pressure pill you take.</li></ul></div>
<div class="card"><h3>Rice and blood sugar</h3><ul><li>120 g cooked rice (¾ cup) per meal. Weigh it once so you know what it looks like.</li><li>Eat the vegetables and protein first, the rice last: the sugar rise is smaller.</li><li>A 15-minute walk after lunch or dinner lowers the rise too.</li><li>Congee spikes blood sugar fast. Keep it for sometimes: a small, thick bowl with egg or chicken and greens.</li><li>Sugary drinks and milk tea with condensed milk count as dessert. Water, tea or black coffee otherwise.</li><li>Do not skip meals and do not go very low-carb without asking your doctor.</li></ul></div>
<div class="card"><h3>Your day in numbers</h3><ul><li>A 5′11″ man of about 210 lb burns roughly 2,700–2,900 kcal a day. For fat loss aim for about 2,400. This is an estimate: go by your weight trend over 2–3 weeks.</li><li>Breakfast about 490 kcal, lunch about 610. That leaves about 1,300 for dinner and a snack.</li><li>Protein: 130–150 g a day. These two meals give about 70–80 g. Dinner and a snack need 60–80 g more: a palm and a half of meat, fish or tofu at dinner, plus Greek yogurt or milk as a snack.</li><li>Fiber: 30 g or more a day. These two meals give about 20 g.</li><li>High protein is fine with healthy kidneys. Ask your doctor for a kidney check (eGFR and urine albumin), which is routine when blood pressure is treated.</li></ul></div>
<div class="card"><h3>Nothing prepped? 5 minutes</h3><ul><li><b>Breakfast:</b> plain Greek yogurt + fruit + a handful of unsalted nuts. Or 2 eggs from the egg cooker + fruit.</li><li><b>Lunch, Costco or Whole Foods:</b> microwave brown rice cup + no-salt-added canned salmon or tuna + frozen broccoli + lemon and chili.</li><li><b>Lunch, H Mart:</b> soft tofu + microwave rice + edamame + cucumber + a spoon of kimchi, vinegar, sesame.</li><li><b>Rotisserie chicken:</b> skin off, with rice and frozen vegetables. The meat is brined (about 400–500 mg sodium per 3 oz), so skip the soy sauce that day.</li><li><b>Buying lunch:</b> grilled chicken or salmon rice bowl, half the rice, double vegetables, sauce on the side, water or unsweetened tea.</li></ul></div>
<details class="card"><summary><b>Shopping list for one week</b></summary><ul><li>Plain nonfat Greek yogurt, one 32 oz tub</li><li>Rolled oats, blueberries (frozen bag), chia seeds, unsalted almonds, toasted black sesame</li><li>Eggs, 1 dozen</li><li>Tomatoes, about 1 lb</li><li>Rice: about 2¼ cups dry</li><li>Boneless skinless chicken thighs, about 1.1 lb (not pre-brined or marinated)</li><li>Extra-firm tofu, 1 block (350 g)</li><li>Salmon, 2 fillets of about 5 oz</li><li>Shelled edamame, frozen, about 2 lb</li><li>Broccoli or greens, about 2.5 lb (frozen is fine)</li><li>Kimchi, small jar</li><li>Less-sodium soy sauce, plain rice vinegar, ginger, garlic, scallions, chili flakes, starch, white pepper, MSG</li></ul></details>
<p class="muted">Calories and sodium are estimates from standard food tables. General guidance, not medical advice.</p>`;
}

/* ---------- goals ---------- */
/* Change in weight and waist between the latest check-in and one at least 3 weeks older. */
function physiqueCard() {
  const c = S.checkins, sign = (n) => (n > 0 ? '+' : '') + fmt(Math.round(n * 10) / 10);
  let line = 'Log weight and waist in <b>Me</b> for 3 weeks or more to see your trend here.';
  if (c.length >= 2) {
    const last = c[c.length - 1], tl = new Date(last.date + 'T12:00').getTime(); let ref = null;
    for (let i = c.length - 2; i >= 0; i--) if (tl - new Date(c[i].date + 'T12:00').getTime() >= 21 * DAY) { ref = c[i]; break; }
    if (ref) {
      const dw = last.lb - ref.lb, dwa = last.waist && ref.waist ? last.waist - ref.waist : null;
      line = 'Since ' + esc(ref.date) + ': weight ' + sign(dw) + ' lb' + (dwa == null ? '' : ', waist ' + sign(dwa) + ' in') + '. ' +
        (dwa != null && dwa < 0 ? 'Waist is shrinking. If your lifts in History hold or rise, you are losing fat and keeping muscle: keep going.'
          : dw < 0 ? 'Weight is coming down. Log your waist too: it shows fat loss better than the scale.' : 'No drop yet. Check portions and drinks first, then give it two more weeks.');
    }
  }
  return '<div class="card"><h3>Physique</h3><p>' + line + '</p><ul><li>Fat first, then muscle. As a beginner you can do both at once.</li><li>Lean, athletic look: waist under about 34 in (under 0.47 of your height).</li><li>Beginners can gain roughly 1–2 lb of muscle a month in the first year.</li><li>Once a month: a front and a side photo, same light, same time of day. Photos show change the scale hides.</li><li>No body-fat percentages here: cheap ways of measuring them are too inaccurate to steer by.</li></ul></div>';
}
const CHECKS = [
  ['doc_plan', 'Tell your doctor you started this training plan'],
  ['pills', 'Know the exact name of every pill you take, and ask the pharmacist whether a potassium salt substitute is safe with them'],
  ['a1c', 'A1c blood test (at least once a year with prediabetes)'],
  ['lipids', 'Cholesterol panel'],
  ['bpcause', 'High blood pressure at a young age: ask whether a cause has been looked for (blood potassium and sodium, thyroid, urine test, ECG)'],
  ['kidney', 'Kidney check: eGFR and urine albumin'],
  ['liver', 'Liver blood test (ALT): fatty liver is common with prediabetes'],
  ['b12', 'On metformin for years? Ask about a vitamin B12 check'],
  ['neck', 'Neck and shoulder looked at by a doctor or physio'],
  ['apnea', 'If you snore or wake up tired: ask about sleep apnea'],
  ['dentist', 'Dentist'],
  ['eyes', 'Eye check'],
  ['flu', 'Flu shot (every autumn)'],
  ['vaccines', 'Vaccine record checked: HPV, tetanus (every 10 years), COVID, meningitis ACWY and B, hepatitis B'],
  ['once', 'Once in your life: HIV and hepatitis B and C tests (hepatitis B is more common in people with roots in China)']
];
function fitBand(v) { return v >= 66.3 ? 'top 5%' : v >= 61.8 ? 'top 10%' : v >= 55.2 ? 'top 25%' : v >= 48 ? 'above the middle' : 'below the middle, for now'; }
function bpAvg() {
  const a = S.bp.slice(-7); if (!a.length) return null;
  return { sys: Math.round(a.reduce((x, y) => x + y.sys, 0) / a.length), dia: Math.round(a.reduce((x, y) => x + y.dia, 0) / a.length), n: a.length };
}
function bpHigh() { const b = S.bp[S.bp.length - 1]; return !!(b && b.date === day() && (b.sys >= 180 || b.dia >= 110)); }
function viewGoals() {
  const f = form(), first = S.checkins[0], lastC = S.checkins[S.checkins.length - 1];
  const startLb = first ? first.lb : 210, goalLb = Math.round(startLb * 0.93);
  let waist = null; for (let i = S.checkins.length - 1; i >= 0; i--) if (S.checkins[i].waist) { waist = S.checkins[i].waist; break; }
  const av = bpAvg(), a1c = S.a1c[S.a1c.length - 1];
  const bpTxt = !av ? 'not logged yet' : av.sys + '/' + av.dia + ' (average of your last ' + av.n + ') · ' +
    (av.sys < 120 && av.dia < 80 ? 'ideal' : av.sys < 130 && av.dia < 80 ? 'on target' : 'above target: show your doctor these numbers');
  const a1cTxt = !a1c ? 'not logged yet' : fmt(a1c.v) + '% on ' + esc(a1c.date) + ' · ' + (a1c.v < 5.7 ? 'normal range' : a1c.v < 6.5 ? 'prediabetes range' : 'diabetes range: see your doctor');
  let h = '<h1>Goals</h1>' +
    `<div class="card"><h3>Top 1%, honestly</h3><ul><li>No single “top 1% health” score exists. Health is several numbers, and each has its own top tier.</li><li>With blood sugar or blood pressure above the normal range, bringing them down is the biggest health gain there is. In young adults both respond very well to exactly this kind of plan.</li><li>In the large US prevention trial, losing 7% of body weight plus 150 minutes of activity a week cut the move from prediabetes to diabetes by 58%.</li><li>Order of work: blood sugar and blood pressure in the normal range, waist under half your height, then fitness and strength, level by level.</li></ul></div>`;
  h += '<div class="card"><h3>Your four numbers</h3><table>' +
    '<tr><td>A1c</td><td>' + a1cTxt + '<br><span class="muted">goal: under 5.7%</span></td></tr>' +
    '<tr><td>Blood pressure</td><td>' + bpTxt + '<br><span class="muted">goal: under 130/80, ideal under 120/80</span></td></tr>' +
    '<tr><td>Waist</td><td>' + (waist ? fmt(waist) + ' in' : 'not logged yet') + '<br><span class="muted">goal: under 35.5 in</span></td></tr>' +
    '<tr><td>Weight</td><td>' + (lastC ? fmt(lastC.lb) + ' lb' : 'not logged yet') + '<br><span class="muted">first goal: ' + goalLb + ' lb (7% down from ' + fmt(startLb) + '). Log it in Me.</span></td></tr></table></div>';
  if (bpHigh()) h += '<div class="warn">Today’s reading is 180/110 or higher. Sit quietly for 5 minutes and measure again. Still that high: no training today, and call your doctor. With chest pain, breathlessness, weakness, or trouble speaking or seeing: call 911.</div>';
  h += '<div class="card"><h3>Log blood pressure</h3><p class="muted">Sit 5 minutes, arm resting at heart level, no coffee or exercise in the 30 minutes before. Back supported, feet flat. Take 2 readings a minute apart and log the average. Free machines: student health or a pharmacy.</p>' +
    '<div class="row"><span class="lab">Top number</span>' + num('ci.sys', f.sys, 1, 50, 300) + '</div>' +
    '<div class="row"><span class="lab">Bottom number</span>' + num('ci.dia', f.dia, 1, 30, 200) + '</div>' +
    '<div class="row"><span class="lab">Pulse (optional)</span>' + num('ci.pulse', f.pulse, 1, 30, 220) + '</div>' +
    '<button class="big" data-act="bpsave">Save reading</button>';
  if (S.bp.length) h += '<table>' + S.bp.slice(-6).reverse().map((b, i) => '<tr><td>' + esc(b.date) + '</td><td>' + fmt(b.sys) + '/' + fmt(b.dia) + (b.pulse ? ' · pulse ' + fmt(b.pulse) : '') + '</td><td><button class="ghost small" data-act="bpdel" data-i="' + (S.bp.length - 1 - i) + '">×</button></td></tr>').join('') + '</table>';
  h += '</div><div class="card"><h3>Log an A1c result</h3><p class="muted">From your doctor’s blood test. If your A1c and fasting sugar ever disagree, ask about thalassemia trait: it is common in southern China and can skew A1c.</p><div class="row"><span class="lab">A1c (%)</span>' + num('ci.a1c', f.a1c, 0.1, 3, 20) + '</div><button class="big" data-act="a1csave">Save A1c</button>';
  if (S.a1c.length) h += '<table>' + S.a1c.slice(-6).reverse().map((b) => '<tr><td>' + esc(b.date) + '</td><td>' + fmt(b.v) + '%</td><td><button class="ghost small" data-act="a1cdel" data-d="' + esc(b.date) + '">×</button></td></tr>').join('') + '</table>';
  h += '</div><div class="card"><h3>Fitness test (every 3 months)</h3>' +
    '<div class="seg"><button class="' + (f.tkind === 'walk' ? 'on' : '') + '" data-act="tkind" data-v="walk">1-mile brisk walk</button><button class="' + (f.tkind === 'run' ? 'on' : '') + '" data-act="tkind" data-v="run">1.5-mile run</button></div>' +
    (f.tkind === 'walk' ? '<p class="muted">Walk 1 mile on a track or treadmill as briskly as you can keep up. Your time is the score: watch it drop.</p>'
      : '<p class="muted"><b>Only</b> after you have jogged regularly for 6 weeks or more: an all-out run is a bad first test. It gives an estimate of your VO2max, the best single fitness marker for heart health.</p>') +
    '<div class="row"><span class="lab">Minutes</span>' + num('ci.tmin', f.tmin, 1, 0, 120) + '</div><div class="row"><span class="lab">Seconds</span>' + num('ci.tsec', f.tsec, 5, 0, 59) + '</div>' +
    '<button class="big" data-act="testsave">Save test</button>';
  if (S.tests.length) h += '<table>' + S.tests.slice(-6).reverse().map((t, i) => {
    const v = 3.5 + 483 / (t.sec / 60);
    return '<tr><td>' + esc(t.date) + '</td><td>' + (t.kind === 'run' ? '1.5-mile run' : '1-mile walk') + ' ' + clock(t.sec) + (t.kind === 'run' ? '<br><span class="muted">VO2max about ' + fmt(Math.round(v)) + ' · ' + fitBand(v) + '</span>' : '') + '</td><td><button class="ghost small" data-act="testdel" data-i="' + (S.tests.length - 1 - i) + '">×</button></td></tr>';
  }).join('') + '</table>';
  h += '</div>' +
    physiqueCard() +
    `<div class="card"><h3>Fitness bands, men 20–29</h3><table><tr><th></th><th>VO2max</th><th>1.5-mile run</th></tr><tr><td>Middle</td><td>48</td><td>10:51</td></tr><tr><td>Top 25%</td><td>55</td><td>9:21</td></tr><tr><td>Top 10%</td><td>62</td><td>8:17</td></tr><tr><td>Top 5%</td><td>66</td><td>7:41</td></tr></table><p class="muted">From lab treadmill tests of US men who chose to be tested (the FRIEND registry), so real-world men score lower. No top-1% figure is published: it is competitive-athlete territory, and not needed for health. Run times are estimates.</p></div>
<div class="card"><h3>Strength milestones</h3><table><tr><th>Lift</th><th>Solid</th><th>Advanced</th></tr><tr><td>Bench press</td><td>1 × body weight (at goal weight)</td><td>1.5 ×</td></tr><tr><td>Squat</td><td>1.25–1.5 ×</td><td>2 ×</td></tr><tr><td>Deadlift</td><td>1.5–2 ×</td><td>2.5 ×</td></tr><tr><td>Pull-ups</td><td>5</td><td>10+</td></tr></table><p class="muted">Reference points for later. Estimate your one-rep number from a set of 5–8 reps: never test a single. Machines build the same muscle and cannot be compared with these numbers: on machines, beat your own log. No barbell or overhead lifting until your neck is cleared, and no maximum single lifts with high blood pressure.</p></div>
<div class="card"><h3>What to expect</h3><ul><li><b>3 months:</b> about 8–12 lb down, cardio clearly easier, lifts up on every machine.</li><li><b>6–12 months:</b> waist near the goal, A1c and blood pressure rechecked, Level 2.</li><li><b>1–2 years:</b> fitness above the middle for your age (VO2max near 48), top 25% if your body responds well. Solid strength, visible muscle.</li><li><b>Several years:</b> top 5–10% fitness, for those whose bodies respond well.</li><li>Past the top 25%, the extra health gain gets small. Lose at most 1% of body weight a week, and do not chase single-digit body fat.</li></ul></div>`;
  h += '<div class="card"><h3>Health checks</h3><p class="muted">Tick each one when it is done. Most are once a year.</p>' + CHECKS.map((c) => {
    const d = S.checks[c[0]];
    return '<div class="row"><span class="lab">' + c[1] + (d ? '<br><b style="color:#7fd6a2">done ' + esc(d) + '</b>' : '') + '</span><button class="small ' + (d ? 'on' : '') + '" data-act="check" data-v="' + c[0] + '">' + (d ? '✓' : 'Tick') + '</button></div>';
  }).join('') + '</div>' +
    `<div class="card"><h3>Everyday health</h3><ul><li><b>Sleep:</b> 7–9 hours, same wake-up time every day.</li><li><b>No smoking or vaping.</b></li><li><b>Alcohol:</b> none is best. Never binge, least of all on metformin.</li><li><b>Fiber:</b> 30 g or more a day. Vegetables or fruit at every meal.</li><li><b>Fish:</b> twice a week.</li><li><b>Sugary drinks:</b> none.</li><li><b>Medicines that raise blood pressure:</b> ibuprofen and naproxen (Advil, Aleve): ask your doctor before taking them for more than a few days; acetaminophen (Tylenol) is the usual pick with blood pressure pills. Cold pills with a decongestant: ask the pharmacist first. ADHD stimulant medicine and energy drinks can raise it too: tell your doctor if you use them.</li><li><b>Sitting:</b> stand up and move for 2 minutes every 30–60 minutes. It helps the neck too.</li><li><b>Teeth:</b> brush twice a day, clean between them daily.</li><li><b>Sun:</b> SPF 30+ on long days outside.</li><li><b>Mind:</b> see friends every week. Low or anxious for two weeks or more: use student counselling.</li></ul><p class="muted">Left out on purpose, because the evidence for a longer healthy life is weak: supplement stacks, cold plunges, detoxes, glucose sensors for people without diabetes. Over-the-counter fish oil has not prevented heart disease in most large trials; eating fish is the better bet. Keep your pills as prescribed.</p></div>
<p class="muted">Sources: ADA Standards of Care, ACC/AHA blood pressure guideline, Diabetes Prevention Program, FRIEND fitness registry, WHO and US activity guidelines. General guidance, not medical advice.</p>`;
  return h;
}
