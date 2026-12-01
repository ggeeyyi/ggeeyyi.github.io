# Literature: attention over depth and dense connections

Status: **9 papers not implemented here**

Papers this repository does not implement. Every claim is the paper's own and has not been tested under this
protocol. A number marked ~ comes from a summary of the paper and must be checked before it is cited. Attention
Residuals (Block and Full) and MSAR have reference pages.

## What the papers vary

| Axis | Options seen | In this repository |
|---|---|---|
| Weights over depth | fixed scalars; computed from the input | computed from the input |
| What is routed | block outputs; cumulative states; per-sublayer changes | block outputs, summed per group |
| Routes per layer | one; one for matching (queries and keys) and one for content (values); one per role | one |
| Heads | one softmax; one per channel subspace | one |
| Key width | full; a low-rank slice | full |
| Extra state | none; several streams; a fixed-size matrix memory | none, or four streams (MSAR) |
| Context along the sequence | none; causal convolutions on the sources | none, or convolutions (MSAR, N-gram AttnRes-Canon) |

## Variants built on Attention Residuals

| Paper | What it changes | What it reports, and at what scale | Cost |
|---|---|---|---|
| [Multi-Head Attention Residuals](https://arxiv.org/abs/2607.27230) (Jul 2026) | Splits the pseudo-query into H heads over channel subspaces; one head is AttnRes exactly | Lower validation loss than a standard Transformer at 100M, 350M and 1B; loss is U-shaped in H, with 8 used at scale | no parameters added |
| [Role-Decoupled Attention Residuals](https://arxiv.org/abs/2608.01075) (Aug 2026) | A separate depth route for values; queries and keys share one | "improves validation negative log-likelihood in all 10 matched comparisons"; perplexity 2.4% to 3.0% lower at 120M and 343M; 2B tokens, five seeds | one vector per layer |
| [Delta Attention Residuals](https://arxiv.org/abs/2605.18855) (May 2026) | Routes per-sublayer changes instead of cumulative states | "consistently outperform both standard residuals and Attention Residuals", by 1.7% to 8.2% in perplexity, from 220M to 7.6B | not stated |
| [Low-Rank Attention Residuals](https://arxiv.org/abs/2607.09694) (Jun 2026) | Keys are a quarter-width slice of each value | Lower final validation loss than AttnRes at 1B and 4B with fewer residual-side FLOPs | cheaper than AttnRes |
| [Depth Memory](https://arxiv.org/abs/2610.18809) (Oct 2026) | Adds a fixed-size matrix memory across depth, written by recursive least squares | Lowest perplexity among AttnRes, mHC and a pre-norm baseline at 400M and 1.5B, by small margins~ | about 1% more parameters and higher peak training memory~ |

MSAR's own ablation, on a 10B MoE model, is the most useful table for this repository: loss 1.898 for the plain
model, 1.871 for mHC, 1.867 for AttnRes and 1.847 for MSAR. Without its causal convolutions on the sources MSAR is
at 1.862, so most of its gain over AttnRes comes from context along the sequence, not from the extra streams.

## Earlier dense and cross-layer designs

| Paper | What each layer reads | What it reports | Cost |
|---|---|---|---|
| [DenseFormer](https://arxiv.org/abs/2402.02622) (Feb 2024) | A weighted average of all earlier block outputs with fixed learned scalars | Perplexity 17.84 against 18.61 for a Transformer of equal depth at 378M | a handful of scalars; slower inference |
| [MUDDFormer](https://arxiv.org/abs/2502.12170) (Feb 2025) | Input-dependent weights over earlier layers, separate for queries, keys, values and the residual | "the performance of Transformers trained with 1.8X-2.4X compute" | 0.23% parameters, 0.4% computation |
| [DeepCrossAttention](https://arxiv.org/abs/2502.06785) (Feb 2025) | Separate gated mixtures of earlier layers for queries, keys and values | "the same model quality up to 3x faster" | lower throughput per step~ |
| [Value Residual Learning](https://arxiv.org/abs/2410.17897) (Oct 2024) | Each layer's values get a skip from the first layer's values | Equal validation loss "with 16.11% fewer model parameters and 20.3% less training data" | negligible |

## Reading the literature against this repository
- Four variants report gains over AttnRes itself. None has been run here, and all 223 research candidates of the
  first v2 sessions changed what is added to the trunk, not how the depth read works.
- The convolution on depth sources, which MSAR's ablation singles out, already appears here in two forms: Canon
  layers inside the block (AttnRes-Canon) and on the sources (N-gram AttnRes-Canon). The role-separated and
  multi-head reads do not.
- This repository's AttnRes routes block outputs summed per group (`nexttransformer/models/lm.py`), not cumulative
  states. Check what "Delta" changes against that code before porting it.

## What a test here would need
- **Multi-head read:** split each pseudo-query into H parts. Zero queries still give uniform reads, so the model
  starts as its parent and the comparison is paired. The cheapest of the four to try on AttnRes-Canon.
- **Value route:** a second pseudo-query per sublayer for the value path. One vector per layer.
- **Low-rank keys:** lowers the cost of the depth read; under a fixed-cost protocol the saving can be reinvested in
  depth or width, which is itself a design change.
- **Depth Memory:** its write solves a regression by recursive least squares; check the ledger covers the operators
  first.

## Related

- [Depth attention residual](../patterns/depth-attention-residual.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)
- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)
- [What this wiki covers and what it does not](../log/coverage.md)
