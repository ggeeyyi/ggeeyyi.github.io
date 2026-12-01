# XSA · Exclusive Self Attention

> Project each attention output orthogonal to its current effective value.

`xsa` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.067% from the anchor

## Mechanism

- Causal softmax includes self; per-head z = y - dot(y, normalize(v)) normalize(v)
- Projection uses the effective attention value, with FP32 arithmetic for half-precision inputs
- No added parameters; shared RoPE, QK normalization, value embeddings and optimizer

Exclusive Self Attention (paper Equation 2 and Algorithm 1) after ordinary full causal attention. Each head projects the attention output orthogonal to its own current-token effective value, including gated value embeddings. The self key remains in softmax. Retains RoPE and the shared QK normalization, scaling, residual shell and optimizer. No added parameters or custom kernel.

## Limits of this implementation

Single seed 42; fixed-compute mechanism adaptation, not the source model's complete training recipe. CORE left truncation removes BOS and affects SQuAD interpretation; only original protocol scores are published. The 64-rank execution layout is registered in the run audit.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6641 | 15 of 45 |
| CORE at update 46,875 | 31.73 | 28 of 45 |
| BPB against Dense Baseline | −0.0004 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9018 | 0.8449 | 0.8116 | 0.7932 | 0.7818 | 0.7696 | 0.6641 |
| Gap to Dense | +0.0009 | +0.0000 | −0.0009 | −0.0017 | −0.0007 | −0.0001 | −0.0004 |

Rank 14 at update 2,000, rank 15 at the end: **steady**. The learning-rate decay lowered BPB by 0.1055 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,732 | 4,157 | 1.1× |
| of which in the forward pass | 1,400 | 1,239 | 1.1× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 52 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/xsa-20261114/xsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [Exclusive Self Attention](https://arxiv.org/abs/2603.09078v1)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/xsa/__init__.py
- Records: `results/methods/xsa.json`, `results/runs/xsa.json`
