# Anchors

The reference to compare against in each family. Cite these values by this path.

| Family | Best run | Final BPB | CORE | BPB at 2,000 | BPB at 16,000 | Control |
|---|---|---:|---:|---:|---:|---|
| baseline | [Dense Baseline](../reference/dense_full.md) | 0.6645 | 33.10 | 0.8125 | 0.7697 | Dense Baseline (0.6645) |
| residual | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 0.6552 | 35.51 | 0.8011 | 0.7553 | Standard Residual (0.6712) |
| hybrid | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 0.6620 | 33.37 | 0.8102 | 0.7608 | Dense Baseline (0.6645) |
| linear | [Kimi Delta Attention · KDA](../reference/kda.md) | 0.6644 | 31.06 | 0.8214 | 0.7639 | Dense Baseline (0.6645) |
| sparse | [Native Sparse Attention · NSA](../reference/nsa.md) | 0.6651 | 33.78 | 0.8117 | 0.7700 | Dense Baseline (0.6645) |
| looped | [Fixed Recursive](../reference/fixed_recursive.md) | 0.6757 | 32.45 | 0.8173 | 0.7765 | Dense Baseline (0.6645) |
| others | [Hydra](../reference/hydra.md) | 0.6550 | 37.04 | 0.8046 | 0.7564 | Dense Baseline (0.6645) |

Research reads the dev split, so these validation numbers are not comparable with a session's own readings. Use them to choose a parent and a control, then train the control in the session.
