# Linear state mixers

Status: **explored on the standard trunk only**

> Use when: inference state must stay fixed in size, or as the non-attention part of a hybrid.

## What it is
The mixer keeps a fixed-size matrix memory updated by a recurrence (decay, gated, delta rule) instead of attending
over all earlier tokens.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Kimi Delta Attention · KDA](../reference/kda.md) | 0.6644 | −0.0001 | 31.06 | −2.03 | 0.8214 | 26 → 16 | 1.41 B |
| [Gated Linear Attention · GLA](../reference/gla.md) | 0.6663 | +0.0019 | 31.11 | −1.99 | 0.8225 | 30 → 24 | 1.41 B |
| [Gated DeltaNet · GDN](../reference/gdn.md) | 0.6673 | +0.0028 | 30.55 | −2.55 | 0.8224 | 29 → 26 | 1.41 B |
| [DeltaNet](../reference/deltanet.md) | 0.6760 | +0.0115 | 28.34 | −4.76 | 0.8390 | 39 → 37 | 1.46 B |
| [RetNet · Retention](../reference/retnet.md) | 0.6797 | +0.0152 | 29.36 | −3.73 | 0.8381 | 38 → 38 | 1.41 B |
| [Gated Slot Attention · GSA + QK-norm](../reference/gsa_qknorm.md) | 0.6826 | +0.0182 | 28.17 | −4.92 | 0.8445 | 40 → 39 | 1.41 B |
| [ELU-Norm](../reference/elu_qknorm.md) | 0.6970 | +0.0326 | 23.04 | −10.05 | 0.8696 | 42 → 42 | 1.46 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- The best one (KDA) matches the Dense Baseline on final BPB. Every one is below Dense on CORE, by about 2 points or more.
  Tasks that read an answer back from the context are where a fixed state loses.
- They start slowly: at 2,000 updates KDA is 0.0089 behind Dense and ends level. A 2,000-update screen against an
  attention control underrates this family.

## In the literature
- No paper found claims to close the recall gap to softmax attention without adding attention layers, which matches
  the CORE loss above.
- Three edits to the delta-rule update report gains over KDA or GDN at pre-training scale: separate erase and write
  gates, a separate erase address, and a preconditioned write key.

## Not yet tried
- Any linear mixer on the depth-attention trunk or with a hashed memory.
- Any of the published edits to the update rule, alone or inside a hybrid.

## Related

- [Hybrid stacks (linear blocks plus attention blocks)](hybrid-stacks.md)
- [The learning-rate decay reorders close candidates](../pitfalls/anneal-reorders.md)
- [Validation BPB and CORE can disagree](../pitfalls/bpb-core-divergence.md)
- [Literature: linear state mixers after Gated DeltaNet and KDA](../literature/linear-state-mixers.md)
