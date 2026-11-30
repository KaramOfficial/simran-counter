# Simran Counter

A web page that listens while you chant and counts whole repetitions for you.
Design: see [DESIGN.md](DESIGN.md). Live: https://karamofficial.github.io/simran-counter/

- **Any mantra** — built in: ਵਾਹਿਗੁਰੂ · ਸਤਿਨਾਮੁ ਵਾਹਿਗੁਰੂ · ਸਤਿਨਾਮੁ ਸ੍ਰੀ ਵਾਹਿਗੁਰੂ · ਮੂਲ ਮੰਤਰ,
  plus add your own. Each mantra keeps its own count and its own taught voice profile.
- **Teach my voice** once per mantra: chant a few repetitions with a clear pause between
  each (pauses are only needed while teaching). It learns the sound and pace of *your* chant.
- **Two counting designs, chosen automatically from what you taught:**
  - *Small mantras* (short cycle): chanting flows breath-to-breath, so the counter counts
    whole cycles of your taught rhythm inside each spectrum-matched breath — live, as you chant.
  - *Large mantras* (long cycle): each repetition is checked phase by phase, start to finish,
    against the taught template. Only a complete, in-order repetition counts — never a part.
- Counts persist per mantra on the device, with a 108 ਮਾਲਾ progress bar, manual +1/−1/reset,
  and a copyable event log showing every counted and rejected event.

No recording, no speech recognition, no models, no server — Web Audio only, everything
happens on the device, and the page works offline once opened (installable as an app).

## Engine tests

```
node engine-test.js /path/to/env20.json
```

Replays a real 136 s ਵਾਹਿਗੁਰੂ simran recording (frame envelope) through the exact engine
in `index.html` — it must count ~108 — plus synthetic phase tests for large mantras
(complete / partial / wrong-order / wrong-sound). The sample-frame argument is optional;
without it the synthetic tests still run.
