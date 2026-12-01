# Family: linear

7 methods, 7 with an audited final result. Best: [Kimi Delta Attention · KDA](../reference/kda.md) at 0.6644 BPB (rank 16) and CORE 31.06.

- **Start:** on average 3.1 ranks better at the end than at update 2,000.
- **Decay gain:** 0.0995 to 0.1168 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Kimi Delta Attention · KDA](../reference/kda.md) | 0.6644 | −0.0001 | 31.06 | −2.03 | 0.8214 | 26 → 16 | 1.41 B |
| [Gated Linear Attention · GLA](../reference/gla.md) | 0.6663 | +0.0019 | 31.11 | −1.99 | 0.8225 | 30 → 24 | 1.41 B |
| [Gated DeltaNet · GDN](../reference/gdn.md) | 0.6673 | +0.0028 | 30.55 | −2.55 | 0.8224 | 29 → 26 | 1.41 B |
| [DeltaNet](../reference/deltanet.md) | 0.6760 | +0.0115 | 28.34 | −4.76 | 0.8390 | 39 → 37 | 1.46 B |
| [RetNet · Retention](../reference/retnet.md) | 0.6797 | +0.0152 | 29.36 | −3.73 | 0.8381 | 38 → 38 | 1.41 B |
| [Gated Slot Attention · GSA + QK-norm](../reference/gsa_qknorm.md) | 0.6826 | +0.0182 | 28.17 | −4.92 | 0.8445 | 40 → 39 | 1.41 B |
| [ELU-Norm](../reference/elu_qknorm.md) | 0.6970 | +0.0326 | 23.04 | −10.05 | 0.8696 | 42 → 42 | 1.46 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Design patterns that draw on this family

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
