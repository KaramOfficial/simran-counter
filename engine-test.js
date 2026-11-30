/* Simran Counter v5 engine tests — run: node engine-test.js [path-to-env20.json]
   Extracts the pure engine from index.html and proves the DESIGN.md matrix rows. */
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const engine = html.split('/*ENGINE-START*/')[1].split('/*ENGINE-END*/')[0];
eval(engine);

let pass = 0, fail = 0;
function check(name, cond, detail){
  if (cond){ pass++; console.log('PASS  ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
function quiet(counter, seconds){ const n = Math.round(seconds/0.02); for (let i=0;i<n;i++) counter.feed(0.001, null); }
function vec(peak){ const v = []; for (let i=0;i<26;i++) v.push(0.2 + (i===peak ? 3 : 0) + Math.random()*0.05); return v; }

/* ---- 1. REAL SAMPLE, Regime S: his 136 s Waheguru simran must land in the estimate band ---- */
const envPath = process.argv[2] || (process.env.HOME + '/workspace/simran-v4/env20.json');
if (fs.existsSync(envPath)){
  const env = JSON.parse(fs.readFileSync(envPath, 'utf8'));
  const rms = env.rms, mel = env.mel;
  // teach: first 5 swells (v4 method) -> rep objects for buildProfile
  const reps = [];
  const det = createSwellDetector({ onSwell: sw => {
    if (sw.dur >= 0.30 && sw.spec && reps.length < 5){
      const frames = [];
      const n = Math.round(sw.dur/0.02);
      for (let i=0;i<n;i++) frames.push({ rms: 0.05, spec: sw.spec });
      reps.push({ frames, dur: sw.dur, gapBefore: sw.gapBefore });
    }
  }});
  for (let i=0;i<rms.length && reps.length<5;i++) det.feed(rms[i], mel[i]);
  const profile = buildProfile(reps);
  check('real sample teaches a Regime S profile', profile.regime === 'S', 'dur=' + profile.dur.toFixed(2) + ' gap=' + profile.gap.toFixed(2));
  let total = 0;
  const counter = createSmallCounter(profile, { onCount: d => { total += d; } });
  for (let i=0;i<rms.length;i++) counter.feed(rms[i], mel[i]);
  check('real sample counts inside the 102-115 estimate band', total >= 102 && total <= 115, 'counted ' + total);
} else console.log('SKIP  real sample (env20.json not found)');

/* ---- Regime L synthetic world: 8 s mantra, phase p peaks at band p*3 ---- */
function phaseSpec(p){ return vec(p*3); }
function makeTeachReps(durSec, phaseFn){
  const reps = [];
  for (let r=0;r<3;r++){
    const frames = [], n = Math.round(durSec/0.02);
    for (let i=0;i<n;i++){
      const ph = Math.min(7, Math.floor((i*0.02)/(durSec/8)));
      frames.push({ rms: 0.05, spec: phaseFn(ph) });
    }
    reps.push({ frames, dur: durSec, gapBefore: 1.0 });
  }
  return reps;
}
function feedRep(counter, durSec, phaseFn, frac){
  const n = Math.round(durSec*(frac||1)/0.02);
  for (let i=0;i<n;i++){
    const ph = Math.min(7, Math.floor((i*0.02)/(durSec/8)));
    counter.feed(0.05, phaseFn(ph));
  }
}
const lProfile = buildProfile(makeTeachReps(8, phaseSpec));
check('long mantra teaches a Regime L profile with 8 phases', lProfile.regime === 'L' && lProfile.phases && lProfile.phases.filter(Boolean).length === 8);

/* ---- 2. Three whole large reps count exactly 3 ---- */
{
  let total = 0;
  const c = createLargeCounter(lProfile, { onCount: d => { total += d; } });
  quiet(c, 2);
  for (let r=0;r<3;r++){ feedRep(c, 8, phaseSpec, 1); quiet(c, 1); }
  check('3 whole large reps = 3', total === 3, 'counted ' + total);
}
/* ---- 3. A partial large rep never counts ---- */
{
  let total = 0;
  const c = createLargeCounter(lProfile, { onCount: d => { total += d; } });
  quiet(c, 2);
  feedRep(c, 8, phaseSpec, 0.5);
  quiet(c, 3);
  check('half a large mantra = 0', total === 0, 'counted ' + total);
}
/* ---- 4. Right sounds, wrong order = 0 ---- */
{
  let total = 0;
  const c = createLargeCounter(lProfile, { onCount: d => { total += d; } });
  quiet(c, 2);
  feedRep(c, 8, p => phaseSpec(7-p), 1);
  quiet(c, 1);
  check('phases in reverse order = 0', total === 0, 'counted ' + total);
}
/* ---- 5. Unrelated sound of the same length = 0 ---- */
{
  let total = 0;
  const c = createLargeCounter(lProfile, { onCount: d => { total += d; } });
  quiet(c, 2);
  feedRep(c, 8, () => vec(25), 1);
  quiet(c, 1);
  check('same-length wrong sound = 0', total === 0, 'counted ' + total);
}
/* ---- 6. Small regime: one breath holding 3 legato chants = 3; wrong spectrum = 0 ---- */
{
  const sProfile = { dur: 0.64, gap: 0.55, spec: vec(4), phases: null, regime: 'S' };
  let total = 0;
  const c = createSmallCounter(sProfile, { onCount: d => { total += d; } });
  quiet(c, 2);
  const n = Math.round((0.64*3 + 0.55*2)/0.02);
  for (let i=0;i<n;i++) c.feed(0.05, vec(4));
  quiet(c, 1);
  check('one breath, 3 legato chants = 3', total === 3, 'counted ' + total);
  let t2 = 0;
  const c2 = createSmallCounter(sProfile, { onCount: d => { t2 += d; } });
  quiet(c2, 2);
  for (let i=0;i<n;i++) c2.feed(0.05, vec(20));
  quiet(c2, 1);
  check('matching rhythm, wrong sound = 0', t2 === 0, 'counted ' + t2);
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
