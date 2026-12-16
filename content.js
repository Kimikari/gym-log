'use strict';
/* Gym Log content: goals and health checks. The food plan is its own app in food/. Helpers (S, esc, fmt, num, form, day) live in app.js. */

/* Food moved to its own app (food/). */
function foodToday() {
  return '<div class="card"><p class="muted">Food</p><p>Breakfast and lunch now live in their own app: <b>Meal Prep</b>.</p><a class="btn" href="food/">Open Meal Prep</a><p class="muted">Add it to the Home Screen as its own icon, and always open it from that icon so your notes stay in one place.</p></div>';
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
