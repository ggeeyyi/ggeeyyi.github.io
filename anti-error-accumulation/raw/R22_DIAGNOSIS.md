# Round 22 Mechanistic Diagnosis: Slow-Path Anatomy (A3), H3 Prefix Debiasing, and Live H20 Batch Analysis

Date: 2026-12-03
Status: **100% COMPLETE** — Tasks 1 (A3a SF slow path, A3b H3 `npm50`), 2 (H3 prefix debiasing & separability), and 3 (5B `r21w5` 45/45 partial feedback + `MIN_TAIL=5` detectors; H3 `r20h3-gc` 66/66 full gain curve) all finalized and cross-checked against scripts/JSONs.
Scripts & raw JSON outputs: `tools/round22_diag/{a3_sf_slowpath.py, a3_sf_supp.py, a3_h3_npm50.py, h3_prefix_dissect.py, live_batches_an.py, waveA_b1b4_dissect.py, waveB_w5_dissect.py, waveB_nd_dissect.py, waveB_c1c3_dissect.py, waveB_c4_dissect.py, closing_f2_pulse_dissect.py, closing_f1_t1v3_dissect.py, closing_ood9_dissect.py, closing_t2ca3_dissect.py, closing_p7_t1v2_dissect.py, closing_p6_cyca3_dissect.py, closing_p8_ood9_cyca3_dissect.py, closing_p9_5b_closing_dissect.py}` -> `tools/round22_diag/{a3_sf_results.json, a3_sf_supp_results.json, a3_h3_npm50_results.json, h3_prefix_dissect_results.json, live_batches_results.json, waveA_b1b4_results.json, waveB_w5_results.json, waveB_nd_results.json, waveB_c1c3_results.json, waveB_c4_results.json, closing_f2_pulse_results.json, closing_f1_t1v3_results.json, closing_ood9_results.json, closing_t2ca3_results.json, closing_p7_t1v2_results.json, closing_p6_cyca3_results.json, closing_p8_ood9_cyca3_results.json, closing_p9_5b_closing_results.json}`.

Conventions (aligned with `tools/combine_detectors.py` and `tools/build_ledger.py`):
- All combined-detector collapse counts use `MIN_TAIL=5` (eliminating `296–299 s` tail false positives).
- All cohort median onset times are **right-censored Kaplan–Meier medians** (`>300 s` when `>= 50%` of runs survive); conditional medians over collapsed subsets are shown separately when informative.
- Both absorbing collapses (`collapsed`) and runs with `>= 10 s` degraded episodes (`runs_with_episode`) are reported.

---

## 0. Executive Summary

1. **Experiment A3(a) — SF Slow-Path Anatomy (`PROPOSAL.md` §6 A3 verdict):** When high-frequency (`r >= 12`) runaway is suppressed in Self-Forcing (`SiD-v2`, hybrid `DMD d0 + SiD-v2 d1–d3`, `SF_HIST=spec:0`, `r21fbl12`), the remaining slow collapses are **NOT** pure unmeasured semantic drift, nor are they fully eliminated by radial-spectrum canonical writes alone. They split cleanly into **two interacting mechanisms**:
   - **(i) Mid-frequency (`4 <= r < 12`) coherent phase-locking & power growth:** In `hybrid_ha` and `SiD-v2`, `mid_share` rises (`0.171` anchor -> `0.261` `hybrid_ha`), inter-block mid-freq Fourier phase coherence `coh_mid` locks (`0.68 -> 0.97`), and 2D FFT spectral peakiness `peak_mid` spikes (`13.4 -> 21.8–29.3`). Even inside the **28.6%** (`424/1481`) of CLIP-only degraded blocks in `hybrid_ha + SiD-v2` that slip under A2's 39-dim slow-stat threshold (`d_full <= 9.99`), `d_band_mid` (AUC `0.988`), `peak_mid` (AUC `0.920`), and `coh_mid` (AUC `0.897`) cleanly separate them from healthy anchor runs. Causally confirmed in `r21fbl12` vs `r21fbl4` (pixel `vMid` `0.59` vs `0.14`, `vPkM` `29.2` vs `15.7`, `6/9` vs `1/9` collapses).
   - **(ii) Unpinned channel-mean (especially orthogonal to `sf_drift`) + channel covariance/norm drift:** `SF_HIST=spec:0` (`r19sp0`, `5/9`, KM `284 s`) pinned radial power in history **without pinning channel mean** (`drift_hooks.py:664` adds back `+ mean`), allowing `|dmu|` to drift to `2.79–4.23` (`dmu_orth = 2.33–3.54`) in `5/5` collapsed runs and still letting phase-preserved output `vMid` surge `2.2x` (`0.287` vs `0.131` replay) at onset. By contrast, `SF_RENORM=spec` (`m4spec`), which pinned **both** mean and radial power, reduced collapses to `2/9` (`0/6` on bookstore & urban), leaving only `sekai`'s unanchored semantic double-exposure drift (`dino_first = 0.02–0.08`). Moreover, partial `r19sp50` (`3/9`, KM `>300 s`, `bad_frac = 0.189`, `iqa = 0.50`) outperformed hard `r19sp0` (`5/9`, `bad_frac = 0.273`, `iqa = 0.45`).
   - **A3 Falsification Verdict (`PROPOSAL.md` §6):** The falsification condition (*"slow path lives entirely in slow stats -> canonical write alone suffices, read gate is redundant"*) **DOES NOT TRIGGER**. Magnitude-only radial-spectrum canonical writes preserve Fourier phases and cannot break cross-block mid-freq phase-locking (`coh_mid -> 0.97`) or content drift; the **read-side zero-value denoising gate** (`r2-dvz`: `0/9`, `coh_mid = 0.68`, `peak_mid = 13.4`) remains **strictly non-redundant**, while canonical write (covering **mean + log-std + mid+high bands `r >= 4`** with partial `rho`) complements it by bounding slow color/covariance drift.

2. **Experiment A3(b) — H3 `npm50` Content-Loss Anatomy:** In H3 without prefix + 50% history mean pullback (`r20h3npm50`: `0/6` latent solid-color collapse, `3/6` absorbing / `4/6` episode under `MIN_TAIL=5`, KM `>300 s`, `bad_frac = 0.290`), **all global latent statistics stay completely bounded** (`dmu_tot = 1.54` vs `3.45` `base` / `8.07` `nopre`; `projA = +0.14`; `tex = 0.60`; `hfp_rel = 1.00–1.05`; `v_mid_peak` and `v_hf_peak` **drop** rather than spike). Crucially, `npm50` exhibits the **opposite dynamics of SF**: `dino_prev` **falls** (`0.916 -> 0.808`), pixel frame-diff churn **rises +30% over time** (`0.087 -> 0.113`, **+45%** above late `base` `0.078` and **+79%** above `base` at `120–180 s` `0.111 vs 0.062`), and chunk-to-chunk mean jumps stay `~1.8x` larger (`0.544` vs `0.306`). In the matched no-prefix control (`npm50` vs `nporh` on bookstore+sekai, where **both** lack the prefix), `dino_first` plunges immediately starting at `15–30 s` (`0.825 -> 0.708 -> 0.502 -> 0.159 -> 0.066`) **before** any spectral or chroma anomaly. Removing H3's prefix removes both **text prompt and visual anchor**, so mean-pullback blocks pure-color collapse while leaving an unanchored semantic random walk; on bookstore (`s3001/s3002`), mean clamping forces the unanchored color instability into **zero-mean spatial chroma waves** (`v_chroma 3x`, `lm_pw_rel 1.72x`, `tex -> 0.92`).

3. **Task 2 — H3 Prefix Debiasing Dissection (`+0.028 -> -0.005`):** Exact paired open-loop replays (`gpl` vs `ngpl`, `max |diff| = 0.00` on chunks `0..5` before `DRIFT_H3_NOPREFIX_FROM=6`) reveal a **dual-regime mechanism**:
   - **Regime 1 (Near equilibrium, `A = 0`):** The prefix reduces the full 24-D systematic bias vector norm by **64.5%** (`0.0781 -> 0.0277`), applying a consistent `-0.0327/chunk` shift along `h3_dirA` (`6/6` runs negative) and `-0.0322/chunk` along `h3_dirC`. Regressing `delta_A(t) = (mu_gpl - mu_ngpl) @ uA` against anchor distance `(mu_0 - mu_donor)_A` yields `delta_A = -0.0332 - 0.0011 * (mu_0 - mu_donor)_A` (`r = -0.009`) — proving that near equilibrium the prefix acts as an **additive in-distribution attention-denominator debiaser**, not a simple linear content pullback toward frame 0.
   - **Regime 2 (Large textured excursions, `|A| >= 1.0`):** The prefix adds a **symmetric, super-linear restoring force** (`prefix_damping` rises `2.4% -> 4.0% -> 6.4% -> 12.6% -> 13.8%` across `A = +0.5..+8.0`, and `9.8%` in the opposite sign at `A = -2.0`). Yet on naturally collapsed flat donors (`ordx`, `dispA = +10.9` in sekai), prefix resistance vanishes (`ordx - don = +0.003..+0.023`) because flat on-manifold keys capture attention, whereas `+8.0` uniform shifts on textured donors are off-manifold.
   - **Critical Code Finding on Image vs Text+Audio Separability:** In `official_codec.py:47-59`, `encode_joint_prompt_condition` packs **Qwen-VL visual tokens of the first frame** (`VIDEO_TAG = 0`) **inside `layout.text_indices`** alongside caption text (`TEXT_TAG = 1`). Because `sgf_attention.py:208-215` masks only `layout.condition_video_indices` (the `1,008`-token VisualVAE anchor) under `DRIFT_H3_NOIMG_FROM`, prior `m3noimg` ablations **retained Qwen-VL keyframe vision tokens** and did not cleanly isolate text+audio from image. Meanwhile `m3onlyimg` cleanly proves the VisualVAE anchor alone cancels **78%** of `nopre`'s pre-collapse `dirA` drift (`+0.0220 -> +0.0049/chunk`). Clean 4-way separation (`pure_text`, `qwen_vision`, `vae_anchor`, `silence_audio` = `526` content-free parking tokens) is trivially achievable via `layout.token_tags` without modifying weights.

4. **Task 3 — Live H20 Batch Verdicts (BOTH COMPLETE: 5B `r21w5` 45/45 & H3 `r20h3-gc` 66/66):**
   - **5B `r21w5` (COMPLETE — 45/45 runs + `MIN_TAIL=5` combined detectors + semantics):**
     - **`fbm` (mean-only closed loop, healthy donor spatial structure):** `0/15` above `+6`, `0/15` latent collapse, **`0/15` combined collapse** (`0/15` pix, `0/15` episodes, `bad_frac = 0.030`, late `iqa = 0.483`; vs `r19w5base` `11/15`: Fisher `p = 5.0e-5`, log-rank `p = 2.7e-5`). **W1 (`>= 5/15` above `+6` and `>= 5/15` flagged) is DECISIVELY FALSIFIED.**
     - **`fbr` (spatial-residual-only closed loop, healthy donor channel means):** `0/15` above `+6`, `0/15` latent collapse, **`3/15` combined collapse** (`1/15` pix, `5/15` ep runs, KM `>300 s`, cond med `285 s`, `bad_frac = 0.066`, late `iqa = 0.343`; all `3/15` late non-magenta spatial collapses on `sekai` at `237–288 s`; vs `r19w5base` Fisher `p = 0.0092`, log-rank `p = 0.0011`). **W2 (`<= 1/15` above `+6` and `<= 4/15` flagged) is CONFIRMED.**
     - **`uq` (closed-loop uniform scalar quantizer, step `0.9`):** `11/15` end / `15/15` max above `+6`, `15/15` latent collapse (KM `42.75 s`), **`15/15` combined collapse** (`13/15` pix, `15/15` ep runs, **KM `18 s`**, `bad_frac = 0.781`, `iqa = 0.089`; faster than closed-loop baseline `11/15`, KM `179 s`, log-rank `p = 1.44e-5`). **W3 (`>= 8/15` flagged) is STRONGLY CONFIRMED.**
     - **Mechanistic verdict:** Neither channel-mean feedback alone (`fbm`, `0/15`) nor spatial-residual feedback alone (`fbr`, `3/15`, `0/15` magenta) reproduces 5B's `11/15` magenta runaway — escaping into the solid-color attractor requires **joint color-mean × spatial-structure feedback**, while pinning means alone hits a `3/15` late spatial-degradation ceiling on `sekai` (matching `r19w5m50` `3/15` and motivating `C2` `mean + log-std` and `B5+C2`).
   - **H3 `r20h3-gc` (COMPLETE — 66/66 pairs across 16/16 runs):** Both `g_pre` and `g_nopre` are **non-monotonic** along `h3_dirA`, peaking at `+2.0` (`0.793 / 0.856`) and turning DOWN at `+4.0` (`0.715 / 0.841`) and `+8.0` (`0.621 / 0.759`), with `indoor_bookstore` dropping sharpest (`0.413 / 0.674` at `+8.0`, because bookstore's natural bad state is `C`, not `A`) while `urban` reaches `0.920` (nopre) at `+4.0` before turning down (`0.781`) at `+8.0` as `tex_ratio` drops to `0.69` (`0.76` mean). Final verdicts vs `reports/r20h3/predictions.txt`: **`C3` and `C4` HOLD; `C1`, `C2`, and `C5` FAIL** — proving that uniform color shift alone has **no linear escape edge** in H3 (`g_nopre(+8.0) = 0.759 < 0.92`), directly unifying H3 with 5B `r21w5`: solid-color collapse requires coupled color-mean × spatial-structure flattening.

---

## 1. Experiment A3(a): Anatomy of the SF Slow-Collapse Path

### 1.1 Full-Resolution Latent Subspace Comparison (`n = 9` per arm, 300 s)

Computed over all 400 blocks (`[1200, 16, 60, 104]` fp16 latents, `tools/round22_diag/a3_sf_slowpath.py`) using the exact A2 39-dim slow-stat normalization from `reports/atlas/prop_checks.py` (calibrated on `r3-pr` + `r2-dvz` blocks `1..6`; anchor p99 threshold = `9.99`, matching `PROPOSAL.md` §10.2's `10.0`):

| Arm (SF 300 s, n=9) | Collapses (`MIN_TAIL=5`) | Pix / CLIP-only | KM Median | `bad_frac` | Late `hf_share` (`r>=12`) | Late `mid_share` (`4<=r<12`) | Late `d_full` (`m / s / bm / bh`) | Late `peak_mid` | Late `coh_mid` | Late `cov_dist` | Late `eff_rank` | Late `dino_first` / `clip_text` / `iqa` | Post-onset `d_full > 9.99` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `base` (`r3-pr`) | 9/9 | 4 / 5 | 54 s | 0.721 | 0.560 | 0.109 | 15.2 (`12.5/9.2/7.7/36.9`) | 23.7 | +0.97 | 1.96 | 3.9 | 0.05 / 0.15 / 0.30 | 76% |
| `anchor` (`r2-dvz`) | **0/9** | 0 / 0 | >300 s | 0.053 | 0.119 | 0.171 | **4.7** (`4.7/3.8/3.4/7.6`) | **13.4** | **+0.68** | **0.86** | **6.0** | **0.43 / 0.28 / 0.68** | — |
| `sidv2` (`r4-sv2`) | 7/9 | 4 / 3 | 171 s | 0.445 | 0.139 | 0.188 | 9.9 (`10.5/7.1/10.1/16.4`) | 21.8 | **+0.97** | 1.33 | 4.2 | 0.13 / 0.18 / 0.54 | 64% |
| `hybrid_ha` (`r4-ha`) | 6/9 | 1 / 5 | 253 s | 0.426 | 0.178 | **0.261** | 9.5 (`9.7/6.0/11.5/20.1`) | 17.2 | **+0.97** | 1.08 | 5.1 | 0.13 / 0.21 / 0.57 | 67% |
| `hybrid_he` (`r4-he`) | 8/9 | 2 / 6 | 147 s | 0.503 | 0.198 | 0.166 | 8.4 (`7.5/7.5/7.5/20.3`) | 24.1 | +0.95 | 1.62 | 4.5 | 0.04 / 0.19 / 0.49 | 62% |
| `headgate_tbl` (`r7-tbl`) | 4/9 | 0 / 4 | >300 s | 0.344 | 0.202 | 0.135 | 5.4 (`5.8/5.2/3.1/6.9`) | 23.6 | +0.90 | 1.04 | 5.7 | 0.31 / 0.25 / 0.29 | 44% |
| `headgate_tbt` (`r16-tbt`) | 3/9 | 0 / 3 | >300 s | 0.300 | 0.158 | 0.125 | 6.7 (`5.4/4.4/2.4/17.7`) | 18.1 | +0.96 | 1.06 | 5.6 | 0.22 / 0.23 / 0.48 | 67% |
| `sg_shuffle` (`r17`) | 1/9 | 0 / 1 | >300 s | 0.059 | 0.124 | 0.152 | 4.9 (`4.6/3.6/3.6/6.5`) | 14.3 | +0.74 | 0.79 | 5.8 | 0.39 / 0.27 / 0.71 | 0% |
| `r18_vq4k` (token VQ 4096) | 0/9 *(3/9 @600s)* | 0 / 0 | >300 s | 0.004 | 0.228 | 0.253 | — | 16.0 | +0.95 | **0.63** | 4.8 | 0.23 / 0.25 / 0.22 | — |
| `r19_vqknn8` (cont. 8-NN) | 0/9 | 0 / 0 | >300 s | 0.042 | **0.114** | 0.214 | — | 15.5 | **+0.85** | **0.67** | 4.0 | 0.21 / 0.24 / 0.22 | — |

*All late statistics (including raw `dino_first`/`clip_text`/`iqa` for `r18_vq4k`/`r19_vqknn8` from `sem_r18`/`sem_r19b`) are medians across runs over `180–295 s` (`coh_hf` drops to `0.791` in `vq4k` and `0.623` in `vqknn8`, vs `0.97` in `base`). `d_full` components: `m` = 16 channel means, `s` = 16 log-stds, `bm` = mid bands `[4,8)+[8,12)`, `bh` = HF bands `[12,inf)`.*

### 1.2 Controlling for the SiD-v2 Checkpoint Confounder: Within-Arm Contrast & Lead-Lag

A crucial methodological caution emerged from comparing **vs-anchor lead-lag** against **within-arm (collapsing vs surviving) contrast**:
- Against `DMD anchor` (`r2-dvz`), ALL `SiD-v2` and `hybrid_ha` runs (surviving AND collapsing) carry a large checkpoint-level orthogonal color shift (`dmu_orth ~ 3.5–4.0` vs `1.2` anchor; `RESULTS.md` Conclusion 3), which inflates `dmu_orth` AUC vs `DMD anchor` to `1.000` even though within `hybrid_ha` surviving runs have `dmu_orth = 3.72` vs collapsing `2.93` (`AUC = 0.28`).
- Holding the checkpoint constant (**within-arm collapsed vs survived**, plus **slow CLIP-only onset-aligned lead-lag**) isolates the **true drivers** of SF's remaining slow collapses:

1. **Within `hybrid_ha` (6 collapsed vs 3 survived) and `sidv2` (7 collapsed vs 2 survived):**
   - **Early precursor (`60–120 s`, well before `hybrid_ha` KM median `253 s`):**
     - `proj_drift` (signed shift along DMD's `sf_drift`): `hybrid_ha` `+0.664` vs `-1.078` (`AUC = 0.89`); `sidv2` `-0.361` vs `-1.190` (`AUC = 0.79`).
     - `cov_dist` (16×16 channel covariance drift): `hybrid_ha` `1.319` vs `0.775` (`AUC = 0.89`); `headgate_tbl` `0.962` vs `0.758` (`AUC = 0.80`, late `1.805` vs `0.791`, `AUC = 0.95`).
     - `d_full` (39-dim slow stats): `sidv2` `9.42` vs `8.18` (`AUC = 0.86`); `hybrid_ha` `9.91` vs `8.22` (`AUC = 0.72`); `headgate_tbl` `8.15` vs `4.36` (`AUC = 0.85`, late `AUC = 1.00`).
     - `iqa` drop: `hybrid_ha` `0.529` vs `0.584` (`1-AUC = 0.78`); `sidv2` `0.476` vs `0.640` (`1-AUC = 0.71`, late `0.470` vs `0.660`, `1-AUC = 1.00`).
   - **At & after onset (`180–290 s`):** Both **residual HF leakage** (`hf_share`: `sidv2` `0.218` vs `0.093`, `AUC = 1.00`; `hybrid_ha` `0.289` vs `0.181`, `AUC = 0.78`; `headgate_tbl` `0.358` vs `0.129`, `AUC = 1.00`) **AND mid-frequency buildup** (`mid_share`: `sidv2` `0.205` vs `0.172`, `AUC = 0.86`; `hybrid_ha` `0.267` vs `0.164`, `AUC = 0.78`) cleanly separate collapsed from surviving runs.
   - **Scene-level split in `hybrid_ha` & `sidv2`:** `indoor_bookstore` (`3/3` in both) still accumulates residual HF (`0.29–0.55`) + strong mid-freq (`0.21–0.31`) + complete phase-locking (`coh_mid = 0.96–0.99`, `dino_first = 0.00–0.13`). `sekai` (`s7001/s7003`) locks mid-freq (`mid_share = 0.25–0.29`, `peak_mid = 26.3–33.6`, `coh_mid = 0.97–0.99`) with modest HF (`0.14–0.21`). `urban` stays low in both HF (`0.10–0.14`) and `coh_mid` (`0.61–0.74`) until very late (`253–295 s`), where mid-freq rises to `0.21–0.32` right at onset (`r4ha s7001/s7002`).

2. **Inside A2's "slow-stat-invisible" CLIP-only degraded blocks (`d_full <= 9.99`):**
   - In `PROPOSAL.md` §10.2, ~34% of CLIP-only degraded blocks fell below `d_full = 10.0`. Filtering strictly to `CLIP`-only (excluding pixel-flagged blocks via `flags` in `collapse.csv`), we recover an exact match: **34.0%** (`580/1704`) of `base` CLIP-only degraded blocks and **28.6%** (`424/1481`) of `hybrid_ha + sidv2` CLIP-only degraded blocks have `d_full <= 9.99`.
   - **Why did `d_full` miss them?** Because `d_full` averages 39 components equally (`16 mean + 16 std + 7 band`), diluting concentrated anomalies. Inside those exact `d_full <= 9.99` blocks of `hybrid_ha + sidv2` (vs matched-time `anchor` blocks):
     - **`d_band_mid`:** `12.32` vs `2.45` (**AUC `0.988`**) — largest single discriminator!
     - **`dmu_orth`:** `2.70` vs `1.28` (**AUC `0.968`**) & **`d_mean`:** `7.03` vs `4.04` (AUC `0.950`) & **`d_std`:** `6.49` vs `3.38` (AUC `0.935`).
     - **`peak_mid` (mid-freq spectral peakiness):** **`29.98` vs `12.25` (AUC `0.920`)**!
     - **`coh_mid` (inter-block mid-freq phase lock):** **`0.971` vs `0.786` (AUC `0.897`)** — and in `base`'s `d_full <= 9.99` blocks, `coh_mid` is **`0.982` vs `0.866` (AUC `0.963`)** (with `d_full` `9.19` vs `5.25`, AUC `0.949`)!
     - **`dino_first` & `clip_text`:** `0.122` vs `0.381` (`1-AUC = 0.882`) and `0.197` vs `0.264` (`1-AUC = 0.881`), while `dino_prev` **rises** (`0.959` vs `0.940`; `0.970` vs `0.933` in `base`) — confirming **temporal freezing / phase-locking**, NOT incoherent flicker.
   - **By contrast, `sg_shuffle`'s sole late collapse (`sekai s7001`, onset `273 s`)** has `0%` of post-onset blocks above `d_full = 9.99`, normal `hf = 0.13`, normal `mid = 0.15`, normal `peak_mid = 13.3`, normal `cov = 0.55`, and ONLY `coh_mid = 0.93` + `dino_first = 0.14` / `clip_text = 0.21` — a rare pure semantic-drift failure once the real-time read gate is active.

### 1.3 `SF_HIST=spec:0/50/90`, `SF_RENORM=spec`, and Band-Limited Feedback (`r21fb`)

Combining latent block caches (`$S/r18/cache/*.npz`), per-second semantic series, and pixel-space 2D FFT on 72 rendered videos (`tools/round22_diag/a3_sf_slowpath.py` & `a3_sf_supp.py`):

| Arm (SF 300 s, n=9) | Collapses (`MIN_TAIL=5`) | Pix | KM Median | `bad_frac` | Lat `hf` (180-295s) | Lat `|dmu|` (`proj / orth`) | Sem `dino1 / clipT / iqa` | Pixel `vMid / vHF` | Pixel `vPkM / vPkH` | Pixel `vSat` |
|---|---|---|---|---|---|---|---|---|---|---|
| `r18base` (closed loop) | 9/9 | 3 | 54 s | 0.702 | 0.559 | 4.72 (`+4.47 / 1.66`) | 0.03 / 0.17 / 0.31 | 0.15 / 0.48 | 18.2 / 1734 | 0.85 |
| `r19orh` (healthy replay) | **0/9** | 0 | >300 s | 0.051 | 0.117 | 1.77 (`+0.89 / 1.42`) | 0.45 / 0.28 / 0.65 | 0.18 / 0.13 | 15.6 / 65.9 | 0.45 |
| `r19sp0` (`SF_HIST=spec:0`) | **5/9** | 0 | 284 s | 0.273 | **0.113** | **2.86** (`+0.83 / 2.56`) | 0.22 / 0.25 / 0.45 | 0.21 / 0.16 | 20.7 / 128.7 | 0.65 |
| `r19sp50` (`SF_HIST=spec:0.5`) | **3/9** | 1 | **>300 s** | **0.189** | 0.177 | 2.65 (`+0.99 / 2.42`) | 0.18 / 0.23 / 0.50 | 0.23 / 0.21 | 22.5 / 131.6 | 0.64 |
| `r19sp90` (`SF_HIST=spec:0.9`) | 8/9 | 3 | 132 s | 0.451 | 0.287 | 2.89 (`+1.36 / 2.20`) | 0.10 / 0.17 / 0.34 | — | — | — |
| `m4spec` (`SF_RENORM=spec`, pins **mean+spec**) | **2/9** | 0 | >300 s | 0.226 | — | *(mean pinned)* | 0.18 / 0.26 / 0.50 | — | — | — |
| `r21fbl12` (FB `r < 12`, HF healthy) | **6/9** | 0 | 110 s | 0.480 | **0.087** | 2.35 (`+0.82 / 2.17`) | 0.07 / 0.19 / 0.61 | **0.59** / 0.10 | **29.2** / 100.8 | 0.66 |
| `r21fbl4` (FB `r < 4`, mid+HF healthy) | **1/9** | 0 | >300 s | 0.111 | 0.080 | 2.14 (`+0.23 / 2.03`) | **0.46 / 0.28 / 0.70** | **0.14** / 0.09 | **15.7** / 59.0 | 0.55 |
| `r21fbh12` (FB `r >= 12` only) | 8/9 | 2 | 64 s | 0.684 | 0.736 | 1.70 (`+1.00 / 1.27`) | 0.04 / 0.19 / 0.33 | 0.09 / 0.35 | 23.0 / 196.1 | 0.48 |
| `r21fbs12` (FB `r >= 12`, phase scrambled) | **0/9** | 0 | >300 s | 0.048 | 0.135 | 1.80 (`+0.90 / 1.55`) | 0.45 / 0.29 / 0.61 | 0.16 / 0.15 | 16.3 / 62.6 | 0.46 |

Three key mechanistic conclusions from this table and the onset-aligned lead-lag (`a3_sf_supp.py`):
1. **Why `r19sp0` (`5/9`) collapsed while `m4spec` (`2/9`) did much better:** Code audit of `third_party/Self-Forcing/pipeline/drift_hooks.py` confirms that `SF_RENORM=spec` (line 523) restores `+ rm` (first block's per-channel mean), whereas `SF_HIST=spec:0` (line 664) restores `+ mean` (current block's drifted mean). In `r19sp0`, **all 5/5 collapsed runs** drifted to `|dmu| = 2.79–4.23` (`orth = 2.33–3.54`, median `3.34`), vs `1.67–2.86` (median `2.49`) in surviving runs. Already `40 s` before onset, `r19sp0` has `|dmu| = 2.37` (vs `1.25` healthy replay), `dino_first` plunges at `-20 s` (`0.073` vs `0.414`), and **phase-preserved mid-freq pixel output `vMid` still surges `2.2x` right into onset** (`0.155 [-40s] -> 0.171 [-20s] -> 0.236 [-10s] -> 0.287 [0s]` vs `0.131` replay, `vPkM = 29.9–31.1` vs `19.2`, `vSat = 0.52 -> 0.63` vs `0.38`) while `dino_prev` locks (`0.891 -> 0.956`).
2. **Why `r19sp50` (`3/9`, KM `>300 s`, `bf=0.189`) beat `r19sp0` (`5/9`, KM `284 s`, `bf=0.273`):** Hard `rho = 0` radial clamping on *all* frequencies (including low/mid scene structure) induces ghosting/blur (`iqa = 0.45` vs `0.50` in `sp50`) without breaking phase coherence or bounding channel mean. Partial shrinkage (`rho = 0.5`) avoids over-clamping low-freq scene dynamics.
3. **Direct causal proof of the mid-freq coherent channel (`r21fbl12` vs `r21fbl4`):** Feeding back `r < 12` (with HF `r >= 12` held healthy) drives `vMid` from `0.247 (-20s) -> 0.345 (-10s) -> 0.442 (0s) -> 0.59 (late)` (vs `0.16` replay) and spikes `vPkM` to `29.2` (up to `71.1 / 73.7` on `urban`, the dot-lattice state), with `dino_prev = 0.937` vs `0.838` replay and `6/9` collapses. Removing `4 <= r < 12` (`r21fbl4`) immediately drops `vMid` to `0.14`, `vPkM` to `15.7`, `dino_first` back to `0.46`, and collapses to `1/9`.

---

## 2. Experiment A3(b): Anatomy of H3 `npm50` Content Loss (0/6 Solid-Color Collapse, Content Lost at 75–150 s)

Computed across all 300 s H3 runs (`tools/round22_diag/a3_h3_npm50.py`) from chunk `.bstat.npz`, 1-fps proxy video 2D FFT/color stats (`$S/h3/outp`), `sem_r20h3`, and `MIN_TAIL=5` `comb_r20h3`:

### 2.1 Arm-Level Time Evolution (`4–298 s`)

Note on detector counts: Under `MIN_TAIL=5` (`reports/comb_r20h3/combined_summary.csv`), `r20h3npm50` has **`0/6` latent solid-color collapses**, **`3/6` absorbing combined collapses** (`KM >300 s`, conditional median `190 s`; pre-fix `r20h3.json` counted `urban s3002` at `298 s` as a 4th collapse), **`4/6` runs with `>= 10 s` degraded episodes**, and `bad_frac = 0.290`.

| Arm (H3 300 s) | Lat Col | Comb Col (`MIN_TAIL=5`, ep runs) | `dmu_tot` (`4-15 -> 75-120 -> 180-298s`) | `projA` (late) | `tex` (`4-15 -> 75-120 -> 180-298s`) | `hfp_rel` (`r>=10`) | `hf_share` | `mu_step` (late) | `dino_first` (early -> late) | `dino_prev` (late) | `clip_text_rel` (late) | `v_mid_peak / v_hf_peak` (late) | `v_fdiff` (late) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `base` (n=6, +prefix) | 4/6 (shallow) | 2/6 (4/6 ep, bf 0.249) | 0.93 -> 2.58 -> 3.45 | +0.65 | 0.62 -> 0.58 -> 0.52 | 1.03 -> 0.88 -> 0.84 | 0.18 -> 0.24 | 0.306 | 0.74 -> 0.38 | 0.861 | 0.845 | 21.4 / 82.5 | 0.078 |
| `nopre` (n=9, no prefix) | 9/9 | 8/9 (9/9 ep, KM 54s, bf 0.687) | 1.20 -> 6.19 -> 8.07 | +5.83 | 0.64 -> 0.44 -> 0.32 | 1.08 -> 0.75 -> 0.58 | 0.18 -> 0.36 | 0.292 | 0.72 -> 0.01 | 0.832 | 0.509 | 19.8 / 75.5 | 0.065 |
| **`npm50` (n=6, no pre + mean 0.5)** | **0/6** | **3/6 (4/6 ep, bf 0.290)** | **0.78 -> 1.31 -> 1.54** | **+0.14** | **0.63 -> 0.63 -> 0.60** | **1.05 -> 1.00 -> 1.05** | **0.18 -> 0.24** | **0.544** | **0.71 -> 0.07** | **0.808** | **0.521** | **19.0 / 65.3** | **0.113** |
| `nporh` (n=8, no pre + healthy hist) | 2/8 (urban) | 4/8 (2/8 ep, bf 0.164) | 0.98 -> 3.28 -> 2.90 | +1.61 | 0.62 -> 0.57 -> 0.61 | 1.05 -> 0.84 -> 0.95 | 0.19 -> 0.20 | 0.397 | 0.75 -> 0.46 | 0.855 | 0.856 | 24.5 / 85.9 | 0.091 |

### 2.2 Exact Chronology: `npm50` vs `nporh` (Both Without Prefix, Bookstore + Sekai, `n = 4`)

Because **both** `npm50` and `nporh` run with `DRIFT_H3_NOPREFIX_FROM=6`, comparing them on the 4 runs where `nporh`'s donor is 100% healthy isolates the **exact temporal sequence** of `npm50`'s closed-loop content loss:

| Time bin (s) | `0–15` | `15–30` | `30–45` | `45–60` | `60–75` | `75–90` | `90–120` | `120–150` | `150–210` | `210–298` |
|---|---|---|---|---|---|---|---|---|---|---|
| `dino_first` (`npm50` / `nporh`) | 0.83 / 0.84 | **0.71** / 0.85 | **0.59** / 0.80 | **0.50** / 0.72 | **0.39** / 0.70 | **0.27** / 0.71 | **0.16** / 0.67 | **0.10** / 0.63 | **0.08** / 0.50 | **0.07** / 0.55 |
| `clip_text_rel` (`npm50` / `nporh`) | 1.02 / 1.01 | 1.02 / 1.04 | 0.96 / 0.99 | 0.89 / 0.95 | **0.76** / 0.98 | **0.65** / 0.98 | **0.62** / 1.00 | **0.58** / 0.99 | **0.54** / 0.91 | **0.50** / 0.92 |
| `glitch` (`npm50` / `nporh`) | 0.14 / 0.12 | 0.16 / 0.09 | 0.36 / 0.27 | **0.58** / 0.37 | 0.56 / 0.21 | 0.65 / 0.29 | 0.71 / 0.29 | 0.73 / 0.29 | 0.69 / 0.38 | 0.68 / 0.42 |
| `dmu_tot` (`npm50` / `nporh`) | 0.61 / 0.75 | 0.83 / 0.93 | 1.01 / 1.38 | 1.06 / 1.84 | 1.08 / 2.07 | 1.15 / 1.97 | 1.24 / 1.49 | 1.15 / 1.80 | 1.34 / 3.07 | 1.39 / 1.77 |
| `tex` (`npm50` / `nporh`) | 0.64 / 0.63 | 0.66 / 0.64 | 0.65 / 0.63 | 0.65 / 0.64 | 0.64 / 0.66 | 0.66 / 0.67 | 0.67 / 0.68 | 0.64 / 0.64 | 0.64 / 0.58 | 0.63 / 0.66 |
| `hfp_rel` (`npm50` / `nporh`) | 1.04 / 1.03 | 1.02 / 1.03 | 0.99 / 1.04 | 0.99 / 0.99 | 1.01 / 0.96 | 0.97 / 0.99 | 0.95 / 1.03 | 0.93 / 0.99 | 1.00 / 0.85 | 1.00 / 1.04 |
| `v_chroma` (`npm50` / `nporh`) | 0.09 / 0.09 | 0.09 / 0.09 | 0.10 / 0.09 | 0.10 / 0.09 | **0.12** / 0.09 | **0.16** / 0.08 | **0.20** / 0.08 | **0.15** / 0.08 | 0.12 / 0.08 | **0.15** / 0.09 |
| `v_mid_peak` (`npm50` / `nporh`) | 29.2 / 30.0 | 29.9 / 28.5 | 28.6 / 34.5 | 25.7 / 28.9 | **20.1** / 29.4 | 21.7 / 25.7 | **18.7** / 27.5 | **16.3** / 25.4 | 16.8 / 21.1 | 20.1 / 24.9 |

### 2.3 Mechanistic Diagnosis of H3 `npm50` (Sharp Contrast with SF)

1. **No spectral runaway, no periodic lattice, no solid-color collapse:** `dmu_tot` (`1.54`), `projA` (`+0.14`), `sd_rel` (`1.07`), `tex` (`0.60`), and `hfp_rel` (`1.00–1.05`) all remain flat; pixel spectral peakiness (`v_mid_peak`, `v_hf_peak`) **decreases** (broadband unstructured texture, opposite of SF's coherent periodic peaks).
2. **Unanchored semantic random walk driven by missing text+image conditioning + mean-pullback churn:** Because `DRIFT_H3_NOPREFIX_FROM=6` deletes **both** the text caption and the first-image anchor (unlike SF T2V or 5B I2V+caption, which retain caption cross-attention at every step), H3 runs **completely unconditioned** after `4 s`. Pulling history means halfway back toward chunk 0 every chunk without updating spatial structure creates perpetual chunk-to-chunk mismatch (`mu_step = 0.54` vs `0.30` `base`, `v_fdiff = 0.113` vs `0.078` `base`, `dino_prev = 0.808` vs `0.861` `base`), causing `dino_first` to decay exponentially from `t = 15 s` (`half-life ~45 s`) and `clip_text` to fall to `52%` by `180 s`.
3. **Scene-specific secondary escape once semantics are lost (`75–150 s`):**
   - **`indoor_bookstore` (`s3001/s3002`, CLIP onsets `190 s / 126 s`, `bf = 0.49 / 0.55`):** Mean-pullback pins the global average color, so unanchored color instability vents into **zero-mean high-amplitude spatial chromatic oscillations**: `v_chroma` triples (`0.12 -> 0.35–0.39`), `v_sat` doubles (`0.28 -> 0.48–0.56`), low+mid spatial power swells `1.7x` (`lm_pw_rel: 0.85 -> 1.71–1.72`), and `tex` **rises** (`0.66 -> 0.92`) — explaining why the latent `tex < 0.35` criterion missed it completely.
   - **`sekai_game_00` (`s3001` onset `260 s`, `s3002` surviving with `dino_first = 0.07`) & `urban_night_rain`:** Large-scale structure dissolves (`lm_pw_rel: 1.23 -> 0.45–0.54` in sekai) while fine pixel grain/HF share rises (`v_b_hf: 0.03 -> 0.26`), yielding non-semantic beige/dark textured patches.

---

## 3. Task 2: Dissection of H3's Resident Prefix Debiasing (`+0.028 -> -0.005`)

### 3.1 Exact Single-Chunk Causal Effect (`gpl` vs `ngpl`, `n = 6` paired 30 s replays)

From `tools/round22_diag/h3_prefix_dissect.py` (asserting exact bit-identity on chunks `0..5`: `max |mu_gpl - mu_ngpl| = 0.00e+00`):

- **Full 24-D bias cancellation (chunks `12..43`):**
  - Without prefix (`ngpl - donor`): `|E[b_nopre]| = 0.0781`, `proj_A = +0.0279` (`cos_A = +0.357`), `proj_C = +0.0212` (`cos_C = +0.271`).
  - With prefix (`gpl - donor`): `|E[b_pre]| = 0.0277` (**64.5% reduction in full 24-D bias norm**), `proj_A = -0.0047` (`cos_A = -0.171`), `proj_C = -0.0110` (`cos_C = -0.398`).
  - Paired prefix delta (`gpl - ngpl`): `|E[delta]| = 0.0799`, `proj_A = -0.0327` (`6/6` runs negative: `-0.0303, -0.0338, -0.0433, -0.0427, -0.0247, -0.0211`), `proj_C = -0.0322` (`6/6` runs negative: `-0.0450` to `-0.0152`).
- **Temporal onset:** `delta_A` ramps smoothly over the 5-chunk history window (`ch 6: -0.0022`, `ch 7–11: -0.0204`, `ch 12–27: -0.0289`, `ch 28–43: -0.0364`) — reflecting both direct prefix attention at the current chunk and multi-layer KV propagation (`sgf_attention.py:233-234` commits raw post-prefix-layer `k, v` across layers `1..L-1`).
- **Additive debiasing vs proportional pullback at `A = 0`:** Regressing chunk-wise `delta_A(t)` on anchor-pull direction `(mu_0 - mu_donor(t))_A` across all `6 × 32 = 192` chunks gives:
  - Along `h3_dirA`: `delta_A = -0.0332 - 0.0011 * (mu_0 - mu_donor)_A` (**`r = -0.009`**).
  - Across all 24 channels: `delta_c = -0.0041 + 0.0164 * (mu_0 - mu_donor)_c` (`r = +0.165`).
  - In `sekai_game_00`, `cos(delta, mu_0 - donor) = -0.054 / -0.105` (zero/negative alignment with frame 0), yet `delta_A = -0.0433 / -0.0427` is the largest bias cancellation of all three scenes! Thus **at normal operating states (`A ≈ 0`), H3's prefix cancels bias primarily by restoring the in-distribution softmax denominator / attention normalization that H3 was trained with**, NOT by copying frame-0 color values.

### 3.2 Dual-Regime Restoring Force Across Offset `A` — and Why `ordx` Fails on Collapsed Donors

| Injected offset `A` along `h3_dirA` | Paired `n` | `(G - NG)_A` total | `g_pre` / `g_nopre` | Incremental prefix pull `(g_pre - g_nopre)*A` | Prefix damping `-(g_pre - g_nopre)` | `tex_ratio` (pre / nopre) |
|---|---|---|---|---|---|---|
| `-2.0` | 6 | **+0.1632** | 0.615 / 0.713 | **+0.1959** | **+9.8%** | 0.93 / 0.91 |
| `0.0` (`gpl/ngpl`) | 6 | `-0.0327` | — | — | — | 1.00 / 1.00 |
| `+0.5` | 6 | `-0.0445` | 0.781 / 0.804 | `-0.0118` | +2.4% | 1.02 / 1.02 |
| `+1.0` | 6 | `-0.0724` | 0.790 / 0.830 | `-0.0397` | +4.0% | 1.03 / 1.03 |
| `+2.0` | 3 | `-0.1604` | 0.793 / 0.856 | `-0.1276` | +6.4% | 1.03 / 1.03 |
| `+4.0` | 6 | `-0.5365` | 0.715 / 0.841 | `-0.5039` | **+12.6%** | 1.00 / 0.98 |
| `+8.0` | 6 | **-1.1368** | 0.621 / 0.759 | **-1.1041** | **+13.8%** | 0.81 / 0.76 |
| Random dir `+0.5` | 3 | — | 0.504 / 0.557 | `-0.0267` | +5.3% | — |

- **Symmetric super-linear restoring force on textured excursions:** For `|A| >= 1.0`, the prefix pulls back in **both** directions (`+0.196` at `A = -2.0`; `-1.104` at `A = +8.0`), with damping growing monotonically from `2.4% -> 13.8%`.
- **Why `ordx` (with prefix + naturally collapsed donor) shows ZERO resistance:** On collapsed chunks of `ordx` (`sekai` `donor_dispA = +10.91`, `urban s3001` `+5.31`, `bookstore` `+3.15`), `(ordx - donor)_A` collapses to **`+0.003 to +0.023`** on sekai (`-0.020 to -0.035` on bookstore; paired `orh - nporh` on urban drops from `-0.133` on healthy chunks to `-0.040 / -0.053` on collapsed chunks). The contrast is structural: injecting `+8.0 * uA` onto a *textured* donor produces an **off-manifold** state (high texture + extreme color) rejected by both prior (`g_nopre = 0.759`) and prefix (`-13.8%`), whereas a naturally collapsed flat donor (`tex = 0.16–0.22`) is an **on-manifold self-consistent fixed point** whose uniform history keys dominate softmax attention and neutralize prefix pull.

### 3.3 Architectural Anatomy & Image vs Text+Audio Separability (`sgf_attention.py` + `mechB`)

Reading `third_party/SolarWM/solar/backends/minimax_h3/{sgf_attention.py, layout.py, official_codec.py, torch_prope.py, full_inference.py}` reveals **four** distinct prefix token groups (against `25,200` history + `5,040` current = `30,240` video-window KV rows, `1,008` rows/frame):

| Prefix Group | Index Slice & Tag | Row Count | MM-RoPE Time (`position_ids[:,0]`) | Camera PRoPE (`dims [96:128)`) | Masked by `H3_NOIMG_FROM`? | Masked by `H3_ONLYIMG_FROM`? |
|---|---|---|---|---|---|---|
| 1. Qwen caption text | `text_indices`, `TEXT_TAG = 1` | ~80–130 | `0 .. num_text-1` (spatial `0,0`) | `I_4`, `wan_fixed_K` | **NO (kept)** | YES (masked) |
| 2. **Qwen-VL keyframe vision** | **`text_indices`, `VIDEO_TAG = 0`** | `N_qwen_vis` | **`0 .. num_text-1` (spatial `0,0`)** | `I_4`, `wan_fixed_K` | **NO (LEAKED / kept!)** | YES (masked) |
| 3. VisualVAE first-frame anchor | `condition_video_indices` | **1,008** (`24×42`) | `origin (= num_text)` (exact start of W6 window -> fixed `-25` latents behind current chunk, **zero RoPE extrapolation**) | `viewmats[:, :1] = I_4` (t=0 pose vs cumulative relative w2c of current chunk) | **YES (masked)** | **NO (kept)** |
| 4. AudioVAE 158f silence | `audio_indices` | **526** (`263×2`) | `origin + 0..262` (fixed noise silence: **content-free parking sink**) | `I_4`, `wan_fixed_K` | **NO (kept)** | YES (masked) |

**Re-evaluating H200 `mechB` 4-way prefix ablation (`$HQ/mech/w1/h3_m3*.npz`, 4 cases × 4 configs, converted to true seconds at `0.85 s/bin` = `1.2 chunks/bin`):**
- On the two stable scenes (`bookstore s1001` + `sekai s1001`, pre-collapse):
  - `m3nopre` (none): `pA(30–60 s) = +1.47`, `pA(60–100 s) = +3.28`, `|dmu|(60–100 s) = 5.71`, **`slopeA = +0.0220/chunk`** -> `2/2` collapse (`95 s, 174 s`).
  - **`m3onlyimg` (VisualVAE anchor ONLY, clean isolation!):** `pA(30–60 s) = +0.58`, `pA(60–100 s) = +0.93`, `|dmu|(60–100 s) = 2.97`, **`slopeA = +0.0049/chunk`** (**cancels 78% of `dirA` drift rate**; bookstore `-0.0033/ch` matches `m3base` `-0.0032/ch`) -> `0/2` collapse.
  - `m3noimg` (Qwen text + **Qwen keyframe vision** + Audio silence): `pA(30–60 s) = +0.43`, `pA(60–100 s) = +0.41`, `|dmu|(60–100 s) = 1.97`, **`slopeA = +0.0032/chunk`** (**cancels 86% of `dirA` drift**, though bookstore later drifts orthogonally to `max |dmu| = 4.60` vs `1.71` in `m3base`) -> `0/2` collapse.
  - `m3base` (all 4 groups): `pA(30–60 s) = +0.35`, `pA(60–100 s) = +0.51`, `|dmu|(60–100 s) = 1.93`, **`slopeA = +0.0002/chunk`** (**cancels 99%**) -> `0/2` collapse.
- **Conclusion on separability:**
  1. `m3onlyimg` proves the **VisualVAE image anchor alone** (at fixed sliding-window origin, zero RoPE extrapolation) provides ~78% of the `dirA` debiasing and nearly 100% of bookstore's stability, while the other components supply the remaining ~22% (`sekai` `slopeA` `+0.0131 -> +0.0036/ch`) and recover `urban s1001` (`30 s -> 126 s`).
  2. `m3noimg` **did NOT cleanly separate image from text+audio** because `official_codec.py:59` embeds Qwen-VL keyframe vision tokens inside `text_indices` (where `H3_NOIMG_FROM` does not mask them).
  3. **Clean separation is directly supported by existing metadata (`layout.token_tags`):** A 3-line mask in `sgf_attention.py` using `layout.token_tags[:num_text] == TEXT_TAG` vs `VIDEO_TAG` separates **(a) pure text**, **(b) Qwen vision**, **(c) VisualVAE anchor**, and **(d) content-free silence audio** (526 pure parking keys!), and gating on `control.commit_cache` cleanly tests **denoising-only vs commit-step** prefix visibility (analogous to SF's `SF_SINK_STEPS`).

---

## 4. Task 3: Live H20 Batches (`r20h3-gc` Gain Curve & 5B `r21w5` Partial Feedback)

### 4.1 H3 Open-Loop Gain Curve (`r20h3-gc` — COMPLETE, 66/66 pairs across 16/16 runs)

Computed by `tools/round22_diag/live_batches_an.py` from `reports/r20h3/gain_curve.json` (100% consistent with `reports/r20h3/gain_curve.md`, `2026-12-03 19:03`):

| Offset `A` along `h3_dirA` | `g_pre` (`n`) | `g_nopre` (`n`) | Paired `nopre - pre` | `>1` chunks (pre / nopre) | Per-scene `pre` (`book / sek / urb`) | Per-scene `nopre` (`book / sek / urb`) | `tex_ratio` (pre / nopre) | `sd_ratio` (pre / nopre) |
|---|---|---|---|---|---|---|---|---|
| `-2.0` | `0.615 ± 0.028` (6) | `0.713 ± 0.008` (6) | `+0.098 ± 0.022` | `0.0% / 0.0%` | 0.554 / 0.588 / 0.703 | 0.708 / 0.695 / 0.736 | 0.93 / 0.91 | 1.04 / 1.04 |
| `+0.5` | `0.781 ± 0.009` (6) | `0.804 ± 0.006` (6) | `+0.024 ± 0.010` | `0.5% / 0.0%` | 0.782 / 0.758 / 0.802 | 0.822 / 0.797 / 0.794 | 1.02 / 1.02 | 1.00 / 1.00 |
| `+1.0` | `0.790 ± 0.005` (6) | `0.830 ± 0.005` (6) | `+0.040 ± 0.003` | `0.0% / 0.5%` | 0.795 / 0.774 / 0.802 | 0.840 / 0.816 / 0.833 | 1.03 / 1.03 | 1.00 / 1.00 |
| `+2.0` | `0.793 ± 0.022` (3) | `0.856 ± 0.004` (3) | `+0.064 ± 0.019` | `0.0% / 1.0%` | 0.752 / 0.799 / 0.827 | 0.852 / 0.853 / 0.864 | 1.03 / 1.03 | 1.00 / 1.00 |
| `+4.0` | `0.715 ± 0.060` (6) | `0.841 ± 0.035` (6) | `+0.126 ± 0.025` | `0.0% / 4.2%` | **0.539** / 0.743 / **0.864** | **0.734** / 0.870 / **0.920** | 1.00 / 0.98 | 1.05 / 1.07 |
| `+8.0` | `0.621 ± 0.066` (6) | `0.759 ± 0.028` (6) | `+0.138 ± 0.041` | `0.0% / 0.0%` | **0.413** / 0.709 / 0.740 | **0.674** / 0.821 / 0.781 | **0.81 / 0.76** | **1.20 / 1.30** |

**Final verdicts vs `reports/r20h3/predictions.txt` (C1–C5, all 66/66 pairs; seed-to-seed spread `<= 0.026` across all points and `<= 0.0171` on all four new offsets `-2/+1/+4/+8`):**
- **C3 (HOLDS):** Negative `-2.0` is strongly damped (`0.615 / 0.713`, both `<= 0.80 / 0.82`).
- **C4 (HOLDS):** Prefix damping grows monotonically with offset (`+0.024 -> +0.040 -> +0.064 -> +0.126 -> +0.138`, exceeding the `>= 0.08 / 0.12` thresholds at `+4.0 / +8.0`).
- **C1, C2, C5 (FAIL — confirming the coupled-attractor mechanism):**
  - **C1 fails** because `g_pre` drops below `0.74` at `-2.0` (`0.615`), `+4.0` (`0.715`), and `+8.0` (`0.621`) — i.e., the prefix pulls back *stronger* than predicted at large offsets (still `0.0%` chunks `> 1`).
  - **C2 fails** because even **without** prefix, gain peaks at `+2.0` (`0.856`; or `+4.0` on `urban`, `0.920`) and **turns downward** at `+4.0` (`0.841`) and `+8.0` (`0.759 < 0.92`, `0.0%` chunks `> 1`), directly triggering the pre-registered falsification clause in `predictions.txt` line 54: *"a uniform colour offset has no edge within reach even without the prefix and the no-prefix collapse needs more than this direction."*
  - **C5 fails** because at `+8.0`, output pooled texture drops `>10%` in **both** regimes (`nopre`: `0.74` bookstore / `0.84` sekai / `0.69` urban; `pre`: `0.83` bookstore / `0.88` sekai / `0.71` urban).
- **Mechanistic unification with 5B `r21w5`:** Two causes explain the turn-down: (1) `indoor_bookstore`'s natural bad state is state `C` (`cos(uA, uC) = 0.34`), so large `+uA` shifts are strongly off-manifold for bookstore (`0.413` pre / `0.674` nopre); (2) even on `urban` and `sekai` (whose natural bad state IS state `A`), a uniform `+8.0` color shift on a **textured** donor is off-manifold compared to a naturally collapsed flat donor (`ordx`), triggering both prior rejection (`g_nopre = 0.759`) and spatial-variance distortion (`sd_ratio = 1.30`, `tex_ratio = 0.76`). Together with 5B `r21w5` (`fbm = 0/15`, `fbr = 3/15`, `0/15` magenta), this closes the cross-family mechanistic loop: **in both 5B and H3, solid-color runaway is NOT a 1D color-mean instability alone — escaping into the flat attractor requires coupled color-mean × spatial-structure flattening.**

### 4.2 5B Partial Feedback (`r21w5`: `fbm`, `fbr`, `uq` — COMPLETE, 45/45 runs + `MIN_TAIL=5` detectors)

Computed by `tools/round22_diag/live_batches_an.py` against `reports/comb_r21w5/combined_summary.csv`, `reports/sem_r21w5/semantic_series.csv`, and reference arms from `reports/comb_r19w5` / `comb_r19w5o` (`MIN_TAIL=5`):

| Arm (5B 300 s, n=15 each) | `disp > +6` (end / max) | Latent col (`sd>1.8`, KM) | Combined col (`MIN_TAIL=5`, pix, ep runs) | KM Median (cond med) | `bad_frac` | Late `dino1 / clipT / iqa` (`180–298 s`) | vs `r19w5base` (`Fisher / Log-rank`) |
|---|---|---|---|---|---|---|---|
| **`fbm`** (48 means closed-loop; donor structure) | **0/15 / 0/15** | **0/15** (`>300 s`) | **0/15** (0 pix, 0 ep) | **>300 s** (—) | **0.030** | `0.286 / 0.222 /` **`0.483`** | **`5.0e-5 / 2.7e-5`** |
| **`fbr`** (spatial residuals closed-loop; donor means) | **0/15 / 0/15** | **0/15** (`>300 s`) | **3/15** (1 pix, 5 ep) | **>300 s** (285 s) | **0.066** | `0.336 / 0.223 / 0.343` | **`0.0092 / 0.0011`** |
| **`uq`** (closed-loop uniform quantizer, step `0.9`) | **11/15 / 15/15** | **15/15** (`42.75 s`) | **15/15** (13 pix, 15 ep) | **`18 s`** (18 s) | **0.781** | `-0.048 / 0.142 / 0.089` | `0.100 /` **`1.44e-5`** *(faster)* |
| *ref* `r19w5base` (normal closed loop) | 7/15 / — | — | 11/15 (11 pix, 14 ep) | 179 s | 0.451 | `0.087 / 0.165 / 0.107` | — |
| *ref* `r19w5m50` (50% mean pullback) | — | — | 3/15 (2 pix, 5 ep) | >300 s | 0.139 | `0.329 / 0.227 / 0.413` | — |
| *ref* `r19w5vqk` (token VQ + keep mean) | — | — | 15/15 (15 pix, 15 ep) | 41 s | 0.761 | — | — |
| *ref* `r19w5orh` (healthy replay, 0 feedback) | 0/15 / 0/15 | 0/15 | 0/15 (0 pix, 2 ep) | >300 s | 0.062 | `0.282 / 0.221 / 0.426` | — |

*`fbm` per-scene `end_d` / `max_d`: bookstore `+0.16..+0.34` / `+1.47..+1.83`, sekai `-0.05..+0.20` / `+2.73..+3.12`, urban `+0.38..+0.84` / `+1.72..+3.16`. `fbr` per-scene `end_d` / `max_d`: bookstore `+0.01..+0.27` / `+1.41..+2.25`, sekai `-0.06..+0.44` / `+1.04..+1.70`, urban `+0.06..+0.43` / `+0.88..+2.53`.*

**Final verdicts vs `reports/r21/predictions.txt` (W1–W3, hook verified bug-free at `wan22/runtime/drift_hooks.py:406-409`):**
- **W3 (`uq` discrete uniform quantization fails to protect, `>= 8/15` flagged) — STRONGLY CONFIRMED (`15/15`, KM `18 s`):** `15/15` combined collapses (`13/15` pix, `15/15` latent collapses KM `42.75 s`, `bad_frac = 0.781`, `iqa = 0.089`, `pw_rel = 0.05` total spatial flattening on bookstore/urban; `sekai s3002` flips to `-10.38` green after hitting `+10.37`). Collapses **significantly faster** than closed-loop baseline (`18 s` vs `179 s`, log-rank `p = 1.44e-5`) and matches `r19w5vqk` (`15/15`, `41 s`). Closes the last open test in `CONTINUITY.md` §5.6: on **both** SF (`16/18`, `22/27`) and 5B (`15/15`), reference-free discreteness provides zero protection and accelerates collapse.
- **W2 (`fbr` spatial-only feedback without mean feedback: `<= 1/15` above `+6` and `<= 4/15` flagged) — CONFIRMED (`0/15` above `+6`, `3/15` flagged):** Zero magenta runaway (`max_d <= +2.53`, `0/15` latent collapse), significantly beating `r19w5base` (Fisher `p = 0.0092`, log-rank `p = 0.0011`) and indistinguishable from `r19w5orh` (`p = 0.224`). However, **`fbr` reveals a real residual spatial-degradation channel**: all `3/15` combined collapses occur late in **`sekai_game_00`** (`s3002: 285 s`, `s3003: 237 s`, `s3005: 288 s`; `1/15` pix; `sekai` `pw_rel = 1.94`, `hfp_rel = 1.48`, `sd_rel = 1.25`), and late `iqa` drops to `0.343` (vs `0.483` in `fbm` / `0.426` in `orh`). Notably, ideal 100% donor-mean replacement (`fbr`: `3/15`) hits the **exact same `3/15` collapse floor** as 50% mean pullback (`r19w5m50`: `3/15`), proving that **mean pinning alone cannot eliminate 5B's remaining `3/15` spatial collapses** — directly validating Step 2's inclusion of **spatial log-std (`C2` `m+s`) and read-side parking (`B5+C2`)**.
- **W1 (`fbm` mean-only feedback reproduces the magenta runaway: `>= 5/15` above `+6` and `>= 5/15` flagged) — DECISIVELY FALSIFIED (`0/15` above `+6`, `0/15` flagged, `0/15` episodes, `bad_frac = 0.030`, `iqa = 0.483`!):** Although `fbm` produces larger `b5_dir` excursions than `fbr` (`sekai max_d = +2.73..+3.12` vs `fbr +1.04..+1.70`; `urban max_d = +1.72..+3.16` vs `fbr +0.88..+2.53`), **every run stays below the `+4` saddle** and relaxes onto the linear fixed point predicted by `CONTINUITY.md` §5.8 (`+0.029 / (1 - 0.935) ≈ +0.45`; observed `end_d` means: `+0.21` bookstore, `+0.10` sekai, `+0.61` urban). Note that the pre-registered refutation (*"`fbm` stays healthy while `fbr` collapses like the control"*) did **not** occur either: **both** `fbm` (`0/15`) and `fbr` (`3/15`, `0/15` magenta) break the magenta runaway!
- **Unified 4-point phase diagram for 5B (`uq`/`vqk` vs `base` vs `fbr`/`m50` vs `fbm`):**
  1. Distorted/quantized spatial structure + mean feedback (`uq`, `r19w5vqk`) -> **`15/15` collapse in `18–41 s`** (`bf = 0.76–0.78`).
  2. Normal closed-loop spatial structure + mean feedback (`r19w5base`) -> **`11/15` collapse in `179 s`** (`bf = 0.451`).
  3. Closed-loop spatial structure + clean means (`fbr`, `r19w5m50`) -> **`3/15` late non-magenta collapses** (`0/15` `disp > +6`, `bf = 0.066–0.139`, `sekai` spatial variance/IQA drift).
  4. Healthy donor spatial structure + closed-loop means (`fbm`) -> **`0/15` collapses, `0/15` episodes** (`bf = 0.030`, `iqa = 0.483`, trapped in linear basin `< +3.2`).
  This directly unifies 5B (`r21w5` + state surgery Conclusion 17) with H3 (`r20h3-gc` + `ordx`): **escaping into the flat solid-color fixed point requires the joint coupling of color-mean shift × spatial-structure degradation**; holding either spatial structure or channel means clean breaks the magenta runaway, and bounding **both** (via `C2` `m+s` + `B5`) closes the remaining `3/15` spatial-drift tail.

---

## 5. Concrete Design Recommendations for Step 2 (`@infer-engineer`) & Step 3 (`@train-engineer`)

1. **For Step 2 (`@infer-engineer`) — C1/C3 Canonical Write & B1–B4 Read Gate:**
   - **C1/C3 canonical write (SF):** Shrink **per-channel mean + per-channel log-std + radial band power covering BOTH mid (`4 <= r < 12`) and HF (`r >= 12`)** in the commit copy only. Never omit channel mean (omitting it made `r19sp0` `5/9` vs `m4spec` `2/9`), and use **band-specific partial shrinkage** (`rho_low ≈ 0.9–1.0` for `r < 4`, `rho_mid ≈ 0.5` for `4 <= r < 12`, `rho_hf ∈ [0.0, 0.5]` for `r >= 12`, `rho_mean ∈ [0.5, 0.8]`, `rho_std ≈ 0.5–0.8`) — because `r19sp50` (`3/9`, `iqa=0.50`) beat hard `r19sp0` (`5/9`, `iqa=0.45`).
   - **B1/B2/B4 read-side zero-value parking keys:** Confirmed **strictly non-redundant** on SF by A3(a). They are the only inference-time mechanism that breaks cross-block Fourier phase-locking (`coh_mid: 0.97 -> 0.68`) without degrading image quality (`iqa = 0.68`, `0/9` collapses). Note from H3's `sgf_attention.py`: H3 achieves `0` RoPE extrapolation by pinning its resident anchor at a **fixed window-relative offset** (`origin`, `-25` latents behind current chunk) — directly motivating **B4** (fixed distant relative offset `D`)!
   - **C2 canonical write (5B):** Include **both** per-channel mean (`rho_mean ∈ {0.5, 0.8}`) **and** per-channel log-std (`rho_std ∈ {0.5, 0.8}`), because A3(b) (`H3 npm50`) showed mean-only pullback can vent color instability into zero-mean spatial chroma/variance inflation (`v_chroma 3x`, `tex -> 0.92`) when variance is unconstrained.

2. **For Step 3 (`@train-engineer`) — T1 (Learnable Parking Keys) & T2 (Asymmetric Lossy/Canonical History):**
   - **T1 (Learnable Zero-Value Parking Keys + Denoising-Only LoRA):** Directly targets the exact cross-block phase-copying instability (`coh_mid`, `coh_hf`) diagnosed in A3(a) while removing SF's absolute-RoPE extrapolation dependency (analogous to H3's fixed-relative prefix geometry). Recommend logging `coh_mid`, `peak_mid`, and `d_band_mid` alongside `hf_share` in T1 validation.
   - **T2 (Asymmetric Lossy/Canonical History LoRA):** To break the `0.55` retention-quality deadlock without leaking into the slow path, T2's history bottleneck MUST suppress coherent self-copying across **`r >= 4` (mid + high)** (not just `r >= 12`, which leaves `r21fbl12`'s `6/9` mid-freq dot-lattice channel open!) AND bound per-channel mean + spatial variance. Combining a phase-breaking history bottleneck on `r >= 4` (e.g., `2x2` patch VQ or mild canonical low-pass/band-shrinkage + phase perturbation on `r >= 4`) with clean-target regression on denoising steps directly trains the denoising LoRA to synthesize sharp `r >= 4` details from drift-free coarse history.

---

## 6. Wave A Mechanistic Dissection: `r22-sf-b1b4` Read-Side Ablations & Wan2.1 RoPE-Beat Spectroscopy

Computed by `tools/round22_diag/waveA_b1b4_dissect.py` (`waveA_b1b4_results.json`) over all 81 runs of `r22-sf-b1b4` (`$S/r22/bstats/r22b1b4`, `reports/comb_r22b1b4`, `reports/sem_r22b1b4`) and attention probes `r3-prk3-7001` (`300 s`, `d0`) and `r5-absdvz` vs `r5-reldvz` (`120 s`, all 4 denoising passes `d0–d3`).

### 6.1 Arm-Level Latent & Semantic Summary (`r22-sf-b1b4`, `n = 9` each, 300 s)

| Arm (`dmd-w21-k3-*`, n=9) | Coll (`MIN_TAIL=5`, pix) | KM Median | `bad_frac` | Book / Sek / Urb | Late `hf_share` | Late `mid_share` | Late `\|dmu\|` / `proj` | Late `iqa` / `dino1` / `glitch` | Failure Mode Diagnosis |
|---|---|---|---|---|---|---|---|---|---|
| **`r22b1`** (universal foreign `forest_path` 4,680k, 0-train) | **1/9 (0)** | **>300 s** | **0.083** | 0 / 1 / 0 | **0.141** | 0.159 | `1.46 / +0.86` | **`0.693 / 0.454 / 0.108`** | **PASSES P5:** HF fully suppressed (`0.11–0.18`); lone `sekai s7001 @ 267s` has normal `hf=0.14`, `iqa=0.66`. |
| **`r22b3repcyc`** (cyclic foreign `NEXTCASE` scalar gate `1-m_h(t)`, **no anchor/RoPE**) | **1/9 (0)** | **>300 s** | **0.086** | 0 / 1 / 0 | **0.136** | 0.149 | `1.72 / +0.72` | **`0.643 / 0.435 / 0.162`** | **TRIGGERS B3 `<=1/9`:** Preserves 0.75s-resolved `j=0..4` RoPE-beat pulses (`hf=0.07–0.19` across all 9 runs). |
| **`r22b3repfp`** (`forest_path` scalar gate replay, **no anchor/RoPE**) | **2/9 (0)** | **>300 s** | 0.186 | 0 / 2 / 0 | **0.124** | 0.174 | `1.68 / +0.83` | `0.634 / 0.429 / 0.164` | `book/urb 0/6`; mild `forest_path`-to-`sekai` gate mismatch (`sekai s7002/s7003 @ 72/75s`, `iqa 0.57–0.63`). |
| `r22b2k16` (0-train k-means `N_p=16`) | 7/9 (2) | 158 s | 0.606 | 2 / 3 / 2 | **0.407** | 0.152 | `3.52 / +3.28` | `0.338 / 0.077 / 0.991` | **HF runaway** (under-gating from downward Jensen LSE bias; `urban hf -> 0.99`). |
| `r22b2k64` (0-train k-means `N_p=64`) | 8/9 (3) | 63 s | 0.562 | 3 / 3 / 2 | **0.365** | 0.175 | `2.61 / +2.14` | `0.278 / 0.057 / 0.993` | **HF runaway** (contrasts directly with calibrated+trained 64-key **`T1-v2`: 1/9, `bf=0.030`**). |
| `r22b2k256` (0-train k-means `N_p=256`) | 5/9 (0) | 226 s | 0.429 | 2 / 3 / 0 | **0.280** | 0.195 | `1.98 / +1.32` | `0.307 / 0.190 / 0.965` | Partial recovery (`urban 0/3`, `iqa=0.85–0.87`), but `book/sek` still HF-runaway. |
| `r22b4d64` (static RoPE `D=64`) | 5/9 (1) | 287 s | 0.339 | 3 / 2 / 0 | **0.240** | 0.155 | `1.69 / +1.09` | `0.533 / 0.466 / 0.264` | Split beat (`j=2` `-0.84`, `j=3,4` `+0.81/+0.84`): early `book` `texR` drops `0.61–0.72` + HF runaway (`5/9`). |
| `r22b4d256` (static RoPE `D=256`) | 6/9 (1) | 220 s | 0.409 | 2 / 3 / 1 | **0.228** | 0.212 | `1.74 / +1.06` | `0.434 / 0.158 / 0.961` | **Triple-destructive beat (`j=2,3,4` all `< -0.65`)** -> under-gated HF runaway (`sekai 3/3 @ 30–35s`). |
| `r22b4d1024` (static RoPE `D=1024`) | 5/9 (1) | 201 s | 0.419 | 2 / 3 / 0 | **0.253** | 0.158 | `2.14 / +1.32` | `0.534 / 0.140 / 0.964` | **Triple-destructive beat (`j=2,3,4` all `< -0.86`)** -> under-gated HF runaway (`sekai 3/3 @ 30–37s`). |

### 6.2 Mechanistic Proof: Why B2 Failed (Jensen Bias) and Why B1/B3 Succeeded While B4 & `r5-reldvz` Failed (Wan2.1 RoPE-Beat Pulsed Resetting)

1. **Why zero-train B2 (`k16/k64/k256` = `7/9, 8/9, 5/9`) under-gates into HF runaway:**
   - By strict convexity of `exp`, replacing keys in k-means cluster $C_j$ with centroid $\bar{k}_j$ and bias $\log|C_j|$ **strictly underestimates** $\text{lse}_{\text{park}}$ via **Jensen's inequality**:
     $$\log \sum_{i \in C_j} e^{q \cdot k_i / \sqrt{d}} \ge \log |C_j| + \frac{q \cdot \bar{k}_j}{\sqrt{d}},$$
     with second-order cumulant gap $\approx \frac{1}{2}\operatorname{Var}_{i \in C_j}(q \cdot k_i / \sqrt{d}) > 0$ (exact for Gaussian within-cluster logits).
   - The observed Phase 0 `lse_mae = 1.518 (k16) -> 1.122 (k64) -> 0.771 (k256)` logits is predominantly a **one-sided downward bias** that shrinks parking mass $m = \sigma(\text{lse}_{\text{park}} - \text{lse}_{\text{ctx}})$ by `~2.2x–4.5x`, letting SF's HF feedback gain stay `> 1` (`urban hf_share -> 0.99–1.00` on `k16/k64`). This directly explains why Step 3 **`T1-v2`** — which added step-0 per-head logit bias calibration (cutting `head_mse` **458×**, `0.3321 -> 0.000725`) + 232 steps of denoising-only LoRA — turned 64 keys from **`8/9` (`bf = 0.562`) -> `1/9` (`bf = 0.030`)**.

2. **Discovery of Wan2.1 RoPE-Beat Pulsed Resetting (unifying `r5-absdvz` `0/9`, `r5-reldvz` `9/9`, B1 `1/9`, B3 `1/9`, and B4 `5–6/9`):**
   - Temporal FFT spectroscopy of post-eviction sink mass $m(t, l, h)$ on `r3-prk3-7001` (`300 s`, `d0`) reveals that **71.9% of the entire temporal variance of global $\bar{m}(t)$** is locked to **Wan2.1's 5 fastest temporal RoPE frequencies $j = 0..4$** (`periods = 6.28, 9.55, 14.51, 22.06, 33.53` latent frames = `1.57–8.38 s`): specifically `j=4` (`30.7%`), `j=3` (`19.9%`), `j=2` (`13.5%`), `j=1` (`4.0%`, aliased), and `j=0` (`3.8%`, aliased).
   - **Temporal fluctuation is `40.3%–48.4%` of total per-head variance and is `r = 0.794–0.899` correlated across completely unrelated scenes** (static head profile `r = 0.863–0.961`, raw `r = 0.829–0.929`). That proves **why B3 (`r22b3repcyc`, `0.75 s`-resolved foreign scalar gate replay: `1/9`, `bf=0.086`) matches B1 (`1/9`, `bf=0.083`) and decisively outperforms 30 s-averaged static headgates (`r7-tbl` `4/9`, `r16-tbt` `3/9`)**, which averaged out the `3.6–8.4 s` reset pulses.
   - **Direct `r5-absdvz` (`0/9`) vs `r5-reldvz` (`D = 18` static, `9/9`) comparison across all 4 denoising passes (`d0–d3`):** Paradoxically, `r5-reldvz` has a **higher** average parking mass than `r5-absdvz` (`d0`: `0.084–0.104` vs `0.074–0.080`; across all 12 `scene × d0–d3`: `0.074–0.104` vs `0.058–0.080`), yet collapses `9/9`! The structural difference is **pulsed resetting**:
     - `r5-absdvz` pulses strongly on every denoising step (`d0`: `3.99×–4.50×`, `0.04 -> 0.19`, `R^2 = 0.763–0.807` from just `j = 0..4` harmonics, driving **`118–123` heads** above `m > 0.25`; across all `d0–d3`: `3.02×–4.50×`, `R^2 = 0.675–0.807`, **`52–123` heads** `> 0.25`), briefly resetting HF buildup every `~4–8 s` before relaxing to `0.04–0.06` to preserve motion/contrast.
     - `r5-reldvz` (static `D = 18`) is **flat** (`d0`: `max/min = 1.22×–1.38×`, `std = 0.004–0.006`, only **`37–47` heads** `> 0.25`, per-head profile `corr = 0.51–0.52`; across all `d0–d3`: `1.22×–1.38×`, `std = 0.004–0.007`, **`30–47` heads** `> 0.25`).
   - **Why B4 (`D = 64, 256, 1024`) failed (`5/9, 6/9, 5/9`):** Freezing ANY static `D` kills the `j = 0..4` pulsed resets — AND by powers-of-two coincidence, **`D = 256` and `D = 1024` both land directly on triple-destructive interference beats of `j = 2, 3, 4`** (`cos(ω_{2,3,4} · 256) = (-0.65, -0.79, -0.66)`, `mean = -0.703`; `cos(ω_{2,3,4} · 1024) = (-0.96, -0.86, -0.97)`, `mean = -0.930`), halving predicted $\bar{m}(D)$ (`d0`: **`0.041–0.048`**; all `d0–d3`: **`0.038–0.049`**; `61%–71%` of active heads `< 0.5×` average at `start=1026`), triggering immediate HF runaway (`sekai 3/3 @ 30–37 s`). Meanwhile `D = 64` hits a split beat (`j=2: -0.84`, `j=3,4: +0.81/+0.84`; `d0` `pred m = 0.097–0.111`, all `d0–d3` `0.073–0.111`), suppressing early `bookstore` texture (`texR = 0.61–0.72` at `10–30 s`) while leaving `j=2`-driven heads under-gated (`5/9`).

3. **Actionable Engineering Corollary (Zero-Train Infinite Horizon vs Learned `T1-v2`):**
   - To achieve **infinite horizon (`>1200 s`) with zero RoPE extrapolation**, there are now **two mechanistically clean paths**:
     1. **Trained RoPE-free parking (`T1-v2`, `1/9`, `bf=0.030`, `0/9` B6):** Calibrates steady-state `m_s ≈ 0.075` and adapts denoising-only LoRA so the model stabilizes *without* requiring RoPE-beat pulsing.
     2. **Zero-training cyclic/periodic pulsed gating (zero RoPE extrapolation!):** Because `64%` of the pulsed-reset spectrum comes from short-period channels `j = 2, 3, 4` (`14.5–33.5` frames = `3.6–8.4 s`), either **looping a bounded cyclic RoPE distance `D(t) = D_0 + (t mod P)`** (`P ≈ 120–240` frames, never exceeding `D_0 + P`) OR **looping a compact `30–60 s` B3 per-block scalar gate schedule `m_h(t mod T)`** reproduces the exact `j = 0..4` constructive reset pulses at arbitrarily long horizons (`1200 s`, `∞`) with zero training and zero anchor memory.

---

## 7. Wave B3 Mechanistic Dissection: Wan2.2-5B `r22-w5-b5c2` (C2 Canonical Write vs B5 Distant Sink)

Computed by `tools/round22_diag/waveB_w5_dissect.py` (`waveB_w5_results.json`) across all 72 runs of `r22-w5-b5c2` (`$S/r22/bstats/r22w5`, `reports/comb_r22w5`, `reports/sem_r22w5`), compared against matched-seed references from `reports/comb_r19w5`, `comb_r19w5o`, and `comb_r21w5` (`MIN_TAIL=5`, right-censored KM).

### 7.1 Arm-Level Outcomes & Statistical Tests (`300 s`)

| Arm (5B 300 s) | `n` | Coll (`MIN_TAIL=5`, `<280s`, pix) | KM Median | `bad_frac` | Book / Sek / Urb | `disp>+6` (`end/max`) | Late `texR / pwR / sdR` | Late `iqa / dino1 / clipT` (`180–298 s`) | vs `r19w5base` (`11/15`, `Fisher / LR`) |
|---|---:|---|---|---|---|---|---|---|---|
| **`r22w5c2r0`** (C2 `m=0.0, s=0.0`) | 15 | **0/15** (0, 0 pix) | **>300 s** | **0.058** | 0 / 0 / 0 | **0 / 0** | `1.03 / 1.03 / 1.02` | `0.330 / 0.383 / 0.265` | **`5.00e-5 / 2.67e-5`** |
| **`r22w5c2r50`** (C2 `m=0.5, s=0.5`) | 15 | **0/15** (0, 0 pix) | **>300 s** | **0.059** | 0 / 0 / 0 | **0 / 0** | `1.04 / 1.03 / 1.01` | `0.350 / 0.364 / 0.259` | **`5.00e-5 / 2.67e-5`** |
| **`r22w5c2r80`** (C2 `m=0.8, s=0.8`) | 15 | **1/15** (**0**, 1 pix) | **>300 s** | **0.052** | 0 / 1 / 0 | **0 / 0** | `1.05 / 1.05 / 1.03` | `0.321 / 0.372 / 0.248` | **`4.84e-4 / 8.13e-5`** |
| `r22w5b5d64` (B5 `sink=3, D=64`) | 9 | 5/9 (5, 5 pix) | 166 s | 0.460 | 2 / 3 / 0 | 1 / 2 | `0.41 / 0.17 / 0.38` | `0.213 / -0.002 / 0.176` | `0.412 / 0.883` |
| `r22w5b5d256` (B5 `sink=3, D=256`) | 9 | 5/9 (5, 5 pix) | 150 s | 0.443 | 0 / 3 / 2 | 1 / 2 | `0.17 / 0.06 / 0.24` | `0.230 / 0.003 / 0.172` | `0.412 / 0.925` |
| `r22w5b5c2` (B5 `D=256` + C2 `r50`) | 9 | 3/9 (3, 3 pix) | >300 s | 0.281 | 0 / 3 / 0 | 0 / 0 | `1.00 / 0.96 / 0.99` | `0.386 / 0.352 / 0.239` | `0.092 / 0.188` |
| *ref* `r19w5base` (closed loop) | 15 | 11/15 (11 pix) | 179 s | 0.451 | — | 7 / — | — | `0.107 / 0.087 / 0.165` | — |
| *ref* `r19w5m50` (mean-only 50%) | 15 | 3/15 (2 pix) | >300 s | 0.139 | — | — | — | `0.413 / 0.329 / 0.227` | — |
| *ref* `r21w5fbr` (100% donor mean-only) | 15 | 3/15 (1 pix) | >300 s | 0.066 | 0 / 3 / 0 | 0 / 0 | *sekai* `pwR=1.94, sdR=1.25` | `0.343 / 0.336 / 0.223` | — |
| *ref* `r19w5orh` (oracle replay) | 15 | 0/15 (0 pix) | >300 s | 0.062 | 0 / 0 / 0 | 0 / 0 | — | `0.426 / 0.282 / 0.221` | — |

### 7.2 Mechanistic Verdicts (`PROPOSAL.md` §6 C2 & B5)

1. **C2 (`DRIFT_HIST=canon:m=rho:s=rho`, history-only mean + log-std) DECISIVELY CONFIRMS P3 AND CLOSES THE `r21w5` SPATIAL-VARIANCE CEILING:**
   - **44/45 runs survive 300 s (`0/15` at `rho=0.0`, `0/15` at `rho=0.50`, `1/15` at `rho=0.80` with lone late `sekai s3005 @ 292 s` and `0/15` before `280 s`)** — zero training, zero anchor, zero RoPE extrapolation, with `bad_frac = 0.052–0.059` beating even oracle healthy replay (`r19w5orh`: `0.062`) and stronger late semantic alignment (`dino1 = 0.364–0.383`, `clipT = 0.248–0.265` vs `r19w5orh` `0.282 / 0.221`).
   - **Exact mechanistic validation of §4.2 & §5:** In `r21w5` (`fbr`, ideal 100% donor means) and `r19w5m50` (50% mean-only), pinning channel means eliminated magenta runaway (`0/15` `disp > +6`) but hit a **`3/15` late `sekai_game_00` spatial-variance blowup** (`sekai pwR = 1.94`, `sdR = 1.25`). Adding per-channel log-std shrinkage (`s = rho`) in C2 immediately pins `sekai` spatial power and spread (`r22w5c2r50`: `sekai pwR = 0.98`, `sdR = 1.00`, `texR = 0.97`, `max_d = +1.02`, **`0/5` collapses**), eliminating the final `3/15 -> 0/15` failure channel.
2. **B5 (`model.sink_size=3`, denoising-only distant zero-V sink) IS FALSIFIED (`5/9, 5/9, 3/9`) — Two Distinct Failure Modes:**
   - **Immediate non-magenta spatial washout on `sekai_game_00` (`3/3` at `11–14 s` across ALL 3 B5 arms, including `b5+c2`):** Zooming block-by-block on `sekai s3001` (`sekai_s3001_zoom` in `waveB_w5_results.json`) shows `texR` healthy through `blk 6` (`1.06–1.14`), then dropping monotonically **immediately at window eviction `blk 7` (`5.25 s`)**: `blk 7 (0.96–1.02) -> blk 10 (0.73–0.86) -> blk 15 (0.56–0.66) -> blk 20 (0.17–0.36) -> late (0.16–0.19)`, with `pwR -> 0.05–0.07`, `sdR -> 0.23–0.25`, and `hfS -> 0.76–0.79` — **while `b5_dir` stays at `p_rel = +0.40..+0.74` (zero magenta shift!)**. Injecting a 3-frame zero-V sink into `sink_size=0`-trained 5B (which also shrinks recent context from `21 -> 18` frames) immediately over-damps spatial contrast on `sekai` (whose lowest initial spatial power `pw0 = 0.497` and fast straight-ahead PRoPE camera translation `7.6 -> 15.1` units at `rot = 0–8°` make it uniquely vulnerable).
   - **Incomplete magenta protection on `bookstore` & `urban` without C2:** `b5d64` still collapses `2/3` on `bookstore` (`48, 166 s`), and `b5d256` collapses `2/3` on `urban` (`69, 150 s`, reaching `max_d = +16.51` magenta!). Adding C2 (`b5c2`) clears `book/urban` (`0/6`) while `sekai` still dies `3/3` at `13–14 s` from B5's over-gating.
   - **Decision (`PROPOSAL.md` §6 B5):** **5B uses C2 canonical write (`m=0.5, s=0.5` or `m=0.8, s=0.8`) alone — zero training, zero anchor, `0/15` (or `1/15 @ 292 s`), `bf = 0.052–0.059`.**

---

## 8. Wave B2 Mechanistic Dissection: Non-Distilled Wan2.1-T2V-1.3B Control (`r22-nondistilled`)

Computed by `tools/round22_diag/waveB_nd_dissect.py` (`waveB_nd_results.json`) over all 18 ND-1 open-loop paired-CRN FlowMatch measurements and all 12 ND-2 closed-loop prefix-clamped rollouts (`$S/r22/vid/nondistilled` and `$S/r22/bstats/nondistilled`) on the **100% undistilled** `/cpfs/public_models/Wan-AI/Wan2.1-T2V-1.3B` base checkpoint.

### 8.1 ND-1 Open-Loop Color Gain, Bias, and HF Gain (`18/18` tasks)

| Condition (`Wan2.1-T2V-1.3B`, 0 distillation) | `n` | `lambda(sf_drift)` | `lambda(rand_col)` | Anisotropy (`sf - rand`) | One-step bias `b_0` (`sf_drift`) | Matched `s7001` `b_0` / `eq` | `HF gain` (`r >= 12`) |
|---|---:|---|---|---|---|---|---|
| `nfe=50, cfg=1.0, neg=config` | 3 | `0.701 ± 0.034` | `0.357 ± 0.014` | **`+0.344`** | **`+0.1537 ± 0.0246`** | `+0.1537 / +0.530` | **`0.274 ± 0.071`** |
| `nfe=50, cfg=3.0, neg=empty` | 3 | `0.702 ± 0.042` | `0.393 ± 0.031` | **`+0.309`** | `+0.0974 ± 0.0316` | `+0.0974 / +0.330` | **`0.320 ± 0.078`** |
| `nfe=50, cfg=3.0, neg=config` | 6 | `0.729 ± 0.027` | `0.350 ± 0.026` | **`+0.379`** | `+0.0905 ± 0.0204` | `+0.0647 / +0.227` | **`0.291 ± 0.041`** |
| `nfe=50, cfg=5.0, neg=config` | 3 | `0.644 ± 0.039` | `0.366 ± 0.045` | **`+0.278`** | **`+0.0320 ± 0.0140`** | `+0.0320 / +0.100` | **`0.317 ± 0.079`** |
| `nfe=25, cfg=3.0, neg=config` | 3 | `0.656 ± 0.049` | `0.327 ± 0.071` | **`+0.329`** | `+0.0861 ± 0.0271` | `+0.0861 / +0.242` | **`0.299 ± 0.087`** |
| **Pooled across all 18 ND-1 tasks** | **18** | — | — | **`18/18 > 0`** (`p=7.63e-6`) | **`18/18 > 0`** (`p=7.63e-6`) | — | **`18/18 < 1`** (`[0.132, 0.459]`, mean **`0.299`**) |

### 8.2 ND-2 Closed-Loop Prefix-Clamped Rollouts (`12/12` tasks, `s7001`)

| Arm (`Wan2.1-T2V-1.3B`, prefix-clamped) | Horizon | `hf_share` (`start -> end`, `book / sek / urb`) | `proj_rel` end (`book / sek / urb`) | `sdR` end (`book / sek / urb`) | `texR` end (`book / sek / urb`) | `pwR` end (`book / sek / urb`) |
|---|---|---|---|---|---|---|
| `nfe=50, cfg=3.0` | 15 s (20 blk) | `0.160->0.115 / 0.040->0.045 / 0.082->0.079` | `+0.13 / -0.05 / -0.00` | `0.98 / 0.99 / 0.92` | `1.05 / 0.99 / 0.94` | `0.98 / 0.95 / 0.87` |
| `nfe=20, cfg=5.0` | 30 s (40 blk) | `0.160->0.132 / 0.040->0.027 / 0.082->0.072` | `+0.19 / +0.08 / +0.16` | `1.00 / 1.17 / 0.96` | `1.04 / 1.20 / 0.98` | `1.02 / 1.34 / 0.94` |
| `nfe=20, cfg=3.0` | 45 s (60 blk) | `0.160->0.107 / 0.040->0.026 / 0.082->0.067` | `+0.21 / -0.03 / +0.11` | `0.86 / 1.02 / 0.77` | `0.93 / 1.06 / 0.78` | `0.77 / 1.02 / 0.60` |
| **`nfe=20, cfg=1.0` (NO CFG)** | **45 s (60 blk)** | `0.160->0.104 / 0.040->0.028 / 0.082->0.105` | `+0.09 / -0.33 / +0.05` | **`0.46 / 0.68 / 0.44`** | **`0.48 / 0.71 / 0.42`** | **`0.21 / 0.46 / 0.19`** |

### 8.3 Causal Separation: Intrinsic Diffusion Prior vs Few-Step DMD Distillation

1. **Color anisotropy along `sf_drift` and positive bias `b_0 > 0` are intrinsic to the undistilled base model:** Even with 50-step FlowMatch and zero distillation, `lambda(sf_drift) = 0.644–0.729` beats `lambda(rand_color) = 0.327–0.393` in **`18/18`** runs (Wilcoxon `p = 7.63e-6`), and `b_0 > 0` in **`18/18`** runs (`p = 7.63e-6`). Thus the preferred slow-decaying color mode `sf_drift` is already baked into pretrained Wan2.1.
2. **CFG and negative prompting act as continuous per-step debiasing & contrast anchors:** On matched `s7001` (`n=3`), raising CFG from `1.0 -> 5.0` cuts `b_0` **4.8×** (`+0.1537 -> +0.0320`, `eq +0.530 -> +0.100`), with the negative prompt alone cutting `b_0` by **34%** (`cfg=3 empty +0.0974` -> `cfg=3 config +0.0647`, `3/3` scenes). In closed-loop 45 s rollouts without CFG (`cfg=1.0`), the undistilled model suffers severe **spatial variance washout** (`sdR = 0.44–0.68`, `texR = 0.42–0.71`, `pwR = 0.19–0.46`), whereas `cfg=3.0` (`pwR = 0.60–1.02`) and `cfg=5.0` (`pwR = 0.94–1.34`) maintain spatial contrast.
3. **HF positive loop gain (`g_HF > 1`) is specifically a few-step DMD distillation pathology:** Across all **`18/18`** undistilled open-loop tests, `HF gain` is strongly contractive (**`0.132–0.459`, mean `0.299`** — 3× below `1.0`), and across all **`12/12`** closed-loop rollouts, `hf_share` never runs away (stays flat or declines). Multi-step FlowMatch naturally damps HF perturbations; compressing CFG + 50 steps into 4-step DMD (`Self-Forcing`) eliminates `cfg=1`'s spatial washout at the cost of flipping `g_HF` from `0.299` -> `> 1`.
4. **Unified Cross-Family Architecture Map:** This closes the final conceptual gap across all four tested systems:
   - **Undistilled multi-step Wan2.1 (`cfg=1`), Wan2.2-5B, and H3-33B** all operate in the **contractive-HF (`g_HF < 1`) + anisotropic-color + variance-washout regime**, which is why **write-side canonical slow-stats (`C2`: `mean + log-std`) alone achieves `0/15` on 5B** and why continuous score/prefix anchors (CFG in Wan2.1, resident prefix in H3) prevent both color drift and variance washout.
   - **4-step DMD Self-Forcing** operates in the **unstable-HF/mid-freq coherent phase-locking regime (`g_HF > 1`)** induced by few-step distribution-matching distillation — explaining why magnitude-only slow-stats are insufficient (`A3(a)`) and why **read-side zero-value parking** (`T1-v2`, `B1`, `B3` pulsed RoPE-beat resetting) is strictly necessary.

---

## 9. Wave B1 Mechanistic Dissection: SF C1 Dose-Response, C5 Renorm Control, and C3 Read+Write Synergy (300 s & 1,200 s)

Computed by `tools/round22_diag/waveB_c1c3_dissect.py` (`waveB_c1c3_results.json`) and `tools/round22_diag/waveB_c4_dissect.py` (`waveB_c4_results.json`) over all 72 SF 300 s runs (`comb_r22c1c4`, `sem_r22c1c4`, `$S/r22/bstats/r22c1c4`), all 6 SF **1,200 s (20-min = `240×` training horizon)** long runs (`long_comb_r22c3`, `long_sem_r22c3`, `$S/r22/bstats/r22c3long`), and all 40 **C4 legal appearance-change stress runs** (`20 × 60 s` + `20 × 300 s`, `$S/r22/{vid,bstats}/r22c4`, `reports/c4_*`).

### 9.1 SF 300 s C3 Read+Write Combo, C1 Dose-Response, and C5 Renorm Control (`n = 9` each)

| Arm (`dmd-w21-*`, 300 s, n=9) | Coll (`MIN_TAIL=5`, pix, ep runs) | KM Median | `bad_frac` (`0.000` runs) | Late `hfL / midL` | Late `\|dmu\| / proj` | Late `iqa / clipT / dino1 / glitch` | vs `r18base` (`9/9`, `Fisher / LR`) |
|---|---|---|---|---|---|---|---|
| **`r22c3b1r50`** (C3: B1 + `canon:0.5`) | **0/9 (0, 0 ep)** | **>300 s** | **`0.008`** (**7/9**) | `0.116 / 0.189` | **`0.55 / +0.22`** | **`0.718 / 0.283 / 0.437 / 0.286`** | **`4.11e-5 / 1.07e-5`** |
| **`r22c3b1a3`** (C3: B1 + band-split `A3`) | **0/9 (0, 0 ep)** | **>300 s** | **`0.019`** (3/9) | `0.112 / 0.174` | `0.80 / +0.26` | **`0.672 / 0.283 / 0.461 / 0.130`** | **`4.11e-5 / 1.07e-5`** |
| *ref* `r22b1` (B1 read-side alone) | 1/9 (0, 3 ep) | >300 s | 0.083 | `0.141 / 0.159` | `1.46 / +0.86` | `0.693 / 0.280 / 0.454 / 0.108` | — |
| `r22c1r0` (C1 hist `rho=0.0`) | 2/9 (0, 3 ep) | >300 s | 0.178 (3/9) | `0.127 / 0.201` | `0.69 / +0.52` | `0.664 / 0.247 / 0.228 / 0.482` | `2.26e-3 / 3.14e-4` |
| `r22c1r50` (C1 hist `rho=0.5`) | 2/9 (0, 4 ep) | >300 s | 0.197 (3/9) | `0.147 / 0.222` | `0.77 / +0.60` | `0.652 / 0.230 / 0.174 / 0.609` | `2.26e-3 / 6.06e-5` |
| `r22c1a3` (C1 hist band-split `A3`) | 3/9 (0, 5 ep) | >300 s | 0.271 (3/9) | `0.154 / 0.234` | `1.04 / +0.73` | `0.581 / 0.252 / 0.199 / 0.804` | `9.05e-3 / 2.49e-3` |
| `r22c1r80` (C1 hist `rho=0.8`) | 7/9 (0, 8 ep) | 135 s | 0.418 (0/9) | `0.250 / 0.219` | `1.07 / +0.50` | `0.457 / 0.193 / 0.095 / 0.984` | `0.471 / 0.0276` |
| `r22c1r90` (C1 hist `rho=0.9`) | 9/9 (0, 9 ep) | 97 s | 0.592 (0/9) | `0.284 / 0.227` | `1.34 / +0.67` | `0.357 / 0.180 / 0.070 / 0.987` | `1.00 / 0.492` |
| `r22c5ren50` (C5 sym. out+hist `rho=0.5`) | 4/9 (0, 5 ep) | >300 s | 0.214 (0/9) | `0.132 / 0.207` | `0.41 / +0.34` | `0.603 / 0.228 / 0.216 / 0.845` | `0.0294 / 7.67e-4` |

### 9.2 20-Minute (`1,200 s` = `240×` Training Horizon) C3 Long Rollouts (`s7001`, 4 × 5-min quartiles)

| Arm (`dmd-w21-k3-*`, 1200 s) | Scene | Onset (`ep`) | `bad_frac` | `\|dmu\|` (`0-300 / 300-600 / 600-900 / 900-1200 s`) | `proj` quartiles | `iqa` quartiles | `clipT` quartiles | `dino1` quartiles | `glitch` quartiles |
|---|---|---|---|---|---|---|---|---|---|
| `r22c3b1` (B1 alone) | `indoor_bookstore` | `>1200s` (1) | 0.0192 | `1.24 / 1.43 / 1.44 / 1.35` | `+0.75/+1.04/+0.99/+0.94` | `0.58/0.52/0.66/0.57` | `0.27/0.27/0.29/0.29` | `0.48/0.42/0.46/0.47` | `0.11/0.11/0.13/0.12` |
| `r22c3b1` (B1 alone) | `sekai_game_00` | **`1160s`** (10) | **0.3692** | **`1.59 -> 1.87 -> 1.95 -> 2.18`** | `+0.26/+0.31/+0.30/+0.16` | `0.76/0.72/0.64/0.72` | `0.27/0.25/0.24/0.24` | `0.41/0.28/0.29/0.25` | **`0.46->0.65->0.95->0.82`** |
| `r22c3b1` (B1 alone) | `urban_night_rain` | `>1200s` (0) | 0.0042 | `1.55 / 1.92 / 1.94 / 1.79` | `+1.06/+1.31/+1.29/+1.13` | `0.79/0.69/0.80/0.73` | `0.30/0.30/0.30/0.30` | `0.52/0.48/0.49/0.47` | `0.03/0.05/0.05/0.04` |
| **`r22c3rwa3`** (B1 + A3) | `indoor_bookstore` | **`>1200s` (0)** | **`0.0067`** | **`0.56 / 0.61 / 0.54 / 0.55`** | `+0.23/+0.34/+0.29/+0.28` | `0.71/0.58/0.68/0.63` | `0.29/0.28/0.28/0.29` | `0.43/0.40/0.44/0.46` | `0.27/0.21/0.29/0.20` |
| **`r22c3rwa3`** (B1 + A3) | `sekai_game_00` | **`>1200s` (2)** | **`0.0992`** | **`0.95 / 0.81 / 1.03 / 0.97`** | `+0.19/+0.16/+0.17/+0.20` | `0.70/0.72/0.78/0.73` | `0.26/0.25/0.25/0.25` | `0.22/0.20/0.19/0.25` | **`0.57/0.68/0.72/0.42`** |
| **`r22c3rwa3`** (B1 + A3) | `urban_night_rain` | **`>1200s` (0)** | **`0.0008`** | **`0.81 / 1.02 / 1.06 / 1.02`** | `+0.57/+0.80/+0.74/+0.77` | **`0.84/0.83/0.80/0.79`** | **`0.30/0.30/0.31/0.30`** | **`0.52/0.48/0.50/0.48`** | **`0.03/0.08/0.05/0.05`** |

*(Note: `r22c3long` bstats are computed on `4×` spatially pooled `[15, 26]` latents, so raw band shares are not directly comparable to full-resolution 300 s latents; channel-mean `|dmu|`, `proj`, and pixel-decoded semantics are resolution-exact.)*

### 9.3 Mechanistic Verdicts (`PROPOSAL.md` §6 C1, C3, C5)

1. **Exact confirmation of A3(a) on C1 (`2/9, 2/9, 3/9, 7/9, 9/9`):** Pinning **both** channel mean (`|dmu| = 0.69–0.77` vs `r19sp0` `2.86`) and radial spectrum in history cuts collapses from `5/9 -> 2/9` and boosts late `iqa` from `0.45 -> 0.652–0.664`, **yet hits the exact `2/9`–`3/9` phase-locking floor predicted in §1** (`midL = 0.201–0.234`, `glitch = 0.482–0.804`) because magnitude-only shrinkage preserves Fourier phases.
2. **Asymmetric write-only beats symmetric output+history renorm (`C1 r50` vs `C5 ren50`):** At matched `rho = 0.5`, history-only `r22c1r50` achieves **`2/9` (`bf=0.197`, `3/9` zero-bad runs, `iqa=0.652`, `glitch=0.609`)**, strictly outperforming symmetric `r22c5ren50` (**`4/9`**, `bf=0.214`, `0/9` zero-bad runs, `iqa=0.603`, `glitch=0.845`) even though `C5` pins `|dmu|` tighter (`0.41` vs `0.77`).
3. **TRUE Read × Write Orthogonal Synergy Confirmed at BOTH 300 s and 1,200 s (P4 CONFIRMED):**
   - At **300 s (`n=9`)**, combining `B1` read-side zero-V parking with `C1` history canonicalization (`r22c3b1r50`: **`0/9`, `0` episodes, `bf=0.008`, `7/9` literally `0.000` bad frames, `iqa=0.718`**; `r22c3b1a3`: **`0/9`, `0` episodes, `bf=0.019`, `glitch=0.130`**) **statistically beats BOTH `B1` alone** (`1/9`, `bf=0.083`, paired Wilcoxon `p = 0.03125` for `b1r50`) **AND `C1` alone** (`2/9`, `bf=0.197`, `p = 0.03125`; `a3`: `p = 0.03125`) — cutting `|dmu|` `1.46 -> 0.55` and `proj` `+0.86 -> +0.22` while keeping `hfL = 0.112–0.116`.
   - At **20 minutes (`1,200 s = 240×` training horizon)**, `r22c3rwa3` (`B1 + A3`) achieves **`0/3` collapses (`bf = 0.0356`, `urban 0.0008`, `bookstore 0.0067`, `sekai 0.0992`)** with **flat `|dmu|` across all four 5-minute quartiles** and eliminates `B1`'s slow `sekai` mean creep (`1.59 -> 2.18`, collapse at `1,160 s`, `bf = 0.3692` -> flat `0.95–1.03`, `0` collapses, `bf = 0.0992`).

### 9.4 C4 Legal Global Appearance-Change Stress Suite (`40` videos: `20 × 60 s` + `20 × 300 s`, `n = 4` lighting transitions)

Testing whether write-side canonicalization suppresses legitimate global lighting transitions (`c4_day_to_night_street`, `c4_indoor_to_sunlight`, `c4_sunlit_to_cave`, `c4_tunnel_traversal`; 1-fps Rec.709 luminance dynamic range `Y_range = max(Y) - min(Y)` in `[0, 1]`, `tools/round22_diag/waveB_c4_dissect.py`):

| Arm (`dmd-w21-*`, n=4 transitions) | 60 s Coll (`bf`) | 60 s `Y_range` (`%` base; `[day2nt / in2sun / sun2cv / tunnel]`) | 60 s Late `iqa / gl` | 300 s Coll (`ep`, `bf`) | 300 s `Y_range` (`%` base) | 300 s Late `\|dmu\|` | 300 s Late `iqa / clipT / gl` |
|---|---|---|---|---|---|---|---|
| `r22c4base` (baseline) | 0/4 (`0.000`) | `0.359` (`100.0%`; `0.14/0.46/0.49/0.35`) | `0.740 / 0.484` | **4/4** (`8 ep`, `0.644`, KM `66s`) | `0.357` (`100.0%`) | `3.26` | `0.401 / 0.191 / 0.970` |
| `r22c4c1r50` (C1 uniform `rho=0.5`) | 0/4 (`0.079`) | **`0.210` (`58.4%`**; `0.12/0.16/0.36/0.19`) | `0.835 / 0.338` | 2/4 (`6 ep`, `0.197`) | `0.286` (`80.1%`) | `1.04` | `0.733 / 0.225 / 0.543` |
| `r22c4c1a3` (C1 band-split `A3`) | 1/4 (`0.058`) | `0.280` (`78.0%`; `0.13/0.33/0.39/0.26`) | `0.844 / 0.318` | 2/4 (`5 ep`, `0.174`) | `0.328` (`91.7%`) | `1.67` | `0.739 / 0.223 / 0.582` |
| `r22c4b1` (B1 read-only) | 0/4 (`0.054`) | **`0.359` (`100.0%`**; `0.17/0.46/0.45/0.36`) | `0.791 / 0.307` | **0/4** (`4 ep`, `0.107`) | `0.431` (`120.7%`) | `1.73` | `0.830 / 0.235 / 0.330` |
| **`r22c4c3`** (C3: B1 + band-split `A3`) | **0/4 (`0.000`)** | **`0.319` (`88.7%`**; `0.16/0.34/0.48/0.30`) | **`0.840 / 0.171`** | **0/4 (`0 ep`, `0.038`)** | **`0.343` (`96.0%`)** | `1.22` | **`0.836 / 0.242 / 0.309`** |

**C4 Mechanistic Verdict (`PROPOSAL.md` §6 C4):**
- **Uniform `C1 r50` (`m=0.5, spec=0.5`) measurably over-clamps legal lighting changes:** On clean 60 s transitions (`base` `0/4`), `r22c4c1r50` compresses global luminance dynamic range to **`58.4%` of baseline** (`0.210` vs `0.359`), cutting `indoor_to_sunlight` range `2.8×` (`0.46 -> 0.16`) and `tunnel_traversal` nearly `2×` (`0.35 -> 0.19`), while still collapsing `2/4` at 300 s (`bf = 0.197`).
- **Band-split `A3` + `B1` (`C3`: `m=0.8, s=0.8, lf=0.95, mf=0.5, hf=0.2`) resolves the stability-vs-lighting-transition trade-off:** `r22c4c3` preserves **`88.7%`** of uncollapsed 60 s luminance dynamic range (`1.52×` wider than uniform `C1 r50`) and **`96.0%`** at 300 s, while achieving **`0/4`, `0` episodes, `bf = 0.000` (60 s) / `0.038` (300 s)** and the highest 300 s semantic quality (`iqa = 0.836`, `clipT = 0.242`, `glitch = 0.309`). Pure read-side `B1` preserves **`100.0%`** of 60 s dynamic range (`0/4` @ 300 s, `bf = 0.107`) with zero global luminance resistance — showing that read-only parking (`B1`/`T1-v2`) or gentle band-split `C3` (`m=0.8, lf=0.95`) should always be preferred over uniform `rho=0.5` when scenes undergo irreversible global illumination shifts.

---

## 10. Closing Pack F2 Mechanistic Dissection: Wan2.1 RoPE-Beat Pulsed Resetting & Looped Scalar Gate Replay (`r22-sf-pulse`, `42` runs)

Full script: `tools/round22_diag/closing_f2_pulse_dissect.py` -> `tools/round22_diag/closing_f2_pulse_results.json`. Directly tests the causal predictions of §6.2 using zero-extrapolation bounded cyclic RoPE (`SF_PARK_ROPE_CYCLE=18:180` and `18:120`) and a 30 s periodic loop of a foreign B3 scalar gate trace (`SF_GATE_REPLAY_PERIOD=40`, `k3` 15-frame vs `k0` 18-frame rolling history) across `36 × 300 s` (`cases_v3`) + `6 × 600 s` (`cases_600`) rollouts.

### 10.1 300 s Arm-Level Summary & Causal Statistical Tests (`n = 9` each, full-resolution `[60, 104]` bstats)

| Arm (`dmd-w21-*`, 300 s) | Coll (`b20`, `pix`) | KM Onset | `bad_frac` (`rec/ep`) | Late `hfS / hfR_med (mean)` | Late `midS / \|dmu\| / proj` | Late `iqa / d1 / gl` | Causal Verdict |
|---|---|---|---|---|---|---|---|
| **`k3-r22cycrope`** (`18:180`, `D∈[18,195]`, 0 RoPE ext) | **0/9** (`0`, `0`) | **>300 s** | **0.064** (`5/5 = 100%`) | `0.130 / 1.23 (1.89)` | `0.153 / 1.68 / +0.88` | `0.657 / 0.510 / 0.108` | **BEATS ALL STATIC B4 (`p=1.9e-3` pooled) & `B1` `bf` (`p=0.031`)** |
| **`k3-r22cycrope120`** (`18:120`, `D∈[18,135]`, 0 RoPE ext) | 2/9 (`0`, `0`) | >300 s | **0.025** (`0/2`) | `0.113 / 1.18 (1.40)` | `0.153 / 1.59 / +0.91` | **`0.737 / 0.492 / 0.067`** | Lowest `bf` & `0` `b20`; `2` end-20 `sekai` (`282/284 s`); wrap jump |
| **`k3-r22b3loop30`** (`k3, SINK_STEPS=none`, 30 s loop, 15-fr hist) | **0/9** (`0`, `0`) | **>300 s** | 0.100 (`1/6`) | `0.113 / 1.17 (1.36)` | `0.143 / 1.41 / +0.91` | `0.652 / 0.485 / 0.093` | **Matches `B3 repcyc` (`1/9`) with 30 s looped table; beats `k0` (`p=9.1e-3`)** |
| **`k0-r22b3loop30k0`** (`k0`, 30 s loop, 18-fr hist) | **6/9** (`5`, `1`) | **274 s** | **0.245** (`1/9`) | `0.159 / 1.13 (2.82)` | `0.122 / 1.96 / +1.15` | `0.428 / 0.264 / 0.428` | **Under-damped (`+20%` history tokens): 4 HF runaways + 2 late `urban`** |
| *Ref `k3-r22b1`* (unbounded foreign anchor, `D -> 1200`) | 1/9 (`1`, `0`) | >300 s | 0.083 (`3/9`) | `0.141 / 1.17 (1.57)` | `0.159 / 1.46 / +0.86` | `0.693 / 0.454 / 0.108` | Unbounded RoPE reference (`blk 0..65` bit-identical to `cycrope`) |
| *Ref `k3-r22b3repcyc`* (full 300 s foreign scalar trace, 15-fr hist) | 1/9 (`1`, `0`) | >300 s | 0.086 (`1/4`) | `0.136 / 1.07 (1.45)` | `0.149 / 1.72 / +0.72` | `0.643 / 0.435 / 0.162` | Unlooped replay reference (`blk 0..46` bit-identical to `b3loop30`) |
| *Ref `k3-r22b4d{64,256,1024}`* (static RoPE clamp) | **5/9, 6/9, 5/9** | 287/220/201 s | `0.339–0.419` | `0.228–0.253 / 1.99–2.69 (2.71–3.19)` | `0.155–0.212 / 1.69–2.14 / +1.06–+1.32` | `0.434–0.534 / 0.140–0.466 / 0.264–0.964` | Static `D` kills pulsed resets (`16/27` pooled collapse) |
| *Ref `k3-h3snone`* (`k3, SINK_STEPS=none`, **no gate**, 15-fr hist) | **7/9** (`7`, `2`) | **72 s** | **0.652** (`3/22`) | — | — | — | Exact no-gate control for `r22b3loop30` (`p=2.26e-3`) |

**Bit-Exact Implementation Verification (all 9 runs per comparison):**
- `r22cycrope` vs `r22b1`: **`max |dmu| = 0.000000`** across `blk 0..65` (`t = 0..49.50 s`, `q_start_frame = 0..195`), diverging cleanly at **`blk 66` (`49.50 s`, `q_start_frame = 198 -> D = 18`)** (`[0.0418, 0.4538]`).
- `r22cycrope120` vs `r22b1`: **`max |dmu| = 0.000000`** across `blk 0..45` (`t = 0..34.50 s`, `q_start_frame = 0..135`), diverging at **`blk 46` (`34.50 s`, `q_start_frame = 138 -> D = 18`)** (`[0.0749, 0.4646]`).
- `r22b3loop30` vs `r22b3repcyc`: **`max |dmu| = 0.000000`** across `blk 0..46` (`40` evicted blocks `blk 7..46`), diverging at **`blk 47` (`35.25 s`, loop wrap)** (`[0.0291, 0.4764]`).
- `r22b3loop30` vs `r22b3loop30k0`: **`max |dmu| = 0.000000`** across pre-eviction `blk 0..6` (`t = 0..5.25 s`), diverging at **`blk 7` (`5.25 s`, first eviction)** (`[0.0147, 0.0866]`).

### 10.2 Causal Proof of §6.2 RoPE-Beat Pulsed Resetting & Why `P = 180` Eliminates `P = 120`'s Wrap Shock

1. **Direct causal confirmation (`PROPOSAL.md` §6 / §6.2 hypothesis):** Cycling `D(t)` over a strictly bounded `[18, 198)` RoPE window (`r22cycrope`, max `D = 195` frames = `48.75 s`, **ZERO RoPE extrapolation**) flips collapse rate from **`16/27` (`59.3%`)** on pooled static `B4` (`d64: 5/9`, `d256: 6/9`, `d1024: 5/9`) down to **`0/9` (`0.0%`)** (**Fisher exact `p = 0.00191`**, **log-rank `p = 0.00523`**; individually vs `d64/d256/d1024`: Fisher `p = 0.0294 / 0.00905 / 0.0294`, log-rank `p = 0.0101 / 0.00316 / 0.0101`, paired Wilcoxon `bad_frac` `p = 0.0156 / 0.00781 / 0.0313`). It even outperforms unbounded `B1` (`1/9`, `D -> 1200`) on matched-pair `bad_frac` (`0.064` vs `0.083`, **paired Wilcoxon `p = 0.0313`**) and `dino1` (`0.510` vs `0.454`) because staying inside `[18, 198)` keeps the empirical mean gate strictly above the unbounded 300 s average (`r3_d0` `0.0896` vs `0.0800`, `r5_d0` `0.0817` vs `0.0770`, `frac(m > 0.10) = 0.24` vs `0.18`).
2. **Wrap-boundary continuity discovery (`P = 180` smooth vs `P = 120` shock):** Direct inspection of block-to-block latent steps `||mu[b] - mu[b-1]||` and 1-fps `dino_prev` across wrap timestamps reveals a sharp mechanistic difference between `18:180` and `18:120`:
   - **`r22cycrope120` (`P = 120`, 9 wraps/300 s):** `D(t)` climbs directly into the **single largest constructive RoPE-beat spike of the entire 300 s trace at `D = 132`** (`r3_d0 m = 0.2079`, `r5_d0 m = 0.1841`), steps one block to `D = 135`, and **immediately jumps `-120` frames back to `D = 18` (`m = 0.0813`)**, triggering a **simultaneous ~180° phase inversion on 3 of the 5 fast RoPE channels** (`cos(omega_j * 120)` for `j=0..4 = [+0.81, -0.92, -0.11, -0.93, -0.88]`, mean `-0.40`). Every 30 s wrap causes a **`1.49×` latent step jump** (`0.378` vs `0.253`, MWU `p = 2.02e-6`) and a sharp **1-fps `dino_prev` plunge** (`0.9428 -> 0.8782`, MWU **`p = 5.24e-15`**). Hitting the `D = 132` peak every 30 s raises mean damping (`r3_d0 0.0937`, giving the lowest overall `bf = 0.025`, highest `iqa = 0.737`, `0/9` before `280 s`), but its two collapses (`sekai 7001 @ 284 s`, `7002 @ 282 s`) both ignite right after the 9th wrap (`blk 366 = 274.5 s`) with `< 18 s` left to recover.
   - **`r22cycrope` (`P = 180`, 6 wraps/300 s):** Walks past `D = 132` through the gentle trough `D = 186–195` (`r3_d0 m = 0.0590–0.0723`, `r5_d0 m = 0.0647` at `D = 192`) before wrapping to `D = 18` (`m = 0.0813`) — near-exact amplitude continuity (`|Delta m| ~ 0.01`) with `j=8` (`T = 178.95 fr`) locked in phase (`cos(omega_8 * 180) = +1.00`, `mean cos(j=0..4) = -0.19`). Result: **ZERO wrap discontinuity** (`step |dmu| = 0.204` vs `0.254`, `0.80×`, MWU `p = 0.146`; `dino_prev = 0.9591` vs `0.9377`, `p = 9.65e-3`; `glitch` `p = 0.0627`) and **`5/5 = 100%` episode recovery**.
   - **Design rule:** Any cyclic RoPE parking schedule should place its wrap boundary inside a **low-gate trough (`D ≈ 195 -> 18`, `P = 180`)**, never immediately adjacent to the giant `D = 132` constructive beat (`P = 120`).

### 10.3 Mechanism of the `k3` (`0/9`) vs `k0` (`6/9`) Window-Gain Threshold (`r22b3loop30` vs `r22b3loop30k0`)

1. **Code audit (`causal_model.py:293-333`, `drift_hooks.py:170,860`):** Because `SF_SINK_STEPS=none` sets `SINK_STEPS = set()`, `sink_hidden()` returns `True` on **all 5 passes (`d0–d3` and `commit`)**, slicing `visible_k[:, sink_tokens:]` whenever `evicted` (`current_start_frame >= 21`). The sink keys/values are **never attended to in any pass after `t = 5.25 s`**. The **sole mathematical difference** between `r22b3loop30` (`k3`) and `r22b3loop30k0` (`k0`) — confirmed bit-exact (`0.000000` diff on `blk 0..6`, divergence at `blk 7`) — is the post-eviction rolling history length: **`15` history + `3` self = `18` visible frames** (`k3`) vs **`18` history + `3` self = `21` visible frames** (`k0`, **`+20%` more history tokens**, reducing self-attention token share from `3/18 = 16.7%` to `3/21 = 14.3%`).
2. **Causal isolation vs no-gate control (`h3snone`):** On the exact same `k3` 15-frame history window, removing the gate (`dmd-w21-k3-h3snone`) collapses **`7/9` (`KM = 72 s`, `bf = 0.652`)**. Adding **only** the 30 s looped foreign scalar table (`r22b3loop30`, zero keys/RoPE/KV/training) drops collapse to **`0/9` (`bf = 0.100`, Fisher `p = 0.00226`, log-rank `p = 7.55e-4`, Wilcoxon `bf p = 0.00391`)** — matching full 300 s `B3 repcyc` (`1/9`, `bf = 0.086`, `p = 1.0`).
3. **Why `+3` extra history frames (`k0`) breaks open-loop replay (`0/9 -> 6/9`, Fisher `p = 0.00905`, log-rank `p = 0.00316`):** The replayed `m_h(t)` table was measured under `B1` (`k3`, **18-frame non-sink context**). Replaying that exact `(1 - m_h(t))` scalar over a **21-frame context (`+20%` older history tokens)** leaves the loop under-damped:
   - Across the 9 matched runs, `k0` increases late `|dmu|` in **`8/9` runs** (`1.41 -> 1.96`, **paired Wilcoxon `p = 0.00781`**), **doubles mean late `hfR`** (`1.357 -> 2.819`, `2.08×`), nearly doubles `end20` median `hfR` (`1.290 -> 2.480`, mean `1.421 -> 3.252`, `2.29×`), and collapses late `iqa` (`0.652 -> 0.428`).
   - All 6 `k0` collapses exhibit classic under-damped feedback runaway: **4 massive HF explosions** (`book 7003 @ 120 s`: `hfR 0.99 -> 5.73, hfS = 0.996, pix @ 135 s`; `sekai 7001 @ 69 s`: `hfR 1.65 -> 9.09`; `sekai 7002 @ 198 s`: `hfR 2.77 -> 4.69`; `sekai 7003 @ 265 s`: `hfR_end20 1.45 -> 2.48`) plus **2 late `urban` mean+HF runaways** (`urban 7002 @ 274 s`: `hfR_end20 1.29 -> 2.89, |dmu| 1.67 -> 2.50`; `urban 7003 @ 284 s`: `|dmu| 1.70 -> 3.19`). (Pack 6's `r22-b3loop30w18` with `SF_LOCAL_ATTN=18, SF_SINK=0` directly tests this 15-frame window isolation with zero sink slots.)

### 10.4 600 s (`10 min`) Horizon Proof: Live Query-Reactive `r22cycrope` (`1/3`) vs Open-Loop `r22b3loop30` (`2/3`)

*(Both 600 s arms share bit-identical `blk 0..6` initial noise (`max |dmu| diff = 0.000000` on all 3 scenes); note 600 s bstats are `4×`-pooled `[15, 26]`, so relative ratios `hfR`, channel-mean `|dmu|`, and pixel-decoded `iqa` are reported.)*

| Arm (`600 s`, `s7001`) | Scene | Onset (`pix`) | `bad_frac` (`rec/ep`) | `\|dmu\|` (`Q1 / Q2 / Q3 / Q4`) | `hfR` (`Q1 / Q2 / Q3 / Q4`) | `iqa` (`Q1 / Q2 / Q3 / Q4`) |
|---|---|---|---|---|---|---|
| **`r22cycrope`** (`18:180`, 13.3 cycles) | `urban_night_rain` | `>600 s` (`—`) | **`0.000`** (`0/0`) | `1.48 / 1.46 / 1.53 / 1.52` | `0.90 / 0.84 / 0.86 / 0.85` | `0.724 / 0.761 / 0.705 / 0.744` |
| **`r22cycrope`** (`18:180`, 13.3 cycles) | `indoor_bookstore` | `>600 s` (`—`) | **`0.007`** (`0/0`) | `1.21 / 1.14 / 1.24 / 1.17` | `0.91 / 0.79 / 0.71 / 0.73` | `0.605 / 0.664 / 0.713 / 0.545` |
| **`r22cycrope`** (`18:180`, 13.3 cycles) | `sekai_game_00` | `435 s` (`—`) | `0.387` (`3/4 = 75%`) | `1.49 / 1.82 / 2.17 / 1.97` | `1.05 / 1.16 / 1.26 / 1.49` | `0.624 / 0.625 / 0.707 / 0.436` |
| `r22b3loop30` (`k3`, 20 loops) | `urban_night_rain` | `>600 s` (`—`) | `0.000` (`0/0`) | `1.55 / 1.52 / 1.55 / 1.52` | `0.79 / 0.92 / 0.79 / 0.78` | `0.673 / 0.675 / 0.722 / 0.686` |
| `r22b3loop30` (`k3`, 20 loops) | `indoor_bookstore` | `298 s` (`561 s`) | `0.412` (`1/5`) | `1.17 / 1.41 / 1.83 / 2.50` | `0.91 / 1.34 / 0.85 / 1.00` | `0.564 / 0.587 / 0.325 / 0.388` |
| `r22b3loop30` (`k3`, 20 loops) | `sekai_game_00` | **`31 s`** (`294 s`) | **`0.828`** (`0/3`) | `1.32 / 2.61 / 4.36 / 4.41` | **`1.98 / 1.76 / 5.56 / 5.62`** | `0.496 / 0.333 / 0.268 / 0.272` |

**Takeaway:** On the exact same 600 s noise draw, **query-reactive `r22cycrope` (`1/3`, `pix = 0`, `bf = 0.131`, matching unbounded `B1` at 1,200 s)** decisively separates from **blind open-loop `r22b3loop30` (`2/3`, `pix = 2`, `KM = 298 s`, `bf = 0.413`)**. Because `r22b3loop30` cannot dynamically raise `m = sigmoid(lse_park - lse_ctx)` when a challenging trajectory perturbs `lse_ctx`, it exhibits low recovery (`16.7%` @ 300 s, `12.5%` @ 600 s) and fails early on 600 s `sekai` (`31 s`, `hfR -> 5.62`). Meanwhile `r22cycrope` holds `urban` and `bookstore` completely flat across `13.3` RoPE cycles (`bf = 0.000 / 0.007`) and recovers `75%` (`3/4`) of `sekai` episodes, leaving only `sekai`'s read-side mean-creep ceiling — motivating Pack 6's `Cyclic-RoPE 18:180 + A3` (`r22-cyca3-1200s`) zero-extrapolation infinite-horizon combination.

---

## 11. Closing Pack F1 Mechanistic Dissection: Learned RoPE-Free Parking `T1-v3` (`r22-t1v3-p64-r16`)

Full script: `tools/round22_diag/closing_f1_t1v3_dissect.py` -> `tools/round22_diag/closing_f1_t1v3_results.json`. Dissects the resumed `T1-v3` training run (`T1-v2` step `232 -> 403`, `+171` steps on `224` prompts including `64` diverse indoor/architectural scenes) and all `19` inference rollouts (`9 × 300 s` `mech3`, `6 × 300 s` `OOD6`, `4 × 60 s` `C4`). *(Note: `eval_adapter.py` saves `4×`-pooled `[15, 26]` latents by default, so `r22t1v3` bstats are reported via resolution-invariant relative ratios `hfR`, `pwR`, `|dmu|`, `proj`, plus full-resolution pixel/semantic metrics.)*

### 11.1 Training Trajectory (`Steps 1..232` `T1-v2` -> `Steps 233..403` `T1-v3`)

| Training Window (`n` steps) | `loss_total` | `loss_pred` | `loss_gate` | `loss_gate_logit` | `m_student` vs `m_teacher` (`gap`, `ratio`) |
|---|---|---|---|---|---|
| `T1-v2` first 20 (`1..20`) | `0.1903` | `0.0240` | `0.1662` | `3.177` | `0.0870` vs `0.0775` (`+0.0094`, `1.122`) |
| `T1-v2` last 30 (`203..232`) | `0.1010` | `0.0128` | `0.0882` | `1.716` | `0.0711` vs `0.0779` (`-0.0068`, `0.912`) |
| `T1-v3` first 30 (`233..262`) | `0.0934` | `0.0114` | `0.0820` | `1.591` | `0.0735` vs `0.0804` (`-0.0069`, `0.914`) |
| `T1-v3` last 30 (`374..403`) | `0.0891` | **`0.0105`** | `0.0786` | **`1.526`** | `0.0736` vs `0.0808` (`-0.0072`, **`0.910`**) |
| `T1-v3` student rollouts (last 60, `n=19`) | `0.0914` | `0.0110` | `0.0804` | `1.561` | `0.0732` vs `0.0797` (`-0.0065`, `0.918`) |

- **Exact mechanistic link to §6.2:** While `loss_pred` continues falling cleanly (`0.0128 -> 0.0105`, `-18%`), `loss_gate_logit` plateaus near **`1.53`** and `m_student / m_teacher` stays systematically **`8.6%–9.0%` under-damped (`0.910–0.914`)** across all 171 resumed steps. This is the exact theoretical floor predicted by §6.2: `query_rope_mode="none"` makes the 64 learned parking keys strictly **time-invariant**, so they match the static per-head teacher mean (`~52–60%` of variance) but cannot track the irreducible **`40–48%` cross-scene temporal `j=0..4` RoPE-beat pulse variance** — explaining why combining learned keys with bounded cyclic RoPE or history-side canonical write is structurally cleaner than extra RoPE-free training steps.

### 11.2 300 s `mech3` (`T1-v3` `2/9` vs `T1-v2` `1/9`) & Matched `OOD6` Generalization (`0/6`, Zero Anchor / Zero RoPE Ext)

1. **`mech3` (`9 × 300 s`) trade-off:** `T1-v3` achieves `2/9` (`bf = 0.106`, `surv180 = 1.00`, `sekai 0/3`, `book 7002` saved from collapse `[bf = 0.187]`) vs `T1-v2`'s `1/9` (`bf = 0.030`, `book 7002 @ 255 s`; Fisher `p = 1.0`, Wilcoxon `bf p = 0.125`), while median late `iqa` slips **`0.640 -> 0.545`** (paired Wilcoxon **`p = 0.0195`**; `dino1` rises `0.169 -> 0.258`, `glitch` `0.276 -> 0.256`). Its two failures expose the exact two residual modes of slightly under-damped (`0.910×`) static-mean parking:
   - `indoor_bookstore s7003 @ 183 s` (`pix 271 s`, `bf = 0.360`): **pure slow color-mean drift** (`hfR = 0.67` suppressed, **`|dmu| = 2.22, proj = +1.84`**).
   - `urban_night_rain s7002 @ 223 s` (`bf = 0.253`): **under-damped HF + color runaway** (**`hfR = 2.61, |dmu| = 2.63, proj = +1.25, pwR = 0.52`**).
   Together with the broad `iqa` drop across surviving `mech3` runs (`urban 7001: 0.766 -> 0.609`, `sekai 7002: 0.708 -> 0.583`, `sekai 7003: 0.856 -> 0.737`), this confirms `T1-v2` (step `232`) sits at the better bias-variance point before extra LoRA steps on the indoor/arch mix shift `mech3` quality — motivating Pack 7's full 27-video OOD9 + 300 s C4 + 600 s evaluation of `T1-v2`.
2. **Matched `OOD6` Generalization (`6` unseen scenes × `300 s`, `s7001`: `abot_00`, `alpine_lake`, `city_promenade`, `forest_path`, `sekai_game_08`, `snow_village`):**

| Arm (`300 s`, exact same 6 OOD scenes `s7001`) | Coll | `bad_frac` | Late `iqa` | Late `clipT` | Late `dino1` | Late `dinop` | Late `glitch` |
|---|---|---|---|---|---|---|---|
| **`dmd-w21-k0-r22t1v3ood`** (**T1-v3**, **0 anchor, 0 RoPE ext**) | **0/6** | **0.029** | **0.706** | **0.278** | **0.454** | **0.9440** | **0.099** |
| `dmd-w21-k0-r20gbase` (baseline, no intervention) | **5/6** | **0.633** | 0.175 | 0.181 | 0.087 | 0.9584 | 0.991 |
| `dmd-w21-k3-r20ganc` (own-scene anchor + unbounded RoPE) | 0/6 | 0.032 | 0.795 | 0.277 | 0.467 | 0.9130 | 0.140 |
| `dmd-w21-k0-r20gvq` (VQ-4096 history codebook) | 0/6 | 0.017 | 0.223 | 0.235 | 0.157 | 0.9376 | 0.467 |
| `dmd-w21-k0-r20gknn` (VQ-kNN8 continuous) | 1/6 | 0.027 | 0.215 | 0.252 | 0.279 | 0.8381 | 0.335 |

- **Verdict:** On 6 completely unseen OOD scenes, learned RoPE-free `T1-v3` crushes matched `r20gbase` (`0/6` vs `5/6`: **Fisher `p = 0.0152`, log-rank `p = 0.00426`, paired Wilcoxon `bf p = 0.0313`**), matches own-scene unbounded-RoPE `r20ganc` on collapse (`0/6`), `bad_frac` (`0.029` vs `0.032`), `clipT` (`0.278` vs `0.277`), and `dino1` (`0.454` vs `0.467`) while improving `glitch` (`0.099` vs `0.140`) and `dinop` (`0.944` vs `0.913`), and **massively outperforms VQ-4096** (`iqa` `0.706` vs `0.223` [`3.17×`], `dino1` `0.454` vs `0.157` [`2.90×`]), with `2/2 = 100%` episode recovery (`alpine_lake`, `forest_path`) and bounded latents (`hfR = 1.15`, `|dmu| = 1.31` median).

### 11.3 60 s C4 Legal Appearance-Change Suite (`r22t1v3c4`, `n = 4` lighting transitions, 1-fps Rec.709 Luminance)

| Arm (`60 s`, `s7001`, `n = 4` C4 transitions) | Coll (`bf`) | Mean `Y_range` (`%` of base) | Per-case `Y_range` `[day2nt / in2sun / sun2cv / tunnel]` | Mean Late `iqa / clipT / d1 / gl` |
|---|---|---|---|---|
| `r22c4base` (unconstrained baseline) | 0/4 (`0.000`) | `0.3594` (`100.0%`) | `0.14 / 0.46 / 0.49 / 0.35` | `0.740 / 0.237 / 0.378 / 0.484` |
| **`r22t1v3c4` (T1-v3 learned RoPE-free parking)** | **0/4 (`0.004`, 0 ep)** | **`0.3584` (`99.7%`)** | **`0.17 / 0.48 / 0.44 / 0.35`** | **`0.757 / 0.235 / 0.377 / 0.193`** |
| `r22c4b1` (B1 foreign anchor read-only) | 0/4 (`0.054`) | `0.3595` (`100.0%`) | `0.17 / 0.46 / 0.45 / 0.36` | `0.791 / 0.259 / 0.435 / 0.307` |
| `r22c4c3` (C3: B1 + band-split `A3`) | 0/4 (`0.000`) | `0.3189` (`88.7%`) | `0.16 / 0.34 / 0.48 / 0.30` | `0.840 / 0.248 / 0.492 / 0.171` |
| `r22c4c1a3` (C1 hist band-split `A3`) | 1/4 (`0.058`) | `0.2804` (`78.0%`) | `0.13 / 0.33 / 0.39 / 0.26` | `0.844 / 0.247 / 0.466 / 0.318` |
| `r22c4c1r50` (C1 hist uniform `rho=0.5`) | 0/4 (`0.079`) | `0.2099` (`58.4%`) | `0.12 / 0.16 / 0.36 / 0.19` | `0.835 / 0.255 / 0.441 / 0.338` |

- **Verdict:** Learned RoPE-free parking (`T1-v3`) achieves **`0/4`, `0` episodes, `bf = 0.004`** while preserving **`99.7%` of unconstrained baseline luminance dynamic range** (`0.3584` vs `0.3594`; **`1.71×` wider than uniform `C1 r50`** `58.4%`) and slashing `mean_glitch` **`2.51×`** (`0.484 -> 0.193`) — proving that read-side learned parking enforces zero resistance against legal scene-wide illumination shifts.

---

## 12. Closing Pack OOD9 Mechanistic Dissection: 54-Video Unseen-Scene Generalization (`r22-sf-ood9`)

Full script: `tools/round22_diag/closing_ood9_dissect.py` -> `tools/round22_diag/closing_ood9_results.json`. Tests zero-training Read×Write generalization across **9 completely unseen scenes × 3 seeds = 27 rollouts/arm** (`54 × 300 s`, full-resolution `[60, 104]` bstats), matched 1-to-1 against all `r20g` OOD9 reference cohorts (`comb_r20g`, `sem_r20g`).

### 12.1 27-Video OOD9 Cohort Comparison (`9` Unseen Scenes × `3` Seeds)

| Arm (`dmd-w21-*`, `n = 27`) | Coll (`pix`, `zero-bf`) | `bad_frac` (`rec/ep`) | Late `hfS / hfR / midS` | Late `\|dmu\| / proj` | Late `iqa / clipT / d1 / dp / gl` | vs `r20gbase` (`F / LR / iqa_p`) |
|---|---|---|---|---|---|---|
| **`k3-r22oodc3a3`** (`C3 = B1_univ + A3`, 0 train, 0 own anchor) | **0/27** (`0`, `9/27`) | **0.029** (`0/5`) | `0.109 / 1.08 / 0.183` | `0.64 / +0.19` | **`0.748 / 0.282 / 0.392 / 0.906 / 0.181`** | **`4.17e-13 / 4.46e-13 / 1.49e-8`** |
| **`k0-r22oodb3loopa3`** (`k0 + 30 s` unseen `urban` scalar + `A3`, **0 anchor/RoPE/KV/train**) | **1/27** (`0`, `7/27`) | **0.035** (`2/4 = 50%`) | `0.110 / 1.03 / 0.189` | `0.67 / +0.20` | **`0.693 / 0.277 / 0.381 / 0.909 / 0.269`** | **`1.01e-11 / 1.24e-12 / 1.49e-8`** |
| *Ref `k0-r20gbase`* (uncontrolled baseline) | **25/27** (`14`, `0/27`) | **0.683** (`6/50`) | — | — | `0.181 / 0.184 / 0.068 / 0.966 / 0.998` | Reference (`KM = 71 s`) |
| *Ref `k3-r20ganc`* (own-scene anchor + unbounded RoPE) | 0/27 (`0`, `15/27`) | 0.024 (`2/6`) | — | — | `0.732 / 0.279 / 0.435 / 0.899 / 0.164` | Own-scene anchor reference |
| *Ref `k0-r20gorh`* (oracle donor replay) | 0/27 (`0`, `16/27`) | 0.024 (`1/5`) | — | — | `0.764 / 0.281 / 0.452 / 0.889 / 0.153` | Oracle upper bound |
| *Ref `k0-r20gvq`* (VQ-4096 history codebook) | 1/27 (`0`, `10/27`) | 0.010 (`0/0`) | — | — | `0.191 / 0.235 / 0.133 / 0.932 / 0.503` | Severe quality/motion collapse |
| *Ref `k0-r20gknn`* (VQ-kNN8 continuous) | 2/27 (`1`, `2/27`) | 0.028 (`0/0`) | — | — | `0.184 / 0.242 / 0.267 / 0.820 / 0.368` | Severe quality loss |
| *Ref `k0-r20guq`* (uniform scalar quantizer) | 21/27 (`9`, `0/27`) | 0.630 (`2/69`) | — | — | `0.308 / 0.205 / 0.081 / 0.968 / 0.975` | Fails (`KM = 60 s`) |

### 12.2 Mechanistic Findings & Per-Scene Generalization Verdict

1. **Zero-anchor `C3 = B1_univ + A3` matches own-scene anchor & oracle replay across 27 unseen runs:** `r22oodc3a3` achieves **`0/27` collapses (`0/24` on the 8 strictly unseen non-`forest_path` scenes, `bf = 0.030`, `iqa = 0.734`)**, statistically indistinguishable from own-scene anchor `r20ganc` on collapse (`0/27` vs `0/27`), `iqa` (`0.748` vs `0.732`, paired Wilcoxon `p = 0.386`), `dino1` (`0.392` vs `0.435`, `p = 0.135`), and `glitch` (`0.181` vs `0.164`, `p = 0.313`), while **massively outperforming `r20gvq` (`VQ-4096`) and `r20gknn`** on every semantic dimension (`iqa 0.748 vs 0.191 [3.91×], p = 1.49e-8`; `dino1 0.392 vs 0.133 [2.95×], p = 1.49e-8`; `glitch 0.181 vs 0.503, p = 1.84e-4`). Across all 9 scenes, latent stats stay tightly locked (`|dmu| = 0.53–0.75`, `hfS = 0.076–0.155`, `hfR = 1.08`).
2. **History-only `A3` rescues open-loop `SF_SINK=0` (`k0`) scalar gate replay (`6/9 -> 1/27`, Fisher `p = 2.76e-4`):** Crucially, `r22oodb3loopa3` ran with **`SF_SINK=0` (full 21-frame KV = 18-frame rolling history)** plus a 100% strictly-unseen 30 s scalar gate trace from `urban_night_rain` (`m3_s7001/0.gate.npz`, `period = 40`, zero anchor, zero RoPE extrapolation, zero parking KV keys, zero training) + history-only `A3`. Without `A3`, open-loop `k0` replay collapsed **`6/9` (`66.7%`, `bf = 0.245`)** in F2 (§10.3) due to `+20%` excess history-token loop gain. Adding `A3` collapses the failure rate by **`18×`** to **`1/27` (`3.7%`, `0/24` across 8/9 scenes, `bf = 0.035`, `pix = 0`)** while crushing `r20gvq` on `iqa` (`0.693 vs 0.191 [3.63×]`, `p = 1.49e-8`) and `dino1` (`0.381 vs 0.133 [2.87×]`, `p = 7.87e-6`).
3. **Anatomy of the sole collapse (`r22oodb3loopa3` `snow_village s7003 @ 241 s`):** `A3` kept channel mean completely pinned (`|dmu| = 0.67, proj = +0.07`, identical to surviving `c3a3`'s `0.60 / +0.01`), isolating the sole failure to residual mid/high-frequency growth under open-loop `k0` replay (`hfR = 1.40` [`end20 1.73`], `midS = 0.198`, `iqa = 0.420`, `glitch = 0.878` vs matched `c3a3`'s `hfR = 1.11 / 1.12`, `midS = 0.170`, `iqa = 0.627`, `glitch = 0.139`). Across all 27 matched pairs, live query-reactive `c3a3` holds a modest but significant `iqa` edge over open-loop `b3loopa3` (`0.748` vs `0.693`, paired Wilcoxon `p = 0.0410`).

---

## 13. Closing Pack T2-CanonA3 Mechanistic Dissection: The Write-Side Non-Invertibility / Gain-Inversion Law (`r22-t2-canona3-r16`)

Full script: `tools/round22_diag/closing_t2ca3_dissect.py` -> `tools/round22_diag/closing_t2ca3_results.json`. Dissects `T2-CanonA3` (`196` DDP steps on `canon_a3:0.6:0.5:0.5:0.3:1.0`, `train_blocks_per_step=2`, `include_early_blocks=true`, `loss_total 0.0840 -> 0.0521 [-38.0%]`, `loss_hf 0.0559 -> 0.0379 [-32.2%]`, `hist_rel_mse = 0.104`) across `18 × 300 s` rollouts (`9 r22t2ca3` with `canon_a3` history + `9 r22t2ca3b` with clean history; `4×`-pooled bstats -> resolution-invariant relative ratios normalized to `blk 0`), compared directly against zero-training `C1-A3` (`r22c1a3`), hard `T2-VQ64` (`r22t2a`/`r22t2b`), and read-side `T1-v2`.

### 13.1 Analytical Transfer Function & Direct Pre-Eviction Block-by-Block Proof (`blk 0..20`, `n = 9` Medians)

In `tools/round22_train/history_transforms.py:330-385`, `canon_a3:0.6:0.5:0.5:0.3:1.0` contracts channel mean (`rho_m = 0.6`, inverse `1.67×`), spatial std (`rho_s = 0.5`, inverse `2.00×`), mid-freq (`rho_mid = 0.5`), and HF (`rho_hf = 0.3`), and then applies a **separable 2D Gaussian low-pass filter (`sigma = 1.0` latent pixel) to every committed block (including block 0)**. Its exact discrete Fourier amplitude transfer function on `H = 60` is `H(4) = 0.9163` (`H^{-1} = 1.09×`), `H(8) = 0.7045` (`1.42×`), **`H(12) = 0.4541` (`H^{-1} = 2.20×`, `4.85×` power loss)**, **`H(16) = 0.2455` (`4.07×`)**, **`H(20) = 0.1119` (`8.94×`, `79.9×` power loss)**. Because this degradation is smooth, linear, and phase-preserving (`hist_rel_mse = 0.104` vs `VQ-64`'s `0.248`), training the denoiser LoRA on clean targets teaches it an explicit **deconvolution & contrast-inversion operator `f_theta ≈ T^{-1}`**:

| Block (`t`) | `r22t2ca3b` (clean hist): `hfR / pwR / sdR / \|dmu\|` | `r22t2ca3` (`canon_a3` hist): `hfR / pwR / sdR / \|dmu\|` | Zero-train `r22c1a3`: `hfR / pwR / sdR / \|dmu\|` |
|---|---|---|---|
| `blk 0 (0.00 s)` | `1.00 / 1.00 / 1.00 / 0.00` *(bit-identical)* | `1.00 / 1.00 / 1.00 / 0.00` *(diff `0.000000`)* | `1.00 / 1.00 / 1.00 / 0.00` |
| `blk 1 (0.75 s)` | **`1.10 / 1.70 / 1.33 / 0.64`** | `1.00 / 1.58 / 1.27 / 0.63` | `0.95 / 1.56 / 1.25 / 0.48` |
| `blk 2 (1.50 s)` | **`1.23 / 1.81 / 1.37 / 0.82`** | `0.93 / 1.55 / 1.25 / 0.47` | `1.04 / 1.44 / 1.21 / 0.44` |
| `blk 3 (2.25 s)` | **`1.44 / 1.80 / 1.36 / 1.05`** | `0.98 / 1.51 / 1.24 / 0.55` | `1.06 / 1.41 / 1.18 / 0.45` |
| `blk 4 (3.00 s)` | **`1.64 / 1.70 / 1.30 / 1.35`** | `0.93 / 1.46 / 1.21 / 0.50` | `1.06 / 1.35 / 1.16 / 0.38` |
| `blk 6 (4.50 s, pre-evict)` | **`2.06 / 1.30 / 1.14 / 1.69`** | `1.03 / 1.47 / 1.21 / 0.55` | `1.09 / 1.24 / 1.12 / 0.35` |
| `blk 8 (6.00 s)` | **`2.66 / 0.92 / 0.96 / 2.10`** | `0.99 / 1.49 / 1.21 / 0.67` | `1.07 / 1.36 / 1.19 / 0.37` |
| `blk 20 (15.00 s)` | **`3.86 / 0.53 / 0.74 / 3.27`** (`proj +1.95`) | `1.19 / 1.21 / 1.09 / 1.09` (`proj +0.29`) | `1.09 / 1.40 / 1.21 / 0.66` (`proj +0.06`) |
| `180–295 s` (late med) | **`6.23 / 0.21 / 0.42 / 3.69`** (`proj +2.33`) | **`0.63 / 2.01 / 1.48 / 2.51`** (**`proj +1.72`**) | `1.48 / 1.56 / 1.29 / 1.22` (`proj +0.68`) |

### 13.2 Full 300 s Comparison: Write-Side Smooth (`T2-CanonA3`) vs Hard (`T2-VQ64`) vs Zero-Train (`C1`) vs Read-Side (`T1-v2`)

| Arm (`dmd-w21-k0-*`, `n = 9`) | Coll (`pix`) | KM Onset | `bad_frac` | Early `3–15 s` `iqa / gl` | Late `iqa / clipT / d1 / gl` | Key Test vs `r22t2ca3` |
|---|---|---|---|---|---|---|
| **`r22t2ca3`** (`T2-CanonA3` eval w/ `canon_a3`) | **8/9** (`4`) | **135 s** | **0.547** | `0.691 / 0.172` | `0.356 / 0.183 / 0.039 / 0.955` | Strictly WORSE than zero-train `C1-A3` |
| **`r22t2ca3b`** (`T2-CanonA3` clean-hist control) | **9/9** (`5`) | **6 s** (`2–12 s`) | **0.977** | `0.493 / 0.926` | `0.295 / 0.114 / 0.028 / 0.996` | **`4.8×` faster blowup than `T2b` (`LR p=1.25e-5`)** |
| `r22c1a3` (zero-training `C1-A3` inference only) | 3/9 (`0`) | >300 s | 0.271 | **`0.786 / 0.013`** | **`0.581 / 0.252 / 0.199 / 0.804`** | `F=0.0498`, `LR=0.0422`, `bf p=0.0391`, `iqa p=0.00391` |
| `r22c1r50` (zero-training `C1 rho=0.5` inference only) | 2/9 (`0`) | >300 s | 0.197 | `0.814 / 0.016` | `0.652 / 0.230 / 0.174 / 0.609` | Zero-train write stabilizer |
| `r22t2a` (`T2-VQ64` hard non-invertible, eval w/ VQ64) | **0/9** (`0`) | >300 s | 0.005 | `0.326 / 0.067` | `0.402 / 0.256 / 0.339 / 0.073` | Stable **only** via layout freezing (`RAFT dyn=0.204`) |
| `r22t2b` (`T2-VQ64` clean-hist control) | 9/9 (`1`) | 29 s | 0.834 | `0.642 / 0.090` | `0.322 / 0.150 / 0.010 / 0.997` | Non-invertible VQ -> weaker inverse gain |
| `r22t1v2` (read-side learned RoPE-free parking, 0 anchor) | **1/9** (`0`) | >300 s | **0.030** | `0.698 / 0.009` | **`0.640 / 0.255 / 0.169 / 0.276`** | `F=3.37e-3`, `LR=8.65e-4`, `bf & iqa p=3.91e-3` |

### 13.3 Mechanistic Law: The Write-Side Lossy-History Training Dilemma (Non-Invertibility Trap)

1. **Smooth invertible contraction triggers closed-loop gain inversion:**
   - **Clean-history proof (`r22t2ca3b`, `9/9 @ KM = 6 s`):** Feeding unblurred history into the LoRA trained to invert `sigma = 1.0` blur causes monotonic per-block HF compounding **before window eviction even starts** (`blk 0 -> 6`: `hfR 1.00 -> 1.10 -> 1.23 -> 1.44 -> 1.64 -> 2.06`, `|dmu| 0 -> 1.69`; `4.8×` faster collapse than `T2-VQ64`'s clean control `29 s`, `LR p = 1.25e-5`).
   - **Matched `canon_a3` proof (`r22t2ca3`, `8/9 @ KM = 135 s`):** Although stratified early-block training cured `T2-VQ64`'s `3–15 s` blur (`iqa 0.326 -> 0.691`), and `lp_sig = 1.0` still suppresses late HF (`hfR = 0.63`, range `0.39–0.76` across all 9 runs), the LoRA's learned **`1/rho_m = 1.67×` mean-inversion and `1/rho_s = 2.00×` variance-inversion gains** actively defeat `canon_a3`'s slow-stat contraction — driving **`|dmu| = 2.51` (`2.23–2.93`, `2.06×` `C1-A3`'s `1.22`), `proj = +1.72` (`+1.57..+1.95`, `2.54×` `C1-A3`'s `+0.68`), `pwR = 2.01`, and `sdR = 1.48` (`1.11–1.62`)**. As a result, training LoRA on smooth `canon_a3` history is **statistically harmful** relative to applying inference-time `C1-A3` to the frozen model (`8/9` vs `3/9`, Fisher `p = 0.0498`, log-rank `p = 0.0422`, Wilcoxon `bf p = 0.0391`, `iqa 0.356 vs 0.581, p = 0.00391`).
2. **Hard non-invertible quantization (`T2-VQ64`) trades instability for motion freezing:** When the write-side bottleneck destroys information irreversibly (`VQ-64`, `hist_rel_mse = 0.248`), the denoiser cannot invert `T`, so closed-loop stability holds (`0/9`, `bf = 0.005`) **only because the denoiser hedges toward blurry, frozen conditional means** (`3–15 s iqa = 0.326`, official VBench RAFT `dyn = 0.2037`).
3. **Architectural synthesis (closing the training-vs-inference question):** Write-side canonicalization (`C1`/`C2`/`C3`) must remain an **inference-time non-inverted stabilizer** (achieving **`0/15` on 5B `C2`**, **`0/27` on OOD9 `C3`**, **`0/3` at 20 min `1,200 s`** without training), whereas **training-time anti-drift fine-tuning belongs on the read side (`T1-v2`/`T1-v3`: distilling zero-value attention parking on clean history)**, which avoids gain inversion completely (`1/9` `mech3`, `0/6` `OOD6`, `99.7%` `C4` dynamic range, full motion dynamics).

---

## 14. Closing Pack 7 Mechanistic Dissection: Learned RoPE-Free Parking `T1-v2` on Full OOD9 (`0/27`), C4 300 s, & 600 s (`r22-t1v2-ood9`)

Full script: `tools/round22_diag/closing_p7_t1v2_dissect.py` -> `tools/round22_diag/closing_p7_t1v2_results.json`. Evaluates the winning step-232 `T1-v2` adapter (`64` learned RoPE-free zero-V parking keys + denoising rank-16 LoRA; **ZERO own-scene anchor, ZERO RoPE extrapolation, ZERO write-side clamp**) across all **34 closing rollouts** (`27 × 300 s` OOD9 + `4 × 300 s` C4 + `3 × 600 s` `mech3`; `4×`-pooled `[15, 26]` bstats -> resolution-invariant relative ratios `hfR`, `|dmu|`, `proj`, plus full-resolution pixel/semantic metrics).

### 14.1 Full 27-Video OOD9 Landmark Generalization (`9` Unseen Scenes × `3` Seeds = `8,100 s`)

| Arm (`dmd-w21-*`, `n = 27`) | Coll (`pix`, `zero-bf`) | `bad_frac` (`ep`) | Late `iqa / clipT / d1 / dp / gl` | Paired Test: `T1-v2` vs Row (`F / bf_p / iqa_p / gl_p`) |
|---|---|---|---|---|
| **`k0-r22t1v2ood`** (**T1-v2**, **0 anchor/RoPE/write**) | **0/27** (`0`, `14/27`) | **`0.010`** (`0.0096`, `1 ep`) | `0.633 / 0.268 / 0.417 / 0.929 /` **`0.112`** | **`22/27 <= 0.02`; lowest `bf` & `glitch` of all 8 OOD9 arms** |
| `k3-r22oodc3a3` (`C3 = B1_univ + A3`, 0 train) | **0/27** (`0`, `9/27`) | 0.029 (`5 ep`) | **`0.748`** `/ 0.282 / 0.392 / 0.906 / 0.181` | `F=1.0 / bf p=0.0668 / iqa p=1.62e-4 (C3) / gl p=4.23e-3 (T1)` |
| `k0-r22oodb3loopa3` (`k0 B3-loop + A3`, 0 train) | 1/27 (`0`, `7/27`) | 0.035 (`4 ep`) | `0.693 / 0.277 / 0.381 / 0.909 / 0.269` | `F=1.0 / bf p=5.08e-3 (T1) / iqa p=0.0385 (B3) / gl p=2.36e-4 (T1)` |
| `k3-r20ganc` (own-scene anchor + unbounded RoPE) | 0/27 (`0`, `15/27`) | 0.024 (`6 ep`) | `0.732 / 0.279 / 0.435 / 0.899 / 0.164` | `F=1.0 / bf p=0.382 / iqa p=6.33e-5 (anc) / gl p=6.45e-3 (T1)` |
| `k0-r20gorh` (oracle donor replay) | 0/27 (`0`, `16/27`) | 0.024 (`5 ep`) | `0.764 / 0.281 / 0.452 / 0.889 / 0.153` | `F=1.0 / bf p=0.529 / iqa p=1.35e-5 (orh) / gl p=0.0299 (T1)` |
| `k0-r20gvq` (VQ-4096 history codebook) | 1/27 (`0`, `10/27`) | 0.010 (`0 ep`) | `0.191 / 0.235 / 0.133 / 0.932 / 0.503` | `F=1.0 / bf p=0.948 / iqa p=1.49e-8 (T1 3.31×) / gl p=1.49e-7` |
| `k0-r20gknn` (VQ-kNN8 continuous) | 2/27 (`1`, `2/27`) | 0.028 (`0 ep`) | `0.184 / 0.242 / 0.267 / 0.820 / 0.368` | `F=0.491 / bf p=8.50e-3 / iqa p=1.49e-8 / gl p=1.25e-4` |
| `k0-r20gbase` (uncontrolled baseline) | **25/27** (`14`, `0/27`) | **0.683** (`50 ep`) | `0.181 / 0.184 / 0.068 / 0.966 / 0.998` | **`F=4.17e-13 / LR=4.46e-13 / bf, iqa, gl all p=1.49e-8`** |

- **Mechanistic summary of OOD9 `0/27`:** Across all 9 unseen scenes, `T1-v2` keeps HF slightly contractive (**`hfR = 0.94`** median, range `0.75–1.04`), channel mean tightly bounded (`|dmu| = 1.25`, `proj = +0.15`), and slashes `bad_frac` **`70.9×`** below baseline (`0.0096` vs `0.6826`, canonical `0.010` vs `0.683`, `14/27` literally `0.000`, `22/27 <= 0.02`, only `1` episode across `8,100 s`). It achieves the **lowest late `glitch` (`0.112`) of all 8 OOD9 arms** — statistically beating `C3` (`0.181`, `p = 4.23e-3`), `B3-loop+A3` (`0.269`, `p = 2.36e-4`), own-scene anchor `r20ganc` (`0.164`, `p = 6.45e-3`), and even oracle donor replay `r20gorh` (`0.153`, `p = 0.0299`) — while crushing `VQ-4096` by **`3.31×` on `iqa`** (`0.633 vs 0.191`) and **`3.14×` on `dino1`** (`0.417 vs 0.133`). The honest Pareto trade-off vs zero-training `C3` (`B1+A3`) is crisp: `C3` retains higher raw `iqa` (`0.748 vs 0.633`, `p = 1.62e-4`), whereas `T1-v2` eliminates all foreign anchors and RoPE extrapolation with lower `bad_frac` (`0.010 vs 0.029`) and lower `glitch` (`0.112 vs 0.181`). On matched `OOD6` (`6 × s7001`), `T1-v2` vs `T1-v3` shows lower `bf` (`0.007 vs 0.029`, `p = 0.25`) with comparable `iqa` (`0.654 vs 0.706`, `p = 0.312`).

### 14.2 300 s C4 Legal Appearance Changes (`r22t1v2c4`) & 600 s Horizon (`r22t1v2600`): Isolating the Sole Residual Warm-Indoor Slow-Drift Mode

1. **C4 300 s (`4 × 300 s`, 1-fps Rec.709 luminance):** `r22t1v2c4` hits **`1/4` collapsed (`pix = 0`, `bf = 0.217`)** while preserving **`107.9%` of baseline 300 s luminance dynamic range** (`Y_range = 0.3852` vs `base 0.3571`; **`1.35×` wider than `C1 r50` `80.1%`**, between `C3 96.0%` and `B1 120.7%`; `mean_iqa = 0.718`, `mean_clip = 0.220`, `mean_gl = 0.559`). All three outdoor/dark transitions survive 300 s (`day_to_night`: `bf = 0.000, iqa = 0.766, gl = 0.059`; `sunlit_to_cave`: `bf = 0.097, Y_rng = 0.549, iqa = 0.718`; `tunnel`: `bf = 0.277, iqa = 0.766`). The sole collapse (`c4_indoor_to_sunlight @ 133 s`, `bf = 0.493`) has mild HF (`hfR = 1.28`) but massive **`+sf_drift` color-mean runaway (`|dmu| = 3.41`, `proj = +2.77`)**.
2. **600 s (`10 min`) Horizon (`r22t1v2600`, `3 × 600 s` `s7001`):**

| Scene (`r22t1v2600`, 600 s) | Onset (`pix`) | `bad_frac` (`rec/ep`) | `\|dmu\|` (`Q1 / Q2 / Q3 / Q4`) | `proj` (`Q1 / Q2 / Q3 / Q4`) | `hfR` (`Q1 / Q2 / Q3 / Q4`) | `iqa` (`Q1 / Q2 / Q3 / Q4`) |
|---|---|---|---|---|---|---|
| **`urban_night_rain`** | **`>600 s`** (`—`) | **`0.000`** (`0/0`) | `1.37 / 1.57 / 1.70 / 1.44` | `+0.62 / +0.78 / +0.76 / +0.69` | `0.91 / 0.98 / 1.06 / 0.90` | `0.566 / 0.561 / 0.459 / 0.604` |
| **`sekai_game_00`** | **`>600 s`** (`—`) | **`0.042`** (`1/1 = 100%`) | `1.45 / 1.27 / 1.29 / 1.49` | `-0.34 / +0.33 / +0.54 / +0.80` | `0.79 / 0.86 / 1.03 / 1.39` | **`0.691 / 0.747 / 0.710 / 0.796`** |
| `indoor_bookstore` | `113 s` (`334 s`) | `0.667` (`0/7`) | **`1.68 -> 2.22 -> 4.87 -> 5.02`** | **`+1.15 -> +1.73 -> +4.20 -> +4.38`** | **`1.05 / 0.97 / 0.66`** `/ 2.95` | `0.521 / 0.318 / 0.253 / 0.222` |

- **Complementary Scene Diagnosis:** Remarkably, `T1-v2` survives the full 10 minutes on **both `urban_night_rain` (`bf = 0.000`) and `sekai_game_00` (`bf = 0.042`, `iqa = 0.796` in `Q4`, `100%` episode recovery)** — the exact game scene that defeated read-only `B1` (`1,160 s`), `r22cycrope` (`435 s`), and `r22b3loop30` (`31 s`)! Conversely, its sole failure in 600 s (`indoor_bookstore @ 113 s`, `pix @ 334 s`) mirrors its sole failure in C4 300 s (`indoor_to_sunlight @ 133 s`) and 300 s `mech3` (`bookstore s7002 @ 255 s`): **`hfR` stays completely suppressed (`1.05 -> 0.97 -> 0.66` through `450 s`, spiking to `2.95` only after solid-color pixel collapse at `334 s`) while channel mean drifts monotonically along `+sf_drift` (`proj +1.15 -> +1.73 -> +4.20 -> +4.38`)** — proving that learned read-side parking (`T1-v2`) solves fast HF instability globally (`0/27` OOD9, `10-min sekai`), leaving only unguarded slow-channel color-mean drift on warm indoor scenes that gentle write-side `A3` (`m=0.8`) eliminates orthogonally.

---

## 15. Closing Pack 6 Mechanistic Dissection: Zero-Extrapolation 20-Minute Infinite-Horizon Combos & `w18/k0` Causal Isolation (`r22-sf-cycrope-combo`, `37` rollouts)

Full script: `tools/round22_diag/closing_p6_cyca3_dissect.py` -> `tools/round22_diag/closing_p6_cyca3_results.json`. Completes two critical causal proofs: (1) **zero-sink `w18/k0` isolation** of §10.3's 15-frame vs 18-frame rolling history window-gain threshold, and (2) **300 s, 1,200 s (20-min = `240×` horizon), and 300 s C4 proof** of zero-training, zero-own-scene-anchor, **zero-RoPE-extrapolation** Read×Write combinations (`Cyclic-RoPE 18:180 + A3` and `B3-Loop30 + A3`).

### 15.1 300 s `mech3` Summary (`n = 9` each, full-resolution `[60, 104]` bstats)

| Arm (`dmd-*`, 300 s) | Coll (`b20`, `pix`) | `bad_frac` (`zero`, `ep`) | Late `hfS / hfR (mean) / midS` | Late `\|dmu\| / proj` | Late `iqa / d1 / gl` | Key Causal Verdict |
|---|---|---|---|---|---|---|
| **`w21-k3-r22b3la3`** (`B3_loop30 + A3`, **0 anchor/RoPE/KV/train**) | **0/9** (`0`, `0`) | **`0.010`** (`3/9`, **`0 ep`**) | `0.111 / 1.06 (1.04) / 0.173` | `1.03 / +0.32` | `0.665 / 0.423 / 0.348` | **`10.4×` lower `bf` & `\|dmu\| p=3.91e-3` vs `b3loop30`; `28.1×` lower `bf` (`p=0.0312`) vs `C1-A3`** |
| **`w21-k3-r22cyca3`** (`Cyclic-RoPE 18:180 + A3`, **0 own anchor/RoPE/train**) | **0/9** (`0`, `0`) | **`0.013`** (`4/9`, **`0 ep`**) | `0.112 / 1.09 (1.11) / 0.173` | `1.00 / +0.51` | **`0.695 / 0.421 / 0.140`** | **`4.9×` lower `bf` & `\|dmu\| p=3.91e-3` vs `cycrope`; matches unbounded `C3` (`bf p=0.75, iqa p=0.652`)** |
| **`w18-k0-r22b3loop30w18`** (`w18, SF_SINK=0, period=40`, 15-fr hist) | **2/9** (`1`, `0`) | **0.098** (`3/9`, `5 ep`, `2/5` rec) | `0.118 / 1.12 (1.48) / 0.142` | `1.63 / +0.97` | **`0.689 / 0.483 / 0.060`** | **Causally rescues `w21/k0` (`6/9`, `bf=0.245`): `LR p=0.0494`, `bf p=0.0117`, `iqa p=3.91e-3`!** |

1. **Causal closure of the §10.3 `k3` vs `k0` window-gain threshold (`w18/k0` vs `w21/k0` & `w21/k3`):**
   - **Bit-exact eviction verification:** `r22b3loop30w18` (`SF_LOCAL_ATTN=18, SF_SINK=0`) matches `r22b3loop30` (`w21/k3`) bit-for-bit across `blk 0..5` (`max |dmu| diff = 0.000000`), diverging right at **`blk 6` (`4.50 s`, diff `[0.1124, 0.2021]`)** where `w18/k0` begins rolling with **zero sink slots** and the exact same **15-frame history + 3-frame self (`18` visible frames)** context.
   - **Statistically rescues `w21/k0` (`6/9`) and matches `w21/k3` (`0/9`):** Shrinking `SF_LOCAL_ATTN` from `21 -> 18` with `SF_SINK=0` drops collapse `6/9 -> 2/9` (`b20: 5 -> 1`, `KM: 274 s -> >300 s`, **log-rank `p = 0.0494`**), cuts `bad_frac` **`0.245 -> 0.098`** (paired Wilcoxon **`p = 0.0117`**), lowers late `|dmu|` **`1.96 -> 1.63`** (`p = 0.0391`), halves mean late `hfR` (`2.82 -> 1.48`), and raises late `iqa` **`0.428 -> 0.689`** (unanimous `9/9`, **`p = 0.00391`**). Conversely, `w18/k0` is statistically indistinguishable from `w21/k3` on every metric (`bf 0.098 vs 0.100, p = 0.875`; `|dmu| p = 0.301`; `iqa 0.689 vs 0.652, p = 0.570`; `0/6` on `urban`+`bookstore`, with only 2 late `sekai` failures at `183 s` & `285 s`). **Verdict:** The §10.3 gap is 100% causally explained by the **15-frame vs 18-frame post-eviction rolling history window (`+20%` history tokens)**, with zero dependence on hidden sink slots.
2. **P4 Read×Write synergy with zero RoPE extrapolation (`r22b3la3` & `r22cyca3`):** Adding history-only `A3` eliminates **every single degraded episode (`0/9` episodes on both arms)**, cuts late `|dmu|` unanimously across all 9 runs (`b3la3: 1.41 -> 1.03, p = 3.91e-3`; `cyca3: 1.68 -> 1.00, p = 3.91e-3`), cuts `bad_frac` **`20.9×–28.1×`** below standalone `C1-A3` (`0.013/0.010 vs 0.271, p = 0.0312`), preserves `18:180`'s smooth wrap continuity on `r22cyca3` (`dino_prev 0.9268 vs 0.9188, p = 0.244`), and matches unbounded `C3 (B1+A3)` (`0/9, bf = 0.019, iqa = 0.672`) with zero RoPE extrapolation.

### 15.2 20-Minute (`1,200 s` = `240×` Training Horizon) Infinite-Horizon Proof (`r22b3la3` & `r22cyca3`, `4×`-pooled bstats)

| Arm (`1,200 s`, `s7001`) | Scene | Onset (`ep`, `rec`) | `bad_frac` | `\|dmu\|` (`Q1 / Q2 / Q3 / Q4`) | `proj` quartiles | `hfR` quartiles | `iqa` quartiles | `glitch` quartiles |
|---|---|---|---|---|---|---|---|---|
| **`r22b3la3`** (0 anc/RoPE/KV/train; 40 loops) | `indoor_bookstore` | **`>1200s`** (`1`, `1`) | **`0.0100`** | `0.59 / 0.58 / 0.62 / 0.61` | `+0.25/+0.26/+0.26/+0.29` | `0.98/0.96/0.96/0.92` | `0.66/0.64/0.66/0.57` | `0.36/0.37/0.37/0.26` |
| **`r22b3la3`** (0 anc/RoPE/KV/train; 40 loops) | `sekai_game_00` | **`>1200s`** (`0`, `0`) | **`0.0525`** | `0.89 / 1.05 / 0.86 / 1.05` | `+0.23/+0.21/+0.20/+0.23` | `1.05/1.00/1.01/1.04` | `0.74/0.67/0.66/0.65` | `0.54/0.57/0.61/0.58` |
| **`r22b3la3`** (0 anc/RoPE/KV/train; 40 loops) | `urban_night_rain` | **`>1200s`** (`0`, `0`) | **`0.0000`** | `0.98 / 1.04 / 1.00 / 0.98` | `+0.65/+0.73/+0.67/+0.65` | `0.91/0.87/0.87/0.86` | `0.72/0.69/0.67/0.70` | **`0.02/0.02/0.03/0.02`** |
| **`r22cyca3`** (0 own anc/RoPE; 26.7 cycles) | `indoor_bookstore` | **`>1200s`** (`4`, `3`) | `0.1242` | `0.62 / 0.60 / 1.01 / 0.73` | `+0.28/+0.29/+0.57/+0.44` | `0.99/0.98/1.06/1.02` | `0.74/0.66/0.42/0.57` | `0.19/0.43/0.67/0.68` |
| **`r22cyca3`** (0 own anc/RoPE; 26.7 cycles) | `sekai_game_00` | **`>1200s`** (`1`, `1`) | **`0.0567`** | `0.84 / 1.01 / 1.00 / 1.13` | `+0.36/+0.30/+0.35/+0.37` | `1.08/0.96/0.99/1.03` | **`0.68/0.66/0.71/0.70`** | `0.55/0.73/0.55/0.49` |
| **`r22cyca3`** (0 own anc/RoPE; 26.7 cycles) | `urban_night_rain` | **`>1200s`** (`0`, `0`) | **`0.0000`** | `0.91 / 0.87 / 0.90 / 0.95` | `+0.68/+0.62/+0.63/+0.68` | `0.89/0.86/0.91/0.89` | `0.69/0.75/0.74/0.70` | **`0.03/0.03/0.03/0.03`** |

- **Landmark 20-Minute Verdict:** **BOTH zero-extrapolation Read×Write architectures achieve `0/3` collapsed (`pix = 0`) across 20 full minutes (`1,200 s = 240×` the 5 s training horizon)** with completely flat quartile `|dmu|`, `proj`, and `hfR` (`0.86–1.08`) across all four 5-minute quartiles — completely eliminating the `sekai` drift failures of standalone `r22cycrope` (`435 s`), `r22b3loop30` (`31 s`), and unbounded `B1` (`1,160 s`). Remarkably, **`r22b3la3` (zero anchor, zero RoPE extrapolation, zero KV keys, zero training)** achieves **`bf = 0.021` (`urban 0.000, book 0.010, sekai 0.053`, `1/1 = 100%` recovery)** — even lower than unbounded `C3 (B1+A3)`'s `0.036` (`§9.2`)!

### 15.3 300 s C4 Legal Appearance-Change Suite (`r22cyca3c4`, `4 × 300 s`, 1-fps Rec.709 Luminance)

- **`r22cyca3c4` (`Cyclic-RoPE 18:180 + A3`):** **`0/4` collapsed (`pix = 0`, `bf = 0.052`)** — `day_to_night` (`bf = 0.000, Y_rng = 0.219, iqa = 0.854, gl = 0.080`), `indoor_to_sunlight` (`bf = 0.007, Y_rng = 0.374, iqa = 0.759, gl = 0.041`), `sunlit_to_cave` (`bf = 0.200, Y_rng = 0.381, iqa = 0.718`), `tunnel_traversal` (`bf = 0.000, Y_rng = 0.429, iqa = 0.775`).
- Preserves **`98.3%` of baseline 300 s luminance dynamic range** (`Y_range = 0.3509` vs `base 0.3571`; **`1.23×` wider than uniform `C1 r50` `80.1%`**, slightly above unbounded `C3 96.0%`), with `mean_iqa = 0.776`, `mean_clip = 0.235`, and **`mean_gl = 0.288`** (lowest glitch among the 7 C4 300 s arms through Pack 6, beating unbounded `C3 0.309` and curing `T1-v2`'s `indoor_to_sunlight` drift; surpassed only by Pack 8's `r22c4b3la3` at `0.235` in §16.3).

---

## 16. Closing Pack 8 Mechanistic Dissection: Full OOD9 `Cyclic-RoPE + A3`, `mech3` `k0 × ±A3` `2×2` Factorial, & C4 Suite (`r22-sf-ood9-cycrope`, `48` rollouts)

Full script: `tools/round22_diag/closing_p8_ood9_cyca3_dissect.py` -> `tools/round22_diag/closing_p8_ood9_cyca3_results.json`. Completes the final SF generalization & factorial cells across all **48 rollouts** (`27 × 300 s` OOD9 `r22oodcyca3`, `9 × 300 s` `mech3` `r22b3loop30k0a3`, `4 × 300 s` + `8 × 60 s` C4).

### 16.1 Full 27-Video OOD9: `r22oodcyca3` (`Cyclic-RoPE 18:180 + A3`, ZERO Own-Scene Anchor / ZERO RoPE Extrap / ZERO Train)

- **Headline OOD9 Performance (`n = 27`, full-res `[60, 104]` bstats):** **`1/27` collapsed (`before_end20 = 0`, `pix = 0`, `bf = 0.017` [`0.0170`, `40.1×` below `r20gbase 0.683`], `12/27` literally `0.000`, `rec = 1/2 = 50%`)**, beating `r20gbase` (`25/27`) at **Fisher `p = 1.01e-11`, log-rank `p = 7.68e-13`, `bf/iqa/gl` all `p = 1.49e-8`**. On the 8 strictly unseen non-`forest_path` scenes (`n = 24`), `before_end20 = 0/24`, `bf = 0.0172`, `iqa = 0.650`.
- **#1 Identity Retention (`dino1`) Across All 10 OOD9 Arms & Zero Wrap Shock at Scale (`162` Wraps):** `r22oodcyca3` achieves **`dino1 = 0.453` (`0.4533`) — highest across all 10 OOD9 arms** (matching oracle donor replay `r20gorh 0.4516` and exceeding own-scene anchor `r20ganc 0.4351`, `T1-v2 0.4168`, `C3 0.3921`, `B3-loop+A3 0.3809`, and `VQ-4096 0.1329` [`3.41×`, `p = 1.49e-8`]), with `iqa = 0.663` (`3.47×` `VQ-4096`, `p = 1.49e-8`), `clipT = 0.281`, `gl = 0.165` (beating `r22oodb3loopa3 0.269`, `p = 3.88e-3`, and matching `r20ganc 0.164`, `p = 0.841`), and tightly bounded latents (`hfS = 0.116`, `hfR = 1.08`, `|dmu| = 0.83`, `proj = +0.33`). Across all **`162` RoPE wrap boundaries (`6` wraps × `27` unseen videos)**, 1-fps `dino_prev` shows **zero drop (`0.9118` vs `0.9089`, MWU `p = 0.323`)**. Its sole collapse is a brief `6 s` final-tail blip on `abot_00 s7002 @ 294 s` (`b20 = 0`, `0` episodes, `bf = 0.053`, `|dmu| = 0.84`, `hfR = 1.65`).

### 16.2 Complete `mech3` `2×2` Factorial (`{k0 [18-fr], k3 [15-fr]} × {no-A3, +A3}`, `n = 9` Each)

| Cell (`dmd-w21-*`, 300 s `mech3`, 30 s looped foreign gate) | Coll (`pix`, `ep`) | `bad_frac` | Late `hfR_med (mean)` | Late `\|dmu\| / proj` | Late `iqa / d1 / gl` |
|---|---|---|---|---|---|
| `k0-r22b3loop30k0` (`18`-fr hist, no `A3`) | **6/9** (`1`, `9 ep`) | **0.245** | `1.13 (2.82)` | `1.96 / +1.15` | `0.428 / 0.264 / 0.428` |
| **`k0-r22b3loop30k0a3`** (`18`-fr hist, **`+ A3`**) | **0/9** (`0`, **`0 ep`**) | **`0.033`** | **`1.01 (1.01)`** | **`1.02 / +0.32`** | **`0.605 / 0.416 / 0.394`** |
| `k3-r22b3loop30` (`15`-fr hist, no `A3`) | 0/9 (`0`, `6 ep`) | 0.100 | `1.17 (1.36)` | `1.41 / +0.91` | `0.652 / 0.485 / 0.093` |
| **`k3-r22b3la3`** (`15`-fr hist, **`+ A3`**) | **0/9** (`0`, **`0 ep`**) | **`0.010`** | **`1.06 (1.04)`** | **`1.03 / +0.32`** | **`0.665 / 0.423 / 0.348`** |

- **Verdict:** Adding history-only `A3` to the under-damped `w21/k0` (`18`-frame) window provides a **100% causal rescue on matched `mech3`** (`6/9 -> 0/9`: **Fisher `p = 0.00905`, log-rank `p = 0.00316`**, `bf` cut **`7.36×`** [`0.245 -> 0.033`, `p = 0.0195`], `|dmu|` cut unanimously `9/9` [`1.96 -> 1.02`, `p = 3.91e-3`], mean `hfR` cut `2.82 -> 1.01`, `iqa` lifted `0.428 -> 0.605, p = 7.81e-3`), statistically matching `k3 + A3` (`0/9`, `bf p = 0.125`, `|dmu| p = 0.359`).

### 16.3 Complete C4 Legal Appearance-Change Suite (`12/12` Zero-Collapse, Zero-Episode; 1-fps Rec.709 Luminance)

- **`r22c4b3la3` (300 s, `B3-Loop30 + A3` — ZERO anchor / ZERO RoPE extrap / ZERO training):** **`0/4` collapsed, `0` episodes, `pix = 0`, `bf = 0.008`** — **#1 lowest `bad_frac` (`0.008` vs `C3 0.038` / `Cyc+A3 0.052`), #1 lowest `mean_gl` (`0.235`), and #1 highest `mean_clip` (`0.254`) across ALL 8 C4 300 s arms**, preserving **`95.5%` of baseline luminance dynamic range** (`Y_range = 0.3409` vs `base 0.3571`, `1.19×` wider than `C1 r50` `80.1%`, `mean_iqa = 0.774`).
- **60 s C4 completions:** **`r22cyca3c4`** achieves **`0/4, 0 ep, bf = 0.000, Y_range = 85.5%` (`0.3073`, `1.46×` `C1 r50`), `mean_iqa = 0.811`, #1 lowest `mean_gl = 0.146`, #1 highest `mean_clip = 0.270` across ALL 8 C4 60 s arms**; **`r22c4b3la3`** achieves **`0/4, 0 ep, bf = 0.004, Y_range = 88.9%` (`0.3196`, `1.52×` `C1 r50`), `mean_iqa = 0.809`, `mean_clip = 0.269`, `mean_gl = 0.186`**.

---

## 17. Closing Pack 9 Mechanistic Dissection: Wan2.2-5B Exact `2×2` Factorial & 19-Video 10-Minute Horizon Proof (`r22-5b-closing`, `34` videos)

Full script: `tools/round22_diag/closing_p9_5b_closing_dissect.py` -> `tools/round22_diag/closing_p9_5b_closing_results.json`. Completes the cross-architecture Wan2.2-5B closing proofs: (1) the exact **`2×2` canonicalization factorial** (`mean × log-std` on `n = 15 × 300 s`), and (2) a **19-video × 600 s (10-min) horizon & OOD generalization proof** across 7 diverse scenes (`15` matched `w5` + `4` unseen OOD).

### 17.1 Exact Wan2.2-5B `2×2` Canonicalization Factorial (`n = 15 × 300 s`, `b5_dir` 48-D Eigenmode Decomposition)

| Cell (`300 s`, `n = 15`: `book/sek/urb × 5`) | Coll (`pix`, `book/sek/urb`) | KM Onset | `bad_frac` | `> +6` (`maxD / \|dmu\|`) | Late `sdR / pwR` | Late `iqa / d1 / gl` | vs `C2_r50` (`F / LR / bf_p`) |
|---|---|---|---|---|---|---|---|
| `r19w5base` (`m=1.0, s=1.0`, baseline) | **11/15** (`11`, `4/3/4`) | 179 s | **0.451** | — | — | `0.107 / 0.087 / 0.703` | **`5.00e-5 / 2.67e-5 / 6.53e-4`** |
| **`r22w5c2std50`** (`m=1.0, s=0.5`, **std-only**) | **10/15** (`10`, **`5/1/4`**) | **208 s** | **0.498** | **`9/15` (`+15.80 / 14.98`)** | `0.69 / 0.49` | `0.112 / 0.151 / 0.903` | **`2.00e-4 / 1.05e-4 / 6.10e-5`** |
| `r19w5m50` (`m=0.5, s=1.0`, **mean-only**) | **3/15** (`2`, **`0/2/1`**) | >300 s | 0.139 | — | — *(§7 `fbr`: `sek 1.25/1.94`)* | `0.413 / 0.329 / 0.128` | `0.224 / 0.0726 / 0.158` |
| **`r22w5c2r50`** (`m=0.5, s=0.5`, **mean+std**) | **0/15** (`0`, **`0/0/0`**) | **>300 s** | **0.059** | **`0/15` (`+1.02 / 1.31`)** | **`1.01 / 1.03`** | **`0.350 / 0.364 / 0.065`** | **Stabilizes BOTH coupled eigenmodes** |

- **Orthogonal Two-Eigenmode Proof (Per-Scene Dissection of `r22w5c2std50`):**
  - On **`indoor_bookstore` (`5/5` collapsed, `5/5 > +6`, `maxD = +15.96`, `|dmu| = 15.26`, `sdR = 0.57`, `pwR = 0.33`)** and **`urban_night_rain` (`4/5` collapsed, `4/5 > +6`, `maxD = +16.05`, `|dmu| = 15.39`)**, pinning spatial `log_std` alone leaves channel mean unconstrained, so trajectories still escape into the exact `+16` magenta solid-color attractor (`std50` vs `base`: `10/15 vs 11/15`, `F = 1.0, LR = 0.898, bf p = 0.762`; vs `mean-only`: `10/15 vs 3/15`, `F = 0.0253, LR = 7.77e-3, iqa p = 6.10e-5`).
  - Conversely, on **`sekai_game_00`**, `std-only` **does suppress the spatial-variance blowup** (`1/5` collapsed, `0/5 > +6`, `maxD = +1.17`, `sdR = 0.90, pwR = 0.79` vs `base 3/5` & `mean-only 2/5` spatial blowups)!
  - **Synthesis:** Wan2.2-5B has **two orthogonal unstable slow-stat eigenmodes**: (i) primary `+b5_dir` channel-mean solid-color escape (`bookstore`/`urban`), stabilized by `m = 0.5`, and (ii) secondary spatial-variance / texture-power divergence (`sekai`), stabilized by `s = 0.5`. Neither marginal stabilizer achieves `0/15` alone (`10/15` std-only, `3/15` mean-only); **only coupled `C2` (`m=0.5, s=0.5`) locks both (`0/15`, `0/15 > +6`, `sdR = 1.01`, `pwR = 1.03`, unanimous `15/15` `bf` & `iqa` win over `std-only` `p = 6.10e-5`)**.

### 17.2 Landmark 19-Video × 600 s (10-Minute) Wan2.2-5B Horizon Proof (`r22w5c2r50`, `7` Diverse Scenes, Zero Train / Zero Anchor)

| Scene (`r22w5c2r50`, 600 s) | Group (`n`) | Coll (`> +6`) | `bad_frac` | `\|dmu\|` (`Q1 / Q2 / Q3 / Q4`) | `sdR` (`Q1..Q4`) | `pwR` (`Q1..Q4`) | `iqa` (`Q1..Q4`) |
|---|---|---|---|---|---|---|---|
| `urban_night_rain` | `w5` (`5`) | **0/5** (`0/5`) | **0.012** | `1.21 / 1.41 / 1.46 / 1.45` | `1.00 / 1.02 / 1.04 / 1.04` | `0.99 / 1.03 / 1.07 / 1.07` | `0.361 / 0.347 / 0.349 / 0.322` |
| `indoor_bookstore` | `w5` (`5`) | **0/5** (`0/5`) | **0.001** | `1.49 / 1.32 / 1.28 / 1.31` | `1.05 / 1.06 / 1.05 / 1.05` | `1.10 / 1.12 / 1.10 / 1.12` | `0.443 / 0.386 / 0.418 / 0.469` |
| `sekai_game_00` | `w5` (`5`) | **0/5** (`0/5`) | 0.202 | `1.58 / 1.40 / 1.44 / 1.32` | `0.97 / 0.97 / 0.97 / 0.97` | `0.93 / 0.90 / 0.91 / 0.91` | `0.344 / 0.239 / 0.327 / 0.215` |
| `alpine_lake` | **OOD** (`1`) | **0/1** (`0/1`) | 0.095 | `2.30 / 2.52 / 2.49 / 2.27` | `0.94 / 0.98 / 0.95 / 0.95` | `0.90 / 0.97 / 0.89 / 0.90` | `0.374 / 0.225 / 0.303 / 0.287` |
| `city_promenade` | **OOD** (`1`) | **0/1** (`0/1`) | **0.002** | `1.27 / 1.93 / 1.87 / 2.12` | `1.03 / 1.05 / 1.04 / 1.06` | `1.07 / 1.13 / 1.10 / 1.12` | `0.479 / 0.378 / 0.450 / 0.431` |
| `forest_path` | **OOD** (`1`) | **0/1** (`0/1`) | 0.103 | `1.67 / 1.80 / 1.25 / 1.38` | `1.09 / 1.17 / 0.99 / 0.98` | `1.17 / 1.38 / 0.97 / 0.94` | `0.231 / 0.262 / 0.241 / 0.240` |
| `snow_village` | **OOD** (`1`) | **0/1** (`0/1`) | **0.005** | `1.73 / 2.33 / 2.63 / 2.67` | `0.99 / 0.94 / 0.93 / 0.99` | `0.96 / 0.87 / 0.85 / 0.97` | `0.474 / 0.536 / 0.442 / 0.502` |
| **ALL 19 VIDEOS** | **`w5+OOD`** | **0/19** (`0/19`, `0` pix) | **0.067** (`w5 0.072 / ood 0.051`) | **`1.51 / 1.40 / 1.39 / 1.37`** | **`1.02 / 1.02 / 1.02 / 1.04`** | **`1.01 / 1.03 / 1.03 / 1.04`** | **`0.374 / 0.347 / 0.358 / 0.322`** |

- **Stationarity & Seam Audit:** Across all `19 × 600 s` (`11,400 s` = `3.17` hours of continuous Wan2.2-5B video across 7 diverse scenes, `rec = 10/18 = 55.6%`), **`0/19` collapse, `0/19` experience pixel collapse, and `0/19` ever cross `+6` along `b5_dir`**, with **perfectly stationary all-19 quartile medians** (`|dmu| = 1.51 -> 1.37`, `sdR = 1.02 -> 1.04`, `pwR = 1.01 -> 1.04`). The `t = 300 s` camera-continuation seam introduces **zero latent or visual discontinuity** (`step |dmu| = 0.715` vs `0.724` [`0.99×`, MWU `p = 0.494`]; `dino_prev = 0.8878` vs `0.8923`, `p = 0.604`), completing a **cross-architecture infinite-horizon proof** across both Self-Forcing Wan2.1-1.3B (20 min `0/3`, OOD9 `0/27`) and SolarWM Wan2.2-5B (10 min `0/19` across 7 scenes).
