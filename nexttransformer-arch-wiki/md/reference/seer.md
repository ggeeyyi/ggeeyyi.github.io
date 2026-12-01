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

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [SeerAttention: Learning Intrinsic Sparse Attention in Your LLMs](https://arxiv.org/abs/2410.13276)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/seer.json`, `results/runs/seer.json`
