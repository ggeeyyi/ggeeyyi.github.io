# Literature: hyper-connections after mHC

Status: **11 entries, 9 not implemented here**

Mostly papers this repository does not implement. Every claim is the paper's own and has not been tested
under this protocol. A number marked ~ comes from a summary of the paper and must be checked before it is cited.
Hyper-Connections, mHC and SimpleHC have reference pages; iHC exists only as a MoE-track plugin.

## Two directions

mHC keeps the stream-mixing matrix near doubly stochastic with 20 Sinkhorn iterations. The follow-ups split:

1. **Keep the constraint and make it exact or cheaper:** mHC-lite, KromHC, go-mHC, TBP-mHC, and a faster solver.
2. **Drop or replace the constraint:** SimpleHC and iHC (identity transport between streams, learned read and write
   gates), s²HC (a spectral-norm bound instead).

## Papers

| Paper | Stream-mixing matrix | What it reports, and at what scale |
|---|---|---|
| [mHC-lite](https://arxiv.org/abs/2601.05732) (Jan 2026) | Convex combination of permutation matrices; exact, no Sinkhorn | "matches or exceeds mHC in performance"; the number of permutations grows factorially with the stream count |
| [KromHC](https://arxiv.org/abs/2601.21579) (Jan 2026) | Kronecker product of small doubly stochastic factors; exact | At 12 layers: CORE 16.87 against 16.02 for mHC, validation BPB level (0.862 and 0.861); about half of mHC's extra parameters; models up to about 186M |
| [go-mHC](https://arxiv.org/abs/2604.02309) (Apr 2026) | Cayley transform to an orthogonal matrix, then a block norm map; exact | Faster convergence on a synthetic task; language-model evidence is a 30M model, with small differences |
| [TBP-mHC](https://arxiv.org/abs/2605.21724) (May 2026) | Entries filled sequentially inside their feasible intervals; exact and fully expressive | No gain in loss: the paper's table puts mHC-lite and mHC ahead; lower gradient norms; 6 and 12 layers |
| [Accelerating Birkhoff Projection for mHC](https://arxiv.org/abs/2606.07574) (May 2026) | Unchanged; a Newton solver replaces the Sinkhorn loop | "over 20x acceleration at large batch sizes" for the projection; no model training |
| [The Birkhoff Geometry of mHC](https://arxiv.org/abs/2610.06653) (Oct 2026) | Analysis only | A doubly stochastic mixer keeps the stream mean exactly and contracts the differences; synthetic experiments |
| [Spectral-Sphere-Constrained Hyper-Connections](https://arxiv.org/abs/2603.20896) (Mar 2026) | Spectral norm at most 1, built from Cayley factors; not doubly stochastic | Average accuracy above mHC by 0.8 to 1.2 points on three models of 0.6B to 1.5B trained from scratch on 15B to 30B tokens~ |
| [SimpleHC](https://arxiv.org/abs/2611.05984) (Nov 2026) | Identity | Identity transport or the constraint, "either alone achieves performance comparable to mHC"; its ablation has the identity variant level with or above mHC~; MoE models to 30B total parameters |
| [Your DeepSeek mHC May Not Need the "m"](https://zhuanlan.zhihu.com/p/2010852389670908320) (iHC) | Identity, with scalar read and write gates | The source of the MoE-track plugin `ihc`; see the table on the pattern page |
| [mHC for Parameter-Efficient Finetuning](https://arxiv.org/abs/2607.18130) (Jul 2026) | Trained around a frozen model | The learned matrix drifts to identity; fixing it to identity gives the lowest test loss; finetuning only |
| [Frac-Connections](https://arxiv.org/abs/2503.14125) (Mar 2025) | None; the hidden state is split into parts instead of replicated | Small average gains over residual connections on MoE models of 7B total parameters; 0.044% more FLOPs |

## Reading the literature against this repository
- The papers that test at language-model pre-training scale find the constraint adds little: an identity transport
  with learned gates does as well. The exact parameterisations have not shown a loss gain over Sinkhorn mHC.
- This repository's two tracks disagree on the order. In the Dense track mHC is the best of three. In the MoE track
  at width 768 the identity variant iHC is best, and mHC is second on BPB and last on MoE-CORE. All gaps are 0.004
  BPB or less with one seed, so the order is undecided.
- No multi-stream method has been combined with depth attention, Canon layers or a hashed memory here.

## What a test here would need
- **iHC in the Dense track:** a port of the MoE plugin. It settles whether the Dense-track order is about the
  constraint or about SimpleHC's grouping of gates.
- **KromHC or s²HC:** a change to the mixing matrix of the existing mHC code. The control is mHC at equal cost; mHC's
  Sinkhorn loop is itself charged, so a cheaper matrix frees compute to reinvest.

## Related

- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)
- [What this wiki covers and what it does not](../log/coverage.md)
