# Native Sparse Attention · NSA

> Combine compressed, selected and local attention.

`nsa` · family **sparse** · 23 layers, FFN 6144 · 1.38 B parameters · training cost -0.872% from the anchor

## Mechanism

- Three attention branches: compression, selection and local context, each with a sigmoid gate
- Non-overlapping compression and selection blocks of 32 tokens
- A 256-token historical selection budget, plus the current tail and a local window of 512

Learned compression, selected attention and sliding-window attention run in parallel and merge through gates. Compression and selection both use 32-token blocks in this explicitly defined native adaptation.

## Limits of this implementation

This configuration does not cover arbitrary overlapping compression or unequal block sizes. All three branches must be included in the compute ledger.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6651 | 20 of 45 |
| CORE at update 46,875 | 33.78 | 12 of 45 |
| BPB against Dense Baseline | +0.0006 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8994 | 0.8438 | 0.8117 | 0.7952 | 0.7825 | 0.7700 | 0.6651 |
| Gap to Dense | −0.0016 | −0.0011 | −0.0008 | +0.0003 | +0.0000 | +0.0003 | +0.0006 |

Rank 15 at update 2,000, rank 20 at the end: **steady**. The learning-rate decay lowered BPB by 0.1049 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention](https://arxiv.org/abs/2502.11089)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/nsa.json`, `results/runs/nsa.json`
