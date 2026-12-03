# N-gram AttnRes-Canon

> AttnRes-Canon with Canon layers at more sites and wider kernels, and a hashed bigram memory added to the token embedding.

`ngram_canon_attnres` · family **residual** · 23 layers, FFN 6144 · 1.85 B parameters · training cost +0.710% from the anchor

## Mechanism

- AttnRes-Canon trunk: 23 depth groups of one block, zero-initialized pseudo-queries over the embedding and every block output, Canon-A/B/C/D
- Hashed bigram memory: two signed hashes into two zero-initialized 320,000 × 768 tables, concatenated, scaled by 0.1 and added to the token embedding
- Canon on every block output and on the embedding source before the depth read (kernel 12) and on the final read (kernel 8); kernel 8 at A–D, with Canon-B on v after the value embedding

The AttnRes-Canon trunk (Full AttnRes, one group per block, with Canon layers A–D) with Canon layers at more sites and with wider kernels, and a hashed bigram memory. Each position looks up its (previous, current) token pair with two signed multiplicative hashes in two zero-initialized tables of 320,000 rows × 768; the concatenated lookups, scaled by 0.1, are added to the token embedding. New Canon layers filter every block output before it becomes a depth source and the embedding source (kernel 12), and the final depth read (kernel 8); the four original sites use kernel 8. Every addition starts as the identity, so the model starts as Full AttnRes. The tables hold 491,520,000 of the 1,850,401,032 parameters and the 163 Canon layers 2,998,272; calibrated to +0.710% of the shared budget at 23 layers / FFN 6144.

## Limits of this implementation

Found by an LLM agent (Claude Fable 5.2) with NextT-Gym in Arena v2 (involvement L0) and selected on the dev split at a 2,048-update prefix with one seed: 0.80152 dev BPB against 0.80851 for the agent's own reproduction of AttnRes-Canon. At 46,875 updates the formal run measured −0.00246 periodic validation BPB and −0.48 CORE ×100 against AttnRes-Canon. Both are single-seed observations. The two lookup tables hold about a quarter of the parameters but add no matrix arithmetic, so the parameter count is not comparable with methods that spend the same FLOPs on dense weights. The Canon layers are eager PyTorch depthwise convolutions without fused kernels. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6552 | 2 of 45 |
| CORE at update 46,875 | 35.51 | 5 of 45 |
| BPB against Dense Baseline | −0.0092 | |
| BPB against Standard Residual | −0.0160 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8907 | 0.8344 | 0.8011 | 0.7815 | 0.7682 | 0.7553 | 0.6552 |
| Gap to Dense | −0.0102 | −0.0105 | −0.0114 | −0.0134 | −0.0143 | −0.0144 | −0.0092 |

Rank 1 at update 2,000, rank 2 at the end: **steady**. The learning-rate decay lowered BPB by 0.1001 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 14,974 | 4,157 | 3.6× |
| of which in the forward pass | 3,507 | 1,239 | 2.8× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | 350 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 22 |  |  |
| Parameters | 1.85 B | 1.36 B | 1.4× |
| Lookup parameters (read by index, not by a matrix product) | 1.15 B, 61.9% | 0.65 B, 48.3% | +492 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/ngram-canon-attnres-20261121/ngram_canon_attnres.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 10,528 | 10,708 |
| Training throughput relative to Dense Baseline, same job | 0.48 | 0.42 |
| Median time per update, seconds | 12.45 | 12.24 |
| Peak memory per GPU, GiB | 106.7 | 106.7 |
| Model FLOPs utilisation | 33.5% | 34.0% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.20 T | 3.18 T | 1.01× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.71 G | 1.70 G | 1.01× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 13,982 | 3,710 | 3.8× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 26,005 | 0.44× | 0.079 | 5.2 |
| 8 | 30,841 | 0.44× | 0.531 | 7.8 |
| 64 | 32,026 | 0.44× | 4.093 | 28.4 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 30,947 tokens per second at 64 rows (0.46× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 5.60.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 39.1 | 3.81× | 7,557 |
| 8 | 39.3 | 3.83× | 7,557 |
| 64 | 41.0 | 3.88× | 7,557 |

With a cache to read, 64 rows are estimated at 41 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 79 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `depth_attention` | 61% | shared model code |
| `CanonAttention.forward` | 18% | the method's plugin |
| `Canon.forward` | 9% | the method's plugin |
| `NGramCanonAttnRes._ordinary_hidden` | 4% | the method's plugin |

## Design patterns

- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Conditional Memory via Scalable Lookup: A New Axis of Sparsity for Large Language Models](https://arxiv.org/abs/2601.07372)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/ngram_canon_attnres/__init__.py
- Records: `results/methods/ngram_canon_attnres.json`, `results/runs/ngram_canon_attnres.json`
