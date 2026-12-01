# Standard Residual

> Every sublayer adds its output to one unscaled stream. The control for HC, mHC and Block AttnRes.

`residual_standard` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.041% from the anchor

## Mechanism

- h ← h + F(RMSNorm(h)) around each of the 46 attention and FFN sublayers
- No learned residual or x0 coefficients and no backout; those 47 scalars stay frozen and unused
- Dense's shell otherwise: 23 full-attention layers, 12 heads of 128, FFN 6144, value embeddings

The Dense Baseline's 23 full-attention layers at FFN 6144, with nanochat's learned residual and x0 coefficients and backout replaced by the plain Pre-Norm update h + F(RMSNorm(h)) around every attention and FFN sublayer. Value embeddings, smear, embeddings and the ReLU² FFN are unchanged. The 47 native residual scalars stay registered, frozen and unused, so its parameter count equals Dense. Calibrated independently to +0.041% of the shared budget; HC, mHC and Block AttnRes are reported as paired differences from this run.

## Limits of this implementation

Single seed 42. The preregistered pilot was skipped by the maintainers' decision; the formal run started from random initialization. It differs from the Dense Baseline only in the residual path, so the pair separates nanochat's learned residual scalars from plain Pre-Norm addition. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6712 | 31 of 45 |
| CORE at update 46,875 | 31.95 | 26 of 45 |
| BPB against Dense Baseline | +0.0068 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9166 | 0.8631 | 0.8234 | 0.8047 | 0.7911 | 0.7763 | 0.6712 |
| Gap to Dense | +0.0157 | +0.0182 | +0.0109 | +0.0099 | +0.0086 | +0.0065 | +0.0068 |

Rank 31 at update 2,000, rank 31 at the end: **steady**. The learning-rate decay lowered BPB by 0.1051 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 3,819 | 4,157 | 0.9× |
| of which in the forward pass | 1,168 | 1,239 | 0.9× |
| Distinct operators | 31 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/residual_standard.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Depth attention residual](../patterns/depth-attention-residual.md)
- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)

## Sources

- Paper: [Identity Mappings in Deep Residual Networks](https://arxiv.org/abs/1603.05027)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/residual.py
- Records: `results/methods/residual_standard.json`, `results/runs/residual_standard.json`
