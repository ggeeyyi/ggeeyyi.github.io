# Family: sparse

5 methods, 5 with an audited final result. Best: [Native Sparse Attention · NSA](../reference/nsa.md) at 0.6651 BPB (rank 20) and CORE 33.78.

- **Start:** on average 3.0 ranks better at the end than at update 2,000.
- **Decay gain:** 0.1049 to 0.1143 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Native Sparse Attention · NSA](../reference/nsa.md) | 0.6651 | +0.0006 | 33.78 | +0.69 | 0.8117 | 15 → 20 | 1.38 B |
| [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | 0.6652 | +0.0007 | 31.77 | −1.33 | 0.8130 | 19 → 21 | 1.32 B |
| [SeerAttention-style](../reference/seer.md) | 0.6659 | +0.0015 | 30.81 | −2.28 | 0.8220 | 28 → 23 | 1.38 B |
| [Qwen Sparse Attention · QSA](../reference/qsa.md) | 0.6681 | +0.0036 | 29.82 | −3.27 | 0.9393 | 45 → 28 | 1.38 B |
| [Mixture of Block Attention · MoBA](../reference/moba.md) | 0.6714 | +0.0069 | 31.04 | −2.05 | 0.8257 | 32 → 32 | 1.46 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Design patterns that draw on this family

- [Sparse attention](../patterns/sparse-attention.md)
