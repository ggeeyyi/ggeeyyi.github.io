# Inkling REL

> Full-context, content-dependent relative position bias in the shared Dense shell.

`inkling_rel` · family **others** · 22 layers, FFN 6272 · 1.29 B parameters · training cost -0.916% from the anchor

## Mechanism

- Query/head-specific relative vector, d_rel = 16; a trainable distance table is shared across heads within each layer
- Covers all backward distances 0–2047, including self; no RoPE or clipped distance region
- Original Triton forward/backward, FP32 softmax accumulators, full-sequence MHA

An independent adaptation of Inkling relative logits: a per-query 16-dimensional projection and a layer-local distance table shared across heads produce a content-dependent bias for every causal distance 0 through 2047. Replaces RoPE while retaining shared parameter-free QK normalization, gain, attention scaling, value embeddings and optimizer. A differentiable CPU reference and original Triton forward/backward implement the same function.

## Limits of this implementation

Single seed 42; fixed-compute mechanism adaptation, not the source model's complete training recipe. CORE left truncation removes BOS and affects SQuAD interpretation; only original protocol scores are published. The 64-rank execution layout is registered in the run audit. REL supports full-sequence training/evaluation, not incremental KV-cache decoding.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6657 | 22 of 45 |
| CORE at update 46,875 | 33.17 | 17 of 45 |
| BPB against Dense Baseline | +0.0012 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9051 | 0.8475 | 0.8145 | 0.7975 | 0.7859 | 0.7721 | 0.6657 |
| Gap to Dense | +0.0042 | +0.0026 | +0.0020 | +0.0026 | +0.0034 | +0.0024 | +0.0012 |

Rank 20 at update 2,000, rank 22 at the end: **steady**. The learning-rate decay lowered BPB by 0.1065 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,040 | 4,157 | 1.0× |
| of which in the forward pass | 1,052 | 1,239 | 0.8× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | 264 | built in |  |
| Settings changed from Dense Baseline | 2: layers, mlp_width |  |  |
| Declared plugin options | 3 |  |  |
| Parameters | 1.29 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.60 B, 46.7% | 0.65 B, 48.3% | −50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/inkling-rel-20261114/inkling_rel.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

## Sources

- Paper: [Inkling: content-dependent relative position logits](https://huggingface.co/thinkingmachines/Inkling)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/inkling_rel/__init__.py
- Records: `results/methods/inkling_rel.json`, `results/runs/inkling_rel.json`
