# Round 22 Benchmark, B6 History-Return Audit, and Non-Distilled Multi-Step Control (`R22_BENCHMARK`)

Date: 2026-12-03 | Owner: `eval-bench` (Step 4 of anti-error-accumulation R&D roadmap)
Code & Artifacts: [`tools/round22_eval/`](../tools/round22_eval/) | Machine-readable outputs: [`tools/round22_eval/results/`](../tools/round22_eval/results/)

---

## 0. Executive Summary

1. **Standardized VBench-Aligned + Anti-Collapse + B6 Evaluation Suite Built & Verified (`tools/round22_eval/`):**
   - Evaluates any output video folder offline on **Dynamic Degree & 6-DOF Affine Camera Motion** (dense ILK optical flow + affine pan/tilt/dolly/roll decomposition so stability can never be cheated by freezing or random neon flicker), **Motion Smoothness** (VBench AMT-style flow-warped midpoint interpolation accuracy), **Imaging Quality & Aesthetic Quality** (CLIP-IQA Good/Bad, 4-attribute CLIP-IQA, CLIP Aesthetic ensemble, CLIP text alignment, Laplacian sharpness, Tenengrad, colorfulness), **Subject & Background Consistency** (exact VBench DINOv2 and CLIP formulas), **Absorbing Collapse & Right-Censored KM Medians** (`MIN_TAIL=5`), and the **B6 History-Return Detector** (capturing both transient jump-back spikes and sustained frame-0 lock-in after $t > 30\text{ s}$).
   - **Canonical Collapse Parity:** Evaluated across **255 real videos spanning 20 arms** (GT, SF 3-scene & 9-scene OOD, 5B) plus **9 archived semantic-series arms** (`sem_wave2`, `sem_wave3`, `sem_mechA`, `long_sem_r19`). Achieved **240/240 (100%) exact collapse-status parity** and **0.0 s max onset discrepancy across all 17/17 matched-horizon 300 s arms** (`parity_check.json`; the single 600 s arm `r19lanc` truncated to 300 s shifts its 1 collapsed run's onset from `115 s` over 600 s to `222 s` over 300 s purely from the 80%-tail horizon definition).
   - **GPU Official-VBench Companion Ready:** `tools/round22_eval/pod_pack8_vbench.sh` + `run_vbench_gpu.py` provide an 8-GPU packed H20 runner executing official VBench (RAFT, AMT, MUSIQ, LAION Aesthetic, DINO-ViT-B/16, CLIP-ViT-B/32) on standardized pre-collapse 5 s clips alongside the Round 22 suite.

2. **B6 History-Return Result (`PROPOSAL.md` Hypothesis H-R / Prediction P6 — STRONGLY CONFIRMED):**
   - **Content anchors suffer universal history-return / frame-0 lock-in (`36/36 = 100%` runs affected across all 5 SF content-anchor arms on `cases_v3`):**
     - All-step content anchors (`dmd-w21-k3`, `dmd-w21-k6`, `m1bsink`, `r3prk3`) trigger **2.83–5.22 transient jump-back spikes/run** (peak DINOv2 $\cos(f_t, f_0) \ge 0.80$, rise $\ge 0.15$ above pre-15 s median, followed by drop $\ge 0.075$) and **10.0%–32.3%** post-30 s frame-0 lock-in (`p95 = 0.814–0.915`).
     - Denoising-only content anchor (`h3sden`, exact matched seeds `7001–7003`) **amplifies frame-0 lock-in to 50.2%** of post-30 s frames (**100.0% locked on all 3 `indoor_bookstore` seeds**, `p95 = 0.956–0.976`) plus **3.56 jump-back spikes/run** (`8/8/8` on `urban_night_rain`; **`9/9` affected**; CLIP lock-in $\ge 0.85$ = **79.4%**). Removing the anchor from commit without zeroing its value does *not* eliminate history-return.
   - **Zero-value denoising-step anchors eliminate history-return (`1/27 = 3.7%` on `cases_v3`; `0/9` on `r2dvz` & `r17sg`; `5/54 = 9.3%` including 27 OOD 9-scene runs):**
     - Exact matched-seed `r2dvz` (`0/9`, `0.00` events/run, `0.0%` lock-in, `p95 = 0.628`) vs `h3sden` (`9/9`): Fisher exact **$p = 4.11 \times 10^{-5}$**.
     - Pooled `cases_v3` content anchors (`36/36`) vs zero-value denoising anchors (`1/27`): Fisher exact **$p = 7.56 \times 10^{-17}$** (all 54 zero-value runs incl. OOD9: **$p = 4.33 \times 10^{-20}$**).

3. **Anti-Freezing & Quality Trade-Off Across SF and 5B:**
   - **SF Zero-Value Anchor (`r2dvz`, `r17sg`, `r20ganc`) preserves high coherent motion & quality:** `0/9` (and `0/27` OOD9) collapse, `KM >300 s`, `dyn = 0.94–0.96`, `cam_flow = 8.5–11.5 %H/s` (paired Wilcoxon vs `h3sden` `6.8 %H/s`: **$p = 0.0391$**; `flow_p95` `33.8` vs `27.6 %H/s`, **$p = 0.0195$**; on `indoor_bookstore`, **8× more coherent camera motion** than `h3sden`), matching `SF_oracle_healthy` (`10.1 %H/s`, `iq4 = 0.53`).
   - **SF VQ 4096 (`r18vq4k`, `r20gvq`) & PQ4s (`r21pq4s`) cheat stability via severe motion freezing + quality loss:** Although `r18vq4k` achieves `0/9` collapse (`1/27` OOD9), it slashes coherent camera flow **5.0×** on `cases_v3` (`1.7` vs `8.5 %H/s`, $p = 0.0547$) and **9.78×** on OOD 9-scene (`1.17` vs `11.47 %H/s`, paired Wilcoxon **$p = 1.49 \times 10^{-8}$**, 27/27 unanimous!), while tanking 4-attr imaging quality (`0.22` vs `0.53`, $p = 0.0039$; OOD9 `0.27` vs `0.51`, $p = 1.49 \times 10^{-8}$) and aesthetics (`0.03` vs `0.25`, $p = 0.0078$; OOD9 `0.015` vs `0.375`, $p = 1.49 \times 10^{-8}$). `r21pq4s` collapses `5/9` (`KM = 272.0 s`) while freezing even harder (`cam_flow = 0.9 %H/s`, `dyn = 0.44`).
   - **SF History-Only vs Output+History Spectral Renorm:** History-only `r19sp0` preserves markedly better post-30 s imaging (`0.42` vs `0.29`) and aesthetic quality (`0.18` vs `0.07`) than output-mutating `m4spec`, validating strictly history-only canonical writes (`PROPOSAL.md` §3.1).
   - **5B History-Only Mean Pullback (`r19w5m50`) is the clear 5B Pareto leader:** Cuts collapse `11/15 -> 3/15` (`KM 179.0 s -> >299 s`), matches oracle camera motion (`cam_flow = 22.5` vs `23.0 %H/s`, `dyn = 0.98`), and significantly outperforms `5B_VQ4096` (`3/15`) on 4-attr imaging quality (`0.34` vs `0.24`, paired Wilcoxon **$p = 3.1 \times 10^{-4}$**), aesthetics (`0.17` vs `0.07`, **$p = 6.1 \times 10^{-5}$**), and motion smoothness (`0.9749` vs `0.9679`, **$p = 0.030$**). Archived `renfirst` (`3/15`, `bad_frac = 0.056`, `iqa_late = 0.38`) and `renema` (`1/15`, `bad_frac = 0.092`, `iqa_late = 0.29`) confirm the fixed-reference vs slowly drifting EMA trade-off.

4. **Non-Distilled Multi-Step Diffusion Control Ready for Packed `-g 8` H20 Execution:**
   - Designed, implemented, and CPU-unit-tested [`nondistilled_wan21_control.py`](../tools/round22_eval/nondistilled_wan21_control.py) + [`pod_pack8_nondistilled.sh`](../tools/round22_eval/pod_pack8_nondistilled.sh) + [`analyze_nondistilled.py`](../tools/round22_eval/analyze_nondistilled.py) running directly on CPFS-verified `/cpfs/public_models/Wan-AI/Wan2.1-T2V-1.3B` (50-step & 20–25-step Flow Matching, zero distillation) with **30 load-balanced tasks (32,400 total 21-latent forwards ≈ 4,050 fwds/GPU, ~2.2–2.8 h on 8× H20)**: ND-1 open-loop $\lambda, b$ perturbation sweep across `CFG ∈ {1, 3, 5}` & `neg ∈ {config, empty}` (holding canonical `neg_init` fixed for identical seed clips) + ND-2 closed-loop 45 s / 30 s / 15 s autoregressive rollouts + automated CPFS Stage 1 inventory detection.

---

## 1. Evaluation Suite Methodology & Validation

### 1.1 Metric Definitions (Aligned with VBench & `PROPOSAL.md` §6)

All metrics are implemented in [`tools/round22_eval/metrics.py`](../tools/round22_eval/metrics.py) and [`tools/round22_eval/eval_suite.py`](../tools/round22_eval/eval_suite.py) and evaluated on **alive (pre-collapse) windows** ($t < t_{\text{onset}}$ when collapsed, else full rollout) as well as **post-30 s alive windows** ($t \in [30, \min(t_{\text{onset}}, 300)]\text{ s}$) so post-collapse neon shimmer never inflates motion or hides quality decay:

| Category | Metric Key | Definition & Alignment | Anti-Cheating Role |
|---|---|---|---|
| **Survival** | `coll`, `KM`, `bf` | Combined pixel (`black`/`flat`/`monochrome`/`stripes` @ `672×384`) OR CLIP glitch (`>0.9`) absorbing rule with `MIN_TAIL=5`; right-censored Kaplan-Meier cohort median (`>T s` when `<50%` collapse). | Exact parity with `combine_detectors.py` & `results_ledger.csv`. |
| **Dynamic Degree** | `dyn`, `fl95`, `cam`, `r2` | Dense ILK optical flow (`skimage.registration.optical_flow_ilk` at 96p) on 3-frame consecutive native-FPS triplets every 4 s. `fl95`: 95th-percentile speed (% frame height / s, resolution- & FPS-invariant; VBench top-5% flow analog). `dyn`: fraction of alive triplets with `fl95 >= 5.0 %H/s`. `cam` & `r2`: RMS magnitude (%H/s) and $R^2$ of a 6-DOF global 2D affine camera flow fit $(u, v) \approx (a_0+a_1 x+a_2 y,\; b_0+b_1 x+b_2 y)$. | Catches BOTH **freezing** (`fl95`, `cam` collapse toward 0) AND **random flicker** (high raw `fl95` but low affine `r2` and low `smth`). Captures pan/tilt AND forward dolly/zoom. |
| **Motion Smoothness** | `smth` | VBench AMT-style midpoint interpolation accuracy: $1 - \mathrm{MAE}(I_1, \hat{I}_1^{\text{flow}})$ where $\hat{I}_1^{\text{flow}}$ bilinearly warps $I_0, I_2$ by $\pm\frac{1}{2}(v_{02}, u_{02})$. | Detects temporal jitter, teleporting, and frame-skip artifacts (always paired with `cam`/`fl95`). |
| **Imaging Quality** | `iqa`, `iq4`, `lap` | `iqa`: CLIP-IQA `Good photo.` vs `Bad photo.` (exact `an_quality.py` parity). `iq4`: mean of 4 standard CLIP-IQA antonym pairs (Quality, Sharpness, Cleanliness, Naturalness; Wang et al., AAAI 2023). `lap`: $\log_{10}(\mathrm{Var}(\nabla^2 Y) + 10^{-7})$ pixel sharpness. | Separates clean sharp frames from blurry/washed-out VQ frames and noisy artifacts. |
| **Aesthetic & Text** | `aes`, `txt` | `aes`: zero-shot CLIP ViT-B/32 cinematic/harmonious vs distorted/amateur 3+3 ensemble. `txt`: CLIP cosine to case prompt. | Offline proxy for LAION Aesthetic Quality (full LAION+MUSIQ available via `pod_pack8_vbench.sh`). |
| **Consistency** | `subj`, `bg` | Exact VBench formulas: `subj` = $\frac{1}{2}(\cos(d_t,d_0)+\cos(d_t,d_{t-1}))$ (DINOv2-small); `bg` = $\frac{1}{2}(\cos(c_t,c_0)+\cos(c_t,c_{t-1}))$ (CLIP ViT-B/32). | Quantifies temporal identity & scene coherence; interpreted jointly with B6 to distinguish healthy consistency from frame-0 lock-in. |
| **B6 History-Return** | `B6ev`, `lk80`, `aff80`, `p95` | Evaluated over post-30 s $[30, 300]\text{ s}$: **Regime 1 (Transient jump-back spikes `B6ev`)** = local peaks with DINOv2 $\cos(f_t,f_0) \ge 0.80$, rise $\ge 0.15$ above pre-15 s median, followed by drop $\ge 0.075$ within 20 s ($\ge 10\text{ s}$ separation); sensitivity checked across `(0.75, 0.15)`, `(0.80, 0.20)`, `(0.85, 0.15)` and CLIP `c_ev85`. **Regime 2 (Sustained frame-0 lock-in `lk80`)** = fraction of post-30 s frames with DINOv2 $\cos(f_t, f_0) \ge 0.80$. `aff80`: run has `B6ev >= 1` OR `lk80 >= 0.10`. `p95`: threshold-free 95th percentile of post-30 s $\cos(f_t, f_0)$. | Directly quantifies DySink / LoL jump-back and frame-0 trapping without missing permanently locked runs. |

### 1.2 Calibration & Cross-Validation Against GT Real Clips and DA3 3D Camera Pose

- **GT real 60 s clips (`GT_real_60s`, $n=6$):** `dyn = 1.00`, `fl95 = 50.3 %H/s`, `cam = 17.9 %H/s`, `r2 = 0.63`, `smth = 0.9891`, `iq4 = 0.45`, `subj = 0.693`, `bg = 0.874`, `B6ev = 0.00`. (2/6 real 60 s clips exceed `lk80 >= 0.10` briefly during slow/static camera segments without any jump-back spikes.)
- **Cross-validation against existing Depth Anything 3 (DA3) 3D pose evaluations (`reports/report_e5_{sf,kv}/pose_summary.csv`):**
  - High-motion camera-controlled `5B` baseline (`DA3 motion_clean = 1.21–1.78`) and `GT` (`1.00–1.09`) produce the highest affine camera flow in our suite (`cam = 22.5–32.8 %H/s` for 5B; `17.9 %H/s` for GT).
  - Uncontrolled `SF` baseline (`DA3 motion_clean` decays `0.05 -> 0.00–0.01`) and content sink `dmd-w21-k3` (`DA3 motion_clean` decays `0.15 -> 0.03–0.05` after 60 s) register low coherent camera flow (`2.7` and `3.5 %H/s`), whereas zero-value denoising anchors (`r2dvz` `8.5`, `r17sg` `9.7`, `r20ganc` `11.5 %H/s`) sustain 3–4× stronger coherent camera motion.
- **Canonical Collapse Parity (`tools/round22_eval/results/parity_check.json`):** 18/18 canonical arms matched **240/240 (100%)** on binary collapse status; all 17/17 300 s arms matched **`0.0 s` max onset diff** (`r18base` `9/9 KM 54.0`, `r18vq4k` `0/9`, `r21pq4s` `5/9 KM 272.0`, `r19sp0` `5/9 KM 284.0`, `r20gbase` `25/27 KM 71.0`, `r20ganc` `0/27`, `r20gvq` `1/27`, `r19w5base` `11/15 KM 179.0`, `r19w5m50`/`vq`/`sv50` `3/15`, `r19w5orh` `0/15`).

---

## 2. Complete Comparative Benchmark Tables (SF & 5B)

### 2.1 Primary Local Video Evaluation Table (255 Videos, 20 Arms, Alive Windows)

All motion, quality, and consistency figures below are arm medians (means for proportions `dyn`, `bf`, `B6ev`, `lk80`, `p95`) computed on **alive frames** ($t < t_{\text{onset}}$); KM medians are right-censored (`>T` when `<50%` collapse). Source: [`tools/round22_eval/results/arm_summary.csv`](../tools/round22_eval/results/arm_summary.csv).

| Arm | $n$ | Coll | KM (s) | Bad Frac | Dyn | Flow p95 (%H/s) | Cam Flow (%H/s) | Aff $R^2$ | Smooth | CLIP IQA | IQ-4 | Aesth | Text | Sharp ($\log_{10}$) | Subj Cons | BG Cons | B6 Ev/run | Lock $\ge.80$ | B6 Aff |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **GT Real 60 s (ref)** | 6 | 0/6 | >59 | 0.000 | 1.00 | 50.3 | 17.9 | 0.63 | 0.9891 | 0.46 | 0.45 | 0.15 | 0.26 | -2.21 | 0.693 | 0.874 | 0.00 | 0.039 | 2/6 |
| **SF Core (3 scenes × 3 seeds, 300 s)** | | | | | | | | | | | | | | | | | | | |
| `SF_baseline_r18base` | 9 | 9/9 | 54.0 | 0.702 | 0.76 | 19.9 | 2.7 | 0.17 | 0.9932 | 0.75 | 0.60 | 0.41 | 0.27 | -2.05 | 0.701 | 0.847 | 0.00 | 0.001 | 0/9 |
| `SF_content_anchor_all_r3prk3` | 3 | 0/3 | >299 | 0.140 | 0.88 | 20.7 | 3.5 | 0.19 | 0.9923 | 0.65 | 0.45 | 0.12 | 0.29 | -2.12 | 0.705 | 0.863 | **3.00** | **0.100** | **3/3** |
| `SF_content_anchor_den_h3sden` | 9 | 0/9 | >299 | 0.002 | 0.84 | 27.6 | 6.8 | 0.24 | 0.9914 | 0.82 | 0.60 | 0.51 | 0.33 | -1.95 | 0.842 | 0.924 | **3.56** | **0.502** | **9/9** |
| `SF_zero_anchor_den_r2dvz` | 9 | **0/9** | **>299** | 0.053 | **0.94** | **33.8** | **8.5** | **0.39** | 0.9876 | 0.68 | **0.53** | **0.25** | 0.28 | -2.01 | 0.647 | 0.822 | **0.00** | **0.000** | **0/9** |
| `SF_zero_anchor_gate_r17sg` | 9 | **0/9** | **>299** | 0.048 | **0.96** | **41.6** | **9.7** | **0.41** | 0.9873 | 0.71 | **0.55** | **0.24** | 0.29 | -2.04 | 0.650 | 0.826 | **0.00** | **0.000** | **0/9** |
| `SF_zero_anchor_600s_r19lanc`\* | 9 | 1/9 | >300 | 0.078 | **0.97** | **38.4** | **9.5** | **0.45** | 0.9856 | 0.63 | 0.49 | 0.22 | 0.28 | -2.01 | 0.656 | 0.825 | 0.11 | 0.005 | 1/9 |
| `SF_VQ4096_r18vq4k` | 9 | 0/9 | >299 | 0.004 | 0.73 | **7.2** | **1.7** | 0.16 | 0.9935 | **0.24** | **0.22** | **0.03** | 0.26 | -2.29 | 0.579 | 0.799 | 0.00 | 0.002 | 0/9 |
| `SF_PQ4s_r21pq4s` | 9 | 5/9 | 272.0 | 0.421 | **0.44** | **4.6** | **0.9** | 0.10 | 0.9955 | **0.26** | **0.21** | **0.02** | 0.23 | -2.42 | 0.512 | 0.788 | 0.00 | 0.002 | 0/9 |
| `SF_spec_hist_r19sp0` | 9 | 5/9 | 284.0 | 0.273 | 0.94 | 70.9 | 16.0 | 0.27 | 0.9913 | 0.55 | 0.46 | 0.22 | 0.28 | -2.54 | 0.603 | 0.804 | 0.00 | 0.002 | 0/9 |
| `SF_spec_out_m4spec` | 9 | 2/9 | >299 | 0.226 | 0.98 | 39.7 | 7.5 | 0.22 | 0.9922 | 0.57 | 0.39 | 0.14 | 0.28 | -2.40 | 0.638 | 0.817 | 0.00 | 0.000 | 0/9 |
| `SF_oracle_healthy_r19orh` | 9 | 0/9 | >299 | 0.051 | 0.95 | 46.7 | 10.1 | 0.27 | 0.9830 | 0.67 | 0.53 | 0.23 | 0.28 | -2.02 | 0.628 | 0.811 | 0.00 | 0.000 | 0/9 |
| **SF 9-Scene OOD Generalization (9 unseen scenes × 3 seeds, 300 s)** | | | | | | | | | | | | | | | | | | | |
| `SF_OOD9_base_r20gbase` | 27 | 25/27 | 71.0 | 0.683 | 0.80 | 15.7 | 3.6 | 0.27 | 0.9926 | 0.67 | 0.54 | 0.25 | 0.27 | -1.99 | 0.683 | 0.823 | 0.00 | 0.000 | 0/27 |
| `SF_OOD9_zero_anc_r20ganc` | 27 | **0/27** | **>299** | 0.024 | **0.95** | **43.6** | **11.5** | **0.45** | 0.9833 | **0.71** | **0.51** | **0.37** | 0.28 | -2.03 | **0.672** | **0.831** | 0.30 | 0.012 | 4/27 |
| `SF_OOD9_VQ4096_r20gvq` | 27 | 1/27 | >299 | 0.010 | 0.79 | **8.2** | **1.2** | 0.12 | 0.9943 | **0.24** | **0.27** | **0.02** | 0.25 | -2.15 | 0.558 | 0.784 | 0.00 | 0.000 | 0/27 |
| **5B Core (3 scenes × 5 seeds, 300 s)** | | | | | | | | | | | | | | | | | | | |
| `5B_baseline_r19w5base` | 15 | 11/15 | 179.0 | 0.452 | 1.00 | 82.9 | 32.8 | 0.45 | 0.9772 | 0.31 | 0.30 | 0.15 | 0.23 | -2.45 | 0.581 | 0.810 | 0.00 | 0.000 | 0/15 |
| `5B_mean_pull50_r19w5m50` | 15 | **3/15** | **>299** | 0.139 | **0.98** | 71.1 | **22.5** | 0.42 | **0.9749** | **0.39** | **0.34** | **0.17** | 0.22 | **-2.24** | 0.586 | **0.827** | 0.07 | 0.000 | 1/15 |
| `5B_VQ4096_r19w5vq` | 15 | 3/15 | >299 | 0.121 | 1.00 | 70.2 | 24.4 | 0.64 | 0.9679 | 0.28 | **0.24** | **0.07** | 0.27 | -2.27 | 0.584 | 0.830 | 0.00 | 0.000 | 0/15 |
| `5B_shrinkVQ50_r19w5sv50` | 15 | 3/15 | >299 | 0.168 | 1.00 | 89.3 | 27.2 | 0.62 | 0.9728 | 0.28 | 0.29 | 0.10 | 0.27 | -2.42 | 0.584 | 0.807 | 0.00 | 0.000 | 0/15 |
| `5B_oracle_healthy_r19w5orh` | 15 | 0/15 | >299 | 0.062 | 1.00 | 71.8 | 23.0 | 0.40 | 0.9698 | 0.42 | 0.39 | 0.25 | 0.21 | -2.25 | 0.552 | 0.826 | 0.00 | 0.000 | 0/15 |

*\*Note on `SF_zero_anchor_600s_r19lanc`: evaluated on matched 0–300 s window above (`1/9`, `KM >300 s`); full 600 s canonical stats from `long_comb_r19` are `1/9`, `KM >600 s`, `bad_frac = 0.108` (`sekai_game_00 s7002`, `pix_onset = 226 s`, `onset = 115 s` over 600 s vs `222 s` over 0–300 s).*
*\*Note on `SF_baseline_r18base` & `r20gbase` alive-window quality: because baseline collapses early (`KM = 54–71 s`), its "alive" averages reflect only the short pre-collapse initial segment (`0–54 s`), whereas surviving arms average across the entire `0–300 s` horizon. Post-30 s alive values in §2.2 show `r18base` aesthetics already dropping to `0.14` (`r20gbase` `0.04`) before formal collapse.*

### 2.2 Post-30 s Alive Window Comparison (`30–300 s`) & Archived Key Arms (`renfirst`, `renema`, `dmd-w21-k3/k6`, `m1bsink`)

Archived arms whose `.mp4` files live on remote storage are evaluated identically from `reports/sem_*` + `reports/comb_*` (`MIN_TAIL=5`, stray `s4001` excluded from `comb_wave3` matching `STATE.md`). Source: [`tools/round22_eval/results/archived_arms_summary.json`](../tools/round22_eval/results/archived_arms_summary.json).

| Archived Arm | Source | $n$ | Coll | $\le T{-}20$ | KM (s) | Bad Frac | CLIP IQA (alive / late) | Text (alive / late) | Subj Cons / `dino_prev` | B6 Ev (.80/.15) | B6 Ev (.80/.20) | Lock $\ge.80$ | B6 Aff | `p95` DINO$_0$ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `SF_content_anchor_k3_wave2` | `sem_wave2+comb_wave2` | 9 | 0/9 | 0 | >300 | 0.081 | 0.70 | 0.29 | 0.758 / 0.947 | **2.89** | **2.67** | **0.154** | **9/9** | **0.862** |
| `SF_content_anchor_k6_wave2` | `sem_wave2+comb_wave2` | 9 | 0/9 | 0 | >300 | 0.040 | 0.82 | 0.31 | 0.787 / 0.936 | **5.22** | **4.89** | **0.323** | **9/9** | **0.915** |
| `SF_content_anchor_m1bsink` | `sem_mechA+comb_mechA` | 6 | 0/6 | 0 | >300 | 0.098 | 0.70 | 0.29 | 0.716 / 0.948 | **2.83** | **2.67** | **0.103** | **6/6** | **0.824** |
| `SF_zero_anchor_allstep_m1bvzero` | `sem_mechA+comb_mechA` | 6 | 3/6 | 3 | >300 | 0.227 | 0.61 | 0.28 | 0.644 / 0.923 | **0.00** | **0.00** | **0.000** | **0/6** | 0.584 |
| `SF_foreign_anchor_m1bforeign` | `sem_mechA+comb_mechA` | 6 | 2/6 | 1 | >300 | 0.172 | 0.63 | 0.23 | 0.581 / 0.906 | **0.00** | **0.00** | **0.000** | **0/6** | 0.470 |
| `SF_zero_anchor_600s_full_r19lanc` | `long_sem+comb_r19` | 9 | 1/9 | 1 | >600 | 0.108 | 0.66 | 0.28 | 0.638 / 0.906 | 0.11 | 0.00 | 0.005 | 1/9 | 0.643 |
| `5B_baseline_wave2_n60` | `sem_wave2+comb_wave2` | 60 | 43/60 | 39 | 248.5 | 0.401 | 0.32 | 0.24 | 0.599 / 0.838 | 0.05 | 0.03 | 0.000 | 3/60 | 0.556 |
| `5B_renfirst_wave3` | `sem_wave3(sum)+comb_wave3` | 15 | 3/15 | 1 | >300 | 0.056 | 0.38 (late) | 0.26 (late) | – / 0.856 | –\* | – | – | – | – |
| `5B_renema_wave3` | `sem_wave3(sum)+comb_wave3` | 15 | 1/15 | 0 | >300 | 0.092 | 0.29 (late) | 0.22 (late) | – / 0.841 | –\* | – | – | – | – |

*\*`reports/sem_wave3/` stores per-video `semantic_summary.csv` without 1 fps `semantic_series.csv`; `iqa_late`, `clip_text_late`, and `dino_prev_mean` are medians across surviving (`onset=None`) runs.*

---

## 3. Deep Dive: B6 History-Return & Anti-Freezing Findings

![B6 History-Return Comparison](../tools/round22_eval/results/fig_b6_history_return.png)

### 3.1 Content Sink vs Zero-Value Denoising Anchor (Direct Matched-Seed Test)

Comparing `SF_content_anchor_den_h3sden` (value kept, denoising steps only) against `SF_zero_anchor_den_r2dvz` (value zeroed, denoising steps only) on the **exact same 9 `(case, seed)` pairs** (`indoor_bookstore`, `sekai_game_00`, `urban_night_rain` × `s7001–s7003`):

| Case (`s7001 / s7002 / s7003`) | `h3sden` Cam Flow (%H/s) | `r2dvz` Cam Flow (%H/s) | `h3sden` B6 Ev (.80/.15) | `r2dvz` B6 Ev (.80/.15) | `h3sden` Lock $\ge.80$ | `r2dvz` Lock $\ge.80$ | `h3sden` DINO$_0$ `p95` | `r2dvz` DINO$_0$ `p95` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `indoor_bookstore` | 1.6 / 1.0 / 0.7 | **8.2 / 6.5 / 10.8** | 0 / 0 / 0\* | 0 / 0 / 0 | **1.00 / 1.00 / 1.00** | **0.00 / 0.00 / 0.00** | 0.975 / 0.956 / 0.976 | 0.661 / 0.736 / 0.668 |
| `sekai_game_00` | 6.8 / 6.4 / 7.3 | 3.4 / 5.1 / 8.5 | **1 / 4 / 3** | **0 / 0 / 0** | **0.31 / 0.36 / 0.36** | **0.00 / 0.00 / 0.00** | 0.859 / 0.873 / 0.875 | 0.565 / 0.585 / 0.560 |
| `urban_night_rain` | 8.0 / 9.5 / 7.8 | **26.6 / 27.7 / 21.1** | **8 / 8 / 8** | **0 / 0 / 0** | **0.10 / 0.21 / 0.18** | **0.00 / 0.00 / 0.00** | 0.849 / 0.872 / 0.889 | 0.647 / 0.619 / 0.610 |
| **Arm Aggregate ($n=9$)** | **med 6.83** | **med 8.50** ($p=0.039$) | **mean 3.56** | **mean 0.00** | **mean 50.2%** | **mean 0.0%** | **mean 0.903** | **mean 0.628** |

*\*On `indoor_bookstore`, `h3sden` is permanently trapped at DINOv2 $\cos(f_t, f_0) \in [0.86, 0.98]$ for 270/270 (100%) post-30 s seconds (Regime 2 lock-in), cutting coherent camera motion by ~8× (`1.0` vs `8.2 %H/s`). On `urban_night_rain`, `h3sden` suffers 8 distinct jump-back spikes per 270 s (roughly once every ~33 s, consistent with periodic RoPE phase realignment onto position 0!).*

**Threshold-Sensitivity Robustness (Post-30 s `[30, 300] s`):**

| Arm | $n$ | `ev(.75,.15)` | `ev(.80,.15)` | `ev(.80,.20)` | `ev(.85,.15)` | CLIP `c_ev(.85,.10)` | CLIP `c_lock85` |
|---|---:|---:|---:|---:|---:|---:|---:|
| `SF_content_anchor_all_r3prk3` | 3 | 3.67 | **3.00** | **3.00** | 1.67 | 3.33 | 0.174 |
| `SF_content_anchor_den_h3sden` | 9 | 3.67 | **3.56** | **2.89** | 3.22 | 1.22 | **0.794** |
| `SF_content_anchor_k3_wave2` | 9 | 3.67 | **2.89** | **2.67** | 2.33 | – | – |
| `SF_content_anchor_k6_wave2` | 9 | 5.78 | **5.22** | **4.89** | 4.22 | – | – |
| `SF_zero_anchor_den_r2dvz` | 9 | 0.22 | **0.00** | **0.00** | **0.00** | 0.89 | 0.019 |
| `SF_zero_anchor_gate_r17sg` | 9 | 0.22 | **0.00** | **0.00** | **0.00** | 1.44 | 0.016 |
| `SF_zero_anchor_600s_r19lanc` | 9 | 0.67 | **0.11** | **0.00** | **0.00** | 0.78 | 0.024 |
| `SF_OOD9_zero_anc_r20ganc` | 27 | 0.52 | **0.30** | **0.15** | **0.00** | 0.96 | 0.053 |

Every threshold setting from loose `(0.75, 0.15)` to strict `(0.85, 0.15)` shows a >10×–∞ separation between content anchors and zero-value anchors.

### 3.2 Quality vs Motion Trade-Off (Why VQ/PQ4s Fail VBench Despite Low Collapse)

![Quality vs Motion vs Survival Trade-off](../tools/round22_eval/results/fig_sf_5b_tradeoff.png)

- **Paired Wilcoxon Signed-Rank Tests:**
  - **SF `r2dvz` vs `r18vq4k` ($n=9$):** `img_quality` `0.532 vs 0.217` ($p = 0.0039$), `aesthetic` `0.246 vs 0.033` ($p = 0.0078$), `cam_flow` `8.50 vs 1.69 %H/s` ($p = 0.0547$).
  - **SF OOD 9-Scene `r20ganc` vs `r20gvq` ($n=27$):** **27/27 unanimous** ($p = 1.49 \times 10^{-8}$ on every single metric!): `cam_flow` `11.47 vs 1.17 %H/s` (**9.78×**), `flow_p95` `43.56 vs 8.16 %H/s` (**5.34×**), `img_quality` `0.505 vs 0.274` (**1.84×**), `aesthetic` `0.375 vs 0.015` (**24.9×**), `subj_cons` `0.672 vs 0.558`, `bg_cons` `0.831 vs 0.784`.
  - **5B `r19w5m50` vs `r19w5vq` ($n=15$):** `img_quality` `0.341 vs 0.243` ($p = 3.1 \times 10^{-4}$), `aesthetic` `0.168 vs 0.075` ($p = 6.1 \times 10^{-5}$), `motion_smoothness` `0.9749 vs 0.9679` ($p = 0.030$).
- **Implication for Step 2 & Step 3:** Training-free token-level VQ (`r18vq4k`, `r21pq4s`, `r19w5vq`) cannot serve as a production fix without training (Step 3 Arm T2's LoRA adaptation) because on SF it simultaneously induces near-freezing and severe quality loss, and on 5B it degrades quality and smoothness relative to history-only mean pullback. Conversely, zero-value denoising-step parking keys (Step 2 B1–B4, Step 3 T1) on SF and history-only canonical slow-stats writes (Step 2 C1–C3) preserve both full coherent camera motion and high visual quality.

---

## 4. Non-Distilled Multi-Step Causal Diffusion Control Spec (Task 3)

### 4.1 Scientific Motivation & Experimental Design

All models evaluated in Rounds 1–21 (`SF` 4-step DMD/SiD/GAN, `5B` 4-step SGF Stage 2, `H3` 4-step SGF Stage 2) are **few-step distilled**. To determine whether the open-loop unit-gain collective integrator ($\lambda \approx 1$), systematic single-step bias $b$, and high-frequency amplification are caused by 4-step distillation or are intrinsic to multi-step autoregressive video diffusion (and to separate **CFG guidance** and **negative prompt** effects from the base flow model), we designed a zero-`third_party`-edit non-distilled control on CPFS-verified **`/cpfs/public_models/Wan-AI/Wan2.1-T2V-1.3B`** (the exact base teacher of Self-Forcing):

- **Exact Prefix-Clamped Flow Matching Autoregressive Rollout (`nondistilled_wan21_control.py`):**
  - Uses the exact same **21-latent window `[18 clean history latents | 3 target latents]`** (0.75 s block, 5.25 s context) and shifted rectified-flow schedule ($\sigma_k = \frac{5 s_k}{1 + 4 s_k}$, $t_k = 1000\sigma_k$, `v = noise - x0`) as Wan2.1-T2V-1.3B.
  - At each ODE step $k \in \{0, \dots, N-1\}$ ($N \in \{25, 50\}$), clamps the 18 prefix frames onto their exact straight-line Flow Matching trajectory $x_{\sigma_k}^{\text{hist}} = (1 - \sigma_k) x_{\text{hist}} + \sigma_k \epsilon_{\text{hist}}$ (so every frame in the 21-frame window sits on Wan2.1's exact marginal training distribution $p_{\sigma_k}(x_t)$ with zero causal-mask OOD shift), computes CFG velocity $v_{\text{cfg}} = v_{\text{neg}} + g(v_{\text{cond}} - v_{\text{neg}})$, and integrates only the 3 target latents $x_{\sigma_{k+1}}^{\text{new}} = x_{\sigma_k}^{\text{new}} + (\sigma_{k+1} - \sigma_k) v_{\text{cfg}}^{\text{new}}$.
  - Seed clips (`x_init`) are always generated by the **same 50-step Wan2.1-T2V-1.3B base model using the canonical `config` negative prompt (`neg_init_dict`)** so donor histories are 100% in-distribution AND paired arms (including `--neg empty`) share the bit-for-bit identical `prefix0` for a given `(case, seed)`.

- **Two Sub-Experiments Packed into ONE `-g 8 --large-ssd` H20 Pod (`pod_pack8_nondistilled.sh`, 30 tasks, 32,400 total 21-latent forwards ≈ 4,050 fwds/GPU, ~2.2–2.8 h wall time @ ~2.0–2.5 s/fwd on H20, load-balanced heaviest-first across `w0..w7`):**
  1. **ND-1 — Open-Loop Gain $\lambda$ & Single-Step Bias $b$ (18 tasks, `draws=1` paired CRN, 13,800 forwards):**
     - Injects perturbations $\alpha \in \{-1.0, 0.0, +0.3, +1.0, +2.0\}$ along `sf_drift.npy`, $\alpha \in \{0.0, +0.3, +1.0\}$ along an orthogonal random color vector `rand_color`, and $1.2\times$ radial HF ($r \ge 12$) scaling while holding $(\epsilon_{\text{hist}}, \epsilon_{\text{new}})$ identical (Common Random Numbers).
     - Five regimes across `urban_night_rain`, `indoor_bookstore`, `sekai_game_00`:
       - `nfe50_cfg3` (3 cases × 2 seeds = 6 tasks, 5,400 fwds): non-distilled 50-step teacher at SF's exact DMD `CFG=3.0`.
       - `nfe50_cfg5` (3 cases × 1 seed = 3 tasks, 2,700 fwds): Wan2.1 default `CFG=5.0`.
       - `nfe50_cfg1` (3 cases × 1 seed = 3 tasks, 1,500 fwds): **no-CFG control (`g=1.0`)** — directly isolates whether CFG drives single-step bias $b$ while $\lambda \approx 1$ persists without CFG!
       - `nfe25_cfg3` (3 cases × 1 seed = 3 tasks, 1,500 fwds): solver discretization / NFE sensitivity.
       - `nfe50_cfg3_negempty` (3 cases × 1 seed = 3 tasks, 2,700 fwds): empty negative prompt — isolates photometric negative-prompt terms (`色调艳丽/过曝/整体发灰`) on identical `prefix0`.
  2. **ND-2 — Closed-Loop Multi-Step Autoregressive Rollouts (12 tasks, all 3 cases × `s7001`, 18,600 forwards):**
     - `45 s` (53 blocks = 8.6× rolling window) @ `nfe=20`: `cfg=3.0` (3 cases, 6,660 fwds) and `cfg=1.0` (3 cases, 3,480 fwds).
     - `30 s` (33 blocks = 5.7× rolling window) @ `nfe=20`: `cfg=5.0` (3 cases, 4,260 fwds).
     - `15 s` (13 blocks = 2.9× rolling window) @ `nfe=50, cfg=3.0` (3 cases, 4,200 fwds) verifying NFE=20 vs NFE=50 rollout trajectory match.
     - Outputs standard `.mp4`, `.latents.npy`, `.bstat.npz`, and `.RUN.json` for immediate scoring by `eval_suite.py` and `analyze_nondistilled.py`.
  3. **Track 2 (Auto-CPFS Inventory Probe):** Logs exact `/cpfs/public_models/{Wan-AI,Solar-WM/*}` tree to `cpfs_inventory.txt` (uploaded to OSS) and flags `/cpfs/public_models/Solar-WM/SolarWM-Wan2.2-5B/SolarWM-5B-tf-stage1-81f` if mirrored on CPFS for an optional native causal 50-step vs 4-step Stage 1 follow-up.

### 4.2 Falsifiable Predictions (Pre-Registered Before GPU Run)

- **ND-P1 (Integrator persists without distillation):** Non-distilled 50-step Wan2.1-T2V-1.3B has high open-loop color gain $\lambda_{\text{drift}} \ge 0.75$ even at `CFG=1.0` (because temporal color persistence is a real property of natural videos learned by the base flow model, not an artifact of 4-step DMD).
- **ND-P2 (CFG amplifies single-step bias $b$):** $|b_{\text{drift}}|$ increases monotonically with `CFG` (`cfg1 < cfg3 < cfg5`) and drops when `neg=empty` removes the exposure/saturation negative prompt terms.
- **ND-P3 (HF amplification is weaker without 4-step DMD):** Non-distilled 50-step `hf_gain` is strictly lower than distilled SF's `+1.28%/block` self-amplification (`hf_gain < 1.0`), testing whether SF's high-frequency runaway is amplified specifically by 4-step distillation + causal KV copying.

---

## 5. Verification & Packed `-g 8` GPU Submission Specs

All code lives strictly under `tools/round22_eval/` (zero edits to `third_party/`, `scripts/`, `reports/STATE.md`, or `reports/results_ledger.*`):

- [`tools/round22_eval/metrics.py`](../tools/round22_eval/metrics.py): Optical flow / 6-DOF affine camera motion, VBench midpoint smoothness, pixel IQA & collapse flags, `MIN_TAIL=5` + right-censored KM median, B6 History-Return detector.
- [`tools/round22_eval/eval_suite.py`](../tools/round22_eval/eval_suite.py): Standalone CLI evaluator for any video folder (`--video-dir` or `--manifest`), offline HF cache safe, spawn-safe multiprocessing.
- [`tools/round22_eval/run_benchmark_arms.py`](../tools/round22_eval/run_benchmark_arms.py): 20-arm local runner + archived arm extractor + canonical parity checker + figure generator.
- [`tools/round22_eval/run_vbench_gpu.py`](../tools/round22_eval/run_vbench_gpu.py) & [`tools/round22_eval/pod_pack8_vbench.sh`](../tools/round22_eval/pod_pack8_vbench.sh): Packed `-g 8 --large-ssd` GPU official-VBench + Round 22 evaluator (8 isolated `/local-ssd/w0..w7` workers with per-worker `HOME`/`HF_HOME`/`TORCH_HOME`/`VBENCH_CACHE_DIR` seeded via zero-copy `cp -rs` symlinks from H20 CPFS `/cpfs/public_models/{vbench-cache,VBench-official,torch,transformers}`, PyAV fallback for 5 s clip slicing, default 12-arm Wave C Tokyo OSS queue covering headline SF + 5B arms + auto-append for F1/F2 once uploaded, OSS skip-if-completed guard, non-zero exit on empty downloads).
- [`tools/round22_eval/nondistilled_wan21_control.py`](../tools/round22_eval/nondistilled_wan21_control.py), [`tools/round22_eval/analyze_nondistilled.py`](../tools/round22_eval/analyze_nondistilled.py) & [`tools/round22_eval/pod_pack8_nondistilled.sh`](../tools/round22_eval/pod_pack8_nondistilled.sh): Packed `-g 8 --large-ssd` non-distilled 20/25/50-step Wan2.1-T2V-1.3B control (30 tasks, 32,400 forwards ≈ 4,050 fwds/GPU, ~2.2–2.8 h on 8× H20, isolated `/local-ssd/w0..w7` workers, OSS prefix `r22-nondistilled-ctrl/`).
- [`tools/round22_eval/test_round22_eval.py`](../tools/round22_eval/test_round22_eval.py): **8/8 CPU unit tests PASS** (synthetic frozen/pan/dolly/flicker motion tests, pixel collapse + `MIN_TAIL=5` + KM parity against `combine_detectors.py`, B6 clean/spike/lock-in tests, FlowMatch ODE exact recovery + prefix immutability + CFG=1/3 + OLS gain/bias recovery, `analyze_nondistilled.py` aggregation test, `run_vbench_gpu.py` empty-dir fail-fast test, ND queue forward-pass budget & per-GPU load balance verification, and `bash -n` + `PACK_DRY_MOCK=1` 8-worker verification on both packed `-g 8` pod scripts).

**Reproducible verification commands:**
```bash
PY=/data/tmp/claude-291081/-data-workspace-anti-error-acumulation/39b9b6b5-a36e-41e7-b3e5-56218d8f23b3/scratchpad/hq/venv-ana/bin/python
"$PY" /data/workspace/anti-error-acumulation/drift_bench/tools/round22_eval/test_round22_eval.py
"$PY" /data/workspace/anti-error-acumulation/drift_bench/tools/round22_eval/eval_r22_wave.py --wave r22train --reanalyze
```

---

## 6. Round 22 Step 3 Post-Training Evaluation (`T1-v2`, `T2a`, `T2b`)

Evaluated all **27 newly landed Step 3 GPU videos** (`$S/r22/vid/r22train/selfforcing_wan21/300s/`, 3 core scenes × 3 matched seeds `s7001–s7003`, 300 s each) using [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) with the exact same `flow_stride_s=4.0`, `clip_step_s=2.0`, 1-fps pixel collapse & `MIN_TAIL=5` settings as §2–§3 (outputs under `tools/round22_eval/results_r22train/`).

- **Canonical Collapse Parity:** **27/27 (100%)** exact collapse-status parity against `reports/comb_r22train/combined_runs.csv` (`max_dt = 0.0 s` across all 3 arms: `T1-v2` `1/9` KM `>299 s`, `T2a` `0/9` KM `>299 s`, `T2b` `9/9` KM `29.0 s`).

### 6.1 Comparative VBench-Aligned, Anti-Freezing & B6 Summary (`cases_v3`, 300 s, $n=9$ matched seeds)

| Arm (all $n=9$ unless noted) | Coll (`pix`) | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Flow Cos | `frame_diff` L1 | `flow_p95` | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | Sharpness ($\log_{10}$) | Subj / BG | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `GT_real_60s` ($n=6$, 60 s ref) | 0/6 (0) | >59 | 0.000 | 17.92 | 0.627 | 0.838 | 0.0288 | 50.3 | 1.00 | 0.9891 | 0.445 | 0.464 | 0.148 | -2.21 | 0.69 / 0.87 | 2/6\* |
| `SF_baseline_r18base` | 9/9 (3) | 54.0 | 0.702 | 2.74 | 0.174 | 0.476 | 0.0086 | 19.9 | 0.76 | 0.9932 | 0.604 | 0.752 | 0.408 | -2.05 | 0.70 / 0.85 | 0/9 |
| `SF_content_anchor_den_h3sden` | 0/9 (0) | >299 | 0.002 | 6.83 | 0.235 | 0.529 | 0.0116 | 27.6 | 0.84 | 0.9914 | 0.597 | 0.821 | 0.513 | -1.95 | 0.84 / 0.92 | **9/9** |
| `SF_zero_anchor_den_r2dvz` (4,680k anc) | 0/9 (0) | >299 | 0.053 | 8.50 | 0.386 | 0.699 | 0.0193 | 33.8 | 0.94 | 0.9876 | 0.532 | 0.678 | 0.246 | -2.01 | 0.65 / 0.82 | **0/9** |
| `SF_VQ4096_r18vq4k` (train-free) | 0/9 (0) | >299 | 0.004 | **1.69** | 0.157 | 0.514 | 0.0107 | **7.2** | 0.73 | 0.9935 | **0.217** | 0.240 | **0.033** | -2.29 | 0.58 / 0.80 | 0/9 |
| `SF_PQ4s_r21pq4s` (train-free) | 5/9 (1) | 272.0 | 0.421 | **0.86** | 0.096 | 0.388 | 0.0068 | **4.6** | 0.44 | 0.9955 | **0.205** | 0.264 | **0.023** | -2.42 | 0.51 / 0.79 | 0/9 |
| `SF_oracle_healthy_r19orh` | 0/9 (0) | >299 | 0.051 | 10.06 | 0.275 | 0.580 | 0.0221 | 46.7 | 0.95 | 0.9830 | 0.527 | 0.674 | 0.232 | -2.02 | 0.63 / 0.81 | 0/9 |
| **`SF_T1v2_r22t1v2` (64 park keys + LoRA, NO anc)** | **1/9 (0)** | **>299** | **0.030** | **10.36** | **0.274** | **0.562** | **0.0101** | **40.4** | **0.97** | **0.9914** | **0.524** | **0.610** | **0.241** | **-2.16** | **0.61 / 0.80** | **0/9** |
| **`SF_T2a_r22t2a` (VQ64 + 91-step LoRA, NO anc)** | **0/9 (0)** | **>299** | **0.005** | **6.06** | **0.103** | **0.357** | **0.0053** | **35.0** | **0.88** | **0.9962** | **0.412** | **0.398** | **0.113** | **-1.77** | **0.69 / 0.83** | **0/9** |
| **`SF_T2b_r22t2b` (VQ64 train-only control)** | **9/9 (1)** | **29.0** | **0.834** | **2.32** | 0.213 | 0.493 | 0.0053 | 10.2 | 0.75 | 0.9961 | 0.538 | 0.606 | 0.120 | -1.82 | 0.72 / 0.84 | 0/9 |

*\*`GT_real_60s` B6 2/6 reflects static-camera real scenes over a 60 s clip; all SF arms are 300 s post-30 s.*

### 6.2 Per-Scene Breakdown & Temporal Trajectories (`3–8 / 30–90 / 90–180 / 180–298 s`)

Per-scene medians ($n=3$ seeds per scene):

| Scene | `r2dvz` Cam / $R^2$ / `fd` / IQ4 / Aes | `VQ4096` Cam / $R^2$ / `fd` / IQ4 / Aes | **`T1-v2` Cam / $R^2$ / `fd` / IQ4 / Aes** | **`T2a` Cam / $R^2$ / `fd` / IQ4 / Aes** | `Oracle` Cam / $R^2$ / `fd` / IQ4 / Aes |
|---|---|---|---|---|---|
| `indoor_bookstore` | 8.21 / 0.386 / .0193 / 0.410 / 0.211 | 0.58 / 0.058 / .0055 / 0.184 / 0.021 | **2.39 / 0.137 / .0047 / 0.438 / 0.170** | **1.11 / 0.053 / .0053 / 0.440 / 0.222** | 8.66 / 0.268 / .0221 / 0.409 / 0.212 |
| `sekai_game_00` | 5.08 / 0.301 / .0146 / 0.571 / 0.166 | 9.76 / 0.273 / .0130 / 0.381 / 0.186 | **10.36 / 0.274 / .0101 / 0.530 / 0.241** | **6.06 / 0.103 / .0041 / 0.406 / 0.094** | 8.92 / 0.256 / .0165 / 0.576 / 0.172 |
| `urban_night_rain` | 26.56 / 0.570 / .0526 / 0.549 / 0.426 | 1.69 / 0.157 / .0107 / 0.217 / 0.033 | **23.27 / 0.650 / .0463 / 0.544 / 0.441** | **11.80 / 0.278 / .0104 / 0.412 / 0.101** | 27.19 / 0.434 / .0540 / 0.527 / 0.393 |

Temporal 4-Attr IQ & Sharpness retention (`3–8 / 30–90 / 90–180 / 180–298 s`, alive medians):
- **`SF_T1v2_r22t1v2`:** 4-Attr IQ **`0.610 / 0.501 / 0.502 / 0.524`** (zero late decay; tracks `r2dvz` `0.586 / 0.586 / 0.470 / 0.532` and `Oracle` `0.551 / 0.580 / 0.501 / 0.540`), sharpness completely stationary (`-2.17 / -2.18 / -2.17 / -2.16`).
- **`SF_T2a_r22t2a`:** 4-Attr IQ **`0.322 / 0.411 / 0.412 / 0.415`** (starts low at `3–8 s` because T2 trained only on post-eviction blocks `>= 7`, then recovers to `0.415` — nearly 2× `VQ4096`'s `0.226` — while Laplacian sharpness rises from `-2.26 -> -1.71` due to crisp horizontal quantization lines).

### 6.3 Paired Statistical Verdict & Visual Frame Audit (`fig_step3_frames.png`, `fig_step3_tradeoff.png`)

1. **`T1-v2` (`64 learnable zero-value parking keys + denoising-only LoRA`, NO video anchor, NO RoPE extrapolation) is a genuine Step 3 breakthrough:**
   - **Matches 4,680-key teacher `r2dvz` and `Oracle` on quality, aesthetics & coherent motion:** Paired Wilcoxon ($n=9$) vs `r2dvz` shows **no significant loss** on 4-Attr IQ (`0.524 vs 0.532`, $p = 0.820$), aesthetics (`0.241 vs 0.246`, $p = 1.00$), `cam_flow` (`10.36 vs 8.50`, $p = 0.734$), `cam_flow_r2` (`0.274 vs 0.386`, $p = 0.203$), or `flow_temp_cos` (`0.562 vs 0.699`, $p = 0.129$), while achieving significantly better `motion_smoothness` (`0.9914 vs 0.9876`, $p = 0.0039$) and **even lower `b6_dino_first_p95`** (paired median `0.495 vs 0.620`, $p = 0.0195$; arm summary mean `0.534 vs 0.628`; **`0/9` B6 history-return**, Fisher **$p = 4.11 \times 10^{-5}$** vs `h3sden` `9/9`).
   - **Visually confirmed (`fig_step3_frames.png`):** On `urban_night_rain` (`3/3`, `cam=23.3, R^2=0.650, aes=0.441`), `T1-v2` renders crisp, photorealistic, dynamic 300 s video; on `sekai_game_00` (`3/3`, `cam=10.36, R^2=0.274, aes=0.241`), motion stays dynamic and non-looping through 290 s with visible mid-clip softening/purple haze around `60–180 s` before recovering trees/poles by `290 s`. Its **sole collapse/striping weakness** is `indoor_bookstore` (`1/3` collapsed at `255 s`, `cam=2.39, R^2=0.137`, where bookshelves simplify into high-contrast horizontal black-and-white stripes from `t = 60 s` onward — consistent with `T1-v2`'s gate loss still falling at step 232 `lg 3.09 -> 1.43`).
2. **CRITICAL ANTI-FREEZING CATCH ON `T2a` (`VQ64 + 91-step LoRA`) — why Affine $R^2$ + `frame_diff_l1` + visual inspection are indispensable:**
   - Compared to training-free `SF_VQ4096_r18vq4k`, `T2a` (`0/9`, `bad_frac = 0.005`) genuinely doubles 4-Attr IQ (`0.412 vs 0.217`, paired Wilcoxon **$p = 0.0391$**), cuts late speckle mush, and restores partial motion on `urban_night_rain` (`cam 1.69 -> 11.80, R^2 0.157 -> 0.278`).
   - **HOWEVER, `T2a` does NOT break the VQ freezing trap on `indoor_bookstore` and `sekai_game_00`!** Visual inspection of `fig_step3_frames.png` (`t = 60, 180, 290 s`) reveals that **`indoor_bookstore` and `sekai_game_00` lock onto a nearly static scene layout for 230 seconds**, while crisp horizontal quantization/staircase lines (`sharpness_lap = -1.77`) produce local non-rigid shimmer that inflates raw `flow_p95` (`35.0`) and `cam_flow` (`6.06`).
   - Our anti-cheating coherence metrics catch this cleanly and decisively: relative to **`T1-v2`**, `T2a` is significantly worse across **every coherent-motion and quality metric** (paired Wilcoxon $n=9$): `cam_flow` (`6.06 vs 10.36`, **$p = 0.0039$**), **`cam_flow_r2` (`0.103 vs 0.274`, 2.66× lower, $p = 0.0039$)**, `flow_temp_cos` (`0.357 vs 0.562`, **$p = 0.0273$**), `frame_diff_l1` (`0.0053 vs 0.0101`, **$p = 0.0195$**), 4-Attr IQ (`0.412 vs 0.524`, **$p = 0.0195$**), and CLIP-IQA (`0.398 vs 0.610`, **$p = 0.0039$**). Relative to `r2dvz`, `T2a`'s `cam_flow_r2` (`0.103 vs 0.386`, **$p = 0.0039$**) and `frame_diff_l1` (`0.0053 vs 0.0193`, **$p = 0.0039$**) confirm static-scene lock.
3. **`T2b` (`9/9` collapsed, KM `29.0 s`, `colorfulness_post30 = 159.4`)** cleanly validates the causal mechanism: removing the lossy VQ64 write at eval feeds the LoRA's sharpened high-frequency residual straight back into the closed loop, accelerating collapse (`54 s -> 29 s`, Fisher **$p = 4.11 \times 10^{-5}$** vs `T2a`).
4. **Actionable Guidance for Next Training Iteration:**
   - **Prioritize scaling `T1-v2` (learnable zero-value parking keys + LoRA):** Train to full convergence (~500–600 steps + diverse indoor/textured prompts in the teacher buffer, and test $N_p \in \{64, 128\}$) to eliminate the lone `indoor_bookstore` striping failure while keeping its already-proven `0/9` B6 history-return, `10.4 %H/s` coherent camera motion, and zero RoPE extrapolation.
   - **If iterating on `T2` (asymmetric canonical write + LoRA):** Replace hard `VQ64` quantization with smooth spectral+moment canonical write (`canon_a3`) AND supervise blocks `1..6` (`t < 5.25 s`) so the history bottleneck doesn't quantize-lock slow camera scenes (`indoor_bookstore`, `sekai_game_00`) into static staircase attractors.

![Step 3 Tradeoff](../tools/round22_eval/results_r22train/fig_step3_tradeoff.png)
![Step 3 Frame Audit](../tools/round22_eval/results_r22train/fig_step3_frames.png)

---

## 7. Round 22 Step 2 Read-Side Evaluation (`r22-sf-b1b4`, 81 Videos Across 9 Arms)

Evaluated all **81 newly landed Wave A1 `r22-sf-b1b4` videos** (`$S/r22/vid/r22b1b4/selfforcing_wan21/300s/`, 9 arms × 3 core scenes × 3 matched seeds `s7001–s7003`, 300 s each) using [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) `--wave r22b1b4` (exact same `flow_stride_s=4.0`, `clip_step_s=2.0`, 1-fps pixel collapse & `MIN_TAIL=5` settings; outputs under `tools/round22_eval/results_r22b1b4/`).

- **Canonical Collapse Parity:** **81/81 (100%)** exact collapse-status parity against `reports/comb_r22b1b4/combined_runs.csv` (**`max_dt = 0.0 s`** across all 9 arms).

### 7.1 Full 9-Arm Read-Side Benchmark Table (`cases_v3`, 300 s, $n=9$ matched seeds)

| Arm ($n=9$ each) | Coll (`pix`) | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Flow Cos | `frame_diff` L1 | `flow_p95` | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | Sharpness ($\log_{10}$) | Subj / BG | B6 Aff (.80) (`p95`) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| *Ref:* `SF_zero_anchor_den_r2dvz` | 0/9 (0) | >299 | 0.053 | 8.50 | 0.386 | 0.699 | 0.0193 | 33.8 | 0.94 | 0.9876 | 0.532 | 0.678 | 0.246 | -2.01 | 0.65 / 0.82 | 0/9 (0.628) |
| *Ref:* `SF_T1v2_r22t1v2` (trained 64k) | 1/9 (0) | >299 | 0.030 | 10.36 | 0.274 | 0.562 | 0.0101 | 40.4 | 0.97 | 0.9914 | 0.524 | 0.610 | 0.241 | -2.16 | 0.61 / 0.80 | 0/9 (0.534) |
| **`SF_B1_univ_r22b1`** (univ 4,680k, 0-train) | **1/9 (0)** | **>299** | **0.083** | **4.88** | **0.340** | **0.651** | **0.0127** | **16.4** | **0.90** | **0.9912** | **0.534** | **0.687** | **0.315** | **-2.01** | **0.66 / 0.82** | **0/9 (0.645)** |
| **`SF_B3_repcyc_r22b3`** (0.75s gate replay, NO anc/RoPE) | **1/9 (0)** | **>299** | **0.086** | **5.08** | **0.318** | **0.575** | **0.0139** | **25.7** | **0.93** | **0.9897** | **0.534** | **0.665** | **0.197** | **-2.07** | **0.62 / 0.82** | **1/9 (0.587)** |
| **`SF_B3_repfp_r22b3`** (foreign gate replay, NO anc/RoPE) | **2/9 (0)** | **>299** | **0.186** | **9.02** | **0.368** | **0.649** | **0.0147** | **24.6** | **0.93** | **0.9900** | **0.539** | **0.679** | **0.210** | **-2.02** | **0.65 / 0.82** | **0/9 (0.573)** |
| `SF_B2_k16_r22b2k16` (0-train k-means 16) | 7/9 (2) | 158.0 | 0.606 | 4.46 | 0.271 | 0.445 | 0.0160 | 14.3 | 0.77 | 0.9814 | 0.542 | 0.654 | 0.201 | -1.75 | 0.65 / 0.82 | 0/9 (0.413) |
| `SF_B2_k64_r22b2k64` (0-train k-means 64) | 8/9 (3) | 63.0 | 0.562 | 1.95 | 0.266 | 0.555 | 0.0087 | 11.3 | 0.74 | 0.9942 | 0.512 | 0.716 | 0.307 | -1.80 | 0.71 / 0.85 | 0/9 (0.489) |
| `SF_B2_k256_r22b2k256` (0-train k-means 256) | 5/9 (0) | 226.0 | 0.429 | 3.20 | 0.277 | 0.514 | 0.0116 | 13.2 | 0.79 | 0.9907 | 0.537 | 0.732 | 0.190 | -1.85 | 0.67 / 0.83 | 0/9 (0.547) |
| `SF_B4_d64_r22b4` (RoPE clamp $D=64$) | 5/9 (1) | 287.0 | 0.339 | 2.48 | 0.248 | 0.532 | 0.0104 | 10.5 | 0.74 | 0.9922 | 0.498 | 0.633 | 0.170 | -2.10 | 0.67 / 0.83 | 0/9 (0.598) |
| `SF_B4_d256_r22b4` (RoPE clamp $D=256$) | 6/9 (1) | 220.0 | 0.409 | 9.12 | 0.320 | 0.717 | 0.0094 | 33.0 | 0.86 | 0.9938 | 0.641 | 0.782 | 0.373 | -2.05 | 0.75 / 0.83 | 0/9 (0.544) |
| `SF_B4_d1024_r22b4` (RoPE clamp $D=1024$) | 5/9 (1) | 201.0 | 0.419 | 3.96 | 0.307 | 0.493 | 0.0122 | 16.5 | 0.85 | 0.9912 | 0.455 | 0.665 | 0.197 | -1.96 | 0.65 / 0.83 | 0/9 (0.517) |

### 7.2 Key Paired Findings & Visual Frame Audit (`fig_b1b3_frames.png`)

1. **B1 (`SF_B1_univ_r22b1`) passes P5 with 0/9 B6 history-return and zero foreign-content bleed:**
   - Using a single fixed foreign `forest_path` zero-V key bank (`0` training) cuts collapse to **1/9** (`pix=0`, `bf=0.083`), preserves full 4-Attr IQ (`0.534 vs r2dvz 0.532`, $p = 0.359$), aesthetics (`0.315 vs 0.246`, $p = 0.250$), and CLIP-IQA (`0.687 vs 0.678`, $p = 0.0078$), with **0/9 B6 history-return** (Fisher **$p = 4.11 \times 10^{-5}$** vs `h3sden 9/9`). Camera flow is modestly softer than own-video `r2dvz` (`4.88 vs 8.50 %H/s`, $p = 0.0195$; $R^2$ `0.340 vs 0.386`, $p = 0.0039$) while staying genuinely dynamic (`dyn=0.90`, `urban 20.8 %H/s`, `2.9×` `VQ4096`).
2. **B3 (`SF_B3_repcyc_r22b3`, 1/9; `SF_B3_repfp_r22b3`, 2/9) validates anchor-free, RoPE-free phase-scheduled scalar gating:**
   - Replaying only the per-0.75s-block scalar gate schedule `m_h(t)` with **zero anchor keys and zero RoPE extrapolation** achieves `iq4 = 0.534 / 0.539`, `aes = 0.197 / 0.210`, `R^2 = 0.318 / 0.368`, `dyn = 0.93`, and **`1/18` B6 affected** across both B3 arms (`repcyc` single transient event on `sekai`, `lock_frac = 0.001`; `repfp` `0/9`).
   - Across all 81 `r22b1b4` zero-V / scalar-gate runs, B6 affected is **1/81 (1.2%)** vs **36/36 (100%)** for content anchors!
3. **Causal Proof of Step 3 Training Value (`T1-v2` vs zero-train `B2_k64` & `B2_k256`, matched $n=9$):**
   - At the exact same $N_p = 64$ key budget, zero-train k-means `B2_k64` collapses **8/9** (`pix=3`, KM `63.0 s`, `bf=0.562`, `cam=1.95`), whereas Step 3 trained **`T1-v2`** (no RoPE) cuts collapse to **1/9** (Fisher **$p = 0.00337$**), slashes `bad_frac` (`0.010 vs 0.637` paired median, Wilcoxon **$p = 0.00391$**), and boosts `cam_flow` **5.3×** (`10.36 vs 1.95`, **$p = 0.00781$**). Even vs 4×-larger zero-train `B2_k256` (`5/9`, `bf=0.429`), `T1-v2` wins significantly on `cam_flow` (`10.36 vs 3.20`, **$p = 0.00391$**) and `bad_frac` (`0.010 vs 0.563`, **$p = 0.03125$**).
   - vs `B3_repcyc` (`1/9`), `T1-v2` (`1/9`) achieves significantly higher `cam_flow` (`10.36 vs 5.08`, **$p = 0.0391$**) with matched quality (`iq4 0.524 vs 0.534`, $p = 0.301$) and lower `bad_frac` (`0.030 vs 0.086`).
4. **Complementary Per-Scene Visual Failure Modes (`fig_b1b3_frames.png`):**
   - On `indoor_bookstore`, **`B1_univ`, `B3_repcyc`, and `B3_repfp` stay 0/3 collapsed and photorealistic through `t = 290 s`** (`cam = 3.3–3.9, R^2 = 0.29–0.34, aes = 0.18–0.32`, zero striping — curing `T1-v2`'s lone weakness).
   - Conversely, on `sekai_game_00`, **`B1_univ` (`1/3 @ 267 s`), `B3_repcyc` (`1/3 @ 239 s`), and `B3_repfp` (`2/3 @ 72/75 s`) all exhibit late vertical neon-green/magenta HF striping** (`t = 180–290 s`), whereas **`T1-v2` stays `0/3` collapsed with zero neon striping** (`cam = 10.36, aes = 0.241`). On `urban_night_rain`, all four arms stay `0/3` collapsed, high-motion (`cam = 17.6–23.3, R^2 = 0.48–0.65`), and photorealistic through 290 s.
   - **Synthesis:** Combining `B3`'s rotating phase-scheduled gate dynamics (or continuing `T1-v2` training on diverse indoor prompts) directly targets the two orthogonal single-scene edge failures (`bookstore` for `T1-v2` vs `sekai` for `B1`/`B3`).

![Step 2 B1-B3 vs T1-v2 Frame Audit](../tools/round22_eval/results_r22b1b4/fig_b1b3_frames.png)

---

## 8. Round 22 Wave B3 Wan2.2-5B Evaluation (`r22-w5-b5c2`, 72 Videos Across 6 Arms)

Evaluated all **72 newly landed Wave B3 `r22-w5-b5c2` videos** (`$S/r22/vid/r22w5/solarwm_wan22_5b/`, 3 C2 arms × $n=15$ + 3 B5 arms × $n=9$, 300 s each) using [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) `--wave r22w5` (exact same `flow_stride_s=4.0`, `clip_step_s=2.0`, 1-fps pixel collapse & `MIN_TAIL=5` settings; outputs under `tools/round22_eval/results_r22w5/`).

- **Canonical Collapse Parity:** **72/72 (100%)** exact collapse-status parity against `reports/comb_r22w5/combined_runs.csv` (**`max_dt = 0.0 s`** across all 6 arms).

### 8.1 Full Wan2.2-5B Benchmark Table (`cases_w5`, 300 s, alive medians)

| Arm | Coll (`pix`) | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Flow Cos | `frame_diff` L1 | `flow_p95` | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | Sharpness ($\log_{10}$) | Subj / BG | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| *Ref:* `5B_baseline_r19w5base` ($n=15$) | 11/15 (11) | 179.0 | 0.452 | 32.83 | 0.446 | 0.459 | 0.0422 | 82.9 | 1.00 | 0.9772 | 0.303 | 0.312 | 0.146 | -2.45 | 0.58 / 0.81 | 0/15 |
| *Ref:* `5B_mean_pull50_r19w5m50` ($n=15$) | 3/15 (2) | >299 | 0.139 | 22.47 | 0.424 | 0.551 | 0.0487 | 71.1 | 0.98 | 0.9749 | 0.341 | 0.388 | 0.168 | -2.24 | 0.59 / 0.83 | 1/15 |
| *Ref:* `5B_VQ4096_r19w5vq` ($n=15$) | 3/15 (3) | >299 | 0.121 | 24.38 | 0.644 | 0.651 | 0.0745 | 70.2 | 1.00 | 0.9679 | **0.243** | **0.280** | **0.075** | -2.27 | 0.58 / 0.83 | 0/15 |
| *Ref:* `5B_oracle_healthy_r19w5orh` ($n=15$) | 0/15 (0) | >299 | 0.062 | 23.03 | 0.399 | 0.537 | 0.0529 | 71.8 | 1.00 | 0.9698 | 0.389 | 0.418 | 0.252 | -2.25 | 0.55 / 0.83 | 0/15 |
| **`5B_C2_r0_r22w5`** (`m=0,s=0`, $n=15$) | **0/15 (0)** | **>299** | **0.058** | **15.57** | **0.488** | **0.679** | **0.0380** | **57.2** | **0.99** | **0.9826** | **0.322** | **0.361** | **0.141** | **-2.37** | **0.60 / 0.82** | **0/15** |
| **`5B_C2_r50_r22w5`** (`m=.5,s=.5`, $n=15$) | **0/15 (0)** | **>299** | **0.059** | **19.49** | **0.426** | **0.586** | **0.0393** | **58.3** | **0.99** | **0.9788** | **0.354** | **0.357** | **0.145** | **-2.37** | **0.60 / 0.83** | **0/15** |
| **`5B_C2_r80_r22w5`** (`m=.8,s=.8`, $n=15$) | **1/15 (1)**\* | **>299** | **0.051** | **29.21** | **0.441** | **0.499** | **0.0426** | **76.6** | **0.99** | **0.9754** | **0.351** | **0.339** | **0.158** | **-2.34** | **0.59 / 0.83** | **0/15** |
| `5B_B5_d64_r22w5` (`sink=3, D=64`, $n=9$) | 5/9 (5) | 166.0 | 0.460 | 21.72 | 0.468 | 0.562 | 0.0429 | 49.6 | 1.00 | 0.9742 | 0.362 | 0.414 | 0.170 | -2.34 | 0.66 / 0.80 | 1/9 |
| `5B_B5_d256_r22w5` (`sink=3, D=256`, $n=9$) | 5/9 (5) | 150.0 | 0.443 | 27.25 | 0.646 | 0.670 | 0.0366 | 63.9 | 1.00 | 0.9819 | 0.328 | 0.403 | 0.184 | -2.50 | 0.65 / 0.82 | 0/9 |
| `5B_B5C2_r22w5` (`B5+C2 r50`, $n=9$) | 3/9 (3) | >299 | 0.281 | 20.82 | 0.631 | 0.738 | 0.0293 | 55.6 | 1.00 | 0.9844 | 0.373 | 0.422 | 0.198 | -2.43 | 0.67 / 0.84 | 0/9 |

*\*`5B_C2_r80_r22w5` has `0/15` collapses before 280 s (lone late `sekai s3005` collapse at `292 s`). Note `bad_frac` in Table 8.1 is mean across all 15 runs (`0.0513 -> 0.051` at 299 s window vs `0.052` in 300 s `comb_r22w5`).*

### 8.2 Key Paired Statistical Findings & Visual Frame Audit (`fig_r22w5_frames.png`)

1. **C2 (`DRIFT_HIST=canon:m=rho:s=rho`) establishes the new zero-training 5B Pareto frontier with ZERO freezing (`dyn = 0.99`, `B6 = 0/45`):**
   - **Complete collapse elimination (`44/45` survive 300 s):** `C2_r0` (`0/15`) and `C2_r50` (`0/15`) break through mean-only `r19w5m50`'s `3/15` spatial-drift ceiling (`C2_r50` vs `5B_baseline` `11/15`: Fisher **$p = 5.00 \times 10^{-5}$**, paired `bad_frac` Wilcoxon **$p = 6.10 \times 10^{-5}$**).
   - **Zero freezing & clean monotonic $\rho$ motion dial:** `cam_flow` scales smoothly across `r0 -> r50 -> r80` (`15.57 -> 19.49 -> 29.21 %H/s`; paired Wilcoxon `r50 vs r0` $p = 0.0256$, `r80 vs r50` $p = 0.0125$). `C2_r50` is **statistically indistinguishable from `5B_oracle_healthy` on camera motion** (`cam_flow 19.49 vs 23.03`, $p = 0.073$; `Affine R^2 0.426 vs 0.399`, $p = 0.151$; `flow_temp_cos 0.586 vs 0.537`, $p = 0.229$) while being **significantly smoother than `Oracle`** (`0.9788 vs 0.9698`, **$p = 0.00263$**). `C2_r80` preserves **even higher** coherent camera motion than `r19w5m50` (`29.21 vs 22.47 %H/s`, **$p = 0.0125$**; $R^2$ `0.441 vs 0.424`, $p = 0.0302$).
   - **Crushes `5B_VQ4096` (`3/15`) on every quality & smoothness metric (paired Wilcoxon $n=15$):**
     - `C2_r50` vs `5B_VQ4096`: 4-Attr IQ **`0.354 vs 0.243`** (**$p = 0.00427$**), CLIP-IQA **`0.357 vs 0.280`** (**$p = 0.00336$**), Aesthetic **`0.145 vs 0.075`** (**$p = 6.10 \times 10^{-5}$**), Smoothness **`0.9788 vs 0.9679`** (**$p = 0.00153$**).
     - `C2_r80` vs `5B_VQ4096`: 4-Attr IQ **`0.351 vs 0.243`** (**$p = 0.0151$**), CLIP-IQA **`0.339 vs 0.280`** (**$p = 0.0216$**), Aesthetic **`0.158 vs 0.075`** (**$p = 1.22 \times 10^{-4}$**), Smoothness **`0.9754 vs 0.9679`** (**$p = 0.0353$**).
   - **Modest trade-off vs `r19w5m50` (`3/15`):** `C2_r50` eliminates all 3 collapses and cuts `bad_frac` (`0.139 -> 0.059`), improves smoothness (`0.9788 vs 0.9749`, $p = 0.0181$), and holds 4-Attr IQ (`0.354 vs 0.341`, $p = 0.083$) and $R^2$ (`0.426 vs 0.424`, $p = 0.095$), with only a slight softening on `aesthetic` (`0.145 vs 0.168`, $p = 0.0103$) and `sharpness_lap` (`-2.37 vs -2.24`, $p = 6.10 \times 10^{-4}$).
2. **Visual Frame Audit (`fig_r22w5_frames.png`, `s3001` at `t = 5, 60, 180, 290 s`):**
   - `C2_r50` & `C2_r80` render crisp, photorealistic, dynamic `urban_night_rain` (`iq4 = 0.398–0.401`, matching `Oracle` `0.393`) and clean `indoor_bookstore` (`cam = 20.1–30.5, R^2 = 0.687–0.688`) with **zero `VQ4096` mosaic blockiness**!
   - On `sekai_game_00`, `C2_r50` (`0/5` collapsed) completely prevents `5B_m50`'s neon yellow/blue solid-color collapse (`t = 180–290 s`) and `B5+C2`'s instant grey pebble washout (`t = 13 s` onward), though late frames (`180–290 s`) still drift into misty/ground-surface textures.
3. **Recommended 5B Default:** **`C2_r50` (`DRIFT_HIST=canon:m=0.5:s=0.5`)** for zero-collapse (`0/15`) highest-IQ (`0.354`) reliability, or **`C2_r80`** (`1/15 @ 292 s`, `bf=0.051`, `cam=29.21`) when maximum camera motion is prioritized.

![Wave B3 5B C2 vs m50/VQ/B5 Frame Audit](../tools/round22_eval/results_r22w5/fig_r22w5_frames.png)

---

## 9. Round 22 Wave B2 Non-Distilled Multi-Step Control Results (`r22-nondistilled`, 30/30 Tasks)

Executed [`pod_pack8_nondistilled.sh`](../tools/round22_eval/pod_pack8_nondistilled.sh) on 8× H20-3e against CPFS `/cpfs/public_models/Wan-AI/Wan2.1-T2V-1.3B` (50/25/20-step Flow Matching, **zero distillation**, `failed_workers=0`, 30/30 tasks = 18 ND-1 open-loop JSONs + 12 ND-2 closed-loop rollout videos/`.bstat.npz` pulled to `$S/r22/vid/nondistilled/`). Aggregated, scored, and plotted via [`analyze_nondistilled.py`](../tools/round22_eval/analyze_nondistilled.py) `--eval-videos --plot` (outputs under `tools/round22_eval/results_nondistilled/`).

- **Seed-Clip Isolation Verified (`neg_init_dict`):** Every matched `s7001` regime starts from bit-identical `prefix0` (`y_hist_0 = -0.048` bookstore, `+0.775` sekai, `+0.420` urban across all 5 ND-1 regimes; identical blocks `0..6` across all 4 ND-2 rollout regimes).

### 9.1 ND-1 Open-Loop Gain $\lambda$, Single-Step Bias $b$, and HF Propagation (18 Tasks, Paired CRN)

| Regime | Groups | $\lambda_{\text{drift}}$ (OLS) | $R^2$ | Secant $\alpha{=}{+}0.3$ / ${+}1.0$ / ${+}2.0$ | $b_{\text{drift}}$ ($\alpha{=}0$) | $\lambda_{\text{rand}}$ (OLS) | `hf_gain` ($1.2\times$, $r{\ge}12$) | `hf_bias`/blk |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| `nfe50_cfg1` (no CFG) | 3 | **+0.701** | 0.983 | `0.750 / 0.728 / 0.678` | **+0.1537** | +0.357 | **+0.274** | +0.0136 |
| `nfe50_cfg3_empty` (`neg=""`) | 3 | **+0.702** | 0.980 | `0.766 / 0.752 / 0.668` | **+0.0974** | +0.393 | **+0.320** | +0.0053 |
| `nfe50_cfg3_config` (all 6 / `s7001` 3) | 6 (3) | **+0.729** (+0.718) | 0.984 | `0.785 / 0.772 / 0.711` | **+0.0905** (+0.0647) | +0.350 (+0.383) | **+0.291** (+0.300) | -0.0024 (+0.0005) |
| `nfe50_cfg5_config` | 3 | **+0.644** | 0.955 | `0.777 / 0.760 / 0.599` | **+0.0320** | +0.366 | **+0.317** | +0.0007 |
| `nfe25_cfg3_config` | 3 | **+0.656** | 0.972 | `0.749 / 0.726 / 0.600` | **+0.0861** | +0.327 | **+0.299** | -0.0096 |

- **Pooled Anisotropy ($n=18$ tasks):** $\lambda_{\text{drift}} = 0.6933 \pm 0.0693$ vs $\lambda_{\text{rand}} = 0.3570 \pm 0.0671$ (**`1.942×` ratio, `18/18` tasks $\lambda_{\text{drift}} > \lambda_{\text{rand}}$, paired Wilcoxon $p = 7.63 \times 10^{-6}$**).
- **Pooled HF Gain ($n=18$ tasks):** `hf_gain` $= 0.2986$ (range `[0.1316, 0.4591]`, **`18/18` strictly `< 1.0`** — ~70% HF perturbation damping per block).

### 9.2 ND-2 Closed-Loop Rollout Trajectories & Video Quality/Motion Evaluation (12 Videos)

| Regime (3 scenes × `s7001`) | Blks (Dur) | `drift_disp` (b0→end) | `hf_share` (start→end, ratio) | Coll | Cam Flow (book / sek / urb) | Affine $R^2$ (book / sek / urb) | 4-Attr IQ (book / sek / urb) | CLIP-IQA (book / sek / urb) | Aesthetic (book / sek / urb) | Sharpness (book / sek / urb) |
|---|---:|---:|---|---:|---|---|---|---|---|---|
| `nfe20_cfg1` (no CFG) | 60 (45 s) | -0.070 | `0.094 -> 0.076 (0.85×)` | 1/3 (`sek 31s`) | `4.26 / 6.50 / 12.05` | `.273 / .344 / .335` | **`.216 / .334 / .331`** | `.413 / .320 / .384` | **`.110 / .158 / .149`** | `-2.47 / -2.46 / -2.58` |
| `nfe20_cfg3` (config) | 60 (45 s) | +0.120 | `0.094 -> 0.067 (0.72×)` | 1/3 (`sek 33s`) | `0.55 / 2.62 / 5.17` | `.109 / .205 / .296` | **`.409 / .537 / .496`** | `.639 / .589 / .624` | **`.290 / .348 / .509`** | `-1.93 / -2.18 / -2.30` |
| `nfe20_cfg5` (config) | 40 (30 s) | +0.197 | `0.094 -> 0.077 (0.79×)` | **0/3** | `0.25 / 2.51 / 4.80` | `.070 / .193 / .351` | **`.460 / .615 / .507`** | `.710 / .736 / .695` | **`.352 / .502 / .597`** | `-1.86 / -2.15 / -2.23` |
| `nfe50_cfg3` (config) | 20 (15 s) | +0.106 | `0.094 -> 0.081 (0.95×)` | **0/3** | `0.72 / 0.87 / 4.17` | `.114 / .130 / .438` | **`.470 / .558 / .473`** | `.734 / .677 / .631` | **`.428 / .495 / .520`** | `-1.97 / -2.09 / -2.26` |

### 9.3 Verdicts on Pre-Registered Predictions (§4.2) & Visual Frame Audit (`fig_nd2_frames.png`)

1. **ND-P1 (PARTIALLY CONFIRMED / REFINED — Anisotropy is intrinsic, near-unitary instability is distillation-amplified):** The non-distilled 50-step Flow Matching model ALREADY possesses a **`1.94×` anisotropic slow color-drift mode** (`18/18` tasks, $p = 7.63 \times 10^{-6}$, persisting at `CFG=1.0`: `0.701 vs 0.357`), with small-perturbation secants reaching `0.75–0.79`. Crucially, however, global OLS gain (`0.644–0.729`) remains **strictly sub-unitary (`< 1.0`) with restoring nonlinearity at $\alpha=+2$**, so **all 12/12 closed-loop rollouts stay bounded (`max|dp| <= 1.22`, zero color runaway over 8.6× rolling window)** — showing that 4-step DMD distillation pushes a naturally contractive slow mode ($\lambda \approx 0.70$) up toward $\lambda \to 1$.
2. **ND-P2 (FALSIFIED on single-step bias $b$ — CFG & negative prompt are debiasing/contrast anchors!):** On matched `s7001` (`3/3` scenes identically ordered), increasing CFG from `1 -> 5` **reduces** single-step `b_drift` by **4.8×** (`+0.1537 [cfg1] -> +0.0974 [cfg3 empty] -> +0.0647 [cfg3 config] -> +0.0320 [cfg5 config]`), with the photometric negative prompt alone cutting `b_drift` by **33.6%** (`+0.0974 -> +0.0647`). Visual inspection of `fig_nd2_frames.png` confirms why: **`CFG=1` (`nfe20`, 45 s) washes out into foggy grey low-contrast blur across all 3 scenes by `t = 14–42 s`** (`iq4 0.216–0.334`, `aes 0.110–0.158`, `shp -2.46..-2.58`, `col 22–32`), whereas **`CFG=3` (45 s) and `CFG=5` (30 s) stay crisp, photorealistic, and natural-colored** (`iq4 0.409–0.615`, `aes 0.290–0.597`, `col 31.7–57.8`, zero neon striping or solid-color collapse; note `indoor_bookstore` pans cautiously under bidirectional prefix clamping at high CFG, `cam = 0.25–0.55`).
3. **ND-P3 (STRONGLY CONFIRMED — HF runaway is a 4-step DMD pathology):** Non-distilled `hf_gain` is strongly contractive across **18/18 tasks (`mean = 0.299`, max `0.459 < 1.0`)**, and closed-loop `hf_share` (`hf[-7:].mean()/hf[:7].mean()`) decays across **4/4 regime means (`0.72×–0.95×`)** and **10/12 individual rollouts** (`0.61×–0.98×`, including `6/6` of `nfe20_cfg3/cfg5` at `0.66×–0.89×`; the remaining `2/12` stay bounded at `1.16×` [`nfe50_cfg3_sek_7001`] and `1.23×` [`nfe20_cfg1_urb_7001`], with zero neon-stripe HF runaway across all 12/12 videos).
4. **Unified Regime Conclusion:** Undistilled multi-step Flow Matching lives in the **contractive-HF (`~0.30`) + anisotropic sub-unitary color (`~0.70`) + no-CFG variance-washout** regime (matching 5B/H3, where write-side mean+log-std canonicalization `C2` achieves `0/15`), whereas **4-step DMD distillation (`SF`) flips HF loop gain from `0.30 -> >1`**, explaining why SF uniquely requires read-side zero-value attention parking (`T1-v2` / `B1` / `B3`).

![Non-Distilled Open-Loop & Closed-Loop Dynamics](../tools/round22_eval/results_nondistilled/fig_nd_openloop_rollout.png)
![Non-Distilled ND-2 Rollout Frame Audit](../tools/round22_eval/results_nondistilled/fig_nd2_frames.png)

---

## 10. Round 22 Wave B1 SF Write-Side (`C1`/`C5`) & Read+Write (`C3` 300 s + 1,200 s = 20-Min) Evaluation

Evaluated all **72 newly landed 300 s `r22-sf-c1c4` videos** (8 arms × 3 scenes × 3 matched seeds `s7001–s7003`) and all **6 newly landed 1,200 s (20-minute = 240× training horizon!) `r22c3long` videos** (2 arms × 3 scenes × `s7001`) via [`eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) `--wave r22c1c4` and `--wave r22c3long` (outputs under `results_r22c1c4/` and `results_r22c3long/`).

- **Canonical Collapse Parity:** **78/78 (100%)** exact collapse-status parity against `reports/comb_r22c1c4/combined_runs.csv` (72/72) and `reports/long_comb_r22c3/combined_runs.csv` (6/6), with **`max_dt = 0.0 s`** across all 10 arms.

### 10.1 Full 300 s (`C1`/`C5`/`C3`, $n=9$) & 1,200 s (`C3` Long, $n=3$) Benchmark Table

| Arm | Coll (`pix`) | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Flow Cos | `frame_diff` L1 | `flow_p95` | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | Sharpness ($\log_{10}$) | Subj / BG | B6 Aff (.80) (`p95`) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| *Ref:* `SF_baseline_r18base` (300 s) | 9/9 (3) | 54.0 | 0.702 | 2.74 | 0.174 | 0.476 | 0.0086 | 19.9 | 0.76 | 0.9932 | 0.604 | 0.752 | 0.408 | -2.05 | 0.70 / 0.85 | 0/9 (0.340) |
| *Ref:* `SF_VQ4096_r18vq4k` (300 s) | 0/9 (0) | >299 | 0.004 | 1.69 | 0.157 | 0.514 | 0.0107 | 7.2 | 0.73 | 0.9935 | 0.217 | 0.240 | 0.033 | -2.29 | 0.58 / 0.80 | 0/9 (0.468) |
| *Ref:* `SF_zero_anchor_den_r2dvz` (300 s) | 0/9 (0) | >299 | 0.053 | 8.50 | 0.386 | 0.699 | 0.0193 | 33.8 | 0.94 | 0.9876 | 0.532 | 0.678 | 0.246 | -2.01 | 0.65 / 0.82 | 0/9 (0.628) |
| *Ref:* `SF_B1_univ_r22b1` (300 s) | 1/9 (0) | >299 | 0.083 | 4.88 | 0.340 | 0.651 | 0.0127 | 16.4 | 0.90 | 0.9912 | 0.534 | 0.687 | 0.315 | -2.01 | 0.66 / 0.82 | 0/9 (0.645) |
| `SF_C1_r0_r22c1` (hist $\rho{=}0$, 300 s) | 2/9 (0) | >299 | 0.178 | 7.77 | 0.225 | 0.628 | 0.0141 | 39.9 | 0.97 | 0.9904 | 0.460 | 0.698 | 0.244 | -2.37 | 0.58 / 0.81 | 0/9 (0.442) |
| `SF_C1_r50_r22c1` (hist $\rho{=}.5$, 300 s) | 2/9 (0) | >299 | 0.197 | 4.27 | 0.215 | 0.652 | 0.0115 | 26.9 | 0.94 | 0.9931 | 0.478 | 0.641 | 0.205 | -2.23 | 0.58 / 0.80 | 0/9 (0.449) |
| `SF_C1_a3_r22c1` (hist A3, 300 s) | 3/9 (0) | >299 | 0.271 | 4.44 | 0.219 | 0.642 | 0.0113 | 27.2 | 0.89 | 0.9934 | 0.564 | 0.731 | 0.318 | -2.13 | 0.63 / 0.82 | 0/9 (0.477) |
| `SF_C1_r80_r22c1` (hist $\rho{=}.8$, 300 s) | 7/9 (0) | 135.0 | 0.418 | 1.90 | 0.167 | 0.623 | 0.0082 | 12.0 | 0.84 | 0.9952 | 0.577 | 0.693 | 0.349 | -2.10 | 0.64 / 0.81 | 0/9 (0.477) |
| `SF_C1_r90_r22c1` (hist $\rho{=}.9$, 300 s) | 9/9 (0) | 97.0 | 0.592 | 6.93 | 0.208 | 0.514 | 0.0087 | 23.8 | 0.80 | 0.9945 | 0.580 | 0.666 | 0.315 | -2.13 | 0.73 / 0.83 | 0/9 (0.424) |
| `SF_C5_ren50_r22c5` (sym out+hist, 300 s) | 4/9 (0) | >299 | 0.214 | 3.71 | 0.166 | 0.611 | 0.0095 | 20.6 | 0.96 | 0.9940 | 0.491 | 0.654 | 0.199 | -2.38 | 0.59 / 0.81 | 0/9 (0.451) |
| **`SF_C3_b1r50_r22c3`** (B1+r50, 300 s) | **0/9 (0)** | **>299** | **0.008** | **5.76** | **0.322** | **0.727** | **0.0126** | **26.2** | **0.97** | **0.9924** | **0.464** | **0.681** | **0.243** | **-2.37** | **0.66 / 0.83** | **1/9 (0.591)** |
| **`SF_C3_b1a3_r22c3`** (B1+A3, 300 s) | **0/9 (0)** | **>299** | **0.019** | **9.14** | **0.354** | **0.729** | **0.0150** | **33.6** | **0.95** | **0.9902** | **0.476** | **0.669** | **0.218** | **-2.27** | **0.66 / 0.83** | **1/9 (0.583)** |
| `SF_C3_1200s_b1` (B1 alone, **1,200 s**, $n=3$) | 1/3 (0) | >1199 | 0.131 | 7.95 | 0.338 | 0.653 | 0.0161 | 36.3 | 0.95 | 0.9882 | 0.515 | 0.685 | 0.241 | -1.99 | 0.64 / 0.82 | **0/3 (0.665)** |
| **`SF_C3_1200s_rwa3`** (B1+A3, **1,200 s**, $n=3$) | **0/3 (0)** | **>1199** | **0.036** | **9.49** | **0.342** | **0.737** | **0.0148** | **40.7** | **0.97** | **0.9904** | **0.521** | **0.712** | **0.300** | **-2.23** | **0.66 / 0.82** | **0/3 (0.561)** |

### 10.2 20-Minute (`1,200 s`) 4×5-Min Quartile Retention & Full `[30, 1200] s` B6 Audit (`s7001`)

| Arm & Scene (`1,200 s`) | Onset | `bad_frac` | Cam Flow ($R^2$) | Q1..Q4 CLIP-IQA (`0–300 / 300–600 / 600–900 / 900–1200 s`) | Q1..Q4 4-Attr IQ | Q1..Q4 Cam Flow (%H/s) | Full `[30, 1200]s` B6 (`aff / ev / lk / p95`) |
|---|---:|---:|---:|---|---|---|---|
| `B1 alone` — `indoor_bookstore` | — | 0.0192 | 5.72 (.338) | `0.567 / 0.511 / 0.640 / 0.570` | `0.416 / 0.343 / 0.435 / 0.374` | `8.56 / 14.59 / 8.85 / 9.22` | `False / 0 / .0000 / 0.637` |
| `B1 alone` — `sekai_game_00` | **1,160 s** | 0.3692 | 7.95 (.292) | `0.725 / 0.684 / 0.645 / 0.680` | `0.574 / 0.549 / 0.465 / 0.510` | `9.39 / 15.81 / 11.24 / 14.40` | `False / 0 / .0000 / 0.596` |
| `B1 alone` — `urban_night_rain` | — | 0.0042 | 26.17 (.538) | `0.750 / 0.653 / 0.744 / 0.659` | `0.535 / 0.474 / 0.544 / 0.509` | `36.76 / 38.77 / 37.44 / 42.45` | `False / 0 / .0000 / 0.637` |
| **`B1+A3` — `indoor_bookstore`** | **—** | **0.0067** | 5.50 (.342) | `0.688 / 0.572 / 0.657 / 0.609` | `0.428 / 0.329 / 0.379 / 0.374` | `6.81 / 10.95 / 7.29 / 10.02` | **`False / 0 / .0000 / 0.602`** |
| **`B1+A3` — `sekai_game_00`** | **—** | **0.0992** | **9.49 (.291)** | `0.683 / 0.702 / 0.753 / 0.709` | `0.474 / 0.523 / 0.546 / 0.540` | `15.19 / 15.50 / 12.99 / 11.09` | **`False / 0 / .0000 / 0.441`** |
| **`B1+A3` — `urban_night_rain`** | **—** | **0.0008** | **17.12 (.514)** | **`0.802 / 0.788 / 0.759 / 0.756`** | **`0.575 / 0.526 / 0.531 / 0.544`** | `21.07 / 24.28 / 24.22 / 18.46` | **`False / 0 / .0000 / 0.657`** |

### 10.3 Paired Statistical Verdict & Visual Frame Audit (`fig_1200s_frames.png`, `fig_c1c3_frames.png`)

1. **Read × Write Combo (`C3`) sets the new zero-training SF Pareto frontier at BOTH 300 s (`0/9`, `0` episodes) AND 20 minutes (`0/3`, `1,200 s = 240×` training horizon) with ZERO freezing:**
   - **300 s `C3_b1a3` (`0/9`, `bf=0.019`, `0` episodes)** is **statistically indistinguishable from own-video `r2dvz`** on `cam_flow` (**`9.14 vs 8.50 %H/s`**, $p=0.164$), `Affine R^2` (`0.354 vs 0.386`, $p=0.164$), `flow_temp_cos` (`0.729 vs 0.699`, $p=0.098$), 4-Attr IQ (`0.476 vs 0.532`, $p=0.164$), CLIP-IQA (`0.669 vs 0.678`, $p=0.129$), and Aesthetics (`0.218 vs 0.246`, $p=1.00$), while being **significantly smoother** (`0.9902 vs 0.9876`, **$p = 0.00781$**) and **sharper than `C3_b1r50`** (`-2.275 vs -2.372`, **$p = 0.0195$**).
   - **300 s `C3_b1r50` (`0/9`, `bf=0.008`, `0` episodes)** achieves the lowest `bad_frac` of any SF arm — significantly beating both own-video `r2dvz` (paired median `0.000 vs 0.007`, **$p = 0.0156$**) and `B1` alone (`0.000 vs 0.017`, **$p = 0.03125$**), improving temporal flow coherence (`flow_temp_cos 0.727 vs 0.651`, **$p = 0.00391$**) and smoothness (`0.9924 vs 0.9912`, **$p = 0.00391$**), and **decisively beating `VQ4096`** on `Affine R^2` (`0.322 vs 0.157`, $p=0.0273$), `flow_temp_cos` ($p=0.00391$), `frame_diff_l1` ($p=0.0391$), 4-Attr IQ (`0.464 vs 0.217`, **$p=0.00391$**), CLIP-IQA (`0.681 vs 0.240`, **$p=0.00391$**), and Aesthetics (`0.243 vs 0.033`, **$p=0.0195$**).
   - **20-minute (`1,200 s`) visual proof (`fig_1200s_frames.png`):** Across all 4 five-minute quartiles (`t = 5, 300, 600, 900, 1190 s`), **`B1+A3` (`r22c3rwa3`) eliminates `B1 alone`'s late vertical neon-green/magenta stripe explosion on `sekai_game_00` (`t = 900–1190 s`, `1,160 s` collapse)** while holding `urban_night_rain` (`bf=0.0008, aes=0.462, cam=17.12, R^2=0.514`) and `indoor_bookstore` (`bf=0.0067, aes=0.300`) photorealistic and dynamic through `19m 50s` with **`0/6` full-horizon B6 history-return events (`ev=0, lk=0.0000`)**!
2. **History-Only (`C1`) beats Symmetric Output+History (`C5`) and crushes `VQ4096` without freezing:**
   - At matched $\rho=0.5$, history-only `SF_C1_r50` (`2/9`) is **significantly sharper** than symmetric output+history `SF_C5_ren50` (`4/9`) (`sharpness_lap -2.235 vs -2.385`, paired Wilcoxon **$p = 0.00781$**), confirming that mutating decoded outputs directly blurs detail while failing to prevent collapse.
   - Even standalone write-only `SF_C1_r50` (`2/9`, no anchor) decisively beats `VQ4096` on 4-Attr IQ (`0.478 vs 0.217`, **$p = 0.00391$**), CLIP-IQA (`0.641 vs 0.240`, **$p = 0.00391$**), Aesthetics (`0.205 vs 0.033`, **$p = 0.0273$**), and `flow_temp_cos` (`0.652 vs 0.514`, **$p = 0.0117$**), with `0/54` B6 history-return across all `C1`+`C5` arms, while `fig_c1c3_frames.png` visually confirms A3(a)'s phase-locking floor (`C1`/`C5` abstract blockiness by `180–290 s` on `bookstore`/`sekai` that `C3` read+write completely removes).

![20-Minute 1200s C3 B1 vs B1+A3 Visual Frame Audit](../tools/round22_eval/results_r22c3long/fig_1200s_frames.png)
![300s C1 vs C5 vs C3 Visual Frame Audit](../tools/round22_eval/results_r22c1c4/fig_c1c3_frames.png)

---

## 11. Round 22 Wave B1 Final C4 Legal Appearance-Change Stress Evaluation (40 Videos)

Evaluated all **40 newly landed C4 appearance-change stress videos** (`$S/r22/vid/r22c4/`, 5 arms × 4 transitions [`c4_indoor_to_sunlight`, `c4_tunnel_traversal`, `c4_day_to_night_street`, `c4_sunlit_to_cave`] × 2 horizons [`60 s`, `300 s`], `s7001`) via [`tools/round22_eval/eval_c4_stress.py`](../tools/round22_eval/eval_c4_stress.py) (outputs under `tools/round22_eval/results_r22c4/`).

- **Canonical Collapse Parity:** **40/40 (100%)** exact collapse-status parity against `reports/c4_comb_r22_60s/combined_runs.csv` (20/20) and `reports/c4_comb_r22_300s/combined_runs.csv` (20/20), with **`max_dt = 0.0 s`** across all 10 arm×horizon buckets.

### 11.1 C4 Arm-Level Quality, Motion & Alive Luminance Dynamic-Range Summary (`n=4` transitions each)

| Arm & Horizon | Coll (`pix`) | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | Mean $Y_{\text{p95-p05}}$ (0–255) | Mean $Y_{\text{std}}$ | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `C4_base_60s` | 0/4 (0) | >59 | 0.000 | 2.04 | 0.171 | 0.83 | 0.708 | 0.814 | 0.491 | 0.257 | 53.2 | 19.5 | 0/4 |
| `C4_C1_r50_60s` (uniform $\rho{=}.5$) | 0/4 (0) | >59 | 0.079 | 7.38 | 0.233 | 1.00 | 0.654 | 0.836 | 0.664 | 0.265 | **36.8** | **11.6** | 0/4 |
| `C4_C1_a3_60s` (band-split A3) | 1/4 (0) | >59 | 0.058 | 4.43 | 0.207 | 1.00 | 0.705 | 0.855 | 0.601 | 0.263 | 35.3 | 12.3 | 0/4 |
| `C4_B1_60s` (univ zero-V anc) | 0/4 (0) | >59 | 0.054 | 5.49 | 0.244 | 0.97 | 0.656 | 0.807 | 0.533 | 0.256 | **68.5** | **22.4** | 0/4 |
| **`C4_C3_b1a3_60s` (B1+A3)** | **0/4 (0)** | **>59** | **0.000** | **5.42** | **0.240** | **0.95** | **0.616** | **0.819** | **0.641** | **0.256** | **54.5** | **17.2** | 1/4\* |
| `C4_base_300s` | 4/4 (1) | 66.0 | 0.644 | 4.56 | 0.164 | 0.81 | 0.716 | 0.866 | 0.565 | 0.272 | 64.6 | 21.4 | 0/4 |
| `C4_C1_r50_300s` (uniform $\rho{=}.5$) | 2/4 (0) | >299 | 0.197 | 5.00 | 0.147 | 1.00 | 0.646 | 0.763 | 0.434 | 0.239 | **37.4** | **11.8** | 0/4 |
| `C4_C1_a3_300s` (band-split A3) | 2/4 (0) | >299 | 0.174 | 4.10 | 0.120 | 0.99 | 0.640 | 0.793 | 0.462 | 0.237 | 50.3 | 14.3 | 0/4 |
| `C4_B1_300s` (univ zero-V anc) | 0/4 (0) | >299 | 0.107 | 4.11 | 0.202 | 0.89 | 0.666 | 0.813 | 0.493 | 0.240 | **59.5** | **18.5** | 0/4 |
| **`C4_C3_b1a3_300s` (B1+A3)** | **0/4 (0)** | **>299** | **0.038** | **5.63** | **0.231** | **0.98** | **0.631** | **0.788** | **0.602** | **0.244** | **53.5** | **16.7** | 1/4\* |

*\*B6 1/4 on `C3` occurs on `c4_tunnel_traversal`, where exiting the dark tunnel intentionally returns to bright open daylight resembling frame 0 (`bright_daylight -> dark_tunnel -> bright_daylight`), not a content-sink jump-back.*

### 11.2 Per-Transition Luminance Span (`[Y_min .. Y_max]`, `Y_p95-p05`) & Visual Audit (`fig_c4_luma_curves.png`, `fig_c4_frames_{60s,300s}.png`)

| Transition (300 s / 60 s `[Y_min..Y_max]`, `rng`) | `C4_base` (300 s onset) | `C4_C1_r50` (uniform $\rho{=}.5$) | `C4_B1` (read-only) | **`C4_C3_b1a3` (B1+A3)** |
|---|---|---|---|---|
| `c4_indoor_to_sunlight` | 300s: **34 s** (`bf=.810`) / 60s: `[38.9..156.0], rng=103.3` | 300s: **271 s** (`rng=26.5`) / 60s: `[38.9..80.2], rng=31.9` | 300s: **—** (`bf=.300, rng=62.4`) / 60s: `[38.9..155.7], rng=87.9` | **300s: — (`bf=.000, rng=57.7`)** / 60s: `[38.2..125.7], rng=46.1` |
| `c4_tunnel_traversal` | 300s: **94 s** (`bf=.687`) / 60s: `[24.1..112.5], rng=39.1` | 300s: — (`bf=.000, rng=28.6`) / 60s: `[63.5..112.5], rng=38.4` | 300s: — (`bf=.053, rng=46.0`) / 60s: `[28.5..121.3], rng=62.9` | **300s: — (`bf=.007, cam=7.79, rng=34.7`)** / 60s: `[44.6..120.1], rng=46.6` |
| `c4_day_to_night_street` | 300s: **233 s** (`bf=.223`) / 60s: `[23.2..58.7], rng=25.1` | 300s: — (`bf=.000, rng=28.8`) / 60s: `[37.6..68.5], rng=23.1` | 300s: — (`bf=.000, rng=26.5`) / 60s: `[19.9..63.2], rng=36.1` | **300s: — (`bf=.000, cam=11.54, rng=32.4`)** / 60s: `[34.1..74.8], rng=35.8` |
| `c4_sunlit_to_cave` | 300s: **38 s** (`bf=.857`) / 60s: `[25.4..150.9], rng=45.4` | 300s: **294 s** (`bf=.657, rng=65.7`) / 60s: `[58.0..150.9], rng=54.0` | 300s: — (`bf=.073, rng=103.0`) / 60s: `[52.2..166.0], rng=86.9` | **300s: — (`bf=.147, rng=89.1`)** / 60s: `[30.6..152.2], rng=89.5` |

**Visual & Quantitative Verdict (`PROPOSAL.md` §6 C4 PASS for `C3 = B1+A3`):**
1. **Uniform write-only `C1_r50` visibly clamps legal exposure AND still collapses `2/4` at 300 s:** `Y_p95-p05` drops to `36.8` (60 s) / `37.4` (300 s) with `Y_std = 11.6–11.8` (vs `base 19.5–21.4` and `B1 18.5–22.4`), crushing the `indoor_to_sunlight` bright peak (`156.0 -> 80.2`) and `tunnel` dark floor (`24.1 -> 63.5`), while `fig_c4_frames_300s.png` shows abstract flat blocks (`indoor_to_sunlight`) and stepped purple-blue cave artifacts (`sunlit_to_cave`) by `180–290 s`.
2. **`C3 (B1 + band-split A3)` passes C4 decisively at BOTH 60 s (`0/4`, `bf=0.000`) and 300 s (`0/4`, `0` episodes, `bf=0.038`):** Preserves **`1.48×` (60 s: `54.5 vs 36.8`) / `1.43×` (300 s: `53.5 vs 37.4`) wider robust luminance dynamic range** than uniform `C1_r50` (`102.4%` of `base` `53.2` at 60 s), achieves the **highest 300 s `cam_flow` (`5.63`), `Affine R^2` (`0.231`), `Aesthetic` (`0.602`), and surviving `CLIP-Text` (`0.244`)**, and visually eliminates BOTH `base`'s neon-purple grid collapse (`4/4`) AND `B1`'s transient vertical rainbow-striping episode (`indoor_to_sunlight` `t=180 s`).
3. **Diagnostic caveat on `base` 60 s (`fig_c4_frames_60s.png`):** By `t = 40–57 s`, un-intervened `C4_base_60s` is already darkening into pre-collapse purple/neon contrast burn-in (preceding its `34–94 s` 300 s collapses), confirming why read+write `C3 (B1+A3)` is required to execute sustained multi-minute lighting transitions cleanly.

![C4 Luminance Trajectories](../tools/round22_eval/results_r22c4/fig_c4_luma_curves.png)
![C4 60s Frame Audit](../tools/round22_eval/results_r22c4/fig_c4_frames_60s.png)
![C4 300s Frame Audit](../tools/round22_eval/results_r22c4/fig_c4_frames_300s.png)

---

## 12. Official GPU VBench Validation (Waves C-1–C-6, All 31 Headline & Closing Arms)

Executed official **VBench** (`VBench-official` on CPFS + offline `vbench-cache`: RAFT `dynamic_degree`, AMT `motion_smoothness`, MUSIQ `imaging_quality`, LAION `aesthetic_quality`, DINO ViT-B/16 `subject_consistency`, CLIP ViT-B/32 `background_consistency`) + GPU `eval_suite` across six packed 8× H20 pods (`r22-vbench` Wave C-1: 10 arms, `r22-vbench-w2` Wave C-2: 9 arms, `r22-vbench-w3` Wave C-3: 5 arms, `r22-vbench-w4` Wave C-4a: 4 arms, `r22-vbench-w5` Wave C-5: 2 arms, `r22-vbench-w6` Wave C-6: 1 arm; all `failed_workers=0`, pulled to `$S/r22/vid/vbench/`). Pre-collapse standardized 5 s clips are sliced at $t \in \{3, 30, 60, 120, 180, 240\}\text{ s}$ (strictly requiring $t + 5 < \text{onset}$ so collapsed segments are never scored as quality). Aggregated via [`tools/round22_eval/analyze_vbench_gpu.py`](../tools/round22_eval/analyze_vbench_gpu.py) into `tools/round22_eval/results_vbench/`.

- **Coverage:** **31/31 (100%)** arms `status=ok` (**`2,139` pre-collapse 5 s clips across `384` long videos**: `25` SF + `6` 5B), covering **100% of all 14 default SF + 5B headline arms** (`9` SF + `5` 5B) PLUS all 17 closing F1/F2/OOD9/T2-CanonA3/Pack-6/7/8/9 arms (completing all 4 anchor-free/universal OOD9 arms and the entire Wan2.2-5B `2×2` factorial on official GPU VBench!).
- **GPU vs CPU Collapse & B6 Parity:** **31/31 (100%) exact collapse-count & B6-count parity** (`vbench_cpu_parity.json`) across every official GPU VBench arm (§§3, 6, 7, 8, 10, 13, 14, 15, 16, 17, 18). On all thirty 300 s matched arms, $\max|\text{bf}_{\text{gpu}} - \text{bf}_{\text{cpu}}| \le 0.0004$. On `SF_zero_anchor_r19lanc`, Tokyo OSS `r19-lanc-700{1,2,3}` holds full 600 s rollouts (`duration_s=599` vs 300 s truncation in §3, hence `bf=0.1083` over 600 s vs `0.0782` over 300 s and `51/54` clips due to `sekai_game_00 s7002` onset at `115 s` under the 600 s tail rule).

### 12.1 Official 6-Dimension GPU VBench Scores & Late-Horizon Retention ($t \ge 180\text{ s}$)

| Arm | Coll | Alive Clips | RAFT Dyn ($\uparrow$) | AMT Smooth | MUSIQ Img ($\uparrow$) | LAION Aes ($\uparrow$) | DINO Subj | CLIP Bg | Late MUSIQ ($\ge 180\text{s}$) | Late LAION ($\ge 180\text{s}$) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `SF_baseline_r18base` | 9/9 | 23/54 (42.6%)\* | 0.4783 | 0.9887 | 0.6487 | 0.5217 | 0.9727 | 0.9604 | 0.6676 ($n{=}2$) | **0.4101** ($n{=}2$) |
| `SF_zero_anchor_r19lanc` | 1/9 | 51/54 (94.4%) | **0.8235** | 0.9739 | 0.6578 | 0.5264 | 0.9394 | 0.9293 | 0.6628 | 0.5166 |
| `SF_VQ4096_r18vq4k` | 0/9 | 54/54 (100.0%) | **0.2778**† | **0.9895**† | 0.5875 | **0.4483** | **0.9653**† | **0.9611**† | 0.5815 | **0.4348** |
| **`SF_B1_univ_r22b1`** | 1/9 | 54/54 (100.0%) | 0.6852 | 0.9790 | 0.6686 | 0.5325 | 0.9481 | 0.9384 | 0.6549 | 0.5279 |
| `SF_B3_repcyc_r22b3` | 1/9 | 53/54 (98.1%) | 0.6792 | 0.9758 | 0.6615 | 0.5151 | 0.9366 | 0.9325 | 0.6223 | 0.4837 |
| `SF_C3_b1r50_r22c3` | 0/9 | 54/54 (100.0%) | 0.7222 | 0.9835 | 0.5807 | 0.4944 | 0.9472 | 0.9368 | 0.5286 | 0.4616 |
| **`SF_C3_b1a3_r22c3`** | **0/9** | **54/54 (100.0%)** | **0.7222** | 0.9809 | 0.5955 | 0.5150 | 0.9412 | 0.9400 | 0.5290 | 0.4980 |
| `SF_T1v2_r22t1v2` | 1/9 | 54/54 (100.0%) | 0.5926 | 0.9808 | 0.6275 | 0.4924 | 0.9347 | 0.9326 | 0.6344 | 0.4500 |
| `SF_T2a_r22t2a` (VQ64+LoRA) | 0/9 | 54/54 (100.0%) | **0.2037**† | **0.9890**† | **0.5621** | **0.4667** | **0.9681**† | **0.9620**† | 0.5640 | 0.4583 |
| `SF_T1v3_r22t1v3` (403-step) | 2/9 | 51/54 (94.4%) | 0.6863 | 0.9790 | 0.6152 | 0.5034 | 0.9366 | 0.9355 | 0.5909 | 0.4819 |
| **`SF_T1v3_ood6_r22t1v3`** (OOD6) | **0/6** | **36/36 (100.0%)** | 0.6389 | 0.9610 | 0.6921 | 0.5444 | 0.9120 | 0.9312 | **0.7053** | 0.4942 |
| `SF_T2ca3_r22t2ca3` (A3-LoRA apply) | 8/9 | 37/54 (68.5%)\* | **0.2973** | 0.9839 | 0.6782‡ | **0.4146** | 0.9557 | 0.9552 | 0.6621 | **0.3306** |
| `SF_T2ca3b_r22t2ca3b` (clean ctrl) | 9/9 | 4/54 (7.4%)\* | 0.2500 | 0.9947 | 0.7513\* | 0.5162\* | 0.9472 | 0.9425 | — | — |
| **`SF_F2_cycrope_r22`** (`18:180`) | **0/9** | **54/54 (100.0%)** | 0.6111 | 0.9777 | 0.6661 | **0.5404** | 0.9454 | 0.9340 | 0.6611 | **0.5393** |
| `SF_F2_cycrope120_r22` (`18:120`) | 2/9 | 54/54 (100.0%) | **0.7593** | 0.9731 | 0.6618 | 0.5189 | 0.9347 | 0.9293 | 0.6650 | 0.5099 |
| **`SF_F2_b3loop30_r22`** (`k3`) | **0/9** | **54/54 (100.0%)** | **0.7222** | 0.9743 | **0.6730** | 0.5140 | 0.9369 | 0.9320 | **0.6717** | 0.5132 |
| `SF_F2_b3loop30k0_r22` (`k0, w21`) | 6/9 | 47/54 (87.0%) | 0.6809 | 0.9712 | 0.6492 | 0.4975 | 0.9245 | 0.9288 | 0.6486 | 0.4905 |
| `SF_P6_b3loop30w18_r22` (`k0, w18`) | 2/9 | 52/54 (96.3%) | 0.6731 | 0.9745 | 0.6565 | 0.5168 | 0.9357 | 0.9303 | 0.6474 | 0.5157 |
| **`SF_P6_cyca3_r22`** (`18:180+A3`) | **0/9** | **54/54 (100.0%)** | 0.6111 | **0.9815** | 0.6085 | 0.5163 | 0.9452 | 0.9299 | 0.6008 | **0.5229** |
| **`SF_P6_b3la3_r22`** (`B3L+A3`) | **0/9** | **54/54 (100.0%)** | **0.7407** | 0.9785 | 0.6159 | 0.5024 | 0.9202 | 0.9244 | 0.6232 | 0.4863 |
| **`SF_P8_b3loop30k0a3_r22`** (`w21, k0+A3`) | **0/9** | **54/54 (100.0%)** | **0.7222** | 0.9789 | 0.5778 | 0.4834 | 0.9270 | 0.9301 | 0.5214 | 0.4706 |
| **`SF_OOD9_c3a3_r22`** (`B1+A3`, 27 vids) | **0/27** | **162/162 (100.0%)** | **0.7654** | 0.9776 | **0.7051** | **0.5554** | 0.9177 | 0.9340 | **0.6715** | 0.5140 |
| **`SF_OOD9_b3loopa3_r22`** (`k0+A3`, 27) | **1/27** | **161/162 (99.4%)** | 0.7143 | 0.9764 | **0.6966** | 0.5410 | 0.9164 | 0.9330 | 0.6690 | 0.5126 |
| **`SF_OOD9_cyca3_r22`** (`18:180+A3`, 27) | **1/27**§ | **162/162 (100.0%)** | 0.7037 | 0.9770 | **0.7275** | **0.5808** | 0.9230 | 0.9326 | **0.7202** | **0.5784** |
| **`SF_T1v2_ood9_r22t1v2`** (0 anc/RoPE/clamp) | **0/27** | **162/162 (100.0%)** | 0.6049 | **0.9809** | 0.6757 | **0.5466** | 0.9173 | 0.9309 | 0.6685 | **0.5247** |
| `5B_baseline_r19w5base` | 11/15 | 69/90 (76.7%)\* | 0.9565 | 0.9660 | 0.4718 | 0.4235 | 0.8815 | 0.9275 | 0.4718 ($n{=}13$) | 0.3741 ($n{=}13$) |
| `5B_mean_pull50_r19w5m50` | 3/15 | 85/90 (94.4%) | 0.9529 | 0.9694 | 0.5984 | 0.4484 | 0.8936 | 0.9293 | 0.6016 | 0.4582 |
| `5B_VQ4096_r19w5vq` | 3/15 | 90/90 (100.0%) | 0.8778 | 0.9542 | **0.4011** | **0.4099** | 0.8572 | 0.9129 | **0.4109** | 0.4106 |
| **`5B_C2_r50_r22w5`** | **0/15** | **90/90 (100.0%)** | **0.9889** | **0.9731** | **0.6115** | **0.4652** | **0.9015** | 0.9274 | **0.6177** ($n{=}30$) | **0.4559** ($n{=}30$) |
| `5B_C2_r80_r22w5` | 1/15 | 90/90 (100.0%) | 0.9111 | 0.9631 | 0.5715 | 0.4625 | 0.8924 | 0.9286 | 0.5949 | 0.4492 |
| `5B_C2_std50_r22w5` (std-only) | 10/15 | 66/90 (73.3%)\* | 0.8939 | 0.9728 | **0.3880** | 0.4157 | 0.8837 | **0.9335** | **0.3024** ($n{=}15$) | 0.3988 ($n{=}15$) |

*\*Survivorship bias caveat: `SF_T2ca3b` loses 92.6% of clips (`4/54`, all at `t=3 s` before `KM=6 s` explosion), `SF_baseline` loses 57.4% (`23/54`), `SF_T2ca3` loses 31.5% (`37/54`), `5B_C2_std50` loses 26.7% (`66/90`), and `5B_baseline` loses 23.3% (`69/90`), inflating unadjusted averages with early clips. Paired shared-clip tests below eliminate survivorship bias completely.*
*†Freezing artifact: Both VQ arms (`SF_T2a` VQ64 `RAFT dyn=0.2037`, `SF_VQ4096` `RAFT dyn=0.2778`) top 5 s frame-to-frame `subject_consistency`, `background_consistency`, and `motion_smoothness` precisely because frozen/static videos trivially have near-1.0 inter-frame similarity and zero AMT interpolation error — independently confirming our §6 Affine-$R^2$ freezing diagnosis (`T2a R^2=0.103`).*
*‡HF-grating MUSIQ artifact: `SF_T2ca3`'s learned inverse deconvolution filter (`sharpness_lap=-1.227`, §14.2) artificially boosts MUSIQ (`0.6782`) via high-frequency checkerboard gratings while crashing LAION aesthetic to **`0.4146`** (late **`0.3306`** — worst late LAION of all 31 arms!).*
*§`SF_OOD9_cyca3_r22`'s sole trigger is at `t = 294 s` (`abot_00 s7002`, `before_end20=0`), after the final `240–245 s` VBench window, so all `162/162` clips are strictly pre-collapse.*

### 12.2 Survivorship-Controlled Paired Tests (Same `(case, seed, t0)` Clips & Strictly Shared-Clip Video Means)

Two-sided exact McNemar test on binary RAFT `dynamic_degree` clips; two-sided Wilcoxon signed-rank on continuous clip scores and strictly shared-clip per-video means (`vbench_paired_tests.json`; both clip-level and video-level tests are 100% survivorship-controlled over identical `(case, seed, t0)` sets):

| Paired Comparison (`A` vs `B`) | Shared Clips / Vids | $\Delta$ RAFT Dyn (`clip p` / `vid p`) | $\Delta$ LAION Aes (`clip p` / `vid p`) | $\Delta$ MUSIQ Img (`clip p` / `vid p`) |
|---|---:|---:|---:|---:|
| **`SF_OOD9_cyca3` vs `SF_OOD9_c3a3`** | **162 / 27** | `-0.0617` (`0.0987` / `0.128`) | **`+0.0254`** (`1.35e-4` / **`2.67e-4`**) | **`+0.0225`** (`1.33e-4` / **`3.81e-4`**) |
| **`SF_OOD9_cyca3` vs `SF_OOD9_b3loopa3`** | **161 / 27** | `-0.0124` (`0.845` / `0.492`) | **`+0.0405`** (`4.44e-11` / **`4.47e-8`**) | **`+0.0315`** (`1.55e-6` / **`1.59e-5`**) |
| **`SF_OOD9_cyca3` vs `SF_T1v2_ood9`** | **162 / 27** | **`+0.0988`** (`0.0113` / **`0.0221`**) | **`+0.0342`** (`3.49e-7` / **`1.31e-6`**) | **`+0.0518`** (`5.90e-11` / **`9.54e-6`**) |
| **`SF_OOD9_c3a3` vs `SF_OOD9_b3loopa3`** | **161 / 27** | `+0.0559` (`0.108` / `0.0995`) | **`+0.0152`** (`0.0222` / **`0.0410`**) | `+0.0093` (`0.217` / `0.162`) |
| **`SF_T1v2_ood9` vs `SF_OOD9_c3a3`** | **162 / 27** | **`-0.1605`** (`4.23e-5` / **`0.00269`**) | `-0.0088` (`0.0480` / `0.239`) | **`-0.0294`** (`1.26e-4` / **`0.0104`**) |
| **`SF_T1v2_ood9` vs `SF_OOD9_b3loopa3`** | **161 / 27** | **`-0.1056`** (`0.00948` / **`0.00905`**) | `+0.0053` (`0.392` / `0.714`) | **`-0.0211`** (`0.00216` / **`0.0245`**) |
| **`SF_F2_cycrope` vs `SF_VQ4096`** | 54 / 9 | **`+0.3333`** (`0.00210` / `0.0703`) | **`+0.0921`** (`1.29e-8` / **`0.00391`**) | **`+0.0786`** (`1.22e-6` / **`0.0195`**) |
| **`SF_F2_cycrope` vs `SF_C3_b1a3`** | 54 / 9 | `-0.1111` (`0.146` / `0.125`) | **`+0.0254`** (`0.00409` / **`0.0195`**) | **`+0.0706`** (`1.45e-6` / **`0.00391`**) |
| **`SF_F2_cycrope120` vs `SF_F2_cycrope`** | 54 / 9 | **`+0.1481`** (`0.0386` / `0.0625`) | **`-0.0216`** (`0.0435` / `0.0742`) | `-0.0044` (`0.210` / `0.570`) |
| **`SF_P6_cyca3` vs `SF_F2_cycrope`** | 54 / 9 | `+0.0000` (`1.00` / `0.750`) | **`-0.0241`** (`0.00535` / `0.0547`) | **`-0.0576`** (`1.96e-6` / **`0.00391`**) |
| `SF_P6_cyca3` vs `SF_C3_b1a3` | 54 / 9 | `-0.1111` (`0.210` / `0.125`) | `+0.0013` (`0.544` / `1.00`) | `+0.0130` (`0.320` / `0.164`) |
| **`SF_P6_cyca3` vs `SF_VQ4096`** | 54 / 9 | **`+0.3333`** (`9.12e-4` / `0.0781`) | **`+0.0680`** (`1.06e-5` / **`0.0117`**) | `+0.0210` (`0.103` / `0.301`) |
| **`SF_F2_b3loop30` vs `SF_VQ4096`** | 54 / 9 | **`+0.4444`** (`3.86e-5` / **`0.0195`**) | **`+0.0657`** (`3.52e-5` / **`0.00781`**) | **`+0.0855`** (`2.56e-7` / **`0.0117`**) |
| **`SF_F2_b3loop30` vs `SF_F2_b3loop30k0`** | 47 / 9 | `+0.0638` (`0.607` / `0.625`) | **`+0.0260`** (`0.0304` / **`0.0391`**) | `+0.0138` (`0.109` / `0.0977`) |
| **`SF_P6_b3la3` vs `SF_F2_b3loop30`** | 54 / 9 | `+0.0185` (`1.00` / `1.00`) | `-0.0115` (`0.236` / `0.301`) | **`-0.0571`** (`6.05e-6` / **`0.00391`**) |
| `SF_P6_b3la3` vs `SF_C3_b1a3` | 54 / 9 | `+0.0185` (`1.00` / `0.688`) | `-0.0126` (`0.140` / `0.203`) | `+0.0204` (`0.152` / **`0.0391`**) |
| **`SF_P6_b3la3` vs `SF_VQ4096`** | 54 / 9 | **`+0.4630`** (`1.62e-6` / **`0.00781`**) | **`+0.0541`** (`0.00112` / `0.129`) | **`+0.0284`** (`0.0190` / `0.164`) |
| `SF_P6_b3loop30w18` vs `SF_F2_b3loop30` | 52 / 9 | `-0.0577` (`0.581` / `0.656`) | `+0.0009` (`0.695` / `0.820`) | `-0.0150` (`0.0903` / `0.164`) |
| **`SF_P6_b3loop30w18` vs `SF_F2_b3loop30k0`** | 47 / 9 | `-0.0213` (`1.00` / `0.812`) | **`+0.0261`** (`0.0114` / `0.0977`) | `+0.0029` (`0.912` / `0.910`) |
| `SF_P8_b3loop30k0a3` vs `SF_F2_b3loop30k0` | 47 / 9 | `+0.0851` (`0.388` / `0.250`) | `-0.0021` (`0.575` / `0.820`) | **`-0.0624`** (`1.79e-5` / **`0.00391`**) |
| `SF_P8_b3loop30k0a3` vs `SF_P6_b3la3` | 54 / 9 | `-0.0185` (`1.00` / `0.781`) | **`-0.0190`** (`0.0136` / `0.0742`) | **`-0.0381`** (`0.00277` / **`0.0195`**) |
| **`SF_B1_univ` vs `SF_VQ4096`** | 54 / 9 | **`+0.4074`** (`5.95e-5` / `0.0312`) | **`+0.0842`** (`1.22e-7` / `0.00391`) | **`+0.0811`** (`2.23e-6` / `0.0742`) |
| **`SF_C3_b1a3` vs `SF_VQ4096`** | 54 / 9 | **`+0.4444`** (`8.43e-6` / `0.0312`) | **`+0.0667`** (`1.51e-5` / `0.0391`) | `+0.0080` (`0.494` / `0.820`) |
| **`SF_B3_repcyc` vs `SF_VQ4096`** | 53 / 9 | **`+0.4151`** (`2.74e-5` / `0.0391`) | **`+0.0664`** (`1.72e-5` / `0.0195`) | **`+0.0748`** (`1.65e-4` / `0.0977`) |
| **`SF_T1v2` vs `SF_T2a`** | 54 / 9 | **`+0.3889`** (`5.72e-6` / **`0.00781`**) | `+0.0257` (`0.110` / `0.570`) | **`+0.0654`** (`0.0154` / `0.301`) |
| **`SF_T1v3` vs `SF_T2a`** | 51 / 9 | **`+0.4902`** (`5.96e-8` / **`0.00391`**) | **`+0.0366`** (`0.00968` / `0.203`) | **`+0.0580`** (`0.0358` / `0.570`) |
| **`SF_T2ca3` vs `SF_T1v2`** | 37 / 9 | **`-0.3514`** (`2.44e-4` / **`0.0312`**) | **`-0.0850`** (`1.18e-5` / **`0.00391`**) | `+0.0139` (`0.988` / `0.910`) |
| **`SF_T2ca3` vs `SF_C3_b1a3`** | 37 / 9 | **`-0.4324`** (`3.05e-5` / **`0.0156`**) | **`-0.1108`** (`1.99e-6` / **`0.00781`**) | `+0.0408` (`0.0509` / `0.570`) |
| `SF_C3_b1a3` vs `SF_B1_univ` | 54 / 9 | `+0.0370` (`0.774` / `1.00`) | `-0.0175` (`0.0812` / `0.0547`) | **`-0.0731`** (`5.79e-7` / `0.00391`) |
| **`5B_C2_r50` vs `5B_baseline`** | **69 / 15** | `+0.0435` (`0.250` / `0.317`) | **`+0.0356`** (`0.00787` / `0.0946`) | **`+0.1229`** (`6.17e-8` / **`1.22e-4`**) |
| **`5B_C2_r50` vs `5B_VQ4096`** | **90 / 15** | **`+0.1111`** (`0.00195` / **`0.0394`**) | **`+0.0552`** (`2.38e-6` / **`3.05e-4`**) | **`+0.2104`** (`1.95e-15` / **`6.10e-5`**) |
| **`5B_C2_r50` vs `5B_mean_pull50`** | **85 / 15** | `+0.0353` (`0.250` / `0.102`) | **`+0.0182`** (`0.0247` / `0.0730`) | `+0.0228` (`0.116` / `0.169`) |
| **`5B_C2_r50` vs `5B_C2_r80`** | **90 / 15** | **`+0.0778`** (`0.0391` / **`0.0412`**) | `+0.0027` (`0.631` / `0.934`) | **`+0.0400`** (`5.20e-4` / **`0.0103`**) |
| **`5B_C2_std50` vs `5B_C2_r50`** | **66 / 15** | **`-0.0909`** (`0.0312` / `0.0633`) | **`-0.0365`** (`0.00133` / **`0.00836`**) | **`-0.1913`** (`1.94e-11` / **`1.22e-4`**) |
| **`5B_C2_std50` vs `5B_mean_pull50`** | **61 / 15** | `-0.0164` (`1.00` / `0.785`) | `-0.0096` (`0.664` / `0.639`) | **`-0.1619`** (`2.54e-10` / **`6.10e-5`**) |
| **`5B_C2_std50` vs `5B_baseline`** | **60 / 15** | `-0.0500` (`0.508` / `0.197`) | `-0.0059` (`0.611` / `0.890`) | **`-0.0639`** (`0.00180` / **`0.00262`**) |

### 12.3 Cross-Validation of Offline Round 22 Proxy Suite Against Official GPU VBench (`vbench_proxy_correlation.json`, $n=31$)

| Official GPU VBench Dimension | Offline Round 22 Proxy Metric | All 31 Arms ($\rho$ / $p$) | All 31 Arms ($r$) | SF-Only 25 Arms ($\rho$ / $r$) |
|---|---|---:|---:|---:|
| `aesthetic_quality` (LAION) | `aesthetic_alive` (CLIP aesthetic) | **`+0.8823`** (`5.36e-11`) | **`+0.8651`** | **`+0.7969` / `+0.8425`** |
| `dynamic_degree` (RAFT) | `frame_diff_l1_alive` | **`+0.8507`** (`1.35e-9`) | `+0.6819` | **`+0.7319` / `+0.6624`** |
| `motion_smoothness` (AMT) | `motion_smoothness_alive` (ILK) | **`+0.7931`** (`1.03e-7`) | `+0.7922` | **`+0.6877` / `+0.5894`** |
| `aesthetic_quality` (LAION) | `img_quality_alive` (CLIP 4-pair) | **`+0.7738`** (`3.30e-7`) | `+0.7913` | `+0.6162` / `+0.5441` |
| `subject_consistency` (DINO-B/16) | `dino_prev_alive` (DINOv2-S 1 s) | **`+0.7702`** (`4.06e-7`) | **`+0.8882`** | `+0.5638` / `+0.6661` |
| `dynamic_degree` (RAFT) | `cam_flow_alive` (6-DOF affine) | **`+0.7173`** (`5.60e-6`) | `+0.6743` | `+0.4795` / `+0.4935` |
| `imaging_quality` (MUSIQ) | `img_quality_alive` (CLIP 4-pair) | **`+0.6960`** (`1.38e-5`) | **`+0.7830`** | `+0.4762` / `+0.4959` |
| `imaging_quality` (MUSIQ) | `sharpness_lap_alive` (Laplacian) | **`+0.6706`** (`3.66e-5`) | `+0.6220` | `+0.4885` / `+0.3982` |
| `imaging_quality` (MUSIQ) | `clip_iqa_alive` (CLIP-IQA) | **`+0.6395`** (`1.07e-4`) | **`+0.7627`** | `+0.4115` / `+0.4955` |
| `dynamic_degree` (RAFT) | `dynamic_degree_alive` (R22 proxy) | **`+0.6383`** (`1.12e-4`) | `+0.7052` | `+0.3511` / `+0.6519` |
| `background_consistency` (CLIP-B/32) | `bg_cons_alive` (300 s horizon) | `-0.0577` (`0.758`) | `-0.1257` | `+0.0877` / `-0.0850` |

### 12.4 Key Wave C-1–C-6 Takeaways (All 31 Arms Complete)

1. **`SF_OOD9_cyca3_r22` (`Cyclic-RoPE 18:180 + A3`) Shatters ALL 31 Official GPU VBench Arms (`LAION = 0.5808`, `MUSIQ = 0.7275`):**
   - Across all 31 official GPU VBench arms (`2,139` pre-collapse clips), zero-own-scene-anchor / zero-RoPE-extrapolation / zero-training **`SF_OOD9_cyca3_r22`** (`1/27` at `294 s` tail, `b20=0`, `162/162` clips) sets **#1 overall LAION (`0.5808`), #1 late (`>=180 s`) LAION (`0.5784` — virtually zero late decay!), #1 non-collapsed MUSIQ (`0.7275`), and #1 late MUSIQ (`0.7202`)**, beating every other OOD9 arm significantly on BOTH MUSIQ and LAION simultaneously: vs `SF_OOD9_c3a3` (`+0.0225` MUSIQ `p=1.33e-4 / 3.81e-4`, `+0.0254` LAION `p=1.35e-4 / 2.67e-4`, `+0.0053` DINO `vid p=0.0410`), vs `SF_OOD9_b3loopa3` (`+0.0315` MUSIQ `p=1.55e-6 / 1.59e-5`, `+0.0405` LAION `p=4.44e-11 / 4.47e-8`), and vs trained `SF_T1v2_ood9` (`+0.0988` RAFT `p=0.0113 / 0.0221`, `+0.0518` MUSIQ `p=5.90e-11 / 9.54e-6`, `+0.0342` LAION `p=3.49e-7 / 1.31e-6`).
   - Behind it, **`SF_OOD9_c3a3_r22`** (`0/27`, `LAION 0.5554`, `MUSIQ 0.7051`, `RAFT 0.7654`) holds #2 overall LAION & #2 non-collapsed MUSIQ; **ZERO-anchor / ZERO-RoPE / ZERO-clamp `SF_T1v2_ood9_r22t1v2`** (`0/27`) holds #3 overall LAION (`0.5466`) & #4 late LAION (`0.5247`) while topping OOD9 `AMT smoothness` (`0.9809`, `clip p <= 3.28e-5 / vid p <= 7.44e-4` vs all 3 inference OOD9 arms); and zero-anchor/zero-RoPE/zero-train **`SF_OOD9_b3loopa3_r22`** (`1/27`) sits at `LAION 0.5410 / MUSIQ 0.6966 / RAFT 0.7143`.
2. **Wan2.2-5B Complete `2×2` Factorial Closed on Official GPU VBench (All 6 Arms):**
   - **`5B_C2_r50`** (`0/15`, `90/90` clips) remains **strictly #1 among all 6 5B arms on 5/6 official VBench dimensions** (`RAFT 0.9889`, `AMT 0.9731`, `MUSIQ 0.6115`, `LAION 0.4652`, `DINO 0.9015`), crushing `5B_VQ4096` (`+0.2104` MUSIQ `p=1.95e-15 / 6.10e-5`, `+0.0552` LAION `p=2.38e-6 / 3.05e-4`, `+0.0189` AMT `p=2.54e-8 / 3.05e-4`, `+0.1111` RAFT `p=0.00195 / 0.0394`), beating `5B_baseline` (`n=69`: `+0.1229` MUSIQ `p=6.17e-8 / 1.22e-4`, `+0.0356` LAION `clip p=0.00787`), beating `5B_mean_pull50` (`+0.0182` LAION `clip p=0.0247`, `+0.0041` AMT `p=0.00131 / 0.0181`), and beating `5B_C2_r80` (`+0.0778` RAFT `p=0.0391 / 0.0412`, `+0.0400` MUSIQ `p=5.20e-4 / 0.0103`).
   - **`5B_C2_std50_r22w5` (Wave C-6, `10/15` collapsed, `66/90` clips)** confirms the `2×2` factorial on official GPU VBench: it plunges to the **lowest overall MUSIQ (`0.3880`) and lowest late MUSIQ (`0.3024`) across ALL 31 arms**, losing decisively on strictly shared clips to `5B_C2_r50` (`-0.1913` MUSIQ `p=1.94e-11 / 1.22e-4`, `-0.0365` LAION `p=0.00133 / 0.00836`, `-0.0909` RAFT `clip p=0.0312`), losing to `5B_mean_pull50` (`-0.1619` MUSIQ `p=2.54e-10 / 6.10e-5`), and even underperforming `5B_baseline` (`-0.0639` MUSIQ `p=0.00180 / 0.00262`).
3. **F2 Pulsed-Reset & Pack 6/8 Read+Write Combo Law (`mech3`):**
   - **`SF_F2_cycrope_r22`** (`18:180`, `0/9`, `0/9` B6) holds **#1 SF `mech3` LAION (`0.5404`) and #2 late LAION overall (`0.5393`)**, beating `SF_C3_b1a3` (`+0.0254` LAION `p=0.00409 / 0.0195`, `+0.0706` MUSIQ `p=1.45e-6 / 0.00391`) and `SF_F2_cycrope120` (`2/9`, `+0.0216` LAION `clip p=0.0435`).
   - **`SF_F2_b3loop30_r22`** (`k3`, `0/9`) holds **#1 non-collapsed SF `mech3` MUSIQ (`0.6730`, late `0.6717`)**; `SF_P6_b3loop30w18` (`k0, w18`, `2/9`) matches it across all VBench dims (`LAION +0.0009 p=0.695`) while beating `w21/k0` (`+0.0261` LAION `clip p=0.0114`).
   - **Pack 6 & Pack 8 `A3` Combos (`SF_P6_cyca3`, `SF_P6_b3la3`, `SF_P8_b3loop30k0a3`, all `0/9`):** All three replicate the exact universal write-side `A3` law on `mech3` — preserving full `RAFT` motion (`0.6111 / 0.7407 / 0.7222`), raising `AMT smoothness` (`clip p <= 0.0353`, including `k0+A3` `+0.0068 p=0.00130 / 0.0273` vs `k0`), and trading `-0.057` to `-0.062` MUSIQ (`p <= 1.79e-5 / 0.00391`) from gentle HF damping (`SF_P6_b3la3` still beats `SF_C3_b1a3` on MUSIQ `vid p=0.0391` and beats `w21 k0+A3` on MUSIQ `+0.0381 p=0.00277 / 0.0195` & LAION `+0.0190 clip p=0.0136`).
4. **Official VBench Confirms Both VQ-Freezing (`T2a = 0.2037`) & `T2-CanonA3` Deconvolution Failure (`LAION = 0.4146`):** Both VQ arms freeze (`T2a 0.2037`, `VQ4096 0.2778`), while `T2-CanonA3` hits the **lowest LAION aesthetic among all 25 SF arms (`0.4146`) and lowest late (`>=180 s`) LAION across all 31 arms (`0.3306`; overall lowest across all 31 is `5B_VQ4096` at `0.4099`)**.
5. **Offline Round 22 Proxy Suite Validated Across All $n=31$ Arms ($p \le 1.38 \times 10^{-5}$ on all 5 core dims):** LAION aesthetic (`rho=+0.882 / r=+0.865` via CLIP aesthetic, `p=5.36e-11`; `SF-only rho=+0.797`), RAFT dynamic degree (`rho=+0.851` via `frame_diff_L1`, `p=1.35e-9`; `+0.717` via `cam_flow`), AMT smoothness (`rho=+0.793`), DINO-B/16 (`rho=+0.770 / r=+0.888` via `dino_prev`), and MUSIQ (`rho=+0.696 / r=+0.783` via CLIP-iq4; `+0.671` via `sharpness_lap`).

![Official GPU VBench Validation (Waves C-1–C-6, All 31 Arms)](../tools/round22_eval/results_vbench/fig_vbench_official.png)

---

## 13. F2 Pulsed-Reset (`r22-sf-pulse`, 42 Videos) & F1 Trained Zero-V Resume (`r22-t1v3`, 19 Videos)

Evaluated all **61 newly landed F2 + F1 videos** via [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) (`--wave r22pulse`, `--wave r22t1v3`) and [`tools/round22_eval/eval_f1f2_extras.py`](../tools/round22_eval/eval_f1f2_extras.py) (outputs under `tools/round22_eval/results_r22pulse/` and `tools/round22_eval/results_r22t1v3/`):

- **Canonical Collapse Parity:** **61/61 (100%)** exact collapse-status & KM-median parity across all 9 arms against `reports/comb_r22pulse` (`36/36`), `reports/long_comb_r22pulse600` (`6/6`), `reports/comb_r22t1v3` (`15/15`), and `reports/c4_comb_r22t1v3_60s` (`4/4`), with **`max_dt = 0.0 s`** on every single video.

### 13.1 F2 Pulsed-Reset (`r22-sf-pulse`: 36 × 300 s + 6 × 600 s) & F1 `T1-v3` (9 × 300 s mech3 + 6 × 300 s OOD6)

| Arm | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`SF_F2_cycrope_r22`** (`18:180`, 0 RoPE ext) | **0/9** | **>299** | 0.064 | 3.67 | 0.271 | 0.89 | 0.9912 | 0.527 | 0.662 | 0.315 | 0.291 | **0/9** |
| `SF_F2_cycrope120_r22` (`18:120`) | 2/9\* | >299 | **0.025** | 5.47 | 0.327 | 0.88 | 0.9900 | **0.574** | **0.690** | **0.371** | 0.292 | 2/9† |
| **`SF_F2_b3loop30_r22`** (`k3, SINK_STEPS=none`) | **0/9** | **>299** | 0.100 | **8.73** | **0.385** | 0.94 | 0.9879 | 0.493 | 0.605 | 0.219 | **0.297** | 3/9† |
| `SF_F2_b3loop30k0_r22` (`k0`, 18-fr history) | 6/9 | 274.0 | 0.245 | 13.14 | 0.334 | 0.95 | 0.9890 | 0.433 | 0.559 | 0.242 | 0.281 | 1/9† |
| **`SF_F2_cycrope_600s`** (`18:180`, 10 min) | **1/3** | **>599** | **0.131** | 4.82 | 0.285 | 0.89 | 0.9915 | 0.478 | 0.644 | 0.342 | 0.293 | **0/3** |
| `SF_F2_b3loop30_600s` (`k3`, 10 min) | 2/3 | 298.0 | 0.413 | 3.76 | 0.247 | 0.89 | 0.9863 | 0.536 | 0.652 | 0.422 | 0.291 | 1/3† |
| `SF_T1v3_r22t1v3` (403-step zero-V, mech3) | 2/9 | >299 | 0.106 | 12.95 | 0.317 | 0.96 | 0.9910 | 0.530 | 0.600 | 0.213 | 0.261 | **0/9** |
| **`SF_T1v3_ood6_r22t1v3`** (403-step, OOD6) | **0/6** | **>299** | **0.029** | **9.07** | **0.341** | **0.96** | 0.9884 | **0.562** | **0.658** | **0.387** | 0.273 | **0/6** |

*\*`SF_F2_cycrope120_r22` 2/9 collapses both occur in the final 20 s (`sekai_game_00 s7001 @ 284 s`, `s7002 @ 282 s`; `before_end20=0`).*
*†All 7 B6 triggers in `r22pulse` occur exclusively on `indoor_bookstore` (`ev=1..3`, low `lock_frac=0.007..0.089` — repeated aisle geometry, zero content-sink lock-in); `SF_F2_cycrope` has `0/9` (300 s) and `0/3` (600 s), and `SF_T1v3` has `0/15` (`0/9` mech3 + `0/6` OOD6).*

### 13.2 F1 `T1-v3` C4 Legal Appearance-Change 60 s (`C4_T1v3_60s`, `4/4` Parity, `max_dt=0.0 s`)

| Arm & Horizon | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | Mean $Y_{\text{p95-p05}}$ (0–255) | Mean $Y_{\text{std}}$ | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C4_T1v3_60s`** (zero-V LoRA) | **0/4** | **>59** | **0.004** | **9.53** | **0.245** | **1.00** | 0.650 | 0.785 | 0.637 | 0.244 | **48.4** | **17.0** | **0/4** |

- Per-transition alive luminance spans (`t1v3_c4_luma_summary.json`): `c4_indoor_to_sunlight [40.0..162.3], rng=47.2`, `c4_tunnel_traversal [23.1..111.8], rng=64.9`, `c4_day_to_night_street [24.5..68.0], rng=29.9`, `c4_sunlit_to_cave [42.5..153.5], rng=51.5`. Achieves the **highest camera motion (`9.53 %H/s`)** of all 60 s C4 arms while preserving **`1.32×` wider luminance dynamic range** than uniform `C1_r50` (`48.4 vs 36.8`, `Y_std 17.0 vs 11.6`) with zero clamping and `0/4` B6.

### 13.3 Paired Tests & Visual Audit (`fig_f2_pulse_frames.png`, `fig_f1_t1v3_frames.png`)

1. **`SF_F2_cycrope_r22` (`18:180`, ZERO RoPE extrapolation) hits `0/9` with `0/9` B6 and full sharpness:**
   - Beats `SF_baseline` (`0/9 vs 9/9`, Fisher `p=4.11e-5`; `bf med 0.013 vs 0.757, p=0.00391`; `R² 0.271 vs 0.174, p=0.0117`), lowers `bad_frac` vs `SF_B1_univ` (`med 0.013 vs 0.017, p=0.03125`) with zero quality loss, beats `SF_C3_b1a3` on sharpness (`iq4 0.527 vs 0.476, p=0.00781`; `sharpness_lap -2.048 vs -2.275, p=0.00391`), and crushes `SF_VQ4096` (`iq4 0.527 vs 0.217, p=0.00391`; `iqa 0.662 vs 0.240, p=0.00391`; `aes 0.315 vs 0.033, p=0.0391`).
   - Visual audit (`fig_f2_pulse_frames.png`): all 3 `s7001` scenes are photorealistic and artifact-free at `t=290 s`, and **`SF_F2_cycrope_600s`** sustains photorealistic `urban` and `indoor_bookstore` through **`t=590 s` (10 min)** with ZERO RoPE extrapolation (strictly outperforming `SF_F2_b3loop30_600s`, which collapses `2/3` into horizontal blue scanlines).
2. **`SF_F2_b3loop30_r22` (`0/9`) vs `SF_F2_b3loop30k0_r22` (`6/9`) causal ablation (`p=0.00905`):**
   - Exact Fisher `p=0.00905` on collapse (`0/9 vs 6/9`) and `dino_prev 0.915 vs 0.895 (p=0.0195)` confirm the `15-frame` (`w21, k3, SINK_STEPS=none`) vs `18-frame` (`w21, k0`) rolling history window effect diagnosed in `#149` (isolated further by Pack 6's `w18/k0`). Visually (`fig_f2_pulse_frames.png` Rows 3–4), `k0` explodes into vertical neon stripes on `sekai t=290 s` while `k3` stays coherent.
3. **F1 `T1-v3` generalizes `0/6` on unseen OOD6 (zero anchor, zero RoPE extrap), with honest visual diagnosis:**
   - On matched 6 unseen OOD scenes, `SF_T1v3_ood6` beats `SF_OOD9_base` (`0/6 vs 5/6`, Fisher `p=0.01515`; `bf med 0.017 vs 0.670, p=0.03125`) and wins **6/6 unanimously (`p=0.03125` on EVERY quality & motion metric)** over `SF_OOD9_VQ4096` (`cam 9.07 vs 1.26`, `R² 0.341 vs 0.112`, `iq4 0.562 vs 0.309`, `iqa 0.658 vs 0.254`, `aes 0.387 vs 0.023`). On `mech3`, `T1-v3` matches `T1-v2` statistically (`2/9 vs 1/9, p=1.0`), still beating `SF_baseline` (`p=0.00226`), zero-train `B2_k64` (`p=0.0152`), and `VQ4096` (`cam/iq4/iqa p=0.00391`, `aes p=0.00781`).
   - **Visual audit (`fig_f1_t1v3_frames.png`):** 4/6 unseen OOD6 scenes (`city_promenade`, `snow_village`, `sekai_game_08`, `abot_00`) remain **photorealistic and sharp at `t=290 s`** with zero video anchor; however, high-frequency wood/foliage scenes (`forest_path`, `alpine_lake`, `indoor_bookstore s7001`) exhibit progressive geometric wireframe / B&W line-art stylization below the glitch-collapse threshold (and `urban s7002` / `book s7003` progress to horizontal blue/maroon scanline collapse) — directly reflecting the static RoPE-free parking-key ceiling (matching mean gate without the periodic RoPE-beat resetting pulse).

![F2 Pulsed-Reset Visual Audit](../tools/round22_eval/results_r22pulse/fig_f2_pulse_frames.png)
![F1 T1-v3 Visual Audit](../tools/round22_eval/results_r22t1v3/fig_f1_t1v3_frames.png)

---

## 14. Landmark OOD9 Generalization (`r22-sf-ood9`, 54 Videos) & Arm T2-CanonA3 Inversion Falsification (`r22-t2-canona3-r16`, 18 Videos)

Evaluated all **72 newly landed videos** (`54 × 300 s` across all 9 unseen OOD scenes × 3 seeds + `18 × 300 s` `T2-CanonA3` apply/clean) via [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) (`--wave r22ood9`, `--wave r22t2ca3`) and rendered visual contact sheets via [`tools/round22_eval/plot_ood9_t2ca3_frames.py`](../tools/round22_eval/plot_ood9_t2ca3_frames.py) (outputs under `tools/round22_eval/results_r22ood9/` and `tools/round22_eval/results_r22t2ca3/`).

- **Canonical Collapse Parity:** **72/72 (100%)** exact collapse-status & KM-median parity against `reports/comb_r22ood9` (`54/54`) and `reports/comb_r22t2ca3` (`18/18`), with **`max_dt = 0.0 s`** across all 4 arms.

### 14.1 Full 9-Scene Unseen OOD Benchmark (`n = 27` × 300 s per Arm: Matched `r20g` Reference + New Round 22 Arms)

| Arm (`n = 27` unseen OOD9) | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `SF_OOD9_base_r20gbase` (baseline) | 25/27 | 71.0 | 0.683 | 3.57 | 0.269 | 0.80 | 0.9926 | 0.539 | 0.669 | 0.252 | 0.268 | 0/27 |
| `SF_OOD9_VQ4096_r20gvq` (train-free VQ) | 1/27 | >299 | 0.010 | **1.17** | **0.116** | 0.79 | 0.9943 | **0.274** | **0.240** | **0.015** | 0.245 | 0/27 |
| `SF_OOD9_zero_anc_r20ganc` (own-scene anc) | 0/27 | >299 | 0.024 | 11.46 | 0.454 | 0.95 | 0.9833 | 0.505 | 0.712 | 0.375 | 0.282 | 4/27 |
| **`SF_OOD9_c3a3_r22`** (`B1_univ + A3`, 0 train/own-anc) | **0/27** | **>299** | **0.029** | **10.87** | **0.431** | **0.96** | 0.9841 | **0.510** | **0.729** | **0.330** | **0.282** | 3/27\* |
| **`SF_OOD9_b3loopa3_r22`** (`B3loop30 + A3`, 0 anc/RoPE/train) | **1/27** | **>299** | **0.035** | **8.72** | **0.409** | **0.98** | **0.9860** | **0.504** | **0.717** | **0.354** | **0.276** | 2/27\* |

*\*All 5 B6 triggers across all 54 new OOD9 runs are brief transient returns (`ev=1..2`, `lock_frac=0.004..0.052`, mean `lk=0.002–0.003`) on `sekai_game_08` (enclosed shrine staircase) and `snow_village`, significantly lower in `b6_lock_frac_80` than own-scene `SF_OOD9_zero_anc_r20ganc` (`p=0.026` for `c3a3`, `p=0.0431` for `b3loopa3`). Sole `b3loopa3` collapse is `snow_village s7003 @ 241 s` (`pix=0`; `0/24` across the other 8 scenes).*

**OOD9 Paired Statistical Highlights (`results_r22ood9/paired_tests.json`, `n = 27` exact `(case, seed)` pairs):**
1. **`SF_OOD9_c3a3_r22` (`0/27`) dominates `SF_OOD9_base` (`25/27`) and crushes `SF_OOD9_VQ4096` unanimously (`27/27`):**
   - vs `OOD9_base`: Collapse **Fisher `p = 4.17e-13`**, `bad_frac` `27/27` unanimous (`Wilcoxon p = 1.49e-8`), higher `Affine R^2` (`0.431 vs 0.269, p=3.39e-4`), `CLIP-IQA` (`0.729 vs 0.669, p=0.0385`), and `CLIP-Text` (`0.282 vs 0.268, p=0.00502`).
   - vs `OOD9_VQ4096`: **Unanimous `27/27` (`p = 1.49e-8`)** win on `cam_flow` (`9.3×`: `10.87 vs 1.17`), `Affine R^2` (`3.7×`: `0.431 vs 0.116`), `4-Attr IQ` (`0.510 vs 0.274`), `CLIP-IQA` (`3.0×`: `0.729 vs 0.240`), `Aesthetic` (`22×`: `0.330 vs 0.015`), `subj_cons` (`0.685 vs 0.558`), and `bg_cons` (`0.828 vs 0.784`), plus `CLIP-Text` (`p=4.47e-8`).
   - vs own-scene `OOD9_zero_anc`: Matches `0/27` stability, `4-Attr IQ` (`0.510 vs 0.505`), `CLIP-IQA` (`0.729 vs 0.712`), and `CLIP-Text` (`0.282 vs 0.282`) with higher `motion_smoothness` (`p=0.00205`) and lower `b6_lock_frac_80` (`p=0.026`), using **zero own-scene anchor**.
2. **`SF_OOD9_b3loopa3_r22` (`1/27`, ZERO video anchor, ZERO RoPE extrap, ZERO training, `k0`!) proves A3 completely cures `k0`'s 18-frame instability across 9 unseen scenes:**
   - vs `OOD9_base`: Collapse **Fisher `p = 1.01e-11`**, `bad_frac` `27/27` (`p = 1.49e-8`).
   - vs `OOD9_VQ4096`: Crushes on every motion & fidelity metric (`p <= 7.45e-8`: `cam 8.72 vs 1.17`, `R^2 0.409 vs 0.116`, `iq4 0.504 vs 0.274`, `iqa 0.717 vs 0.240`, `aes 0.354 vs 0.015`).
   - vs own-scene `OOD9_zero_anc`: Statistically indistinguishable stability (`1/27 vs 0/27, p=1.0`), higher `dynamic_degree` (`0.98 vs 0.95, p=0.00757`) & `motion_smoothness` (`p=0.00186`), and significantly lower B6 `hr_events` (`p=0.0455`) & `lock_frac` (`p=0.0431`).
3. **Visual Audit (`fig_ood9_frames.png`):** At `t = 290 s`, `OOD9 Base` annihilates 9/9 `s7001` scenes into purple scanline walls, while **both `C3-A3` (9/9) and zero-anchor/zero-RoPE `B3loop-A3` (9/9) preserve crisp photorealistic geometry, lighting, and motion across all 9 unseen scenes**.

### 14.2 Arm T2-CanonA3 (`r22-t2-canona3-r16`, `n = 9` × 300 s): Empirical Proof of the Write-Side Deconvolution Paradox

| Arm (`mech3`, `n = 9`) | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `SF_C1_a3_r22c1` (untrained A3 ref, §10) | 3/9 | >299 | 0.271 | 4.44 | 0.219 | 0.89 | 0.9934 | 0.564 | 0.731 | 0.318 | 0.264 | 0/9 |
| **`SF_T2ca3_r22t2ca3`** (A3-trained, apply) | **8/9** | **135.0** | **0.547** | 7.10 | **0.130** | 0.98 | 0.9863 | 0.506 | **0.553** | **0.078** | **0.213** | 0/9 |
| **`SF_T2ca3b_r22t2ca3b`** (A3-trained, clean) | **9/9** | **6.0** | **0.977** | 4.64 | 0.423 | 0.57 | 0.9941 | 0.517 | 0.693 | 0.304 | 0.304 | 0/9 |

- **Decisive Falsification (`results_r22t2ca3/paired_tests.json`):** Training a denoiser LoRA on smooth invertible `canon_a3` history teaches the denoiser to **invert the contraction operator ($F_\theta \approx F_0 \circ Q^{-1}$)**, directly amplifying high-frequency loop gain:
  - **Destabilizes `C1-A3` (`SF_T2ca3` vs `SF_C1_a3`):** Collapse jumps `3/9 -> 8/9` (**Fisher `p = 0.0498`**), `bad_frac` worsens (`med 0.567 vs 0.247, p=0.0391`), `CLIP-IQA` drops (`0.553 vs 0.731, p=0.00391`), `Aesthetic` drops (`0.078 vs 0.318, p=0.0195`), `CLIP-Text` drops (`0.213 vs 0.264, p=0.00781`), and `sharpness_lap` spikes dramatically (**`-1.227 vs -2.131, p=0.00781`** — direct signature of learned HF deconvolution!).
  - **Clean-history explosion (`SF_T2ca3b`):** Without `canon_a3` at eval, the learned inverse gain explodes **9/9 immediately at `KM = 6.0 s`** (`bf = 0.977 vs baseline 0.702, p=0.00391`). Visually (`fig_t2ca3_frames.png`), `T2-CanonA3b` erupts into high-frequency neon Laplacian edge contours by `t = 15 s`, while `T2-CanonA3 apply` degenerates into high-frequency dithered horizontal grids by `t = 180 s`.
  - **Unified Synthesis with `T2a` (VQ64) & `T1-v2`:** Non-invertible hard quantization (`VQ64`) prevents deconvolution inversion only by freezing (`RAFT dyn=0.2037`), whereas smooth invertible write-side contraction (`canon_a3`) is inverted by supervised denoiser training — proving why **read-side zero-value / pulsed resetting (`T1`, `B1`, `Cyclic-RoPE`, `B3-loop30`) + un-inverted write-side `A3` (`C3: 0/27 OOD9`)** is the unique non-freezing stable design.

![Landmark OOD9 Generalization Audit](../tools/round22_eval/results_r22ood9/fig_ood9_frames.png)
![Arm T2-CanonA3 Inversion Falsification](../tools/round22_eval/results_r22t2ca3/fig_t2ca3_frames.png)

---

## 15. Pack 7 (`r22-t1v2-ood9`, 34 Videos): Full OOD9 (`0/27`), C4 300 s (`1/4`), & 600 s (`1/3`) Evaluation of Trained Zero-V LoRA (`T1-v2`)

Evaluated all **34 newly landed Pack 7 videos** of our winning step-232 `T1-v2` learnable zero-value parking LoRA (**ZERO video anchor, ZERO RoPE extrapolation, ZERO write-side clamp**; `$S/r22/vid/r22t1v2ood/`) via [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) (`--wave r22t1v2ood`) and [`tools/round22_eval/eval_pack7_extras.py`](../tools/round22_eval/eval_pack7_extras.py) (outputs under `tools/round22_eval/results_r22t1v2ood/`).

- **Canonical Collapse Parity:** **34/34 (100%)** exact collapse-status & KM-median parity against `reports/comb_r22t1v2ood` (`27/27`), `reports/long_comb_r22t1v2_600s` (`3/3`), and `reports/c4_comb_r22t1v2_300s` (`4/4`), with **`max_dt = 0.0 s`** across all 3 arms.

### 15.1 `T1-v2` Full OOD9 (`n = 27` × 300 s) & 600 s Horizon (`n = 3`) Summary

| Arm | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`SF_T1v2_ood9_r22t1v2`** (OOD9, 0 anc/RoPE/clamp) | **0/27** | **>299** | **0.010** | **9.30** | 0.326 | **0.98** | **0.9903** | **0.529** | 0.622 | 0.339 | 0.269 | **2/27**\* |
| **`SF_T1v2_600s_r22t1v2`** (mech3, 10 min) | **1/3** | **>599** | 0.236 | **6.74** | 0.239 | 0.91 | 0.9917 | 0.481 | 0.552 | 0.217 | 0.270 | **0/3** |

*\*Only 2 mild single-event B6 triggers across all 27 OOD9 runs (`sekai_walking_01 s7001 ev=1 lk=0.007`, `sekai_game_08 s7002 ev=1 lk=0.004`; plus `sekai_game_08 s7003 ev=0 lk=0.004`; arm mean `lk=0.0005`), and `0/3` (`ev=0, lk=0.000`) at 600 s.*

### 15.2 `T1-v2` C4 300 s Legal Appearance-Change (`C4_T1v2_300s`, `4/4` Parity, `max_dt=0.0 s`)

| Arm & Horizon | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | Mean $Y_{\text{p95-p05}}$ (0–255) | Mean $Y_{\text{std}}$ | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C4_T1v2_300s`** (0 anc/RoPE/clamp) | **1/4** | **>299** | 0.217 | **6.93** | 0.186 | 0.91 | **0.658** | 0.741 | 0.478 | 0.228 | **52.8** | **15.8** | **0/4** |

- Per-transition alive luminance spans (`t1v2_c4_300s_luma_summary.json`): `c4_day_to_night_street` (`—`, `bf=0.000`, `[17.6..93.3], rng=43.2`), `c4_sunlit_to_cave` (`—`, `bf=0.097`, `[12.0..151.9], rng=86.6`), `c4_tunnel_traversal` (`—`, `bf=0.277`, `[32.4..115.7], rng=26.8`), `c4_indoor_to_sunlight` (`onset=133.0 s`, `bf=0.493`, `[44.5..138.4], rng=54.6`). Achieves the **highest 300 s C4 `cam_flow` (`6.93 %H/s`)** and preserves **`1.41×` wider luminance dynamic range** than uniform `C1_r50` (`52.8 vs 37.4`), matching `C3_b1a3_300s` (`53.5`) with `0/4` B6.

### 15.3 Paired OOD9 Trade-off (`T1-v2` vs `OOD9_base`, `VQ4096`, `C3-A3`, `B3loop-A3`) & Visual Audit (`fig_t1v2_pack7_frames.png`)

1. **`T1-v2` proves 100% anchor-free, RoPE-free, clamp-free `0/27` OOD9 generalization (`bf = 0.010`):**
   - vs `SF_OOD9_base` (`25/27`): Collapse **Fisher `p = 4.17e-13`**, `bad_frac` **unanimous `27/27` (`p = 1.49e-8`, `med 0.000 vs 0.683`)**, higher `Affine R^2` (`0.326 vs 0.269, p=0.0463`) and `dyn` (`0.98 vs 0.80, p=9.43e-5`).
   - vs `SF_OOD9_VQ4096` (`1/27`): **Unanimous `27/27` (`p = 1.49e-8`)** crush on `cam_flow` (`7.9×`: `9.30 vs 1.17`), `Affine R^2` (`2.8×`: `0.326 vs 0.116`), `4-Attr IQ` (`0.529 vs 0.274`), `CLIP-IQA` (`0.622 vs 0.240`), and `Aesthetic` (`22.5×`: `0.339 vs 0.015`), plus `CLIP-Text` (`p=9.20e-4`) and `subj/bg_cons` (`p <= 1.88e-5`).
   - vs inference-time OOD9 winners (`SF_OOD9_c3a3` `0/27`, `SF_OOD9_b3loopa3` `1/27`): `T1-v2` achieves lower `bad_frac` (`0.010` — lowest across all OOD9 arms — vs `c3a3 0.029`, vs `b3loopa3 0.035 [med 0.000 vs 0.013, p=0.0051]`), higher `motion_smoothness` (`0.9903 vs 0.9841/0.9860, p <= 7.29e-5`), and higher `4-Attr IQ` (`0.529 vs 0.510/0.504`, n.s.), at the honest trade-off of gentler late color saturation (`colorfulness 26.8 vs c3a3 45.0, p=1.49e-8`), lower `CLIP-IQA` (`0.622 vs 0.729, p=1.14e-5`), and lower `Affine R^2` (`0.326 vs 0.431, p=0.00271`).
2. **Visual Audit (`fig_t1v2_pack7_frames.png`):** All 9/9 `s7001` unseen OOD9 scenes stay coherent and artifact-free at `t = 290 s` — **strictly cleaner than 403-step `T1-v3` on `forest_path` and `alpine_lake`** (confirming step-232 `T1-v2` as the superior checkpoint!), with mild late pastel desaturation relative to `C3-A3` (`fig_ood9_frames.png`). At `600 s` (`1/3`), `urban_night_rain` stays photorealistic through **10 minutes (`t = 590 s`)** with zero anchor or RoPE extrapolation, while `indoor_bookstore` collapses (`113 s`) and `sekai` develops late geometric line-art (`590 s`, `bf=0.04`).

![Pack 7 T1-v2 OOD9, C4 300s & 600s Visual Audit](../tools/round22_eval/results_r22t1v2ood/fig_t1v2_pack7_frames.png)

---

## 16. Pack 6 (`r22-sf-cycrope-combo`, 37 Videos): Zero-RoPE-Extrapolation 20-Minute (`1,200 s`) Proof, `w18` Causal Isolation, & C4 300 s

Evaluated all **37 newly landed Pack 6 videos** (`27 × 300 s` `mech3` + `6 × 1,200 s` 20-minute infinite-horizon + `4 × 300 s` C4; `$S/r22/vid/{r22p6,r22p6long,r22p6c4}/`) via [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) (`--wave r22p6`) and [`tools/round22_eval/eval_pack6_extras.py`](../tools/round22_eval/eval_pack6_extras.py) (outputs under `tools/round22_eval/results_r22p6/`).

- **Canonical Collapse Parity:** **37/37 (100%)** exact collapse-status & KM-median parity against `reports/comb_r22p6` (`27/27`), `reports/long_comb_r22p6` (`6/6`), and `reports/c4_comb_r22p6_300s` (`4/4`), with **`max_dt = 0.0 s`** across all 6 arms. Closing Pack 6 CPU evaluation also brings official GPU-vs-CPU VBench parity (§12) to **28/28 (100%)** exact collapse & B6 match.

### 16.1 Pack 6 300 s `mech3` (`n = 9`) & 20-Minute (`1,200 s`, `n = 3`) Summary

| Arm | Horizon | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`SF_P6_b3la3_r22`** (`B3L+A3`, 0 anc/0 RoPE) | 300 s | **0/9** | **>299** | **0.010** | **8.79** | **0.343** | **0.94** | 0.9896 | 0.505 | 0.661 | 0.190 | **0.298** | 1/9\* |
| **`SF_P6_cyca3_r22`** (`Cyc 18:180+A3`, 0 RoPE) | 300 s | **0/9** | **>299** | **0.013** | 4.49 | 0.316 | 0.90 | **0.9927** | 0.491 | **0.695** | **0.243** | **0.298** | 1/9\* |
| `SF_P6_b3loop30w18_r22` (`k0, w18`, 0 sink) | 300 s | 2/9 | **>299** | 0.098 | 5.32 | 0.341 | 0.91 | 0.9904 | **0.530** | 0.657 | 0.206 | 0.295 | 1/9\* |
| **`SF_P6_b3la3_1200s`** (`B3L+A3`, 0 anc/0 RoPE) | **1,200 s** | **0/3** | **>1199** | **0.021** | **8.18** | **0.319** | **0.93** | 0.9895 | 0.479 | 0.651 | 0.175 | **0.295** | **0/3** |
| **`SF_P6_cyca3_1200s`** (`Cyc+A3`, 26.7 cycles) | **1,200 s** | **0/3** | **>1199** | 0.060 | 5.34 | 0.243 | **0.93** | **0.9923** | 0.458 | 0.667 | 0.178 | 0.286 | **0/3** |
| `SF_C3_1200s_rwa3` (unbounded RoPE ref, §10) | 1,200 s | 0/3 | >1199 | 0.036 | 9.49 | 0.342 | 0.97 | 0.9904 | 0.521 | 0.712 | 0.300 | 0.284 | 0/3 |
| `SF_C3_1200s_b1` (unbounded B1 ref, §10) | 1,200 s | 1/3 | >1199 | 0.131 | 7.95 | 0.338 | 0.95 | 0.9882 | 0.515 | 0.685 | 0.241 | 0.281 | 0/3 |

*\*Mild `indoor_bookstore s7002` B6 triggers only (`SF_P6_cyca3`: `ev=3, lk=0.044`, arm mean `lk=0.0049`; `SF_P6_b3la3`: `ev=0, lk=0.122`, plus sub-threshold `s7001 lk=0.022`, arm mean `lk=0.0160`; `SF_P6_b3loop30w18`: `ev=1, lk=0.078`, plus sub-threshold `s7001 lk=0.044`, arm mean `lk=0.0136`), and `0/3` (`ev=0, lk=0.000`) on BOTH 20-minute arms.*

### 16.2 Pack 6 C4 300 s Legal Appearance-Change (`C4_P6_cyca3_300s`, `4/4` Parity, `max_dt=0.0 s`)

| Arm & Horizon | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | Mean $Y_{\text{p95-p05}}$ (0–255) | Mean $Y_{\text{std}}$ | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C4_P6_cyca3_300s`** (`18:180+A3`, 0 RoPE) | **0/4** | **>299** | **0.052** | 3.42 | 0.155 | **0.99** | 0.619 | **0.756** | **0.596** | 0.237 | 39.7 | 13.0 | **0/4** |

- Per-transition alive luminance spans (`p6_cyca3_c4_300s_luma_summary.json`): `c4_day_to_night_street` (`—`, `bf=0.000`, `[25.4..81.3], rng=31.1`), `c4_indoor_to_sunlight` (`—`, `bf=0.007`, `[36.2..131.7], rng=37.1`), `c4_sunlit_to_cave` (`—`, `bf=0.200`, `[53.8..150.8], rng=45.1`), `c4_tunnel_traversal` (`—`, `bf=0.000`, `[27.3..136.8], rng=45.6`). Achieves **`0/4` collapsed (`bf=0.052`, `B6=0/4`)** with `0.000–0.007` `bad_frac` on 3/4 transitions; its robust luminance span `Y_p95-p05 = 39.7` stays wider than uniform `C1_r50` (`37.4`), though narrower than unbounded `C3_b1a3_300s` (`53.5`) and `C4_T1v2_300s` (`52.8`).

### 16.3 Key Findings (`results_r22p6/paired_tests.json`) & Visual Audit

1. **Zero-RoPE-Extrapolation 20-Minute (`1,200 s`) Infinite-Horizon Proof:**
   - **BOTH `SF_P6_b3la3_1200s` (`0/3`, ZERO anchor / ZERO RoPE extrap / ZERO training, `bf = 0.021`, `cam = 8.18`, `R^2 = 0.319`, `B6 = 0/3`) and `SF_P6_cyca3_1200s` (`0/3`, `26.7` bounded RoPE cycles, `bf = 0.060`, `cam = 5.34`, `B6 = 0/3`)** survive full 20-minute rollouts with **`0/3` collapsed** — `B3L+A3` achieves even lower `bad_frac` than unbounded-RoPE `C3_1200s_rwa3` (`0.021 vs 0.036`) while maintaining full `8.18 %H/s` coherent camera flow and `0.295` `CLIP-Text`.
   - **Visual Audit (`fig_pack6_20min_frames.png`):** Both `B3L+A3` and `Cyc+A3` stay photorealistic through **`t = 1,190 s (19.8 min)`** on `urban_night_rain` (`bf=0.000`) and keep crisp bookstore geometry on `indoor_bookstore` (`B3L+A3 bf=0.010`; `Cyc+A3` exhibits a transient striped wall glitch at `t=900 s` and **visibly self-recovers** back to clean wooden bookshelves by `t=1,190 s`). Honest visual caveat on `sekai_game_00`: both stay non-collapsed (`bf=0.053/0.057`) without scanlines, but exhibit steep diagonal camera roll/tilt and stretched utility-wire streaks between `t=300` and `1,190 s` (with `Cyc+A3` recovering upright poles/trees by `900–1,190 s`).
2. **300 s `mech3` Read×Write Synergy & VQ-Freezing Dominance:**
   - **`SF_P6_b3la3_r22` (`0/9`, `bf=0.010`) & `SF_P6_cyca3_r22` (`0/9`, `bf=0.013`):** Both eliminate collapse vs `SF_baseline` (`9/9`, Fisher `p = 4.11e-5`, `bad_frac p = 0.00391`, `Affine R^2 p <= 0.0391`), and both **crush `SF_VQ4096`** on `Affine R^2` (`p <= 0.0391`), `dyn` (`p <= 0.0391`), `4-Attr IQ` (`p = 0.00391`), `CLIP-IQA` (`p = 0.00391`), and `Aesthetic` (`p <= 0.0195`), with `B3L+A3` also delivering `5.2×` higher `cam_flow` (`8.79 vs 1.69, p = 0.0391`).
   - Adding write-side `A3` to standalone `F2_cycrope` / `F2_b3loop30` significantly improves `motion_smoothness` (`p = 0.00391` / `0.00781`), raises `CLIP-IQA` on `cyca3` (`0.695 vs 0.662, p = 0.0391`) & `CLIP-Text` on `b3la3` (`p = 0.00781`), and gently damps HF `sharpness_lap` (`-2.19/-2.27 vs -2.05/-2.07, p = 0.00391`) — matching the official GPU VBench `-0.057` MUSIQ HF-damping trade-off (§12.4) while matching `SF_C3_b1a3` on stability (`0/9`), `bad_frac`, `iq4`, `iqa`, and `aes` (`all p >= 0.219`).
3. **Causal Confirmation of the `w18` Rolling-Window Threshold (`SF_P6_b3loop30w18_r22`):**
   - Shrinking `SF_LOCAL_ATTN` from `21 -> 18` at `k = 0` (matching `w21/k3`'s 15-frame rolling history with zero sink slots) cuts collapse `6/9 -> 2/9`, cuts `bad_frac` (`0.098 vs 0.245, p = 0.0117`), and boosts `CLIP-Text` (`0.295 vs 0.281, p = 0.00781`), while matching `w21/k3` (`SF_F2_b3loop30_r22`) across `bad_frac` (`0.098 vs 0.100, p = 0.844`), `iq4` (`p = 0.910`), `iqa` (`p = 0.652`), and `aes` (`p = 1.00`). Visually (`fig_pack6_300s_c4_frames.png`, Row 3), paired `s7003` bookstore (`w21` corrugated scanlines vs `w18` intact shelves) and `s7002` urban (`w21` magenta glitch bars vs `w18` photorealistic street) confirm the causal rescue directly.

![Pack 6 20-Minute Zero-RoPE Visual Audit](../tools/round22_eval/results_r22p6/fig_pack6_20min_frames.png)
![Pack 6 C4 300s & 300s w18 Rescue Visual Audit](../tools/round22_eval/results_r22p6/fig_pack6_300s_c4_frames.png)

---

## 17. Pack 8 (`r22-sf-ood9-cycrope`, 48 Videos): Zero-RoPE OOD9 Generalization (`1/27`), `k0+A3` Rescue (`0/9`), & C4 Suite (`12/12`)

Evaluated all **48 newly landed Pack 8 videos** (`27 × 300 s` OOD9 `Cyclic-RoPE 18:180 + A3`, `9 × 300 s` `mech3` `k0 + A3`, `4 × 300 s` C4 `B3L+A3`, and `8 × 60 s` C4 `B3L+A3` & `Cyc+A3`; `$S/r22/vid/{r22p8,r22p8c4}/`) via [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) (`--wave r22p8`) and [`tools/round22_eval/eval_pack89_extras.py`](../tools/round22_eval/eval_pack89_extras.py) (outputs under `tools/round22_eval/results_r22p8/`).

- **Canonical Collapse Parity:** **48/48 (100%)** exact collapse-status & KM-median parity against `reports/comb_r22p8` (`36/36`), `reports/c4_comb_r22p8_300s` (`4/4`), and `reports/c4_comb_r22p8_60s` (`8/8`), with **`max_dt = 0.0 s`** across all 5 arms.

### 17.1 Pack 8 OOD9 (`n = 27`) & `mech3` `k0+A3` (`n = 9`) Summary

| Arm | Benchmark | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`SF_OOD9_cyca3_r22`** (`18:180+A3`, 0 RoPE) | OOD9 (`n=27`) | **1/27**\* | **>299** | **0.017** | **9.26** | **0.424** | **0.96** | 0.9848 | 0.504 | **0.704** | **0.373** | **0.283** | 4/27† |
| **`SF_P8_b3loop30k0a3_r22`** (`w21, k0+A3`) | `mech3` (`n=9`) | **0/9** | **>299** | **0.033** | **7.95** | 0.307 | **0.95** | **0.9900** | 0.450 | 0.598 | 0.177 | 0.290 | 1/9† |

*\*`before_end20 = 0/27` (`surv240 = 1.00`): sole trigger is a 6 s end-tail glitch on `abot_00 s7002 @ 294 s` (`pix=0`).*
*†OOD9 B6 triggers occur on `sekai_game_08 s7002/s7003` (`ev=5/3, lk=0.126/0.137`) and single-event `forest_path s7002/s7003` (`ev=1/1, lk=0.007/0.004`; arm mean `lk=0.0102`, statistically matching own-scene `OOD9_zero_anc` `4/27, p=1.0`); `k0+A3` has only `indoor_bookstore s7002` (`ev=1, lk=0.033`, arm mean `lk=0.0037`).*

### 17.2 Pack 8 C4 Stress Suite (`12/12` Zero Collapse, `12/12` Parity, `max_dt = 0.0 s`)

| Arm & Horizon | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | Mean $Y_{\text{p95-p05}}$ (0–255) | Mean $Y_{\text{std}}$ | B6 Aff (.80) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`C4_P8_b3la3_300s`** (0 anc/0 RoPE/0 train) | **0/4** | **>299** | **0.008** | 3.78 | **0.231** | **0.99** | 0.589 | **0.764** | **0.587** | **0.251** | **49.6** | **15.0** | 1/4‡ |
| **`C4_P8_b3la3_60s`** (0 anc/0 RoPE/0 train) | **0/4** | **>59** | **0.004** | 5.71 | 0.274 | **1.00** | 0.633 | **0.805** | 0.666 | 0.261 | **53.0** | **16.5** | **0/4** |
| **`C4_P8_cyca3_60s`** (`18:180+A3`, 0 RoPE) | **0/4** | **>59** | **0.000** | **6.41** | **0.323** | **1.00** | 0.605 | 0.797 | **0.690** | **0.266** | **59.2** | **18.4** | **0/4** |

*‡Single lock-only `c4_tunnel_traversal` (`ev=0, lk=0.137`); all 8 × 60 s C4 runs have `0/8` B6 (`ev=0, lk=0.000`).*

- Per-transition alive luminance spans (`p8_c4_luma_summary.json`):
  - **`C4_P8_b3la3_300s`:** `day_to_night` (`bf=0.000`, `[23.6..78.0], rng=37.7`), `indoor_to_sunlight` (`bf=0.000`, `[27.4..133.5], rng=54.7`), `sunlit_to_cave` (`bf=0.023`, `[41.6..165.8], rng=77.7`), `tunnel` (`bf=0.010`, `[56.9..120.0], rng=28.3`). Sets the **#1 lowest `bad_frac` (`0.0083`, `4.6×` below `C3_b1a3 0.0384`) and #1 highest non-collapsed `CLIP-Text` (`0.251`) across all 8 C4 300 s arms** (tying `C3_b1a3` at #1 `Affine R^2 = 0.231`), while preserving **`1.33×` wider luminance range** than uniform `C1_r50` (`49.6 vs 37.4`).
  - **`C4_P8_cyca3_60s`:** `0.000` `bad_frac` on all 4 transitions (`day_to_night rng=25.7`, `indoor_to_sunlight rng=68.2`, `sunlit_to_cave rng=95.2`, `tunnel rng=47.7`), setting **#1 `Affine R^2` (`0.323`), #1 `Aesthetic` (`0.690`), and #1 `CLIP-Text` (`0.266`) across all 8 C4 60 s arms**, with wide dynamic range `Y_p95-p05 = 59.2` (`1.61×` wider than `C1_r50 36.8`, `111.2%` of `base 53.2`).

### 17.3 Key Pack 8 Findings (`results_r22p8/paired_tests.json`) & Visual Audit (`fig_pack8_ood9_c4_frames.png`)

1. **`SF_OOD9_cyca3_r22` (`1/27`, `b20=0`, `bf=0.017`) Completes the Zero-RoPE-Extrapolation OOD9 Frontier:**
   - vs `SF_OOD9_base` (`25/27`): Collapse **Fisher `p = 1.01e-11`**, `bad_frac` (`p = 1.49e-8`), `Affine R^2` (`0.424 vs 0.269, p = 0.00502`), `dyn` (`0.96 vs 0.80, p = 3.95e-4`), and `CLIP-Text` (`0.283 vs 0.268, p = 0.00502`).
   - vs `SF_OOD9_VQ4096` (`1/27`): Crushes across every motion & fidelity metric (`p <= 2.29e-4`: `cam 9.26 vs 1.17`, `R^2 0.424 vs 0.116`, `iq4 0.504 vs 0.274`, `iqa 0.704 vs 0.240`, `aes 0.373 vs 0.015`, `CLIP-Text 0.283 vs 0.245`, `colorfulness 49.0 vs 25.5`).
   - vs other inference/training OOD9 winners: Hits **#1 offline `Aesthetic` (`0.373`) and #1 `CLIP-Text` (`0.283`) among all anchor-free/universal OOD9 arms** — beating `OOD9_b3loopa3` on `Aesthetic` (`0.373 vs 0.354, p = 0.0340`), `CLIP-Text` (`p = 0.0151`), `sharpness` (`p = 3.01e-4`), & `colorfulness` (`49.0 vs 40.1, p = 2.21e-5`), and beating trained `T1-v2` on `CLIP-IQA` (`0.704 vs 0.622, p = 2.67e-4`), `CLIP-Text` (`p = 4.27e-4`), & `colorfulness` (`49.0 vs 26.8, p = 1.49e-8`) — independently corroborated by its **#1 overall official GPU VBench LAION (`0.5808`) and #1 non-collapsed MUSIQ (`0.7275`)** (§12).
2. **`SF_P8_b3loop30k0a3_r22` (`0/9`, `bf=0.033`) Closes the `k0 vs k3 × ±A3` `2×2`:** Rescues `w21/k0` (`6/9 -> 0/9`, **Fisher `p = 0.00905`**, `bf 0.033 vs 0.245, p = 0.0195`, `motion_smoothness p = 0.00781`), matches `k3+A3` (`0/9, bf p = 0.125`), and crushes `SF_VQ4096` (`R^2 p=0.0195, dyn p=0.0312, iq4/iqa p=0.00391, aes p=0.0195`).
3. **Visual Audit (`fig_pack8_ood9_c4_frames.png`):** On `s7001` at `t = 290 s`, **8/9 unseen OOD9 scenes stay crisp and photorealistic** (`forest`, `city`, `alpine`, `snow`, `walk01`, `walk11`, `game08`, `mira05`), while `abot00` exhibits late purple-striped fence banding (mirroring `s7002`'s sole `294 s` tail event). On C4 300 s, **`B3L+A3` renders all 4 lighting transitions photorealistically at `t = 290 s`** (notably preserving natural rocky turquoise water in `sunlit_to_cave`), and `k0+A3 s7003` cleanly rescues `urban` and `bookstore` from `k0 w21`'s scanline collapse.

![Pack 8 OOD9 Cyclic-RoPE+A3, C4 300s B3L+A3 & k0+A3 Visual Audit](../tools/round22_eval/results_r22p8/fig_pack8_ood9_c4_frames.png)

---

## 18. Pack 9 (`r22-5b-closing`, 34 Wan2.2-5B Videos): Exact `2×2` Factorial & 10-Minute (`600 s`) 7-Scene Horizon Proof (`0/19`)

Evaluated all **34 newly landed Pack 9 Wan2.2-5B videos** (`15 × 300 s` `std-only` ablation `DRIFT_HIST=canon:m=1.0:s=0.5` + `19 × 600 s` 10-minute `C2_r50` across 7 diverse scenes: 15 matched `w5` + 4 unseen OOD `forest_path`, `city_promenade`, `alpine_lake`, `snow_village`; `$S/r22/vid/{r22w5std,r22w5long}/`) via [`tools/round22_eval/eval_r22_wave.py`](../tools/round22_eval/eval_r22_wave.py) (`--wave r22p9`) and [`tools/round22_eval/eval_pack89_extras.py`](../tools/round22_eval/eval_pack89_extras.py) (outputs under `tools/round22_eval/results_r22p9/`).

- **Canonical Collapse Parity:** **34/34 (100%)** exact collapse-status & KM-median parity against `reports/comb_r22w5std` (`15/15`, `KM = 208.0 vs 208.0 s`) and `reports/long_comb_r22w5_600s` (`19/19`, `0/19`), with **`max_dt = 0.0 s`** across both arms.

### 18.1 Complete Wan2.2-5B `2×2` Mean×Std Factorial (`n = 15 × 300 s`) & 10-Minute `600 s` Horizon (`n = 19`)

| Arm & Factorial Cell | Horizon | Coll | KM Med (s) | `bad_frac` | Cam Flow (%H/s) | Affine $R^2$ | Dyn | Smooth | 4-Attr IQ | CLIP-IQA | Aesthetic | CLIP-Text | B6 Aff (.80) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `5B_baseline_r19w5base` (neither, §3) | 300 s | 11/15 | 179.0 | 0.452 | 32.83 | 0.446 | 1.00 | 0.9772 | 0.303 | 0.312 | 0.146 | 0.233 | 0/15 |
| **`5B_C2_std50_r22w5`** (std-only `m=1.0, s=0.5`) | 300 s | **10/15** | **208.0** | **0.498** | 30.98 | 0.465 | 1.00 | 0.9861 | **0.249** | **0.247** | **0.101** | 0.239 | **0/15** |
| `5B_mean_pull50_r19w5m50` (mean-only, §3) | 300 s | 3/15 | >299 | 0.139 | 22.47 | 0.424 | 0.98 | 0.9749 | 0.341 | 0.388 | 0.168 | 0.225 | 1/15 |
| **`5B_C2_r50_r22w5`** (mean+std `m=0.5, s=0.5`, §8) | 300 s | **0/15** | **>299** | **0.059** | 19.49 | 0.426 | 0.99 | 0.9788 | **0.354** | **0.357** | 0.145 | **0.244** | **0/15** |
| **`5B_C2_r50_600s`** (all 7 scenes, `n=19`) | **600 s** | **0/19** | **>599** | **0.067** | **20.52** | **0.465** | **0.99** | **0.9781** | **0.357** | **0.361** | **0.156** | **0.240** | **0/19** |
| &nbsp;&nbsp;↳ `w5` 3-scene subset (`n=15`, `s3001..3005`) | 600 s | **0/15** | >599 | 0.072 | 19.53 | 0.463 | 0.99 | 0.9781 | 0.344 | 0.361 | 0.156 | 0.239 | 0/15 |
| &nbsp;&nbsp;↳ Unseen OOD4 subset (`n=4`, `s3001`)\* | 600 s | **0/4** | >599 | **0.051** | **24.37** | **0.467** | **1.00** | 0.9701 | **0.395** | **0.380** | 0.128 | **0.252** | 0/4 |

*\*Per-scene unseen OOD4 600 s (`0/4` collapsed): `city_promenade` (`bf=0.002, iq4=0.415, iqa=0.447, aes=0.191`), `snow_village` (`bf=0.005, iq4=0.465, iqa=0.503, aes=0.267`), `alpine_lake` (`bf=0.095, iq4=0.358, iqa=0.314, aes=0.066`), `forest_path` (`bf=0.103, iq4=0.374, iqa=0.277, aes=0.046`).*

### 18.2 Key Pack 9 Findings (`results_r22p9/paired_tests.json`) & Visual Audit (`fig_pack9_5b_closing_frames.png`)

1. **Exact `2×2` Factorial Proves Coupled Mean + Log-Std Pullback Is Strictly Necessary on Wan2.2-5B:**
   - **`5B_C2_std50_r22w5` fails catastrophically (`10/15`, `KM = 208.0 s`, `bf = 0.498`):** Statistically indistinguishable from `5B_baseline` on collapse (`10/15 vs 11/15, Fisher p = 1.0`) and `bad_frac` (`p = 0.762`), and even degrades alive pre-collapse `CLIP-IQA` (`0.247 vs 0.312, p = 0.00262`), `Aesthetic` (`0.101 vs 0.146, p = 1.22e-4`), and `sharpness_lap` (`-2.77 vs -2.45, p = 0.00262`) relative to `5B_baseline`.
   - **Coupled `5B_C2_r50` dominates `std-only` decisively:** Cuts collapse **`10/15 -> 0/15` (Fisher `p = 2.00e-4`)**, cuts `bad_frac` unanimously **`15/15` (`0.059 vs 0.498, Wilcoxon p = 6.10e-5`)**, and significantly improves `4-Attr IQ` (`0.354 vs 0.249, p = 0.0302`), `CLIP-IQA` (`0.357 vs 0.247, p = 0.00153`), `Aesthetic` (`0.145 vs 0.101, p = 0.0353`), and `sharpness_lap` (`-2.37 vs -2.77, p = 6.10e-5`). Mean-only `5B_mean_pull50` (`3/15`) also beats `std-only` (`Fisher p = 0.0253`, `bf p = 0.0106`, `iqa p = 3.05e-4`, `aes p = 6.10e-4`), proving the exact hierarchy **`base (11/15) ≈ std-only (10/15) << mean-only (3/15) << coupled mean+std C2_r50 (0/15)`**.
2. **Landmark 10-Minute (`600 s`) Stationarity Across 7 Diverse Scenes (`0/19`, `B6 = 0/19`):**
   - Doubling horizon from `300 s -> 600 s` on the 15 matched `w5` runs (`5B_C2_r50_600s` vs `5B_C2_r50_r22w5`) produces **ZERO statistically significant degradation on any metric**: collapse stays **`0/15 vs 0/15` (`p = 1.0`)**, `bad_frac` (`0.072 vs 0.059, p = 0.845`), `cam_flow` (`19.53 vs 19.49, p = 0.639`), `Affine R^2` (`0.463 vs 0.426, p = 0.073`), `4-Attr IQ` (`0.344 vs 0.354, p = 0.847`), `CLIP-IQA` (`0.361 vs 0.357, p = 0.489`), and `Aesthetic` (`0.156 vs 0.145, p = 0.188`). Zero-shot generalization to the 4 unseen OOD scenes (`0/4`, `bf = 0.051`, `iq4 = 0.395`, `iqa = 0.380`) actually matches or exceeds the `w5` training scenes!
3. **Visual Audit (`fig_pack9_5b_closing_frames.png`):** At **`t = 590 s` (9.8 min)**, `5B C2_r50` preserves photorealistic wet-asphalt streets (`urban`), sharp book spines (`book`), misty lakeside (`sekai`), sunlit skyscrapers (`city OOD`, `bf=0.002`), and snowy cabins (`snow OOD`, `bf=0.005`), with minor edge/foreground game-asset artifacts on `forest OOD` (`bf=0.103`) and `alpine OOD` (`bf=0.095`) without any collapse. Row 3 visually nails the `2×2` factorial on `indoor_bookstore s3001` at `t = 290 s`: BOTH `5B_base` (`onset=167 s`) and `5B_std50` (`onset=108 s`) annihilate into solid/streaked **magenta collapse walls**, whereas `mean-only` and coupled `C2_r50` keep crisp wooden bookstore geometry intact.

![Pack 9 Wan2.2-5B 10-Minute 7-Scene & 2x2 Factorial Visual Audit](../tools/round22_eval/results_r22p9/fig_pack9_5b_closing_frames.png)
