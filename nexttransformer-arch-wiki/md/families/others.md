# Family: others

13 methods, 12 with an audited final result. Best: [Hydra](../reference/hydra.md) at 0.6550 BPB (rank 1) and CORE 37.04.

- **Start:** on average 4.3 ranks worse at the end than at update 2,000.
- **Decay gain:** 0.1007 to 0.1113 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Hydra](../reference/hydra.md) | 0.6550 | −0.0095 | 37.04 | +3.94 | 0.8046 | 2 → 1 | 1.78 B |
| [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 0.6580 | −0.0065 | 35.92 | +2.82 | 0.8068 | 3 → 4 | 1.36 B |
| [Static ShortConv · MLP output](../reference/sconv_out.md) | 0.6623 | −0.0022 | 34.53 | +1.43 | 0.8097 | 7 → 11 | 1.36 B |
| [XSA · Exclusive Self Attention](../reference/xsa.md) | 0.6641 | −0.0004 | 31.73 | −1.36 | 0.8116 | 14 → 15 | 1.36 B |
| [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 0.6647 | +0.0002 | 34.27 | +1.18 | 0.8113 | 13 → 18 | 1.36 B |
| [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 0.6649 | +0.0004 | 33.39 | +0.29 | 0.8081 | 5 → 19 | 1.36 B |
| [Inkling REL](../reference/inkling_rel.md) | 0.6657 | +0.0012 | 33.17 | +0.08 | 0.8145 | 20 → 22 | 1.29 B |
| [Gated Attention · elementwise](../reference/gated_attention.md) | 0.6667 | +0.0023 | 33.58 | +0.49 | 0.8123 | 16 → 25 | 1.31 B |
| [Grouped-Query Attention · GQA](../reference/gqa.md) | 0.6714 | +0.0070 | 32.62 | −0.47 | 0.8189 | 24 → 33 | 0.74 B |
| [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | 0.6732 | +0.0088 | 32.53 | −0.56 | 0.8285 | 35 → 34 | 0.74 B |
| [Multi-Query Attention · MQA](../reference/mqa.md) | 0.6743 | +0.0099 | 31.96 | −1.13 | 0.8212 | 25 → 35 | 0.74 B |
| [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | 0.6830 | +0.0185 | 27.65 | −5.44 | 0.8497 | 41 → 40 | 0.74 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

Without an audited final: [SSSL](../reference/sssl.md).

## Design patterns that draw on this family

- [Attention output gates](../patterns/attention-output-gates.md)
- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)
