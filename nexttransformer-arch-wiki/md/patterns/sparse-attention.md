# Sparse attention

Status: **explored on the standard trunk only**

> Use when: attention cost at long context is the concern. No BPB gain at 2,048 tokens so far.

## What it is
Attend to a selected subset of earlier tokens or blocks, chosen by scoring, compression or routing.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Native Sparse Attention · NSA](../reference/nsa.md) | 0.6651 | +0.0006 | 33.78 | +0.69 | 0.8117 | 15 → 20 | 1.38 B |
| [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 0.6652 | +0.0007 | 31.77 | −1.33 | 0.8130 | 19 → 21 | 1.32 B |
| [SeerAttention-style](../reference/seer.md) | 0.6659 | +0.0015 | 30.81 | −2.28 | 0.8220 | 28 → 23 | 1.38 B |
| [Qwen Sparse Attention · QSA](../reference/qsa.md) | 0.6681 | +0.0036 | 29.82 | −3.27 | 0.9393 | 45 → 28 | 1.38 B |
| [Mixture of Block Attention · MoBA](../reference/moba.md) | 0.6714 | +0.0069 | 31.04 | −2.05 | 0.8257 | 32 → 32 | 1.46 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- None beats the Dense Baseline on BPB. NSA is the only one with a higher CORE (by 0.69).
- QSA is last of all runs at 2,000 updates (0.9393) and ends at 0.6681, mid-table. Selection that has to be learned
  can make a method look broken in a short run.

## In the literature
- The published from-scratch results are at 8K tokens or more, and the claimed benefit is cost and quality at long
  context. No paper found reports a loss gain over dense attention at 4K tokens or less.
- Most methods train with help from dense attention: a dense phase first, switching, or a teacher.

## Not yet tried
- A dense phase before the sparse one, and re-indexed positions for the selected keys.

## Related

- [Hybrid stacks (linear blocks plus attention blocks)](hybrid-stacks.md)
- [The learning-rate decay reorders close candidates](../pitfalls/anneal-reorders.md)
- [Literature: trainable sparse attention](../literature/sparse-attention.md)
