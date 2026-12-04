# Proxy fidelity

How well a short reading predicts the end, measured on the 45 audited formal runs. The published curves follow the formal schedule, whose learning rate is constant until update 16,406, so a prefix of a formal run is what a research run of that length sees.

## Reading the value at update K

| Read at update | Rank correlation with the final BPB | All pairs ordered correctly | Close pairs (final gap under 0.003) | Pairs among the 15 best |
|---:|---:|---:|---:|---:|
| 500 | 0.68 | 74% | 55% | 65% |
| 1,000 | 0.83 | 82% | 59% | 73% |
| 2,000 | 0.88 | 86% | 64% | 84% |
| 4,000 | 0.90 | 89% | 71% | 86% |
| 8,000 | 0.96 | 93% | 78% | 90% |
| 16,000 | 0.95 | 91% | 72% | 88% |

## When a gap can be trusted

| Gap between two runs | Sign holds at the end, read at 2,000 | read at 8,000 |
|---|---:|---:|
| under 0.001 | 55% (55 pairs) | 65% (43 pairs) |
| 0.001 to 0.003 | 72% (99 pairs) | 78% (98 pairs) |
| 0.003 to 0.005 | 71% (92 pairs) | 89% (91 pairs) |
| 0.005 to 0.010 | 86% (159 pairs) | 95% (209 pairs) |
| over 0.010 | 94% (585 pairs) | 98% (549 pairs) |

50% is a coin flip.

## Other facts

- Final gap regressed on the gap at 2,000 updates: slope 0.32. About a third of an early gap remains.
- The decay phase lowers BPB by 0.1055 on average. Its standard deviation is 0.0112 over all runs and 0.0016 over the 15 best, whose final BPB has a standard deviation of 0.0029.
- Rank correlation of final BPB with final CORE: 0.88. Of BPB at 2,000 with final CORE: 0.93.
- Adding the recent slope of the curve, smoothing over three points, or extrapolating a log-linear fit did not rank close pairs better than the plain value at K.

## Controlled 12-method indicator study (1,000 to 4,000 updates, plus 5-seed noise)

Twelve published methods spanning all major families (66 total pairs, 29 close pairs with final gap < 0.003 BPB) were trained on the formal schedule and evaluated on the dev split with raw checkpoints, tail weight averages (`avg05`, `avg10`, `ema`), short linear cooldown forks (5%–20%), a compressed 4,000-step full schedule (`mini04000`), doubling-trend extrapolations (`trend1-ema = 2·ema@K − ema@(K/2)`), 5-seed noise replicates on two methods, and same-seed reruns.

| Reading (all 12 methods, 29 close pairs) | Close-pair acc | cov@90% | vs raw (`+ / -`) | All pairs | Kendall τ | Slope | R² | Same-seed rerun SD | Verdict |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `02000-raw` (baseline) | 21/29 (72.4%) | 0.38 | – | 84.8% | 0.70 | 0.51 | 0.70 | 0.00054 | baseline |
| `02000-ema` / `avg05` / `avg10` | 17/29 (58.6%) | 0.38–0.41 | +1 / -5 | 78.8% | 0.58 | 0.49 | 0.62–0.63 | 0.00004–0.00015 | no gain |
| `02000-fork05` / `fork10` / `fork20` | 17–18/29 (58.6–62.1%) | 0.03–0.38 | +1–2 / -5 | 77.3–80.3% | 0.55–0.61 | 0.48–0.49 | 0.60–0.61 | – | no gain |
| `02000-trend1-ema` (exploratory) | 23/29 (79.3%) | 0.72 | +4 / -2 | 90.9% | 0.82 | 0.72 | 0.83 | 0.00005 | strong (19/20 = 95% outside tie band) |
| `mini04000` (4k compressed schedule) | 20/29 (69.0%) | 0.03 | +5 / -7 | 80.3% | 0.61 | 0.51 | 0.59 | – | worse than `02000-raw` |
| `04000-raw` (baseline) | 22/29 (75.9%) | 0.52 | – | 87.9% | 0.76 | 0.68 | 0.85 | 0.00078 | baseline |
| `04000-fork10` (400-step decay) | 22/29 (75.9%) | 0.59 | +4 / -4 | 87.9% | 0.76 | 0.67 | 0.77 | – | no gain |
| **`04000-trend1-ema`** (`2·ema@4k − ema@2k`) | **25/29 (86.2%)** | **0.93** | **+4 / -1** | **93.9%** | **0.88** | **0.90** | **0.91** | **0.00001** | **ADOPTED** |
| **`04000-trend1-raw`** (`2·raw@4k − raw@2k`) | **25/29 (86.2%)** | 0.52 | **+3 / -0** | 92.4% | 0.85 | 0.69 | 0.78 | 0.00137 | **ADOPTED** |

- **Five-seed noise and tie bands at 2,000 updates** (pooled across 5 initialisation seeds on `dense_full` and `attnres_full_canon_abcd`): `02000-raw` σ = `0.00068` (tie band `2√2 σ = 0.00192` BPB; 14/17 = 82.4% right outside band); `02000-ema` σ = `0.00043` (`0.00123` BPB); `02000-trend1-ema` σ = `0.00039` (`0.00109` BPB; **19/20 = 95.0%** right outside band).
- **Short decay forks and compressed schedules do not fix close-pair ranking**: at 1k, 2k, and 4k, tail averages, short cooldown forks, and `mini04000` only dampen step jitter (unequally across families) and never beat `raw@K`; misrankings arise from trajectory crossings beyond 2,000 updates, which `trend1-ema` captures directly at zero extra training cost.
- **Why the indicator study concludes at 4,000 updates**: `04000-trend1-ema` (`25/29 = 86.2%`, `cov@90% = 0.93`, R² = `0.91`) already outperforms the published formal validation curve at both 8,000 (`24/29 = 82.8%`) and 16,000 (`22/29 = 75.9%`) updates. All four missed close pairs (`hydra` vs `ngram_canon_attnres`, `msar` vs `mhc`, `simplehc` vs `gdn_hybrid`, `attnres` vs `gdn_hybrid`) have `|Δtrend1-ema| <= 0.0009` BPB (giving `25/25 = 100%` accuracy above `0.001` BPB) and remain misordered on the formal curve at 8,000 updates because their crossings occur during late annealing after update 16,406. Five of twelve 8,000-update runs were completed alongside the 4k study; measuring multi-seed σ of `04000-trend1-ema` at 4,000 updates remains an optional calibration follow-up.
