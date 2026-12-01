# Hybrid stacks (linear blocks plus attention blocks)

Status: **explored on the standard trunk only**

> Use when: you want the BPB of a linear mixer without its CORE loss.

## What it is
Linear-state blocks interleaved with attention blocks at a fixed ratio, for example three gated delta blocks and one
full-attention block.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Gated DeltaNet · GDN](../reference/gdn.md) | 0.6673 | +0.0028 | 30.55 | −2.55 | 0.8224 | 29 → 26 | 1.41 B |
| [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | 0.6620 | −0.0025 | 33.37 | +0.28 | 0.8102 | 9 → 10 | 1.40 B |
| [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | 0.6629 | −0.0016 | 33.66 | +0.57 | 0.8107 | 12 → 12 | 1.33 B |
| [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | 0.6638 | −0.0007 | 33.09 | −0.01 | 0.8148 | 21 → 14 | 1.40 B |
| [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | 0.6638 | −0.0007 | 33.00 | −0.09 | 0.8218 | 27 → 13 | 1.41 B |
| [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | 0.6676 | +0.0032 | 32.74 | −0.35 | 0.8179 | 23 → 27 | 1.45 B |
| [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | 0.6703 | +0.0059 | 29.90 | −3.19 | 0.8302 | 36 → 29 | 1.40 B |
| [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | 0.6712 | +0.0067 | 31.54 | −1.55 | 0.8257 | 34 → 30 | 0.79 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- GDN with full attention at 3:1 beats Dense by 0.0025 BPB and keeps its CORE (0.28 higher). Pure GDN is 0.0028
  behind Dense on BPB and 2.55 lower on CORE.
- The ratio matters little between 3:1 and 1:1 (0.0009 BPB apart).
- Replacing full attention with sparse attention at 3:1 costs 0.0018 BPB; with a 512-key window at 1:1 it costs 0.0009.

## In the literature
- Ratio: a published sweep with KDA has 3:1 and 1:1 level, as here; a study with Mamba-2 finds 1:1 best.
- Placement: from-scratch studies agree that attention should not come first; searches over converted models keep
  it in the middle and late layers.
- Two papers combine a hybrid with a residual-wiring change (a four-branch gated residual; Attention Residuals in a
  video model), with small or no reported gain.

## Not yet tried
- A hybrid mixer on the depth-attention trunk with Canon layers. The best hybrid and the best trunk change have never
  been combined in this repository. This is the largest empty cell in the archive.
- Attention layers placed in the middle and late thirds at the same 3:1 share.

## Related

- [Linear state mixers](linear-state-mixers.md)
- [Sparse attention](sparse-attention.md)
- [Depth attention residual](depth-attention-residual.md)
- [Literature: hybrid stacks, ratio and placement](../literature/hybrid-stacks.md)
