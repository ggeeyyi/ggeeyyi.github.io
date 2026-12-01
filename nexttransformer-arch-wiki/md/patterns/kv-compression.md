# Key and value compression (GQA, MQA, MLA)

Status: **explored, behind on BPB**

> Use when: cache size matters. At equal training compute these spend the saving on depth and still trail Dense.

## What it is
Query heads share key and value heads, or keys and values are compressed into a small latent.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Grouped-Query Attention · GQA](../reference/gqa.md) | 0.6714 | +0.0070 | 32.62 | −0.47 | 0.8189 | 24 → 33 | 0.74 B |
| [Multi-Query Attention · MQA](../reference/mqa.md) | 0.6743 | +0.0099 | 31.96 | −1.13 | 0.8212 | 25 → 35 | 0.74 B |
| [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 0.6732 | +0.0088 | 32.53 | −0.56 | 0.8285 | 35 → 34 | 0.74 B |
| [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 0.6830 | +0.0185 | 27.65 | −5.44 | 0.8497 | 41 → 40 | 0.74 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- With 0.74 billion parameters and 26 to 27 layers, the best (GQA) is 0.0070 BPB behind Dense.
- Removing rotary positions from MLA costs 0.0097 BPB and 4.88 CORE.

## Related

- [Calibrate a design to the cost anchor](../recipes/calibrate-to-the-cost-anchor.md)
