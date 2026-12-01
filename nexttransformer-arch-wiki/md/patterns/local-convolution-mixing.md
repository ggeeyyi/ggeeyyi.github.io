# Local convolution mixing (Canon layers, ShortConv)

Status: **explored**

> Use when: a model lacks cheap access to its immediate neighbours.

## What it is
Short causal convolutions (a few taps) on keys and values and on branch outputs. Canon layers A to D place them at four
sites of a block.

## Cost profile
A few million parameters. Their cost is charged, so a wider kernel or more sites needs recalibration.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Static ShortConv · MLP output](../reference/sconv_out.md) | 0.6623 | −0.0022 | 34.53 | +1.43 | 0.8097 | 7 → 11 | 1.36 B |
| [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | 0.6649 | +0.0004 | 33.39 | +0.29 | 0.8081 | 5 → 19 | 1.36 B |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | 0.6602 | −0.0042 | 34.00 | +0.90 | 0.8107 | 11 → 8 | 1.36 B |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | −0.0067 | 35.99 | +2.90 | 0.8069 | 4 → 3 | 1.36 B |
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 0.6552 | −0.0092 | 35.51 | +2.42 | 0.8011 | 1 → 2 | 1.85 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- Static ShortConv on the Dense Baseline: BPB 0.0022 lower, CORE 1.43 higher.
- Making the taps input-conditioned (Dynamic-KV) loses the BPB gain (0.0004 behind Dense).
- AttnRes-Canon against Block AttnRes: BPB 0.0025 lower, CORE 2.00 higher. This step also moved from Block to Full
  AttnRes, so the two changes are not separated.
- In the Arena v1 research runs (2,000 updates) no single change cleared the winning line. Canon layers together with
  Full AttnRes did, by 0.0038 dev BPB against AttnRes.

## In the literature
- MSAR's own ablation attributes most of its gain over AttnRes to causal convolutions applied to the depth sources
  (the paper's result, on a 10B MoE model).

## Not yet tried
- Canon layers on linear, hybrid or sparse mixers outside what their own designs include (KDA already has a width-4
  causal convolution).

## Related

- [Depth attention residual](depth-attention-residual.md)
- [Hashed n-gram memory](hashed-ngram-memory.md)
- [Literature: attention over depth and dense connections](../literature/depth-attention.md)
