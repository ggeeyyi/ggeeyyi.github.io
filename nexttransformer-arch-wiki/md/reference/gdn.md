# Gated DeltaNet · GDN

> Shrink the memory with one gate per head, then correct it.

`gdn` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost +0.317% from the anchor

## Mechanism

- S ← α(I − βkkᵀ)S + βkvᵀ with one α per head and token
- log α = −exp(A_log)·softplus(W_a x + dt_bias); conv + SiLU, L2 q/k, sigmoid β
- Output RMSNorm × gain × SiLU gate; FLA chunk kernels

A scalar, input-dependent forget gate per head (the Mamba2 form) decays the state before a delta-rule correction. Gate parameters follow the FLA layer's initialization. The training kernel broadcasts the head gate through FLA's chunked KDA kernel, which is mathematically identical.

## Limits of this implementation

Pure GDN, without the hybrid attention layers of the GDN-H1/H2 or Qwen3-Next models. On Hopper with Triton 3.5 the dedicated GDN kernel is guarded off (FLA #640), so the equivalent KDA kernel with a broadcast gate is used.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6673 | 26 of 45 |
| CORE at update 46,875 | 30.55 | 34 of 45 |
| BPB against Dense Baseline | +0.0028 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9193 | 0.8605 | 0.8224 | 0.7987 | 0.7826 | 0.7670 | 0.6673 |
| Gap to Dense | +0.0184 | +0.0156 | +0.0099 | +0.0039 | +0.0001 | −0.0027 | +0.0028 |

Rank 29 at update 2,000, rank 26 at the end: **steady**. The learning-rate decay lowered BPB by 0.0997 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 26,605 | 4,157 | 6.4× |
| of which in the forward pass | 7,426 | 1,239 | 6.0× |
| Distinct operators | 40 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: backend, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.4% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/gdn.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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
- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/gdn.json`, `results/runs/gdn.json`
