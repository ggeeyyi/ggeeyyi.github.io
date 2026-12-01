# Hybrid GDN + SWA

> Alternating gated delta blocks and 512-key sliding-window attention at 2K context.

`gdn_hybrid_swa512` · family **hybrid** · 24 layers, FFN 6016 · 1.40 B parameters · training cost +0.290% from the anchor

## Mechanism

- GDN at one-based odd layers and SWA at even layers, repeated twelve times. SWA uses a left window of 511 plus the current token.
- GDN uses input-dependent scalar decay per head, delta-rule correction, length-4 causal convolutions, L2-normalized q/k, sigmoid beta and gated normalized output. The fla_chunk64 backend uses the chunked KDA kernel with a broadcast per-head gate.
- The native shell retains untied embeddings, ReLU-squared FFNs, RMSNorm, smear, backout and learned residual/x0 coefficients. SWA retains QK normalization, RoPE and the native value-embedding placement.
- Formal training from random initialization used seed 42, 49.152B input tokens, 46,875 updates and the common Muon+AdamW recipe. All 189 validation events and six complete CORE-22 evaluations are included.

H03-SWA512 uses 24 independent layers alternating 12 GDN and 12 sliding-window attention blocks. Each attention query sees up to 512 keys, including itself. Width is 1536, with 12 heads of dimension 128, FFN width 6016, a 32768-token vocabulary, and a 2048-token training context. This is a completed configuration of the frozen gdn_hybrid_swa implementation.

## Limits of this implementation

Single-seed, 2K-context result from frozen source revision 4926c5de832968957cd84411b1fa24ca0ada81c4. The 2048-window result uses 22 layers and FFN width 6528, while this 512-window result uses 24 layers and FFN width 6016, so their difference also includes depth and FFN changes. Training used FLA for GDN and deterministic SDPA with FlashAttention disabled for SWA. CORE used a site CUDA-graph evaluation wrapper with original-shape forward checks; its source and validation evidence are archived with the run. Timing includes site pacing. The results cover the fixed 2K protocol; long-context quality and deployment speed require separate measurements.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6638 | 14 of 45 |
| CORE at update 46,875 | 33.09 | 19 of 45 |
| BPB against Dense Baseline | −0.0007 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9048 | 0.8489 | 0.8148 | 0.7922 | 0.7787 | 0.7655 | 0.6638 |
| Gap to Dense | +0.0039 | +0.0040 | +0.0023 | −0.0026 | −0.0038 | −0.0042 | −0.0007 |

Rank 21 at update 2,000, rank 14 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1017 (mean of all runs 0.1055).

## Complexity and static cost

No per-operator cost record or admitted configuration for this method in the repository.

## Measured on the reference hardware

Reference hardware: **NVIDIA H200**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Value |
|---|---:|
| Training throughput, tokens per second per GPU | not measured |
| Training throughput relative to Dense Baseline, same machine | not measured |
| Median step time at the formal batch, seconds | not measured |
| Peak memory per GPU, GiB | not measured |
| Model FLOPs utilisation | not measured |
| Decode throughput, tokens per second (batch 1 and 64) | not measured |
| Prefill latency at 2,048 tokens, seconds | not measured |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/4926c5de832968957cd84411b1fa24ca0ada81c4/nexttransformer/models/lm.py
- Records: `results/methods/gdn_hybrid_swa512.json`, `results/runs/gdn_hybrid_swa512.json`
