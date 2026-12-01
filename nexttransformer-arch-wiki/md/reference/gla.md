# Gated Linear Attention · GLA

> Use input-dependent forgetting to control matrix memory.

`gla` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost -0.650% from the anchor

## Mechanism

- S ← diag(g)S + kvᵀ, followed by a query readout
- A rank-16 gate projection and a SiLU output gate
- FP32 state, without importing softmax attention’s RoPE or Q/K normalization

A feature-wise gate decays the previous state before the current KV update is added. A low-rank gate projection provides input-dependent forgetting, while a SiLU output gate controls the readout.

## Limits of this implementation

The reference is a readable recurrent scan, not the paper’s hardware-efficient chunked kernel. The completed run uses a separately frozen FLA fused-recurrent backend and an operator-level cost ledger with backward replay; see its evidence and source patch. It does not establish a fused backend in the current code.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6663 | 24 of 45 |
| CORE at update 46,875 | 31.11 | 30 of 45 |
| BPB against Dense Baseline | +0.0019 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9252 | 0.8611 | 0.8225 | 0.7998 | 0.7834 | 0.7680 | 0.6663 |
| Gap to Dense | +0.0243 | +0.0162 | +0.0100 | +0.0050 | +0.0009 | −0.0018 | +0.0019 |

Rank 30 at update 2,000, rank 24 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1016 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 759,040 | 4,157 | 182.6× |
| of which in the forward pass | 236,506 | 1,239 | 190.9× |
| Distinct operators | 36 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 1: window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.4% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/gla.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Gated Linear Attention Transformers with Hardware-Efficient Training](https://arxiv.org/abs/2312.06635)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/gla.json`, `results/runs/gla.json`
