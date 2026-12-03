# Efficiency of every leaderboard method

One row per method with an audited result under the reference protocol, in the order of the leaderboard. Everything is measured on **NVIDIA H20** and given against the Dense Baseline; the pages linked under each group of columns say how.

| Rank | Method | Final BPB | Training, tokens per second per GPU | × Dense | Seconds per update | Peak memory, GiB | Exact speedups, × Dense | Prefill at 1 row, × Dense | Prefill at 64 rows, × Dense | Decode, ms per token | × Dense | Cache growth, × Dense |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | [Hydra](../reference/hydra.md) | 0.6550 | 10,383 | 0.48 | 12.62 | 109.7 | 0.42 | 0.41 | 0.43 | 51.0 | 4.97 | 1.17 |
| 2 | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 0.6552 | 10,528 | 0.48 | 12.45 | 106.7 | 0.42 | 0.44 | 0.44 | 39.1 | 3.81 | 1.00 |
| 3 | [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | 11,644 | 0.53 | 11.26 | 101.3 | 0.47 | 0.47 | 0.47 | 39.1 | 3.81 | 1.00 |
| 4 | [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 0.6580 | 11,543 | 0.53 | 11.36 | 103.4 | 0.47 | 0.46 | 0.47 | 40.8 | 3.97 | 1.00 |
| 5 | [MSAR](../reference/msar.md) | 0.6583 | 10,916 ‡ | 0.50 | 12.01 | 116.2 | 0.46 | 0.54 | – | 37.3 | 3.63 | 1.00 |
| 6 | [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 0.6589 | 13,413 | 0.61 | 9.77 | 116.3 | 0.57 | 0.38 | 0.59 | 79.0 | 7.70 | 1.00 |
| 7 | [SimpleHC](../reference/simplehc.md) | 0.6601 | 18,236 | 0.84 | 7.19 | 92.8 | 0.79 | 0.80 | 0.78 | 15.9 | 1.55 | 1.00 |
| 8 | [Block Attention Residuals · AttnRes](../reference/attnres.md) | 0.6602 | 19,408 | 0.89 | 6.75 | 81.7 | 0.85 | 0.85 | 0.89 | 20.1 | 1.95 | 1.00 |
| 9 | [Hyper-Connections · HC](../reference/hc.md) | 0.6617 | 13,638 | 0.62 | 9.61 | 128.9 | 0.58 | 0.58 | 0.55 | 18.7 | 1.82 | 1.00 |
| 10 | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 0.6620 | 20,546 | 0.94 | 6.38 | 101.6 | 0.88 | 0.85 | 1.02 | 19.5 ¶ | 1.91 | 0.26 |
| 11 | [Static ShortConv · MLP output](../reference/sconv_out.md) | 0.6623 | 17,654 | 0.81 | 7.42 | 83.7 | 0.75 | 0.76 | 0.75 | 15.9 | 1.55 | 1.00 |
| 12 | [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 0.6629 | 21,617 | 0.99 | 6.06 | 89.8 | 0.94 | 1.00 | 1.04 | 15.9 ¶ | 1.55 | 0.48 |
| 13 | [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 0.6638 | 19,372 | 0.89 | 6.77 | 105.4 | 0.82 | 0.59 | 0.93 | 27.9 ¶ | 2.74 | 0.00 |
| 14 | [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 0.6638 | 17,623 | 0.81 | 7.44 | 94.1 | 0.76 | 0.82 | 0.83 | 17.3 ¶ | 1.70 | 0.00 |
| 15 | [XSA · Exclusive Self Attention](../reference/xsa.md) | 0.6641 | 20,187 | 0.93 | 6.49 | 90.2 | 0.86 | 0.93 | 0.93 | 13.3 | 1.30 | 1.00 |
| 16 | [Kimi Delta Attention · KDA](../reference/kda.md) | 0.6644 | 18,968 | 0.87 | 6.91 | 123.3 | 0.80 | 0.71 | 0.96 | 21.4 ¶ | 2.10 | 0.00 |
| 17 | [Dense Baseline](../reference/dense_full.md) | 0.6645 | 21,829 | 1.00 | 6.00 | 75.0 | 1.00 | 1.00 | 1.00 | 10.3 | 1.00 | 1.00 |
| 18 | [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 0.6647 | 21,538 | 0.98 | 6.09 | 77.2 | 0.92 | 0.98 | 0.99 | 11.9 | 1.16 | 1.00 |
| 19 | [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 0.6649 | 15,078 | 0.69 | 8.69 | 92.6 | 0.63 | 0.67 | 0.65 | 24.5 | 2.39 | 1.00 |
| 20 | [Native Sparse Attention · NSA](../reference/nsa.md) | 0.6651 | 14,472 | 0.66 | 9.06 | 97.3 | 0.63 | 0.35 | 0.47 | 40.0 | 3.90 | 0.03 |
| 21 | [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 0.6652 | 15,901 | 0.73 | 8.24 | 117.4 | 0.69 | 0.51 | 0.66 | 36.3 | 3.53 | 0.04 |
| 22 | [Inkling REL](../reference/inkling_rel.md) | 0.6657 | 18,694 | 0.85 | 7.01 | 73.3 | 0.79 | 1.01 | – | 11.4 | 1.12 | 0.96 |
| 23 | [SeerAttention-style](../reference/seer.md) | 0.6659 | 18,183 | 0.83 | 7.21 | 80.2 | 0.81 | 0.46 | 0.75 | 41.0 | 3.99 | 0.00 |
| 24 | [Gated Linear Attention · GLA](../reference/gla.md) | 0.6663 | 454 § | 0.021 | 289 | 96.1 | – | 0.02 | 0.13 | 13.8 | 1.34 | 0.00 |
| 25 | [Gated Attention · elementwise](../reference/gated_attention.md) | 0.6667 | 22,120 | 1.01 | 5.93 | 75.4 | 0.94 | 1.02 | 1.02 | 10.9 | 1.06 | 0.91 |
| 26 | [Gated DeltaNet · GDN](../reference/gdn.md) | 0.6673 | 20,629 | 0.94 | 6.35 | 108.2 | 0.86 | 0.74 | 1.04 | 22.0 ¶ | 2.15 | 0.00 |
| 27 | [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 0.6676 | 19,398 | 0.89 | 6.76 | 82.2 | 0.89 | 0.61 | 0.86 | 30.2 | 2.95 | 0.13 |
| 28 | [Qwen Sparse Attention · QSA](../reference/qsa.md) | 0.6681 | 17,712 | 0.81 | 7.40 | 89.6 | 0.79 | 0.49 | 0.73 | 39.2 | 3.82 | 0.01 |
| 29 | [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 0.6703 | 21,327 | 0.97 | 6.15 | 89.6 | 0.91 | 0.98 | 1.03 | 18.3 ¶ | 1.79 | 0.09 |
| 30 | [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 0.6712 | 19,927 | 0.91 | 6.58 | 109.0 | 0.84 | 0.88 | 0.99 | 18.4 ¶ | 1.81 | 0.02 |
| 31 | [Standard Residual](../reference/residual_standard.md) | 0.6712 | 22,356 | 1.03 | 5.86 | 72.9 | 1.00 | 1.05 | 1.03 | 9.9 | 0.97 | 1.00 |
| 32 | [Mixture of Block Attention · MoBA](../reference/moba.md) | 0.6714 | 19,232 | 0.88 | 6.82 | 83.0 | 0.88 | 0.59 | 0.84 | 31.8 | 3.10 | 0.00 |
| 33 | [Grouped-Query Attention · GQA](../reference/gqa.md) | 0.6714 | – | – | – | – | – | – | – | – | – | – |
| 34 | [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 0.6732 | 21,777 | 1.00 | 6.02 | 80.6 | 0.94 | 0.98 | 0.99 | 14.3 | 1.40 | 0.12 |
| 35 | [Multi-Query Attention · MQA](../reference/mqa.md) | 0.6743 | – | – | – | – | – | – | – | – | – | – |
| 36 | [Fixed Recursive](../reference/fixed_recursive.md) | 0.6757 | 16,808 | 0.77 | 7.80 | 72.2 | 0.75 | 0.81 | 0.79 | 10.9 | 1.06 | 0.26 |
| 37 | [DeltaNet](../reference/deltanet.md) | 0.6760 | 267 § | 0.012 | 491 | 104.0 | – | 0.01 | 0.11 | 19.3 | 1.88 | 0.00 |
| 38 | [RetNet · Retention](../reference/retnet.md) | 0.6797 | 23,015 | 1.06 | 5.70 | 82.2 | 0.98 | 1.04 | 1.05 | 19.9 ¶ | 1.95 | 0.00 |
| 39 | [Gated Slot Attention · GSA + QK-norm](../reference/gsa_qknorm.md) | 0.6826 | – | – | – | – | – | – | – | – | – | – |
| 40 | [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 0.6830 | 22,448 | 1.03 | 5.84 | 79.3 | 0.96 | 1.05 | 1.05 | 10.6 | 1.03 | 0.09 |
| 41 | [Universal Transformer · ACT](../reference/ut_act.md) | 0.6866 | 16,501 | 0.76 | 7.94 | 72.0 | 0.73 | 0.79 | 0.78 | 13.1 | 1.28 | 0.26 |
| 42 | [ELU-Norm](../reference/elu_qknorm.md) | 0.6970 | 17,817 ‡ | 0.81 | 7.36 | 90.0 | 0.74 | 0.82 | 0.78 | 14.6 ¶ | 1.44 | 0.00 |
| 43 | [Huginn · Recurrent-depth](../reference/huginn.md) | 0.7009 | 17,708 | 0.81 | 7.40 | 74.1 | 0.78 | 0.63 | 0.61 | 14.4 | 1.41 | 0.35 |
| 44 | [Ouro · LoopLM](../reference/ouro.md) | 0.7047 | 17,084 | 0.78 | 7.67 | 88.8 | 0.78 | 0.83 | – | 10.3 | 1.00 | 0.26 |
| 45 | [DeepLoop](../reference/deeploop.md) | 0.7145 | 17,014 | 0.78 | 7.70 | 72.7 | 0.74 | 0.83 | 0.80 | 11.6 | 1.13 | 0.26 |

‡ Ran out of memory at the formal 16-row micro-batch and was measured at 8 rows (`heavy` class on memory). § Ran out of memory down to 2 rows on one GPU (16-row optimizer cadence vs 64-row formal cadence; fails hard memory and throughput gates). ¶ One step of the recurrence on the reference backend; the admitted backend is a chunk kernel, which has no single-token path.

No implementation or admitted configuration in the repository, so nothing could be measured: Grouped-Query Attention · GQA, Multi-Query Attention · MQA, Gated Slot Attention · GSA + QK-norm.

## The columns

- **Training**: the reference trainer on eight GPUs at the formal batch, default execution path; **exact speedups** is the same with `--speedups exact`. See [measured training cost](measured.md).
- **Prefill**: one forward without gradient over rows of 2,048 tokens, logits of the last position. See [inference cost](inference.md).
- **Decode**: milliseconds to produce one token for one row, measured as an **eager `B=1` single-token op-launch proxy** (excluding KV-cache HBM bandwidth and `torch.compile`/CUDA-graph fusion). Four methods also have an eager step decoder checked against the full forward; it agrees with this figure. See [measured decode cost](decode.md).
- **Cache growth**: per-token growth of the KV/index cache actually read during decode between 1,024 and 2,048 tokens, against the Dense Baseline (`141,312` B/token across 23 full layers): `0.00` for fixed recurrent states or sliding windows capped at 512 tokens, `0.09` to `0.12` for compressed MLA latent caches (`kv_rank + qk_rope_dim`), and `0.001` to `0.13` for sparse attention reading only index summaries plus selected top-k blocks.

## What predicts training speed before training

Each cheap reading was fitted to the measured training throughput of the 39 methods measured on eight GPUs as a power law, and scored on each method with that method left out of the fit.

| Reading | Cost | Rank correlation with training throughput | Median error | Worst error |
|---|---|---:|---:|---:|
| Operator calls of one training update | static, free | 0.23 | 16% | 65% (Hydra) |
| Operator calls of a one-token forward | static, free | 0.51 | 15% | 53% (MSAR) |
| Prefill throughput at 64 rows | one GPU, about a minute | 0.95 | 4% | 19% (Native Sparse Attention · NSA) |
| Prefill throughput at 8 rows | one GPU, about a minute | 0.94 | 4% | 21% (Native Sparse Attention · NSA) |
| Prefill throughput at 1 row | one GPU, about a minute | 0.79 | 9% | 41% (MSAR) |
| Time of a one-token forward | one GPU, seconds | 0.35 | 14% | 56% (N-gram AttnRes-Canon) |

- A forward pass over 64 rows on one GPU predicts the training throughput on eight GPUs to within 4% for the median method. Training is a forward and a backward pass over the same operators at the same batch, so the two share what makes a method slow.
- Operator counts do not: their rank correlation with training throughput is 0.23. They describe how fragmented the computation is, which decides the time of one decoded token, not the time of a large batch.
- So the two questions need different readings: decode latency can be read off the static trace, training speed needs the one-minute probe.
