# Literature: looped and weight-shared models

Status: **11 papers, none implemented here**

Papers this repository does not implement. Every claim is the paper's own, measured under its own setting, and has
not been tested under this protocol. A number marked ~ comes from a summary of the paper and must be checked before
it is cited. The repository's own looped methods (Universal Transformer with ACT, Huginn, Ouro, Mixture-of-Recursions,
LoopFormer, DeepLoop, Fixed Recursive, Circle Loop) have reference pages.

## What the papers vary

| Axis | Options seen | In this repository |
|---|---|---|
| What is repeated | the whole stack; a core between a prelude and a coda; each layer in turn; only the mixer | whole stack and core |
| Sharing | strict; relaxed with a small per-loop adapter | strict |
| Depth | fixed; sampled in training; chosen per token at inference | all three |
| Between loops | normalisation; input re-injection; nothing | normalisation and re-injection |
| Supervision | last loop only; every loop; a learned exit | all three |
| Cache | one per loop; one shared across loops | one per loop |

## Papers

| Paper | What it changes | What it reports, and at what scale | Equal training compute? |
|---|---|---|---|
| [Looped Transformers: Architecture, Training, and Inference](https://arxiv.org/abs/2611.35712) (survey, Nov 2026) | Nothing; classifies designs along architecture, training and inference | "the benefits of parameter sharing depend on resource constraints and evaluation metrics"; fewer recurrent steps "do not necessarily translate into practical efficiency gains" | no single verdict |
| [Loop the Loopies!](https://arxiv.org/abs/2607.16051) (Jul 2026) | Layer-loop: each layer runs twice before the next, instead of repeating the stack | Outperforms a vanilla model "trained with the same compute budget"; MoE models of 6B and 20B total parameters | matched by measured step time, not by FLOPs |
| [Allocating Recurrent Compute in Looped Language Models](https://arxiv.org/abs/2608.18230) (Aug 2026) | MixerLoop: repeat only the Gated DeltaNet mixer, apply the FFN once | Beats full-block looping on aggregate CORE at 15M parameters; at 110M keeps 41.5% of its gain with 45.9% fewer recurrent projection FLOPs | not stated |
| [Agreement rather than normalisation keeps depth reusable](https://arxiv.org/abs/2610.31943) (Oct 2026) | Removes the normalisation at the loop boundary | Released Ouro models fail without it, but 19M models trained from scratch without it are "never worse" and extrapolate better; synthetic tasks | not stated |
| [Dense Supervision Is Not Enough](https://arxiv.org/abs/2606.24898) (Jun 2026) | Shows a normalised readout hides hidden-state scale under a per-loop loss; proposes scale-visible readouts or norm penalties | Norms grow "into the thousands or tens of thousands"; fixes lower perplexity at matched inference depth; 44M and 129M | not stated |
| [Improving Test-Time Scaling with Adaptive Looped Transformers](https://arxiv.org/abs/2609.35748) (Sep 2026) | A learned decider gives extra loops only to tokens that benefit, trained on lookahead labels | Steeper accuracy-per-compute slope than a non-looped baseline on a reasoning benchmark | test-time compute only |
| [CART: Context-Anchored Recurrent Transformer](https://arxiv.org/abs/2606.01495) (May 2026) | One shared core cross-attends keys and values computed once by a prelude | Negative: "does not beat a parameter-matched dense baseline"; about 1B training tokens | parameter parity only |
| [Memory-Efficient Looped Transformer](https://arxiv.org/abs/2605.07721) (May 2026) | One key-value cache per layer shared across loops, updated by a gate | Constant memory in the number of loops; starts from Ouro weights | compared by size |
| [When Does Recurrence Become an Algorithm?](https://arxiv.org/abs/2607.20594) (Jul 2026) | Analysis of one tied block on group word problems | Tied models extrapolate where untied ones of equal depth and parameters do not; algorithmic tasks, not language modelling | no |
| [Less is More: Recursive Reasoning with Tiny Networks](https://arxiv.org/abs/2510.04871) (Oct 2025) | One two-layer network refines a latent and an answer recursively with deep supervision | Puzzle benchmarks with 7M parameters; not language modelling | no |
| [Relaxed Recursive Transformers](https://arxiv.org/abs/2410.20672) (Oct 2024) | A looped block initialised from a pretrained model, with a LoRA adapter per loop | Beats similar-sized pretrained models; comparisons are by size | no |

## Reading the literature against this repository
- No paper in this set shows a looped language model beating a non-looped one at equal training FLOPs. The one claim
  at equal pre-training cost matches wall-clock time. This agrees with the formal runs here, where every looped model
  is 0.011 BPB or more behind the Dense Baseline.
- Reported gains are in reasoning benchmarks, test-time scaling and parameter count, which this protocol does not
  score.
- Three designs have no counterpart here and fit the plugin contract: looping each layer in turn, looping only the
  mixer, and a per-loop adapter.

## What a test here would need
- **Layer-loop:** apply each block twice with shared weights and recalibrate depth to the cost anchor. The control
  is Fixed Recursive.
- **Mixer-only loop:** repeat the mixer of a GDN or hybrid block and keep one FFN. The control is the same block
  without the repeat, at equal cost.
- **Loop-boundary normalisation:** an ablation on DeepLoop, whose design rests on that normalisation.

## Related

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
- [What this wiki covers and what it does not](../log/coverage.md)
