/* Simran Counter v6 engine tests — run: node engine-test.js [path-to-env20.json]
   Extracts the pure engine from index.html and proves the DESIGN.md
   gate rows on the owner's real 136.2 s sample (env20.json frame
   envelope; stream construction follows prototype gates #5/#6) plus
   synthetic teach/listen cases. No ground truth exists for the
   sample: the full-sample check is the 102–115 estimate band only. */
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const engine = html.split('/*ENGINE-START*/')[1].split('/*ENGINE-END*/')[0];
eval(engine);

let pass = 0, fail = 0;
function check(name, cond, detail){
  if (cond){ pass++; console.log('PASS  ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

/* ---- code audit (DESIGN §3 build gate) ---- */
check('exactly one count-increment site in the engine', (engine.match(/committed\+\+/g) || []).length === 1,
  'committed++ x' + (engine.match(/committed\+\+/g) || []).length);
const forbidden = ['specCosine', 'cosine', 'contour', 'DTW', 'dtw', 'PLL', 'phases', 'regime', 'frequency', 'fft', 'mel'];
const found = forbidden.filter(w => engine.indexOf(w) >= 0);
check('no spectrum/contour/scale/PLL machinery in the engine', found.length === 0, found.length ? 'found: ' + found.join(',') : 'clean');

const envPath = process.argv[2] || (process.env.HOME + '/workspace/simran-v4/env20.json');
if (!fs.existsSync(envPath)){ console.log('SKIP  real-sample tests (env20.json not found)'); }
else {
  const env = JSON.parse(fs.readFileSync(envPath, 'utf8'));
  const RMS = env.rms;
  function smooth3(x){ const o = new Array(x.length); for (let i = 0; i < x.length; i++) o[i] = (x[Math.max(0, i - 1)] + x[i] + x[Math.min(x.length - 1, i + 1)]) / 3; return o; }
  const S = smooth3(RMS);
  /* Session lead-in: the recording's own inter-rep gap frames near the
     head (segment 2 ends frame 125, segment 3 starts frame 161) — the
     ambient the teacher sits in. A real session's floor warms on room
     ambient before the first chant, in Teach and Listen alike. */
  const GAP = S.slice(125, 161);
  const LEAD = []; for (let i = 0; i < 100; i++) LEAD.push(GAP[i % GAP.length]);

  function teachOn(frames, maxCap){
    const logs = [];
    let profile = null, rejected = null;
    const t = createTeacher({
      onLog: r => logs.push(r),
      onProfile: p => { profile = p; },
      onTeachRejected: s => { rejected = s; },
      onCapture: n => { if (n >= (maxCap || 5) && !profile && rejected === null) t.finish(); }
    });
    for (const f of frames){ t.feed(f); if (profile || rejected !== null) break; }
    if (!profile && rejected === null) t.finish();
    return { profile, rejected, logs };
  }
  function listenOn(stream, prof){
    const lis = createListener(prof, {});
    for (const f of LEAD) lis.feed(f);
    for (const f of stream) lis.feed(f);
    lis.stop();
    return lis.count();
  }

  /* ---- teach on the real sample head ---- */
  const tr = teachOn(LEAD.concat(S), 5);
  check('sample teach produces a profile (not duty-spread rejected)', !!tr.profile,
    tr.profile ? 'P=' + tr.profile.P.toFixed(2) + 's gate=' + tr.profile.gate.toFixed(3) + ' duties=' + tr.profile.duties.map(d => d.toFixed(3)).join(',') : 'rejected=' + JSON.stringify(tr.rejected));
  const profile = tr.profile;

  if (profile){
    const full = listenOn(S, profile);
    check('full-sample replay inside the 102-115 estimate band', full >= 102 && full <= 115, 'counted ' + full);

    /* fragment streams (prototype construction): medoid teach segment */
    const ma = 286, mb = 318, L = mb - ma;
    const A = [ma, ma + Math.floor(0.35 * L)], B = [ma + Math.floor(0.325 * L), ma + Math.floor(0.675 * L)];
    const SIL_R = 0.00128, SIL13 = new Array(13).fill(SIL_R);
    function build(items, reps){ const out = []; for (let r = 0; r < reps; r++){ let slot = []; for (const [a, b] of items) slot = slot.concat(S.slice(a, b)); while (slot.length < 66) slot.push(SIL_R); out.push(...slot.slice(0, 66)); } return out; }
    function build2(parts, reps){ const out = []; for (let r = 0; r < reps; r++){ let slot = []; for (const p of parts) slot = slot.concat(p); while (slot.length < 66) slot.push(SIL_R); out.push(...slot.slice(0, 66)); } return out; }
    check('fragment A (ਵਾਹਿ) alone x12 = 0', listenOn(smooth3(build([A], 12)), profile) === 0);
    check('fragment B (ਗੁਰੂ) alone x12 = 0', listenOn(smooth3(build([B], 12)), profile) === 0);
    check('paused whole (A + 0.25s + B) x6 = 6', listenOn(smooth3(build2([S.slice(A[0], A[1]), SIL13, S.slice(B[0], B[1])], 6)), profile) === 6);
    check('whole rep x6 = 6', listenOn(smooth3(build([[ma, mb]], 6)), profile) === 6);

    function resample(x, f){ const n = x.length, m = Math.floor(n * f), o = new Array(m); for (let i = 0; i < m; i++){ const xi = i * (n - 1) / (m - 1), l = Math.floor(xi), h = Math.min(n - 1, l + 1); o[i] = x[l] + (x[h] - x[l]) * (xi - l); } return o; }
    const slice = S.slice(1000, 2000);
    const base = listenOn(slice, profile);
    for (const f of [0.85, 1.18]){
      const c = listenOn(smooth3(resample(slice, f)), profile);
      check('drift x' + f + ' agreement >= 0.90', base > 0 && c / base >= 0.90, c + '/' + base + ' = ' + (base ? (c / base).toFixed(3) : 'n/a'));
    }
  }

  /* ---- teach garbage-proofing (DESIGN §3, F5/F6) ---- */
  {
    const repSlice = S.slice(95, 125);                 /* 0.60 s real chant */
    const gapF = GAP.slice(0, 28);                     /* 0.56 s real gap */
    const amb = new Array(Math.round(17 / 0.02)).fill(0.02);
    const stream = LEAD.slice();
    for (const part of [repSlice, gapF, repSlice, gapF, amb, gapF, repSlice, gapF, repSlice, gapF, repSlice, gapF]) stream.push(...part);
    const r = teachOn(stream, 6);
    check('17s ambient interval rejected as outlier, reason logged',
      r.logs.some(x => x.type === 'TEACH_REJECTED' && x.reason === 'interval-outlier' && x.intervalSec > 10));
    check('teach still yields a sane profile after the ambient outlier', !!r.profile && r.profile.P > 0.9 && r.profile.P < 1.6,
      r.profile ? 'P=' + r.profile.P.toFixed(2) : 'no profile');
    const s2 = LEAD.slice();
    s2.push(...new Array(10).fill(0.03)); s2.push(...gapF);
    for (let k = 0; k < 4; k++){ s2.push(...repSlice); s2.push(...gapF); }
    const rr = teachOn(s2, 6);
    check('0.2s blip capture rejected as too-short, reason logged',
      rr.logs.some(x => x.type === 'TEACH_REJECTED' && x.reason === 'capture-too-short'));
  }
}

/* ---- synthetic long cycle: 12 s mantra (DESIGN §0.2) ---- */
{
  function chantCycle(){
    const fr = [];
    for (let i = 0; i < 400; i++){
      let v = 0.03 + 0.008 * Math.sin(i * 0.11) + 0.004 * Math.sin(i * 0.031 + 1);
      if ((i >= 135 && i < 150) || (i >= 270 && i < 285)) v = 0.003;   /* breath dips */
      fr.push(v);
    }
    for (let i = 0; i < 200; i++) fr.push(0.0013);
    return fr;
  }
  const logs = [];
  let prof = null, rej = null;
  const t = createTeacher({
    onLog: r => logs.push(r), onProfile: p => { prof = p; }, onTeachRejected: s => { rej = s; },
    onCapture: n => { if (n >= 5 && !prof && rej === null) t.finish(); }
  });
  const lead = []; for (let i = 0; i < 100; i++) lead.push(0.0013);
  for (const f of lead) t.feed(f);
  for (let r = 0; r < 5 && !prof && rej === null; r++) for (const f of chantCycle()) t.feed(f);
  if (!prof && rej === null) t.finish();
  check('long-cycle (12s) teach produces a profile with P ~ 12s', !!prof && Math.abs(prof.P - 12) < 0.5,
    prof ? 'P=' + prof.P.toFixed(2) : 'rejected=' + JSON.stringify(rej));
  if (prof){
    const lis = createListener(prof, {});
    for (const f of lead) lis.feed(f);
    for (let k = 0; k < 3; k++) for (const f of chantCycle()) lis.feed(f);
    lis.stop();
    check('3 long cycles count exactly 3', lis.count() === 3, 'counted ' + lis.count());
  }
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
