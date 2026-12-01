# SeerAttention-style

> Learn which historical blocks deserve attention.

`seer` · family **sparse** · 23 layers, FFN 6144 · 1.38 B parameters · training cost -0.473% from the anchor

## Mechanism

- 64-token historical blocks and a 256-token selection budget
- An internal teacher trains the block gate with a KL objective
- Dense burn-in precedes sparse language modeling; the current tail remains visible

Token queries score pooled keys from 64-token blocks. An internal attention teacher supervises the learned block gate. This is a from-scratch SeerAttention-style adaptation.

## Limits of this implementation

Does not reproduce the original pooled-query AttnGate network or its complete training recipe.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6659 | 23 of 45 |
| CORE at update 46,875 | 30.81 | 33 of 45 |
| BPB against Dense Baseline | +0.0015 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 1.0008 | 0.8560 | 0.8220 | 0.8024 | 0.7882 | 0.7740 | 0.6659 |
| Gap to Dense | +0.0999 | +0.0111 | +0.0095 | +0.0076 | +0.0057 | +0.0043 | +0.0015 |

Rank 28 at update 2,000, rank 23 at the end: **steady**. The learning-rate decay lowered BPB by 0.1081 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 71,547 | 4,157 | 17.2× |
| of which in the forward pass | 41,903 | 1,239 | 33.8× |
| Distinct operators | 37 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: block_size, mlp_width, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.38 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 47.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/seer.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded. The admitted configuration builds 1,387,464,456 parameters; the method card states 1,378,420,488.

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

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [SeerAttention: Learning Intrinsic Sparse Attention in Your LLMs](https://arxiv.org/abs/2410.13276)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/seer.json`, `results/runs/seer.json`
