# Simran Counter v5 — Design

Method: The System Design Method (owner-ruled 2026-11-30). Code = this design, exactly.

## 0. Owner model (his words, traced)

1. "Count Mool and Waheguru repetitions" — and now: **cross-mantra** — any mantra, not two hard-coded ones.
2. "Every attack is not full chant, there can be multiple attacks like Wa and Guru" (2026-11-29) — **count only a completed whole chant**; a sound attack, a syllable, a pause are none of them a chant.
3. His field verdicts: ASR versions (v1–v3.1) were "not reliable"; "Cracker was reliable" = the simple pattern wins; v4 he asked to "start fresh, keep it simple."
4. Measured on his own 136.2 s ਵਾਹਿਗੁਰੂ sample: ~0.64 s/chant, ~1.19 s cycle, **legato — 2–3 chants per breath** — so pause-counting structurally undercounts, and attack-counting structurally overcounts (raw attacks = 115, an overcount by construction).
5. ASR is proven useless on his chanting (Whisper: zero words; Punjabi ASR: fragments) — **no speech recognition, no transcripts, no models, no downloads, no server.**
6. "Might need different designs for small vs large mantras" (2026-11-30) — one counter, **two regimes**, chosen automatically from the taught chant, never by the user.
7. Cross-platform: phone (Android Chrome, iPhone Safari), desktop — one web page, works offline, nothing recorded or sent anywhere.

## 1. Design whole

### Shared core (all mantras)
- **Frames.** The mic is sampled every 20 ms into one frame: an RMS level and a 26-band log spectrum (300–8000 Hz, mel-spaced). Failure prevented: platform ASR differences (the v1–v3 failure class) — Web Audio behaves the same everywhere. Already in v4; kept unchanged. Cost: none beyond the mic permission every design needs.
- **Adaptive floor.** A minimum-statistics RMS floor tracks the room: it falls fast toward quiet and rises at most ~1%/s. (A percentile-of-history floor was tested and rejected in-build: during a long loud repetition the history fills with chant, the "floor" rises into the chant itself, and later repetitions are lost — minimum-statistics is the battle-tested VAD form.) A chant is sound clearly above the floor; silence and room noise never count. Failure prevented: counting noise/TV. Its own failure shows as the on-page level meter + log lines for every counted/rejected event — never silent.
- **Teach once, per mantra.** The user chants a few repetitions *with a clear pause between each* (teach-only pauses). The counter learns, per mantra: median repetition duration, median gap, the repetition's spectrum, and (large regime) its 8-phase spectrum template. Stored only in the device's local storage. Failure prevented: one generic profile cannot fit every voice × every mantra. Cost: ~30 s once per mantra.
- **Count = completed cycles only.** Nothing increments the count except a whole repetition verified complete (regime rules below). Manual +1/−1/reset exist because no listener is perfect; the count is the user's, editable any time.

### Regime S — small mantras (taught cycle < 3.5 s) — the v4 engine, unchanged
Legato chanting merges repetitions into one long breath-swell, so the unit of counting is **time inside verified chant sound**: a swell whose spectrum matches the taught profile (cosine ≥ 0.90) counts `round((swell duration + taught gap) / taught cycle)`, with live ticks as each cycle completes inside the swell. Proven on the owner's real sample: taught on its first 5 swells, it counted **110**, inside the 102–115 estimate band from four independent methods (energy segments 102 = floor, duration÷cycle 107, pace extrapolation ~109, raw attacks 115 = ceiling). **There is no confirmed ground truth for that recording** — the owner never counted it, and he disputed the ~108 figure on 2026-11-30; the band is an estimate, not a truth. Attacks are never counted (rule 0.2); pauses are never required (rule 0.4).

### Regime L — large mantras (taught cycle ≥ 3.5 s) — phase-template completion
A long mantra (e.g. Mool Mantar) has internal breaths, so swell-counting would split one repetition into pieces. Instead the repetition is verified **as a whole, in order**:
- Teach builds an **8-phase template**: each taught repetition is divided into 8 equal time phases; the average spectrum of each phase is stored.
- Listening opens a *candidate* when chant sound starts. Frames are filed into phases by elapsed time within the candidate. Internal dips do not close the candidate.
- The candidate **completes** only when it has run ≥ 80% of the taught duration and the sound then pauses (≥ 0.4 s), or it reaches 125% of the taught duration. It is **counted (exactly 1)** only if the mean phase-by-phase cosine against the template is ≥ 0.86 with ≥ 6 of 8 phases actually heard. A candidate abandoned mid-way (quiet ≥ 2 s before 80%) is discarded and logged — a partial mantra never counts (rule 0.2).
- Back-to-back repetitions open back-to-back candidates.

### Mantra library
Built-in: ਵਾਹਿਗੁਰੂ · ਸਤਿਨਾਮੁ ਵਾਹਿਗੁਰੂ · ਸਤਿਨਾਮੁ ਸ੍ਰੀ ਵਾਹਿਗੁਰੂ · ਮੂਲ ਮੰਤਰ. Plus **any custom mantra**: user adds a name (and optional text); it gets its own Teach profile, count, and regime automatically. Switching mantra stops listening; counts/profiles are per-mantra and persist.

### Platform
Single web page + manifest + service worker (offline, installable). Wake lock while listening/teaching, vibrate on each count, 108-mala progress, copyable on-page event log. Reader design family (paper/ink/gold; Mool Mantar on its own centred line, ੴ at 1.45× gold, no frame).

## 2. Inventories (extracted)

- **Definitions (once each):** frame (20 ms RMS + 26-band spectrum) · floor (minimum-statistics RMS: fast fall, ≤ ~1%/s rise) · swell (sound above floor×1.5 sustained, per v4 detector constants) · cycle = taught duration + taught gap · profile = {dur, gap, spec, phases[8] | null, regime} · candidate (Regime L in-progress repetition) · count (per-mantra integer ≥ 0).
- **Numbers:** 20 ms frame, 26 bands, 300–8000 Hz — v4, validated. Cosine gate S = 0.90 — v4, validated on the real sample. Regime split 3.5 s — delegated build constant: above every small mantra's cycle (Waheguru ≈ 1.2 s), below every full long mantra (Mool ≈ 8 s+). Regime L: 8 phases, complete-window 80%–125% of taught duration, mean phase cosine ≥ 0.86, ≥ 6/8 phases heard, abandon-quiet 2 s, complete-pause 0.4 s — delegated build constants, proven by the synthetic phase tests in §3, tunable in one place. Teach: ≥ 3 repetitions to save (hint asks 5 for short, 3 for long), auto-finish at 8. Mala = 108.
- **Writers:** count changes only via (a) engine completion events, (b) user's manual +1/−1/reset. Profiles only via Teach. Nothing else writes.
- **Assumptions:** Web Audio `getUserMedia` + `AnalyserNode` exist on target browsers — verified (v4 ran on the owner's Android Chrome; iPhone Safari supports both). Teach pauses exist only during Teach — by instruction on the Teach screen. Chant pace while listening stays within ±25% of taught pace for Regime L (the 80–125% window) — accepted risk, logged when a candidate is rejected so the owner can re-teach at natural pace.
- **State grid:** listening × {no profile → Start is refused with "Teach first"} · teaching × {listening auto-stops first} · switching mantra × {listening/teaching stop} · mic denied → status + log, no crash · page hidden → wake lock held while listening; on return, floor re-settles from rolling history. Every cell is handled by one of those rules; no silent states.
- **Data custody:** counts + profiles live only in the device's local storage (export = the copyable log). Nothing irreplaceable: re-teach restores a profile in 30 s.

## 3. Traceability matrix (promise → mechanism → test)

| Promise | Mechanism | Proving test |
|---|---|---|
| Counts his real ਵਾਹਿਗੁਰੂ simran accurately | Regime S cycle counting | Node replay of his real 136 s sample frames (env20): total inside the 102–115 estimate band (no confirmed ground truth exists for the recording) |
| An attack/syllable never counts as a chant | Completion-only counting, both regimes | Synthetic: half a large repetition scores 0; a lone loud syllable scores 0 |
| A whole large repetition counts exactly 1, in order | Regime L 8-phase template + completion window | Synthetic: 3 template repetitions = 3; same phases shuffled = 0 |
| Legato small chanting (no pauses) still counts every chant | Regime S live cycle ticks inside a swell | Real-sample replay (it is legato) + synthetic 3-chants-one-breath = 3 |
| Noise / speech that isn't the mantra doesn't count | Spectrum gates (0.90 S / phase template L) | Synthetic mismatched-spectrum swell = 0 |
| Any mantra works | Library + per-mantra Teach + auto regime | Phone QA: add a custom mantra, teach stub, switch, counts independent |
| Works cross-platform, offline, private | Web Audio only; PWA; no network in counting path | Phone QA 390×844 + code audit: no fetch/SR/model strings in the page |

## 4. Subtraction pass
Removed vs the saga's history: all ASR, all transcripts, all models/downloads, watchdogs, refractory/absorb machinery, DTW. What remains is v4's proven core + one template matcher for the one case v4 structurally cannot do (long mantras with internal breaths). Two regimes share frames, floor, teach, storage, and UI — the split is exactly where the owner's "small vs large" line is, and nowhere else.
