# Attention output gates

Status: **explored, no BPB gain**

> Use when: CORE is the target and BPB is not. Do not expect a BPB gain.

## What it is
A sigmoid gate computed from the block input scales the attention output, per channel or per head.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Gated Attention · elementwise](../reference/gated_attention.md) | 0.6667 | +0.0023 | 33.58 | +0.49 | 0.8123 | 16 → 25 | 1.31 B |
| [Gated Attention · headwise](../reference/gated_attention_headwise.md) | 0.6647 | +0.0002 | 34.27 | +1.18 | 0.8113 | 13 → 18 | 1.36 B |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | −0.0067 | 35.99 | +2.90 | 0.8069 | 4 → 3 | 1.36 B |
| [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 0.6580 | −0.0065 | 35.92 | +2.82 | 0.8068 | 3 → 4 | 1.36 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- Three formal runs, no BPB gain: 0.0023 and 0.0002 behind Dense, 0.0002 behind AttnRes-Canon.
- On the Dense Baseline the gates raise CORE (by 0.49 elementwise, 1.18 headwise). On AttnRes-Canon CORE is unchanged
  (0.07 lower).
- The headwise gate on AttnRes-Canon led its control by 0.028 dev BPB at 128 updates. That lead was gone in the
  formal run. It is the clearest false positive from a very short screen.

## Related

- [A small gap at 2,000 updates is close to a coin flip](../pitfalls/small-early-gaps.md)
- [Validation BPB and CORE can disagree](../pitfalls/bpb-core-divergence.md)
