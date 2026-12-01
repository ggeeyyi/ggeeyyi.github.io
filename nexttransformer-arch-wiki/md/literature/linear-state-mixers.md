# Literature: linear state mixers after Gated DeltaNet and KDA

Status: **13 papers, none implemented here**

Papers this repository does not implement. Every claim is the paper's own and has not been tested under this
protocol. A number marked ~ comes from a summary of the paper and must be checked before it is cited. The linear
mixers implemented here (ELU-Norm, RetNet, GLA, DeltaNet, Gated Slot Attention, Gated DeltaNet, KDA) have reference
pages.

## What the papers vary

The common form is a matrix memory `S` updated once per token: decay it, erase along a key, write a value.

| Axis | Options seen | In this repository |
|---|---|---|
| Decay | none; one scalar per head; one per channel | all three (DeltaNet, GDN, KDA) |
| Erase and write strength | one shared scalar; separate gates per channel | shared |
| Erase address | the write key; a separate learned address | the write key |
| Step size | a scalar; a per-feature preconditioner from the key statistics | scalar |
| Steps per token | one; several with their own keys | one |
| Fit | one gradient step; an exact least-squares solve over the prefix | one step |
| State | one matrix; a logarithmic number of matrices at several time scales; slots indexed by relative time | one matrix |

## Changes to the delta-rule update

| Paper | Change | What it reports, and at what scale | Cost |
|---|---|---|---|
| [Gated DeltaNet-2](https://arxiv.org/abs/2605.22791) (May 2026) | Separate channel-wise gates for erasing and for writing; reduces to KDA when they are tied | "strongest overall results among Mamba-2, Gated DeltaNet, KDA, and Mamba-3 variants" at 1.3B parameters and 100B tokens | extra gate projections |
| [Erase-then-Delta Attention](https://arxiv.org/abs/2606.26560) (Jun 2026) | A learned erase address applied before the delta write | "EDA performs best in both settings", a 2.5B dense model and a 25B MoE model; the authors call the erase path a cleanup mechanism, not better recall~ | the chunk kernel takes twice the steps~ |
| [Preconditioned DeltaNet](https://arxiv.org/abs/2604.21100) (Apr 2026) | Scales the write key by an inverse estimate of the key statistics; applies to GDN and KDA | "consistent performance improvements across synthetic recall benchmarks and language modeling at the 340M and 1B scale" | about 10% lower throughput~ |
| [OSDN](https://arxiv.org/abs/2605.13473) (May 2026) | A diagonal preconditioner on the write key learned online | "improves JRT-style in-context recall by 32% over DeltaNet" at 340M; parity on general tasks at 1.3B | at most 0.3% parameters; slower~ |
| [DeltaProduct](https://arxiv.org/abs/2502.10297) (Feb 2025) | Several delta steps per token, each with its own key | "outperforms DeltaNet in both state-tracking and language modeling" | training cost grows with the number of steps~ |
| [RWKV-7](https://arxiv.org/abs/2503.14456) (Mar 2025) | Vector decay and vector learning rate, with the removal key separate from the write key | State tracking and all regular languages; models to 2.9B on 3.1T tokens | not compared with GDN |

## Other state designs

| Paper | Design | What it reports, and at what scale | Recall against softmax attention |
|---|---|---|---|
| [Mamba-3](https://arxiv.org/abs/2603.15569) (Mar 2026) | A state-space recurrence with a complex-valued state and a matrix-valued write | At 1.5B, average accuracy 0.6 points above "the next best model (Gated DeltaNet)" | the gap to a Transformer on an extraction task remains~ |
| [MesaNet](https://arxiv.org/abs/2506.05233) (Jun 2025) | Solves the least-squares fit over all earlier tokens with conjugate gradient | Perplexity equal to a Transformer at 1B and 50B tokens~ | "still lack behind Transformers in in-context recall" |
| [Log-Linear Attention](https://arxiv.org/abs/2506.04761) (Jun 2025) | A logarithmic number of states over a tree partition of the prefix; applies to GDN and Mamba-2 | Small perplexity gains over GDN at about 800M~; the authors keep a gap to Transformers | state grows with the logarithm of the length |
| [CyFA](https://arxiv.org/abs/2609.36259) (Sep 2026) | Memory slots indexed by relative time, shifted by a learned clock; no key-addressed erase | "improves recall-intensive performance while maintaining competitive language modeling"; under half of KDA's operator time at 400M | just below a matched Transformer on recall at 400M and 800M~ |
| [ATLAS](https://arxiv.org/abs/2505.23735) (May 2025) | Memory updated on a window of recent tokens with an orthogonalised momentum step; builds on Titans | Long-context gains over Titans; 1.3B models on 100B tokens~ | below a Transformer on recall~ |
| [Memory by Design: Bayesian Layers](https://arxiv.org/abs/2605.31163) (May 2026) | Carries a covariance that steers writes toward uncertain directions; DeltaNet is a special case | Better long-context retrieval "at a 2.5--2.7% held-out perplexity cost", distilled into a 340M model | not compared |
| [Linear Attention Architectures: Mechanisms, Trade-offs, and Cross-Layer Routing](https://arxiv.org/abs/2607.07953) (Jul 2026) | A comparison of DeltaNet, GDN, KDA and GDN-2 in one notation, with and without attention layers | KDA has the lowest validation loss in a 350M sweep; pure GDN is behind softmax attention on loss, hybrids are ahead~ | not measured |

## Reading the literature against this repository
- No paper in this set claims to close the in-context recall gap to softmax attention without adding attention
  layers. Where a matched Transformer appears, the recurrent model is below it on recall. This agrees with the formal
  runs here, where every linear mixer loses about 2 CORE points or more.
- Three edits report gains over KDA or GDN at pre-training scale: separate erase and write gates, a separate erase
  address, and a preconditioned write key. None changes the fixed state size.
- The edits that raise capacity (an exact solve, several states, several steps per token) also raise training cost,
  which this protocol charges.

## What a test here would need
- **Separate erase and write gates on KDA:** two gate projections in the existing KDA kernel. The control is KDA at
  equal cost. The cheapest of the edits.
- **Preconditioned write key:** one more running statistic per head; check the ledger covers the reciprocal and the
  extra recurrence.
- **Any of these inside the 3:1 hybrid:** the papers test pure stacks. Whether an edit still helps when attention
  layers already supply recall is untested anywhere.

## Related

- [Linear state mixers](../patterns/linear-state-mixers.md)
- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [What this wiki covers and what it does not](../log/coverage.md)
