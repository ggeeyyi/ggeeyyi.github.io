# Kernel ceiling

What the best implementation of each method could attain on **NVIDIA H20**, estimated from a trace of the method and the measured [hardware capability](hardware-capability.md). The trace is grouped into the kernels an ideally fused implementation would run; each kernel takes at least as long as its arithmetic at the best rate measured for its class, and at least as long as moving the tensors that enter and leave it at the best measured bandwidth.

The arithmetic bound is the same for every method, because the protocol fixes the training FLOPs: all FLOPs at the trainer's constant for this GPU. The kernel ceiling is lower, and differs between methods, because part of each method's work is not matrix products and cannot run at that rate on this GPU. A ceiling is still an estimate; the [last section](#attained-by-checked-implementations) holds what implementations that exist were measured to attain.

## Training

| Rank | Method | Best measured today, tokens/s per GPU | Modelled ceiling | Headroom | Ceiling against the Dense Baseline's | MFU at the ceiling |
|---:|---|---:|---:|---:|---:|---:|
| 1 | [Hydra](../reference/hydra.md) | 10,671 | 21,899 | 2.05× | 0.85 | 70% |
| 2 | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 10,708 | 22,821 | 2.13× | 0.88 | 73% |
| 3 | [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 11,977 | 22,970 | 1.92× | 0.89 | 73% |
| 4 | [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 11,871 | 22,903 | 1.93× | 0.88 | 73% |
| 5 | [MSAR](../reference/msar.md) | 11,659 | 22,380 | 1.92× | 0.86 | 71% |
| 6 | [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 14,504 | 24,509 | 1.69× | 0.95 | 77% |
| 7 | [SimpleHC](../reference/simplehc.md) | 20,135 | 25,292 | 1.26× | 0.98 | 80% |
| 8 | [Block Attention Residuals · AttnRes](../reference/attnres.md) | 21,646 | 25,186 | 1.16× | 0.97 | 80% |
| 9 | [Hyper-Connections · HC](../reference/hc.md) | 14,825 | 24,275 | 1.64× | 0.94 | 77% |
| 10 | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 22,348 | 24,426 | 1.09× | 0.94 | 78% |
| 11 | [Static ShortConv · MLP output](../reference/sconv_out.md) | 18,912 | 25,251 | 1.34× | 0.97 | 80% |
| 12 | [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 24,016 | 25,389 | 1.06× | 0.98 | 80% |
| 13 | [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 20,897 | 23,738 | 1.14× | 0.92 | 75% |
| 14 | [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 19,306 | 25,582 | 1.33× | 0.99 | 81% |
| 15 | [XSA · Exclusive Self Attention](../reference/xsa.md) | 21,790 | 25,867 | 1.19× | 1.00 | 82% |
| 16 | [Kimi Delta Attention · KDA](../reference/kda.md) | 20,298 | 24,114 | 1.19× | 0.93 | 76% |
| 17 | [Dense Baseline](../reference/dense_full.md) | 25,417 | 25,913 | 1.02× | 1.00 | 82% |
| 18 | [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 23,456 | 25,827 | 1.10× | 1.00 | 82% |
| 19 | [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 15,967 | 24,980 | 1.56× | 0.96 | 79% |
| 20 | [Native Sparse Attention · NSA](../reference/nsa.md) | 15,960 | 19,393 | 1.22× | 0.75 | 61% |
| 21 | [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 17,635 | 22,003 | 1.25× | 0.85 | 69% |
| 22 | [Inkling REL](../reference/inkling_rel.md) | 20,099 | does not apply † | – | – | – |
| 23 | [SeerAttention-style](../reference/seer.md) | 20,614 | 23,475 | 1.14× | 0.91 | 74% |
| 24 | [Gated Linear Attention · GLA](../reference/gla.md) | 454 | 28,731 | 63.33× | 1.11 | 90% |
| 25 | [Gated Attention · elementwise](../reference/gated_attention.md) | 24,013 | 26,261 | 1.09× | 1.01 | 82% |
| 26 | [Gated DeltaNet · GDN](../reference/gdn.md) | 21,964 | 24,281 | 1.11× | 0.94 | 77% |
| 27 | [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 22,525 | 22,834 | 1.01× | 0.88 | 72% |
| 28 | [Qwen Sparse Attention · QSA](../reference/qsa.md) | 20,063 | 23,127 | 1.15× | 0.89 | 72% |
| 29 | [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 23,049 | 24,695 | 1.07× | 0.95 | 78% |
| 30 | [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 21,241 | 24,527 | 1.15× | 0.95 | 78% |
| 31 | [Standard Residual](../reference/residual_standard.md) | 25,430 | 25,951 | 1.02× | 1.00 | 82% |
| 32 | [Mixture of Block Attention · MoBA](../reference/moba.md) | 22,270 | 22,439 | 1.01× | 0.87 | 71% |
| 34 | [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 23,868 | 25,675 | 1.08× | 0.99 | 81% |
| 36 | [Fixed Recursive](../reference/fixed_recursive.md) | 18,949 | 26,969 | 1.42× | 1.04 | 85% |
| 37 | [DeltaNet](../reference/deltanet.md) | 267 | 27,961 | 104.78× | 1.08 | 88% |
| 38 | [RetNet · Retention](../reference/retnet.md) | 24,861 | 27,342 | 1.10× | 1.06 | 86% |
| 40 | [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 24,461 | 25,586 | 1.05× | 0.99 | 81% |
| 41 | [Universal Transformer · ACT](../reference/ut_act.md) | 18,570 | 26,859 | 1.45× | 1.04 | 85% |
| 42 | [ELU-Norm](../reference/elu_qknorm.md) | 18,879 | 27,672 | 1.47× | 1.07 | 87% |
| 43 | [Huginn · Recurrent-depth](../reference/huginn.md) | 19,896 | 20,831 | 1.05× | 0.80 | 71% |
| 44 | [Ouro · LoopLM](../reference/ouro.md) | 19,671 | 26,285 | 1.34× | 1.01 | 84% |
| 45 | [DeepLoop](../reference/deeploop.md) | 18,746 | 27,028 | 1.44× | 1.04 | 85% |
| – | [Block AttnRes with Canon layers A–D](../reference/attnres_canon_abcd.md) | – | 23,815 | – | 0.92 | 75% |
| – | [SSSL](../reference/sssl.md) | – | 26,877 | – | 1.04 | 85% |

Best measured today is the faster of the default settings and the exact speedups of the shared shell, on eight GPUs at the formal batch. MFU counts the ledger's FLOPs against the trainer's constant for this GPU.

† The existing implementation is faster than the model's ceiling: Inkling REL. The model prices the operators of the traced reference code; where a kernel uses a different algorithm from that code, the trace is not the best starting point and the measured number is the better bound.

## Prefill and decode

| Rank | Method | Prefill of 64 rows, measured, tokens/s | Modelled ceiling | Headroom | Decode of one row, measured, ms per token | Modelled ceiling, ms |
|---:|---|---:|---:|---:|---:|---:|
| 1 | [Hydra](../reference/hydra.md) | 30,906 | 71,924 | 2.33× | 51.0 | 2.9 |
| 2 | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 32,026 | 74,745 | 2.33× | 39.1 | 2.5 |
| 3 | [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 34,380 | 75,379 | 2.19× | 39.1 | 2.4 |
| 4 | [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 34,176 | 75,152 | 2.20× | 40.8 | 2.5 |
| 5 | [MSAR](../reference/msar.md) | – | 72,391 | – | 37.3 | 1.9 |
| 6 | [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 43,069 | 81,348 | 1.89× | 79.0 | 1.7 |
| 7 | [SimpleHC](../reference/simplehc.md) | 57,030 | 84,521 | 1.48× | 15.9 | 1.5 |
| 8 | [Block Attention Residuals · AttnRes](../reference/attnres.md) | 64,553 | 84,346 | 1.31× | 20.1 | 1.7 |
| 9 | [Hyper-Connections · HC](../reference/hc.md) | 40,273 | 80,497 | 2.00× | 18.7 | 1.7 |
| 10 | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 74,137 | 79,105 | 1.07× | 19.5 | 1.9 |
| 11 | [Static ShortConv · MLP output](../reference/sconv_out.md) | 54,257 | 84,083 | 1.55× | 15.9 | 1.6 |
| 12 | [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 75,374 | 83,268 | 1.10× | 15.9 | 1.7 |
| 13 | [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 67,551 | 76,802 | 1.14× | 27.9 | 2.0 |
| 14 | [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 60,477 | 83,191 | 1.38× | 17.3 | 1.7 |
| 15 | [XSA · Exclusive Self Attention](../reference/xsa.md) | 67,298 | 86,967 | 1.29× | 13.3 | 1.4 |
| 16 | [Kimi Delta Attention · KDA](../reference/kda.md) | 69,432 | 77,113 | 1.11× | 21.4 | 2.0 |
| 17 | [Dense Baseline](../reference/dense_full.md) | 72,671 | 87,096 | 1.20× | 10.3 | 1.4 |
| 18 | [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 71,678 | 86,793 | 1.21× | 11.9 | 1.5 |
| 19 | [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 46,929 | 83,022 | 1.77× | 24.5 | 1.7 |
| 20 | [Native Sparse Attention · NSA](../reference/nsa.md) | 33,817 | 66,085 | 1.95× | 40.0 | 1.6 |
| 21 | [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 47,888 | 69,577 | 1.45× | 36.3 | 1.5 |
| 23 | [SeerAttention-style](../reference/seer.md) | 54,389 | 80,010 | 1.47× | 41.0 | 1.5 |
| 24 | [Gated Linear Attention · GLA](../reference/gla.md) | 9,783 | 93,650 | 9.57× | 13.8 | 1.4 |
| 25 | [Gated Attention · elementwise](../reference/gated_attention.md) | 73,938 | 88,117 | 1.19× | 10.9 | 1.4 |
| 26 | [Gated DeltaNet · GDN](../reference/gdn.md) | 75,814 | 77,811 | 1.03× | 22.0 | 2.1 |
| 27 | [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 62,441 | 77,173 | 1.24× | 30.2 | 1.5 |
| 28 | [Qwen Sparse Attention · QSA](../reference/qsa.md) | 53,176 | 77,311 | 1.45× | 39.2 | 1.5 |
| 29 | [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 74,893 | 79,596 | 1.06× | 18.3 | 1.9 |
| 30 | [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 71,877 | 79,212 | 1.10× | 18.4 | 1.8 |
| 31 | [Standard Residual](../reference/residual_standard.md) | 75,207 | 87,235 | 1.16× | 9.9 | 1.4 |
| 32 | [Mixture of Block Attention · MoBA](../reference/moba.md) | 61,358 | 75,847 | 1.24× | 31.8 | 1.5 |
| 34 | [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 72,262 | 86,327 | 1.19× | 14.3 | 1.3 |
| 36 | [Fixed Recursive](../reference/fixed_recursive.md) | 57,478 | 89,485 | 1.56× | 10.9 | 1.3 |
| 37 | [DeltaNet](../reference/deltanet.md) | 8,108 | 90,523 | 11.16× | 19.3 | 1.6 |
| 38 | [RetNet · Retention](../reference/retnet.md) | 76,659 | 88,752 | 1.16× | 19.9 | 1.5 |
| 40 | [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 76,093 | 85,994 | 1.13× | 10.6 | 1.3 |
| 41 | [Universal Transformer · ACT](../reference/ut_act.md) | 56,771 | 89,104 | 1.57× | 13.1 | 1.3 |
| 42 | [ELU-Norm](../reference/elu_qknorm.md) | 56,718 | 88,011 | 1.55× | 14.6 | 1.4 |
| 43 | [Huginn · Recurrent-depth](../reference/huginn.md) | 44,300 | 67,989 | 1.53× | 14.4 | 1.7 |
| 44 | [Ouro · LoopLM](../reference/ouro.md) | – | 81,530 | – | 10.3 | 1.3 |
| 45 | [DeepLoop](../reference/deeploop.md) | 58,486 | 89,632 | 1.53× | 11.6 | 1.3 |
| – | [Block AttnRes with Canon layers A–D](../reference/attnres_canon_abcd.md) | 38,494 | 78,350 | 2.04× | 30.0 | 2.1 |
| – | [SSSL](../reference/sssl.md) | 54,176 | 83,762 | 1.55× | 10.6 | 1.4 |

Prompts of 2,048 tokens on one GPU, logits of the last position. Decode is at about 2,048 tokens of context; the measured column is a one-token forward issued operator by operator from Python, which is the only decoder the repository has for most methods.

## Does the model hold

- For the methods whose training already runs on fused kernels, the model lands on the measurement: Dense Baseline 1.02×, Gated Attention · headwise 1.10×, Gated Attention · elementwise 1.09×, Hybrid MoBA + MHA 1.01×, Standard Residual 1.02×, Mixture of Block Attention · MoBA 1.01×, Multi-head Latent Attention · MLA + QK-norm 1.08×, MLA-NoPE + QK-norm 1.05×. No constant was fitted to make this so; the inputs are the trace and the hardware table.
- The model's breakdown for the Dense Baseline is 1,258 ms per micro-batch: 983 ms of matrix products, 223 ms of attention, 38 ms of streaming passes. The measured micro-batch with the exact speedups is 1,289 ms.
- No measured method is above its modelled ceiling by more than 3% except the one marked †. Across 41 methods the headroom runs from 1.01× to 104.78×, median 1.19×.
- It does not hold where the best kernel is a different algorithm from the reference code that the trace follows (†). It also says nothing about a rewrite nobody has found yet.

## What it says

- **At the ceiling the best-ranked methods are close to the Dense Baseline.** Hydra 0.85, N-gram AttnRes-Canon 0.88, AttnRes-Canon 0.89, Gated AttnRes-Canon 0.88, MSAR 0.86, Manifold-Constrained Hyper-Connections · mHC 0.95. Today the same methods are at 0.42, 0.42, 0.47, 0.47, 0.46, 0.57 of the Dense Baseline's best.
- **Their headroom is 1.7 to 2.1 times.** What they cannot recover is the memory they must move: several sources read at every depth read, and wider or deeper caches.
- **By the model, most of the gap between these methods and the Dense Baseline today is implementation, not architecture.** The ceilings of all 41 methods lie between 0.75 and 1.11 of the Dense Baseline's; their measured speeds lie between 0.01 and 1.00. How much of that has been shown by an implementation is in the last section.
- **Decoding one row has the most headroom of all**: 1.4 ms at the ceiling for the Dense Baseline against 10.3 ms measured, because today every operator is issued from Python.

## Attained by checked implementations

The model gives the upper side. The lower side is constructive: an implementation that computes the same function, was checked against the reference by trusted code, and was then timed on the GPU. The `kernel_ceiling` tool on the [tools](../tools.md) page launches sub-agents to produce such implementations. The true ceiling of a method lies between the two.

### AttnRes-Canon

| Level | Training, tokens/s per GPU | Of the arithmetic bound | Basis |
|---|---:|---:|---|
| Measured today, the current code | 11,644 | 0.37 | eight GPUs, formal settings |
| Measured today with the exact speedups of the shared shell | 11,977 | 0.38 | eight GPUs, formal settings |
| **Attained by a checked implementation** | 16,957 | 0.54 | 1.46× on one 1-GPU training micro-batch (11,756 to 17,196 tokens/s), applied via Amdahl's law to the forward+backward portion of the first row (effective 8-GPU step speedup 1.46×, optimizer/DDP/data overhead unscaled) |
| Modelled ceiling | 22,970 | 0.73 | ideal fusion priced with the hardware table |
| Arithmetic bound | 31,522 | 1.00 | every FLOP at the trainer's constant for this GPU |

The checked implementation closes 47% of the distance from the current code to the modelled ceiling. Prefill of 64 rows: 34,380 tokens/s measured today, 54,091 with the best checked implementation (1.57×), 75,379 at the modelled ceiling.

| Implementation | FP32 check | BF16 logit error, × reference | BF16 gradient error, × reference | Training | Prefill, 64 rows | Peak memory, GiB | Counted |
|---|---|---:|---:|---:|---:|---:|---|
| `Canon.forward` (hand-written kernel) | passed, 1e-05 | 1.00× (identical logits) | 1.00× | 1.35× | 1.50× | 90 (90) | yes |
| `depth_attention` (hand-written kernel) | passed, 1e-05 | 1.75× | 1.79× | 1.05× | 0.99× | 90 (90) | no |
| `depth_attention` (ordinary operators) | passed, 1e-05 | 1.01× | 1.00× | 1.07× | 1.03× | 90 (90) | yes |
| `Canon.forward` (hand-written kernel) + `depth_attention` (hand-written kernel) | passed, 1e-05 | 1.75× | 1.79× | 1.44× | 1.48× | 86 (90) | no |
| `Canon.forward` (hand-written kernel) + `depth_attention` (ordinary operators) | passed, 1e-05 | 1.01× | 1.00× | 1.46× | 1.57× | 90 (90) | yes |

Training and prefill are speedups over the reference timed in the same process; peak memory is followed by the reference's in brackets; the BF16 columns are the implementation's error against the FP32 truth as a multiple of the BF16 reference's own error.

An implementation is counted when it passes two checks by trusted code. In FP32 on the GPU: logits within 1e-3 of their spread and every gradient within 5e-3 of its norm, on two inputs. In BF16, where a fused kernel rounds at other points than the reference and exact agreement cannot be asked: the reference run in FP32 is taken as the truth, the BF16 reference is itself 0.015 of the logit spread away from it on average, and an implementation may be at most 1.25× as far. 2 of 5 rows fail this: they agree with the reference in FP32 and lose precision in BF16, so their speed is shown and not counted.

## Limits

- A model, not a measurement. Stream kernels fuse within each barrier epoch, backward stream traffic accounts for saved forward activations (or nonlinear bottleneck materialization), skinny backward GEMMs carry an HBM bandwidth floor, chunked `[64, 64]` triangular solves are priced from the measured `scan` table, and the optimizer is modelled as five passes over FP32 parameters.
- It is a ceiling with the techniques known today and for this GPU model. A better algorithm for the same function moves it.
- Linear recurrences and weight-shared loops have not yet had sub-agent kernel implementations built to bracket their ceilings from below.
- The attained level times one micro-batch (forward and backward, without the optimizer) on one GPU and applies that speedup via **Amdahl's law** only to the forward+backward portion of the eight-GPU step (keeping optimizer, DDP, and data overhead unscaled). It is not a full multi-node training run.
- A ceiling says what a method could cost, not what it costs. Rankings and gates use measured numbers.
