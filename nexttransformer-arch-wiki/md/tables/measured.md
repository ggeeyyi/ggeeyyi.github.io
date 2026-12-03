# Measured training cost

Training speed and memory on the reference hardware, **NVIDIA H20**, for every leaderboard method the repository can build. All of them are within 1% of the same audited training FLOPs.

| Method | Final BPB rank | Tokens per second per GPU | Against Dense | Seconds per update | Peak memory, GiB | Utilisation of FLOPs | With exact speedups, against Dense | Peak memory with exact speedups, GiB | Operator calls against Dense |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [RetNet · Retention](../reference/retnet.md) | 38 | 23,015 | 1.06 | 5.70 | 82.2 | 72.0% | 0.98 | 70.3 | 3.1× |
| [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 40 | 22,448 | 1.03 | 5.84 | 79.3 | 71.1% | 0.96 | 67.4 | 1.1× |
| [Standard Residual](../reference/residual_standard.md) | 31 | 22,356 | 1.03 | 5.86 | 72.9 | 70.6% | 1.00 | 60.9 | 0.9× |
| [Gated Attention · elementwise](../reference/gated_attention.md) | 25 | 22,120 | 1.01 | 5.93 | 75.4 | 69.4% | 0.94 | 63.5 | 1.1× |
| [Dense Baseline](../reference/dense_full.md) | 17 | 21,822 | 1.00 | 6.01 | 75.0 | 68.9% | 1.00 | 63.1 | 1.0× |
| [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 34 | 21,777 | 1.00 | 6.02 | 80.6 | 68.7% | 0.94 | 68.7 | 1.3× |
| [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 12 | 21,617 | 0.99 | 6.06 | 89.8 | 67.9% | 0.94 | 77.9 | 3.5× |
| [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 18 | 21,538 | 0.98 | 6.09 | 77.2 | 68.1% | 0.92 | 65.3 | 1.2× |
| [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 29 | 21,327 | 0.97 | 6.15 | 89.6 | 67.4% | 0.91 | 77.7 | 4.8× |
| [Gated DeltaNet · GDN](../reference/gdn.md) | 26 | 20,629 | 0.94 | 6.35 | 108.2 | 65.3% | 0.86 | 96.3 | 6.4× |
| [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 10 | 20,546 | 0.94 | 6.38 | 101.6 | 65.3% | 0.88 | 89.7 | 5.3× |
| [XSA · Exclusive Self Attention](../reference/xsa.md) | 15 | 20,187 | 0.93 | 6.49 | 90.2 | 63.8% | 0.86 | 78.3 | 1.1× |
| [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 30 | 19,927 | 0.91 | 6.58 | 109.0 | 63.2% | 0.84 | 97.0 | 5.2× |
| [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 27 | 19,398 | 0.89 | 6.76 | 82.2 | 61.1% | 0.89 | 70.3 | 3.1× |
| [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 13 | 19,372 | 0.89 | 6.77 | 105.4 | 62.5% | 0.82 | 94.5 | 9.3× |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | 8 | 19,408 | 0.89 | 6.75 | 81.7 | 61.4% | 0.85 | 69.7 | 1.8× |
| [Mixture of Block Attention · MoBA](../reference/moba.md) | 32 | 19,232 | 0.88 | 6.82 | 83.0 | 60.7% | 0.88 | 71.1 | 3.4× |
| [Kimi Delta Attention · KDA](../reference/kda.md) | 16 | 18,968 | 0.87 | 6.91 | 123.3 | 60.1% | 0.80 | 111.4 | 6.5× |
| [Inkling REL](../reference/inkling_rel.md) | 22 | 18,694 | 0.85 | 7.01 | 73.3 | 58.5% | 0.79 | 61.4 | 1.0× |
| [SimpleHC](../reference/simplehc.md) | 7 | 18,236 | 0.84 | 7.19 | 92.8 | 57.8% | 0.79 | 80.8 | 1.3× |
| [SeerAttention-style](../reference/seer.md) | 23 | 18,183 | 0.83 | 7.21 | 80.2 | 61.2% | 0.81 | 69.3 | 17.2× |
| [ELU-Norm](../reference/elu_qknorm.md) | 42 | 17,817 ‡ | 0.81 | 7.36 | 90.0 | 56.0% | 0.74 | 84.1 | 1.3× |
| [Qwen Sparse Attention · QSA](../reference/qsa.md) | 28 | 17,712 | 0.81 | 7.40 | 89.6 | 59.3% | 0.79 | 78.8 | 16.5× |
| [Static ShortConv · MLP output](../reference/sconv_out.md) | 11 | 17,654 | 0.81 | 7.42 | 83.7 | 55.8% | 0.75 | 71.8 | 1.5× |
| [Huginn · Recurrent-depth](../reference/huginn.md) | 43 | 17,708 | 0.81 | 7.40 | 74.1 | 54.3% | 0.78 | 61.6 | 1.4× |
| [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 14 | 17,623 | 0.81 | 7.44 | 94.1 | 55.8% | 0.76 | 82.2 | 3.9× |
| [Ouro · LoopLM](../reference/ouro.md) | 44 | 17,084 | 0.78 | 7.67 | 88.8 | 54.6% | 0.78 | 58.1 | 1.0× |
| [DeepLoop](../reference/deeploop.md) | 45 | 17,014 | 0.78 | 7.70 | 72.7 | 53.6% | 0.74 | 60.1 | 1.2× |
| [Fixed Recursive](../reference/fixed_recursive.md) | 36 | 16,808 | 0.77 | 7.80 | 72.2 | 53.0% | 0.75 | 59.8 | 1.0× |
| [Universal Transformer · ACT](../reference/ut_act.md) | 41 | 16,501 | 0.76 | 7.94 | 72.0 | 52.0% | 0.73 | 59.4 | 1.1× |
| [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 21 | 15,901 | 0.73 | 8.24 | 117.4 | 53.4% | 0.69 | 106.6 | 18.6× |
| [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 19 | 15,078 | 0.69 | 8.69 | 92.6 | 47.9% | 0.63 | 80.7 | 1.9× |
| [Native Sparse Attention · NSA](../reference/nsa.md) | 20 | 14,472 | 0.66 | 9.06 | 97.3 | 45.4% | 0.63 | 85.4 | 16.2× |
| [Hyper-Connections · HC](../reference/hc.md) | 9 | 13,638 | 0.62 | 9.61 | 128.9 | 43.3% | 0.58 | 116.9 | 2.7× |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 6 | 13,413 | 0.61 | 9.77 | 116.3 | 42.4% | 0.57 | 104.3 | 7.1× |
| [Block AttnRes with Canon layers A–D](../reference/attnres_canon_abcd.md) | – | 13,150 | 0.60 | 9.97 | 101.2 | 41.7% | 0.54 | 89.2 | 2.5× |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 3 | 11,644 | 0.53 | 11.26 | 101.3 | 36.9% | 0.47 | 90.4 | 3.5× |
| [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 4 | 11,543 | 0.53 | 11.36 | 103.4 | 36.6% | 0.47 | 92.6 | 3.6× |
| [MSAR](../reference/msar.md) | 5 | 10,916 ‡ | 0.50 | 12.01 | 116.2 | 34.8% | 0.46 | 111.2 | 3.3× |
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 2 | 10,528 | 0.48 | 12.45 | 106.7 | 33.5% | 0.42 | 106.7 | 3.6× |
| [Hydra](../reference/hydra.md) | 1 | 10,383 | 0.48 | 12.62 | 109.7 | 33.0% | 0.42 | 99.6 | 4.5× |
| [Gated Linear Attention · GLA](../reference/gla.md) | 24 | 454 § | 0.021 | 289 | 96.1 | 1.4% | – | – | 182.6× |
| [DeltaNet](../reference/deltanet.md) | 37 | 267 § | 0.012 | 491 | 104.0 | 0.8% | – | – | 309.5× |

‡ Ran out of memory (> 140 GiB) at the formal 16-row micro-batch (`oom_at_formal_micro_batch = True`) and was measured at 8 rows with 8 accumulation steps: ELU-Norm, MSAR. Reduced-batch peak memory is recorded as measured, while the `formal_micro_batch_memory` budget gate classifies these methods as `heavy` (level D on memory).
§ Ran out of memory at 16 and 8 rows; measured on 1 GPU at `micro_batch = 2` with 8 accumulation steps (16 rows per optimizer step instead of the formal 64-row per-GPU cadence, running the optimizer 4× as often per 64 rows): DeltaNet, Gated Linear Attention · GLA. Fails both the hard throughput gate and the hard `min_micro_batch = 8` memory gate.

One execution path did not complete: DeltaNet (the exact path did not complete at 16 or 8 rows per micro-batch); Gated Linear Attention · GLA (the exact path did not complete at 16 or 8 rows per micro-batch).

## How it was measured

- Eight NVIDIA H20 (the H20-3e variant, 140 GiB), the formal 512-row update as 4 micro-batches of 16 rows per GPU, bfloat16, the formal data stream, the environment of the formal runs, PyTorch 2.9.1 with CUDA 12.8.
- The numbers come from the reference trainer's own per-update events in a bounded run (`--smoke-steps 17`): medians over 12 updates after 5 warm-up updates.
- Relative throughput is against the Dense Baseline measured in the same job on the same node, at the start and at the end of the job. Over 8 runs in different jobs the Dense Baseline varies by 0.6% on the default path.
- The exact speedups (`--speedups exact`) fuse shared components and reproduce the default path bit for bit.
- Sparse attention ran on the kernel backend, as in the formal runs: DeepSeek Sparse Attention · DSA, Mixture of Block Attention · MoBA, Hybrid MoBA + MHA, Native Sparse Attention · NSA, Qwen Sparse Attention · QSA, Hybrid GDN + QSA, SeerAttention-style.
- One GPU and eight GPUs agree: per-GPU throughput of the same method differs by 1% to 2% between the two settings.

## Reading it

- Equal FLOPs are far from equal time. Across 43 methods the training throughput runs from 0.01 to 1.06 of the Dense Baseline's.
- The six best-ranked methods measured train at 0.48 to 0.61 of the Dense Baseline's speed: Hydra 0.48, N-gram AttnRes-Canon 0.48, AttnRes-Canon 0.53, Gated AttnRes-Canon 0.53, MSAR 0.50, Manifold-Constrained Hyper-Connections · mHC 0.61.
- 12 of the other 42 methods are within 10% of the Dense Baseline, and 4 are faster.
- The slowest: DeltaNet 0.01, Gated Linear Attention · GLA 0.02, Hydra 0.48, N-gram AttnRes-Canon 0.48, MSAR 0.50.
- Over all methods quality and speed are only loosely tied: the rank correlation between final BPB and training throughput is +0.30 (positive: better methods train more slowly).
- Peak memory runs from 72 to 129 GiB per GPU; the Dense Baseline needs 75 GiB.
- The exact speedups help the Dense Baseline most, so most other methods fall further behind it on that path.
