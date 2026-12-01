# Literature: trainable sparse attention

Status: **12 entries, 10 not implemented here**

Mostly papers this repository does not implement. Every claim is the paper's own and has not been tested under this
protocol. A number marked ~ comes from a summary of the paper and must be checked before it is cited. The sparse
methods implemented here (NSA, DSA, SeerAttention, QSA, MoBA) have reference pages.

## What the papers vary

| Axis | Options seen | In this repository |
|---|---|---|
| What is selected | tokens; contiguous blocks; pages; learned summaries of chunks | tokens and blocks |
| How selection is learned | end to end; from a teacher (the dense attention map); not at all | end to end and with a teacher |
| Training aid | none; dense first, then sparse; switching between the two | none; a short dense burn-in in one hybrid |
| What stays dense | a local window; attention sinks; the last layers | a local window; the last layers in one hybrid |
| Positions of selected keys | original indices; re-indexed to consecutive positions | original indices |
| Context the method targets | 8K to 1M tokens | 2,048 tokens |

## Trained from scratch

| Paper | Setting | Finding |
|---|---|---|
| [Native Sparse Attention](https://arxiv.org/abs/2502.11089) (Feb 2025) | 27B MoE, 8K context, about 270B tokens | Average of nine benchmarks 0.456 against 0.443 for full attention; branches are mixed by learned gates, and the local window is its own branch so it does not dominate learning |
| [MoBA](https://arxiv.org/abs/2502.13189) (Feb 2025) | 568M to 2.1B, 8K context | Validation loss within about 0.001 of full attention; at 32K, training 90% of tokens with MoBA and the last 10% with full attention "reaches a loss nearly identical to that of full attention" |

## Adapted from a dense model

| Paper | Method | Finding |
|---|---|---|
| [InfLLM-V2](https://arxiv.org/abs/2509.24663) (Sep 2025) | Dense attention for short inputs, sparse for long, sharing parameters | "4x faster than dense attention while retaining 98.1% and 99.7%" of performance |
| [NOSA](https://arxiv.org/abs/2510.13602) (Oct 2025) | Adds query-agnostic block selection so that keys can be offloaded; "pretrain with vanilla attention on short-context data, then switch" | Decoding throughput up to 5.04x over full attention |
| [SeerAttention-R](https://arxiv.org/abs/2506.08889) (Jun 2025) | A block gate distilled from the frozen model's own attention | Near-lossless reasoning accuracy with a 4K key budget on long generations |
| [Native Position Reindexing](https://arxiv.org/abs/2611.37952) (Nov 2026) | Selected keys get consecutive positions in their original order | Higher long-context scores than sparse attention with original positions at 64K; native training beats switching at inference by 21.24 points at 256K |
| [Kwai Summary Attention V2](https://arxiv.org/abs/2610.18654) (Oct 2026) | Learned chunk summaries serve as memory and as the index for block selection; the indexer is distilled from dense attention~ | 40.4% less resident cache and higher throughput at 128K |
| [UNIQUE](https://arxiv.org/abs/2605.27740) (May 2026) | Page-level top-k from the mean and spread of keys; training-free, or a soft mask in fine-tuning | Close to full attention at a 512 budget on long-context benchmarks |

## Kernels, serving and evaluation

| Paper | What it adds |
|---|---|
| [FSA](https://arxiv.org/abs/2508.18224) (Aug 2025) | A kernel for NSA with small key-sharing groups; training up to 1.25x faster |
| [Coarse Semantic Blocks](https://arxiv.org/abs/2611.04313) (Nov 2026) | Training-free selection of large non-contiguous blocks; speedups from 256K to 1M |
| [LeanSparse](https://arxiv.org/abs/2611.04671) (Nov 2026) | Serving memory for sparse-attention models is dominated by the indexer keys kept on the GPU |
| [The Sparse Frontier](https://arxiv.org/abs/2504.17768) (Apr 2025) | A training-free comparison: "larger sparse models outperform smaller dense ones at equivalent cost" up to 128K |

## Reading the literature against this repository
- No paper in this set reports sparse attention matching or beating dense attention on loss at 4K tokens or less
  when trained from scratch. The two from-scratch results are at 8K. The benefit claimed elsewhere is cost and
  quality at long context. The formal runs here, where no sparse method beats the Dense Baseline at 2,048 tokens,
  are what this literature would predict.
- Most methods lean on dense attention during training: a dense phase first, switching, or a teacher. Here QSA,
  whose selection is learned during training, looked broken at 2,000 updates and recovered; whether a dense phase
  would remove that is untested.
- Only one paper changes the positions of the selected keys. Every sparse method here keeps original indices.

## What a test here would need
- **Dense first, sparse later:** train the first part of the schedule with full attention in the sparse layers. The
  ledger must charge the dense phase, so the saving shrinks.
- **Re-indexed positions:** a change to how rotary positions are applied to selected keys in the existing kernels.
- A sparse method is unlikely to win on BPB at this context length. Its use here is as the attention part of a
  hybrid, where it frees compute for depth.

## Related

- [Sparse attention](../patterns/sparse-attention.md)
- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [What this wiki covers and what it does not](../log/coverage.md)
