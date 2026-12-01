# Multi-stream residual (hyper-connections)

Status: **explored**

> Use when: you want a residual-wiring change that is not depth attention.

## What it is
Several residual streams; each sublayer reads from and writes to them through learned mixing. SimpleHC keeps identity
transitions; mHC constrains the mixing to stay near doubly stochastic.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Standard Residual](../reference/residual_standard.md) | 0.6712 | +0.0068 | 31.95 | −1.14 | 0.8234 | 31 → 31 | 1.36 B |
| [Hyper-Connections · HC](../reference/hc.md) | 0.6617 | −0.0028 | 35.09 | +2.00 | 0.8126 | 18 → 9 | 1.36 B |
| [SimpleHC](../reference/simplehc.md) | 0.6601 | −0.0044 | 35.11 | +2.02 | 0.8086 | 6 → 7 | 1.36 B |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 0.6589 | −0.0056 | 35.33 | +2.23 | 0.8103 | 10 → 6 | 1.35 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Evidence in the MoE track
| Method | Validation BPB (macro) | vs baseline | MoE-CORE | vs baseline | Training cost vs baseline |
|---|---:|---:|---:|---:|---:|
| iHC | 0.7620 | −0.0088 | 38.34 | +1.52 | +0.29% |
| mHC | 0.7629 | −0.0080 | 37.92 | +1.10 | +0.91% |
| SimpleHC | 0.7646 | −0.0063 | 38.21 | +1.39 | +0.31% |
| HC | 0.7659 | −0.0049 | 38.11 | +1.29 | +0.35% |
| MoE Baseline | 0.7708 | +0.0000 | 36.82 | +0.00 | +0.00% |

MoE track `d768-240tpp`, 14.1B training tokens, its own protocol and metrics. Not comparable with the Dense-track table.

## Reading the evidence
- Dense track: all three beat Standard Residual by 0.0095 to 0.0123 BPB and reach CORE 35.1 to 35.3. The constrained
  variant (mHC) is the best of the three on both metrics.
- MoE track: all four beat the baseline. The identity-transport variant (iHC) is best on both metrics; mHC is second
  on BPB and last of the four on MoE-CORE.
- The two tracks disagree on whether the constraint helps. Every gap between variants is 0.004 BPB or less with one
  seed.
- They trail the depth-attention trunk with Canon layers by 0.0012 or more.

## Not yet tried
- Local convolution mixing or a hashed memory on a multi-stream trunk.
- iHC in the Dense track, and the exact or spectral parameterisations of the mixing matrix (KromHC, s²HC and others;
  see the literature page).

## Related

- [Depth attention residual](depth-attention-residual.md)
- [Literature: hyper-connections after mHC](../literature/hyper-connections.md)
