# Inference cost

What it costs to run each published method after training: to read a prompt (prefill) and to produce one more token (decode). The static columns come from a shape-only trace and exist for every method with an admitted configuration; the measured columns are from one NVIDIA H20.

| Method | Family | Final BPB rank | Decode FLOPs per token, × Dense | Cache read per token, MiB | Growth with context, × Dense | One-token operator calls, × Dense | Decode latency, × Dense | Prompt of 2,048 tokens, ms | Prefill throughput at 1 row, × Dense | at 64 rows, × Dense | Peak memory at 64 rows, GiB | Causal |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| [Dense Baseline](../reference/dense_full.md) | baseline | 17 | 1.00 | 276 | 1.00 | 1.0 | 1.00 | 35 | 1.00 | 1.00 | 11.0 | yes |
| [Standard Residual](../reference/residual_standard.md) | residual | 31 | 1.00 | 276 | 1.00 | 0.9 | 0.97 | 33 | 1.05 | 1.03 | 9.1 | yes |
| [SimpleHC](../reference/simplehc.md) | residual | 7 | 1.00 | 276 | 1.00 | 1.5 | 1.55 | 44 | 0.80 | 0.78 | 13.6 | yes |
| [Hyper-Connections · HC](../reference/hc.md) | residual | 9 | 1.00 | 276 | 1.00 | 1.9 | 1.82 | 61 | 0.58 | 0.55 | 12.9 | yes |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | residual | 8 | 1.00 | 276 | 1.00 | 2.1 | 1.95 | 41 | 0.85 | 0.89 | 16.2 | yes |
| [MSAR](../reference/msar.md) | residual | 5 | 1.01 | 276 | 1.00 | 2.2 | 3.63 | 65 | 0.54 | – | – | yes |
| [Block AttnRes with Canon layers A–D](../reference/attnres_canon_abcd.md) | residual | – | 1.00 | 276 | 1.00 | 2.4 | 2.93 | 65 | 0.54 | 0.53 | 16.3 | yes |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | residual | 3 | 1.00 | 276 | 1.00 | 3.7 | 3.81 | 74 | 0.47 | 0.47 | 27.1 | yes |
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | residual | 2 | 1.01 | 276 | 1.00 | 3.8 | 3.81 | 79 | 0.44 | 0.44 | 28.4 | yes |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | residual | 6 | 1.00 | 276 | 1.00 | 6.7 | 7.70 | 91 | 0.38 | 0.59 | 11.3 | yes |
| [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | hybrid | 12 | 0.95 | 132 | 0.48 | 1.5 | 1.55 | 35 | 1.00 | 1.04 | 12.5 | yes |
| [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | hybrid | 14 | 0.92 | 36 | 0.00 | 1.6 | 1.70 | 43 | 0.82 | 0.83 | 12.7 | yes |
| [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | hybrid | 29 | 0.92 | 24 | 0.09 | 1.7 | 1.79 | 36 | 0.98 | 1.03 | 9.9 | yes |
| [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | hybrid | 30 | 0.94 | 6.0 | 0.02 | 1.7 | 1.81 | 40 | 0.88 | 0.99 | 11.2 | yes |
| [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | hybrid | 27 | 0.93 | 62 | 0.13 | 1.8 | 2.95 | 57 | 0.61 | 0.86 | 9.7 | yes |
| [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | hybrid | 10 | 0.94 | 72 | 0.26 | 1.9 | 1.91 | 41 | 0.85 | 1.02 | 13.1 | yes |
| [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | hybrid | 13 | 0.91 | 9.8 | 0.00 | 2.4 | 2.74 | 59 | 0.59 | 0.93 | 13.1 | yes |
| [Gated Linear Attention · GLA](../reference/gla.md) | linear | 24 | 0.91 | 0 | 0.00 | 1.1 | 1.34 | 1,815 | 0.02 | 0.13 | 12.7 | yes |
| [DeltaNet](../reference/deltanet.md) | linear | 37 | 0.91 | 0 | 0.00 | 1.3 | 1.88 | 3,167 | 0.01 | 0.11 | 11.7 | yes |
| [ELU-Norm](../reference/elu_qknorm.md) | linear | 42 | 0.91 | 0 | 0.00 | 1.5 | 1.44 | 42 | 0.82 | 0.78 | 12.7 | yes |
| [Kimi Delta Attention · KDA](../reference/kda.md) | linear | 16 | 0.92 | 0 | 0.00 | 2.0 | 2.10 | 49 | 0.71 | 0.96 | 12.7 | yes |
| [Gated DeltaNet · GDN](../reference/gdn.md) | linear | 26 | 0.92 | 0 | 0.00 | 2.1 | 2.15 | 47 | 0.74 | 1.04 | 13.1 | yes |
| [RetNet · Retention](../reference/retnet.md) | linear | 38 | 0.91 | 0 | 0.00 | 2.1 | 1.95 | 34 | 1.04 | 1.05 | 11.2 | yes |
| [Mixture of Block Attention · MoBA](../reference/moba.md) | sparse | 32 | 0.92 | 29 | 0.00 | 1.9 | 3.10 | 59 | 0.59 | 0.84 | 11.3 | yes |
| [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | sparse | 21 | 0.92 | 44 | 0.04 | 2.4 | 3.53 | 69 | 0.51 | 0.66 | 13.4 | yes |
| [Native Sparse Attention · NSA](../reference/nsa.md) | sparse | 20 | 0.90 | 112 | 0.03 | 2.5 | 3.90 | 99 | 0.35 | 0.47 | 27.7 | yes |
| [Qwen Sparse Attention · QSA](../reference/qsa.md) | sparse | 28 | 0.88 | 38 | 0.01 | 2.9 | 3.82 | 72 | 0.49 | 0.73 | 11.5 | yes |
| [SeerAttention-style](../reference/seer.md) | sparse | 23 | 0.89 | 39 | 0.00 | 2.9 | 3.99 | 76 | 0.46 | 0.75 | 12.2 | yes |
| [Ouro · LoopLM](../reference/ouro.md) | looped | 44 | 0.95 | 117 | 0.26 | 0.9 | 1.00 | 45 † | 0.83 | – | – | yes |
| [Fixed Recursive](../reference/fixed_recursive.md) | looped | 36 | 0.94 | 126 | 0.26 | 1.0 | 1.06 | 43 | 0.81 | 0.79 | 9.8 | yes |
| [DeepLoop](../reference/deeploop.md) | looped | 45 | 0.94 | 126 | 0.26 | 1.1 | 1.13 | 42 | 0.83 | 0.80 | 9.3 | yes |
| [Universal Transformer · ACT](../reference/ut_act.md) | looped | 41 | 0.94 | 126 | 0.26 | 1.1 | 1.28 | 44 | 0.79 | 0.78 | 9.7 | yes |
| [Huginn · Recurrent-depth](../reference/huginn.md) | looped | 43 | 1.22 | 162 | 0.35 | 1.4 | 1.41 | 56 | 0.63 | 0.61 | 9.1 | yes |
| [Gated Attention · elementwise](../reference/gated_attention.md) | others | 25 | 0.99 | 252 | 0.91 | 1.0 | 1.06 | 34 | 1.02 | 1.02 | 9.5 | yes |
| [SSSL](../reference/sssl.md) | others | – | 0.94 | 126 | 0.26 | 1.0 | 1.03 | 45 † | 0.82 | 0.80 † | 53.5 | yes |
| [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | others | 40 | 1.01 | 26 | 0.09 | 1.0 | 1.03 | 33 | 1.05 | 1.05 | 9.5 | yes |
| [XSA · Exclusive Self Attention](../reference/xsa.md) | others | 15 | 1.00 | 276 | 1.00 | 1.1 | 1.30 | 37 | 0.93 | 0.93 | 11.4 | yes |
| [Gated Attention · headwise](../reference/gated_attention_headwise.md) | others | 18 | 1.00 | 276 | 1.00 | 1.1 | 1.16 | 36 | 0.98 | 0.99 | 11.0 | yes |
| [Static ShortConv · MLP output](../reference/sconv_out.md) | others | 11 | 1.00 | 276 | 1.00 | 1.2 | 1.55 | 46 | 0.76 | 0.75 | 9.5 | yes |
| [Inkling REL](../reference/inkling_rel.md) | others | 22 | 0.99 | 264 | 0.96 | 1.3 | 1.12 | 35 | 1.01 | – | – | yes |
| [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | others | 34 | 1.01 | 32 | 0.12 | 1.4 | 1.40 | 36 | 0.98 | 0.99 | 9.5 | yes |
| [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | others | 19 | 1.01 | 276 | 1.00 | 2.1 | 2.39 | 52 | 0.67 | 0.65 | 10.7 | yes |
| [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | others | 4 | 1.00 | 276 | 1.00 | 3.7 | 3.97 | 75 | 0.46 | 0.47 | 27.1 | yes |
| [Hydra](../reference/hydra.md) | others | 1 | 1.02 | 324 | 1.17 | 4.9 | 4.97 | 85 | 0.41 | 0.43 | 30.5 | yes |

## How to read it

- **Decode FLOPs per token** is the exact marginal arithmetic an incremental decoder spends on position 2,048 (`F(2048) - F(2047)` for non-chunked methods, and chunk-aligned without the `-31.5` key lag for `fla_chunk64` methods).
- **Cache read per token** is the architecture-derived bytes of cached keys, values, and sparse index summaries actually read per decoded token at 2,048 tokens of context (`276 MiB` for Dense; `26–32.5 MiB` for MLA latent KV caches; selected top-k KV plus index summaries for sparse methods; `0 MiB` for pure linear recurrences whose fixed `[H, d_k, d_v]` state does not grow with context).
- **Growth with context** is how fast the per-token KV/index cache read grows per token of context between 1,024 and 2,048 tokens, against the Dense Baseline (`141.3 KiB/token`): `0.00` for fixed-size recurrent states or `SWA-512` capped at 512 tokens, `0.09–0.12` for MLA, `0.26` for 3:1 hybrids, and `1.00` for full 23-layer MHA.
- **One-token operator calls** counts every dispatched operator of a single-token forward (including `smear` and zero-FLOP indexing ops). It is an **eager `B=1` op-launch proxy** (excluding KV-cache bandwidth and `torch.compile`/CUDA-graph fusion).
- **Decode latency** is the measured eager `B=1` single-token forward time on one GPU against the Dense Baseline (using one step of `recurrent_attention` with fused depthwise conv and gated RMSNorm preserved when the admitted training backend is `fla_chunk64`).
- **Prefill** is one forward pass without gradient over rows of 2,048 tokens, with the logits of the last position only, as a prompt needs. † marks a method whose readout could not be reduced; it is measured, and compared with the Dense Baseline, with the logits of every position.
- **Causal** is a check, not a cost: the tokens from position 611 of a 1,024-token row are replaced, and the logits before it must not move.

## What the columns say

- Decode arithmetic does not separate the methods. It lies between 0.88 and 1.22 of the Dense Baseline's; 41 of 44 methods are within 0.90 to 1.03.
- Operator calls do: from 0.9 to 6.7 times the Dense Baseline's. Decode time of one row follows this column; see [measured decode cost](decode.md).
- Growth with context sorts the methods into three groups: a fixed-size state, full attention in every layer, and the sparse and hybrid methods in between. It decides the cost of many rows at long context.
- The protocol trains and evaluates at 2,048 tokens. Cost beyond that length can be measured, quality cannot, so the growth column describes a class and is not a result.
- Prefill of the five best-ranked methods runs at 0.41 to 0.54 of the Dense Baseline's throughput at one row, close to their [training throughput](measured.md): what makes them slow to train makes them slow to read a prompt.
- MSAR and Inkling REL could not be run at 64 rows of 2,048 tokens: the process died with a CUDA illegal memory access. Both use their own Triton kernels. In Inkling REL the relative-bias tensor has 3.2 billion elements at that size, more than a 32-bit offset can address; the cause in MSAR was not isolated. Training never reaches that size, since a micro-batch has 16 rows.
- Gated Linear Attention · GLA and DeltaNet run their recurrence one token at a time on the `reference` backend, so their prefill describes that implementation and not the method.

## How it was measured

- Static columns: the repository's cost ledger on a FakeTensor forward in evaluation mode, at one row of 448 to 2,048 tokens and at one token.
- Measured columns: one NVIDIA H20, bfloat16, PyTorch 2.9.1 with CUDA 12.8, the environment of the formal runs, attention through PyTorch's scaled dot-product attention, eager execution. Weights are random, with every parameter that starts at a constant drawn at random so that no path is switched off; speed does not depend on the values. Each number is the median of up to eight forwards after one warm-up.
- Sparse methods have two execution paths that compute the same function; the faster one is reported.
- 44 of 44 traced methods have a measured prefill.
