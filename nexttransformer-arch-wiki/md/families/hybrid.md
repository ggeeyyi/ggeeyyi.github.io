# Family: hybrid

7 methods, 7 with an audited final result. Best: [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) at 0.6620 BPB (rank 10) and CORE 33.37.

- **Start:** on average 3.9 ranks better at the end than at update 2,000.
- **Decay gain:** 0.0972 to 0.1068 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 0.6620 | −0.0025 | 33.37 | +0.28 | 0.8102 | 9 → 10 | 1.40 B |
| [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 0.6629 | −0.0016 | 33.66 | +0.57 | 0.8107 | 12 → 12 | 1.33 B |
| [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 0.6638 | −0.0007 | 33.00 | −0.09 | 0.8218 | 27 → 13 | 1.41 B |
| [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 0.6638 | −0.0007 | 33.09 | −0.01 | 0.8148 | 21 → 14 | 1.40 B |
| [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 0.6676 | +0.0032 | 32.74 | −0.35 | 0.8179 | 23 → 27 | 1.45 B |
| [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 0.6703 | +0.0059 | 29.90 | −3.19 | 0.8302 | 36 → 29 | 1.40 B |
| [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 0.6712 | +0.0067 | 31.54 | −1.55 | 0.8257 | 34 → 30 | 0.79 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Design patterns that draw on this family

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
