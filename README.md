# Simran Counter

A web page that listens while you chant and counts whole repetitions for you.
Design: see [DESIGN.md](DESIGN.md). Live: https://karamofficial.github.io/simran-counter/

- **Any mantra** — built in: ਵਾਹਿਗੁਰੂ · ਸਤਿਨਾਮੁ ਵਾਹਿਗੁਰੂ · ਸਤਿਨਾਮੁ ਸ੍ਰੀ ਵਾਹਿਗੁਰੂ · ਮੂਲ ਮੰਤਰ,
  plus add your own. Each mantra keeps its own count and its own taught voice profile.
- **Teach my voice** once per mantra: chant a few repetitions at your natural pace with a
  clear pause between each (pauses are only needed while teaching). It learns your *cycle*:
  how long one repetition takes, and how full of sound each cycle is.
- **How v6 counts:** listening walks cycle by cycle, anchored at each cycle's quiet dip.
  A cycle counts exactly once when its fullness (duty — the fraction of the cycle filled
  with sound) meets the gate your own taught cycles set. A syllable alone never counts,
  and a pause never counts; both halves of one chant live in the same cycle window.
- **Honest limits** (also printed on the page): the counter measures a whole chant's worth
  of sound per cycle — it does not verify which syllables were sung, so unbroken sound at
  your rhythm would count too; a doubled half-mantra sits near the edge of what fullness
  can judge; a large deliberate pace change mid-session can stop the counting (the log
  shows why; a fresh 30-second teach fixes it).
- Counts persist per mantra on the device, with a 108 ਮਾਲਾ progress bar, manual +1/−1/reset
  (logged as corrections, never as engine counts), and a structured evidence log —
  every session header, teach capture, and judged cycle with its duty — viewable,
  copyable, and exportable from the page.

No recording, no speech recognition, no models, no server — Web Audio only, everything
happens on the device, and the page works offline once opened (installable as an app).
Counts and custom mantras carry over from v5; voice profiles do not (v6 learns a
different profile) — teach again, once per mantra.

## Engine tests

```
node engine-test.js /path/to/env20.json
```

Replays a real 136 s ਵਾਹਿਗੁਰੂ simran recording (frame envelope) through the exact engine
in `index.html`: the teach must produce a profile, the replay must land inside the
102–115 estimate band (no ground truth exists — the band is an estimate check, not an
accuracy claim), fragments alone must count 0, a paused whole and a whole repetition
must count exactly, drift slices must agree ≥ 0.90, a 17 s ambient capture must be
rejected as an outlier with the reason logged, and a synthetic 12 s cycle must teach
and count exactly. The sample-frame argument is optional; without it the audit and
synthetic tests still run.
