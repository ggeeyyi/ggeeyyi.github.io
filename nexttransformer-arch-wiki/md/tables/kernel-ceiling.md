# Kernel ceiling

What the best implementation of each method could attain on **NVIDIA H20**, estimated from a trace of the method and the measured [hardware capability](hardware-capability.md). The trace is grouped into the kernels an ideally fused implementation would run; each kernel takes at least as long as its arithmetic at the best rate measured for its class, and at least as long as moving the tensors that enter and leave it at the best measured bandwidth.

The arithmetic bound is the same for every method, because the protocol fixes the training FLOPs: all FLOPs at the trainer's constant for this GPU. The kernel ceiling is lower, and differs between methods, because part of each method's work is not matrix products and cannot run at that rate on this GPU. A ceiling is still an estimate; the [last section](#attained-by-checked-implementations) holds what implementations that exist were measured to attain.

## Training

| Rank | Method | Best measured today, tokens/s per GPU | Modelled ceiling | Headroom | Ceiling against the Dense Baseline's | MFU at the ceiling |
|---:|---|---:|---:|---:|---:|---:|
| 1 | [Hydra](../reference/hydra.md) | 10,671 | 22,622 | 2.12× | 0.87 | 72% |
| 2 | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 10,708 | 23,291 | 2.18× | 0.90 | 74% |
| 3 | [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 11,977 | 23,503 | 1.96× | 0.91 | 75% |
| 4 | [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 11,871 | 23,483 | 1.98× | 0.91 | 75% |
| 5 | [MSAR](../reference/msar.md) | 11,659 | 22,712 | 1.95× | 0.88 | 72% |
| 6 | [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 14,504 | 25,036 | 1.73× | 0.97 | 79% |
| 7 | [SimpleHC](../reference/simplehc.md) | 20,135 | 25,379 | 1.26× | 0.98 | 80% |
| 8 | [Block Attention Residuals · AttnRes](../reference/attnres.md) | 21,646 | 25,457 | 1.18× | 0.98 | 80% |
| 9 | [Hyper-Connections · HC](../reference/hc.md) | 14,825 | 24,881 | 1.68× | 0.96 | 79% |
| 10 | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 22,348 | 26,062 | 1.17× | 1.01 | 83% |
| 11 | [Static ShortConv · MLP output](../reference/sconv_out.md) | 18,912 | 25,196 | 1.33× | 0.97 | 80% |
| 12 | [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 24,016 | 26,433 | 1.10× | 1.02 | 83% |
| 13 | [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 20,897 | 25,402 | 1.22× | 0.98 | 81% |
| 14 | [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 19,306 | 26,742 | 1.39× | 1.03 | 85% |
| 15 | [XSA · Exclusive Self Attention](../reference/xsa.md) | 21,790 | 25,796 | 1.18× | 1.00 | 81% |
| 16 | [Kimi Delta Attention · KDA](../reference/kda.md) | 20,298 | 26,374 | 1.30× | 1.02 | 84% |
| 17 | [Dense Baseline](../reference/dense_full.md) | 25,417 | 25,880 | 1.02× | 1.00 | 82% |
| 18 | [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 23,456 | 25,856 | 1.10× | 1.00 | 82% |
| 19 | [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 15,967 | 24,932 | 1.56× | 0.96 | 79% |
| 20 | [Native Sparse Attention · NSA](../reference/nsa.md) | 15,960 | 19,406 | 1.22× | 0.75 | 61% |
| 21 | [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 17,635 | 22,674 | 1.29× | 0.88 | 71% |
| 22 | [Inkling REL](../reference/inkling_rel.md) | 20,099 | does not apply † | – | – | – |
| 23 | [SeerAttention-style](../reference/seer.md) | 20,614 | 23,807 | 1.15× | 0.92 | 75% |
| 25 | [Gated Attention · elementwise](../reference/gated_attention.md) | 24,013 | 26,213 | 1.09× | 1.01 | 82% |
| 26 | [Gated DeltaNet · GDN](../reference/gdn.md) | 21,964 | 26,395 | 1.20× | 1.02 | 84% |
| 27 | [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 22,525 | 22,909 | 1.02× | 0.89 | 72% |
| 28 | [Qwen Sparse Attention · QSA](../reference/qsa.md) | 20,063 | 23,551 | 1.17× | 0.91 | 74% |
| 29 | [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 23,049 | 26,522 | 1.15× | 1.02 | 84% |
| 30 | [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 21,241 | 26,312 | 1.24× | 1.02 | 83% |
| 31 | [Standard Residual](../reference/residual_standard.md) | 25,430 | 25,957 | 1.02× | 1.00 | 82% |
| 32 | [Mixture of Block Attention · MoBA](../reference/moba.md) | 22,270 | 22,525 | 1.01× | 0.87 | 71% |
| 34 | [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 23,868 | 25,599 | 1.07× | 0.99 | 81% |
| 36 | [Fixed Recursive](../reference/fixed_recursive.md) | 18,949 | 26,932 | 1.42× | 1.04 | 85% |
| 38 | [RetNet · Retention](../reference/retnet.md) | 24,861 | 28,125 | 1.13× | 1.09 | 88% |
| 40 | [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 24,461 | 25,527 | 1.04× | 0.99 | 81% |
| 41 | [Universal Transformer · ACT](../reference/ut_act.md) | 18,570 | 26,838 | 1.45× | 1.04 | 85% |
| 42 | [ELU-Norm](../reference/elu_qknorm.md) | 18,879 | 27,549 | 1.46× | 1.06 | 87% |
| 44 | [Ouro · LoopLM](../reference/ouro.md) | 19,671 | 26,255 | 1.33× | 1.01 | 84% |
| 45 | [DeepLoop](../reference/deeploop.md) | 18,746 | 27,030 | 1.44× | 1.04 | 85% |

Best measured today is the faster of the default settings and the exact speedups of the shared shell, on eight GPUs at the formal batch. MFU counts the ledger's FLOPs against the trainer's constant for this GPU.

† The existing implementation is faster than the model's ceiling: Inkling REL. The model prices the operators of the traced reference code; where a kernel uses a different algorithm from that code, the trace is not the best starting point and the measured number is the better bound.

No ceiling was modelled for Huginn · Recurrent-depth: the cost of the method depends on a depth that is sampled at run time, and the trace needs one fixed graph.

## Prefill and decode

| Rank | Method | Prefill of 64 rows, measured, tokens/s | Modelled ceiling | Headroom | Decode of one row, measured, ms per token | Modelled ceiling, ms |
|---:|---|---:|---:|---:|---:|---:|
| 1 | [Hydra](../reference/hydra.md) | 30,906 | 72,379 | 2.34× | 51.0 | 2.9 |
| 2 | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 32,026 | 75,120 | 2.35× | 39.1 | 2.5 |
| 3 | [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 34,380 | 75,803 | 2.20× | 39.1 | 2.4 |
| 4 | [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 34,176 | 75,699 | 2.21× | 40.8 | 2.5 |
| 5 | [MSAR](../reference/msar.md) | – | 72,855 | – | 37.3 | 1.9 |
| 6 | [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 43,069 | 81,460 | 1.89× | 79.0 | 1.8 |
| 7 | [SimpleHC](../reference/simplehc.md) | 57,030 | 84,291 | 1.48× | 15.9 | 1.6 |
| 8 | [Block Attention Residuals · AttnRes](../reference/attnres.md) | 64,553 | 84,466 | 1.31× | 20.1 | 1.8 |
| 9 | [Hyper-Connections · HC](../reference/hc.md) | 40,273 | 80,606 | 2.00× | 18.7 | 1.7 |
| 10 | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 74,137 | 85,015 | 1.15× | 19.5 | 1.7 |
| 11 | [Static ShortConv · MLP output](../reference/sconv_out.md) | 54,257 | 84,249 | 1.55× | 15.9 | 1.7 |
| 12 | [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 75,374 | 87,147 | 1.16× | 15.9 | 1.5 |
| 13 | [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 67,551 | 82,628 | 1.22× | 27.9 | 1.7 |
| 14 | [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 60,477 | 87,431 | 1.45× | 17.3 | 1.5 |
| 15 | [XSA · Exclusive Self Attention](../reference/xsa.md) | 67,298 | 86,670 | 1.29× | 13.3 | 1.5 |
| 16 | [Kimi Delta Attention · KDA](../reference/kda.md) | 69,432 | 85,183 | 1.23× | 21.4 | 1.7 |
| 17 | [Dense Baseline](../reference/dense_full.md) | 72,671 | 87,034 | 1.20× | 10.3 | 1.5 |
| 18 | [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 71,678 | 86,896 | 1.21× | 11.9 | 1.5 |
| 19 | [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 46,929 | 83,189 | 1.77× | 24.5 | 1.8 |
| 20 | [Native Sparse Attention · NSA](../reference/nsa.md) | 33,817 | 66,234 | 1.96× | 40.0 | 1.7 |
| 21 | [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 47,888 | 71,574 | 1.49× | 36.3 | 1.5 |
| 23 | [SeerAttention-style](../reference/seer.md) | 54,389 | 80,376 | 1.48× | 41.0 | 1.6 |
| 25 | [Gated Attention · elementwise](../reference/gated_attention.md) | 73,938 | 87,897 | 1.19× | 10.9 | 1.5 |
| 26 | [Gated DeltaNet · GDN](../reference/gdn.md) | 75,814 | 85,282 | 1.12× | 22.0 | 1.7 |
| 27 | [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 62,441 | 77,377 | 1.24× | 30.2 | 1.5 |
| 28 | [Qwen Sparse Attention · QSA](../reference/qsa.md) | 53,176 | 78,171 | 1.47× | 39.2 | 1.5 |
| 29 | [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 74,893 | 86,198 | 1.15× | 18.3 | 1.6 |
| 30 | [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 71,877 | 85,691 | 1.19× | 18.4 | 1.6 |
| 31 | [Standard Residual](../reference/residual_standard.md) | 75,207 | 87,363 | 1.16× | 9.9 | 1.5 |
| 32 | [Mixture of Block Attention · MoBA](../reference/moba.md) | 61,358 | 76,079 | 1.24× | 31.8 | 1.5 |
| 34 | [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 72,262 | 86,070 | 1.19× | 14.3 | 1.6 |
| 36 | [Fixed Recursive](../reference/fixed_recursive.md) | 57,478 | 89,415 | 1.56× | 10.9 | 1.4 |
| 38 | [RetNet · Retention](../reference/retnet.md) | 76,659 | 91,413 | 1.19× | 19.9 | 1.5 |
| 40 | [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 76,093 | 85,782 | 1.13× | 10.6 | 1.5 |
| 41 | [Universal Transformer · ACT](../reference/ut_act.md) | 56,771 | 89,129 | 1.57× | 13.1 | 1.4 |
| 42 | [ELU-Norm](../reference/elu_qknorm.md) | 56,718 | 88,700 | 1.56× | 14.6 | 1.4 |
| 44 | [Ouro · LoopLM](../reference/ouro.md) | – | 81,517 | – | 10.3 | 1.4 |
| 45 | [DeepLoop](../reference/deeploop.md) | 58,486 | 89,779 | 1.54× | 11.6 | 1.4 |

Prompts of 2,048 tokens on one GPU, logits of the last position. Decode is at about 2,048 tokens of context; the measured column is a one-token forward issued operator by operator from Python, which is the only decoder the repository has for most methods.

## Does the model hold

- For the methods whose training already runs on fused kernels, the model lands on the measurement: Dense Baseline 1.02×, Gated Attention · headwise 1.10×, Gated Attention · elementwise 1.09×, Hybrid MoBA + MHA 1.02×, Standard Residual 1.02×, Mixture of Block Attention · MoBA 1.01×, Multi-head Latent Attention · MLA + QK-norm 1.07×, MLA-NoPE + QK-norm 1.04×. No constant was fitted to make this so; the inputs are the trace and the hardware table.
- The model's breakdown for the Dense Baseline is 1,260 ms per micro-batch: 984 ms of matrix products, 223 ms of attention, 39 ms of streaming passes. The measured micro-batch with the exact speedups is 1,289 ms.
- No measured method is above its modelled ceiling by more than 3% except the one marked †. Across 38 methods the headroom runs from 1.01× to 2.18×, median 1.24×.
- It does not hold where the best kernel is a different algorithm from the reference code that the trace follows (†). It also says nothing about a rewrite nobody has found yet.

## What it says

- **At the ceiling the best-ranked methods are close to the Dense Baseline.** Hydra 0.87, N-gram AttnRes-Canon 0.90, AttnRes-Canon 0.91, Gated AttnRes-Canon 0.91, MSAR 0.88, Manifold-Constrained Hyper-Connections · mHC 0.97. Today the same methods are at 0.42, 0.42, 0.47, 0.47, 0.46, 0.57 of the Dense Baseline's best.
- **Their headroom is 1.7 to 2.2 times.** What they cannot recover is the memory they must move: several sources read at every depth read, and wider or deeper caches.
- **By the model, most of the gap between these methods and the Dense Baseline today is implementation, not architecture.** The ceilings of all 38 methods lie between 0.75 and 1.09 of the Dense Baseline's; their measured speeds lie between 0.42 and 1.00. How much of that has been shown by an implementation is in the last section.
- **Decoding one row has the most headroom of all**: 1.5 ms at the ceiling for the Dense Baseline against 10.3 ms measured, because today every operator is issued from Python.

## Attained by checked implementations

The model gives the upper side. The lower side is constructive: an implementation that computes the same function, was checked against the reference by trusted code, and was then timed on the GPU. The `kernel_ceiling` tool on the [tools](../tools.md) page launches sub-agents to produce such implementations. The true ceiling of a method lies between the two.

### AttnRes-Canon

| Level | Training, tokens/s per GPU | Of the arithmetic bound | Basis |
|---|---:|---:|---|
| Measured today, the current code | 11,644 | 0.37 | eight GPUs, formal settings |
| Measured today with the exact speedups of the shared shell | 11,977 | 0.38 | eight GPUs, formal settings |
| **Attained by a checked implementation** | 17,032 | 0.54 | 1.46× on one training micro-batch on one GPU (11,756 to 17,196 tokens/s), applied to the first row |
| Modelled ceiling | 23,503 | 0.75 | ideal fusion priced with the hardware table |
| Arithmetic bound | 31,522 | 1.00 | every FLOP at the trainer's constant for this GPU |

The checked implementation closes 45% of the distance from the current code to the modelled ceiling. Prefill of 64 rows: 34,380 tokens/s measured today, 54,091 with the best checked implementation (1.57×), 75,803 at the modelled ceiling.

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

- A model, not a measurement. It assumes every group of elementwise operators can be written as one pass, that a stream kernel's backward moves 1.5 times its forward, and that the optimizer makes five passes over the parameters.
- It is a ceiling with the techniques known today and for this GPU model. A better algorithm for the same function moves it.
- It is least tested for linear recurrences and weight-shared loops, whose ceilings come out above the Dense Baseline's. Their work is priced at the rates of large matrix products and streaming passes; the chunk kernels measured in the hardware table are not used as a bound, and no implementation has been built to test these ceilings.
- The attained level is one micro-batch on one GPU, forward and backward, without the optimizer, applied as a ratio to the eight-GPU measurement. It is not a training run.
- A ceiling says what a method could cost, not what it costs. Rankings and gates use measured numbers.
