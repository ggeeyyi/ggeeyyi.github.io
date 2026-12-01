# Literature: hybrid stacks, ratio and placement

Status: **13 entries, 11 not implemented here**

Mostly papers this repository does not implement. Every claim is the paper's own and has not been tested under this
protocol. A number marked ~ comes from a summary of the paper and must be checked before it is cited. The hybrids
implemented here (Gated DeltaNet with full, windowed or sparse attention; DeltaNet and MoBA with a few full-attention
layers; KDA with latent attention) have reference pages.

## What the papers vary

| Axis | Options seen | In this repository |
|---|---|---|
| How the two are combined | by layer; in parallel heads inside a layer; per token inside a layer | by layer |
| Share of attention layers | from one layer in the model to half | 2 layers, 12%, 25%, 50% |
| Where they sit | evenly spaced; never first; first, middle and last; chosen by a search | evenly spaced; early and middle; last |
| The attention used | full; sliding window; sparse; latent | all four |
| How the model is obtained | trained from scratch; converted or distilled from a Transformer | from scratch |

## Ratio

| Paper | Setting | Finding |
|---|---|---|
| [Kimi Linear](https://arxiv.org/abs/2510.26692) (Oct 2025) | KDA with latent attention, from scratch, equal FLOPs | Perplexity~ 5.65 at 3:1, 5.66 at 1:1, 5.70 at 7:1, 5.82 at 15:1, 5.77 with attention only |
| [Hybrid Architectures for Language Models](https://arxiv.org/abs/2510.04800) (Oct 2025) | Mamba-2 with attention, 1B models, equal FLOPs | "To ensure quality, aim for a high 1:1 ratio, but to balance with efficiency, use about 1:5 ratio." |
| [Distilling to Hybrid Attention Models](https://arxiv.org/abs/2512.20569) (Dec 2025) | GDN hybrids distilled from 3B Transformers | Retrieval rises with the number of attention layers; "models with even a single softmax layer achieve near-teacher-level performance" on other tasks |
| [SANA-Video 2.0](https://arxiv.org/abs/2607.21553) (Jul 2026) | A video model, not a language model | Hybrids beat both all-linear and all-attention; 25% chosen as the knee~ |
| [On the Design of Qwen3.8-Next Architecture](https://arxiv.org/abs/2608.30320) (Aug 2026) | GDN with one attention layer in four | No sweep; the GDN hybrid beats full attention and a windowed hybrid in its ablation |

## Placement

| Paper | Finding |
|---|---|
| [Hybrid Architectures for Language Models](https://arxiv.org/abs/2510.04800) | "Never place Transformer blocks at the front." Parallel heads work best spread evenly over depth |
| [Samba](https://arxiv.org/abs/2406.07522) (Jun 2024) | With one attention block, the middle is better than the first block at 4K~; interleaving throughout is best |
| [Hymba](https://arxiv.org/abs/2411.13676) (Nov 2024) | "global attention in just three layers (i.e., the first, middle, and last layers) is sufficient to recover recall-intensive accuracy" |
| [Jet-Nemotron](https://arxiv.org/abs/2508.15884) (Aug 2025) | A search over a converted model keeps full attention at two or three middle-to-late layers; "Retaining a few full-attention layers ... is essential" |
| [Distilling to Hybrid Attention Models](https://arxiv.org/abs/2512.20569) | Layers chosen by a KL criterion beat uniform spacing on retrieval and cluster mid to late~ |
| [GLIDE](https://arxiv.org/abs/2607.24788) (Jun 2026) | When converting a Transformer, making the early layers linear collapses accuracy; middle and late layers tolerate it |

## Why a few attention layers are enough

| Paper | Account |
|---|---|
| [Who Asks, Who Answers](https://arxiv.org/abs/2611.01909) (Nov 2026) | In released hybrids the linear layers keep token identity and build the query; one attention layer performs the lookup. Removing the first linear layer drops retrieval to 0.05 |
| [Griffin](https://arxiv.org/abs/2402.19427) (Feb 2024) | Two recurrent blocks to one local-attention block beat a Transformer at equal FLOPs; exact retrieval without fine-tuning is weaker |
| [STILL](https://arxiv.org/abs/2602.02180) (Feb 2026) | Per token: salient tokens go to attention under a fixed budget, the rest to linear attention; a converted model |

## Hybrids with a change to the residual wiring

| Paper | Combination | Finding |
|---|---|---|
| [On the Design of Qwen3.8-Next Architecture](https://arxiv.org/abs/2608.30320) | GDN hybrid with a gated residual of four branches | Lower loss than pre-norm in its ablation~ |
| [SANA-Video 2.0](https://arxiv.org/abs/2607.21553) | Hybrid linear attention with Attention Residuals | Higher rank in deep linear layers; no quality gain claimed |
| [Linear Attention Architectures](https://arxiv.org/abs/2607.07953) | Routes the written value across layers through a zero-initialised projection, on pure GDN | A small loss reduction from single runs; the authors expect it to shrink with scale |

## Reading the literature against this repository
- The ratio result here (3:1 ahead of 1:1 by 0.0009 BPB) matches Kimi Linear's sweep, where the two are level. One
  study with a different linear mixer finds 1:1 best. No consensus; most papers do not sweep.
- On placement the from-scratch studies agree on one point: attention should not come first. The repository's
  DeltaNet hybrid puts one of its two attention layers at layer 2, but it also has a weaker mixer and fewer attention
  layers than the GDN hybrids, so its lower result (0.6703) does not isolate placement.
- This repository has not combined a hybrid with a residual-wiring change. Two papers have, with small or no
  reported gain, neither at this scale under equal training compute.

## What a test here would need
- **Placement at a fixed 3:1 share:** move the attention layers of the GDN hybrid to the middle and late thirds. No
  new code; a configuration change.
- **A hybrid on the depth-attention trunk:** the GDN hybrid's mixer schedule inside the AttnRes-Canon plugin. The
  controls are AttnRes-Canon and the GDN hybrid.
- **Parallel heads:** attention heads and linear heads in one layer reading the same input. A new mixer plugin.

## Related

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
- [Depth attention residual](../patterns/depth-attention-residual.md)
- [What this wiki covers and what it does not](../log/coverage.md)
