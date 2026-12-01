# Hyper-Connections · HC

> Four residual streams; every sublayer reads from and writes back to them through learned connections.

`hc` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.558% from the anchor

## Mechanism

- Four residual streams; sublayer k reads stream k mod 4 at initialization (static B=1, identity residual map)
- Dynamic read, write and mixing weights with zero-initialized projections and gate scales of 0.01; parameter-free RMSNorm
- 23 full-attention layers, FFN 6144, value embeddings; native residual scalars and backout frozen and unused

Dynamic Hyper-Connections with expansion rate 4 on the full-attention shell: the embedding is replicated into four streams, each attention and FFN sublayer reads a learned mixture of the streams and writes its output back with learned weights, and the streams are summed before the final norm. Branches stay 1536 wide. At initialization the model reproduces Standard Residual, so the comparison isolates the learned connections.

## Limits of this implementation

Single seed 42. Uses the native parameter-free RMSNorm for the dynamic mappings instead of LayerNorm, and the shared auxiliary AdamW group without weight decay on the dynamic projections. Read results as paired differences from Standard Residual. Gradient norms stayed finite but were larger and spikier than Standard Residual's. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6617 | 9 of 45 |
| CORE at update 46,875 | 35.09 | 8 of 45 |
| BPB against Dense Baseline | −0.0028 | |
| BPB against Standard Residual | −0.0095 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9075 | 0.8470 | 0.8126 | 0.7907 | 0.7762 | 0.7625 | 0.6617 |
| Gap to Dense | +0.0066 | +0.0021 | +0.0001 | −0.0042 | −0.0063 | −0.0073 | −0.0028 |

Rank 18 at update 2,000, rank 9 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1008 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 11,273 | 4,157 | 2.7× |
| of which in the forward pass | 1,859 | 1,239 | 1.5× |
| Distinct operators | 31 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: residual_gate_init, residual_streams |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/hc.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)

## Sources

- Paper: [Hyper-Connections](https://arxiv.org/abs/2409.19606)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/residual.py
- Records: `results/methods/hc.json`, `results/runs/hc.json`
