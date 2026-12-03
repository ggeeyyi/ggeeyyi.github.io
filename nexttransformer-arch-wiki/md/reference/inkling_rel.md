# Inkling REL

> Full-context, content-dependent relative position bias in the shared Dense shell.

`inkling_rel` · family **others** · 22 layers, FFN 6272 · 1.29 B parameters · training cost -0.916% from the anchor

## Mechanism

- Query/head-specific relative vector, d_rel = 16; a trainable distance table is shared across heads within each layer
- Covers all backward distances 0–2047, including self; no RoPE or clipped distance region
- Original Triton forward/backward, FP32 softmax accumulators, full-sequence MHA

An independent adaptation of Inkling relative logits: a per-query 16-dimensional projection and a layer-local distance table shared across heads produce a content-dependent bias for every causal distance 0 through 2047. Replaces RoPE while retaining shared parameter-free QK normalization, gain, attention scaling, value embeddings and optimizer. A differentiable CPU reference and original Triton forward/backward implement the same function.

## Limits of this implementation

Single seed 42; fixed-compute mechanism adaptation, not the source model's complete training recipe. CORE left truncation removes BOS and affects SQuAD interpretation; only original protocol scores are published. The 64-rank execution layout is registered in the run audit. REL supports full-sequence training/evaluation, not incremental KV-cache decoding.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6657 | 22 of 45 |
| CORE at update 46,875 | 33.17 | 17 of 45 |
| BPB against Dense Baseline | +0.0012 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9051 | 0.8475 | 0.8145 | 0.7975 | 0.7859 | 0.7721 | 0.6657 |
| Gap to Dense | +0.0042 | +0.0026 | +0.0020 | +0.0026 | +0.0034 | +0.0024 | +0.0012 |

Rank 20 at update 2,000, rank 22 at the end: **steady**. The learning-rate decay lowered BPB by 0.1065 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,040 | 4,157 | 1.0× |
| of which in the forward pass | 1,052 | 1,239 | 0.8× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | 264 | built in |  |
| Settings changed from Dense Baseline | 2: layers, mlp_width |  |  |
| Declared plugin options | 3 |  |  |
| Parameters | 1.29 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.60 B, 46.7% | 0.65 B, 48.3% | −50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/inkling-rel-20261114/inkling_rel.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 18,694 | 20,099 |
| Training throughput relative to Dense Baseline, same job | 0.85 | 0.79 |
| Median time per update, seconds | 7.01 | 6.52 |
| Peak memory per GPU, GiB | 73.3 | 61.4 |
| Model FLOPs utilisation | 58.5% | 62.9% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.15 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.68 G | 1.70 G | 0.99× |
| KV/index cache stored at 2,048 tokens of context, MiB | 264 | 276 | 0.96× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 264 | 276 | 0.96× |
| Growth of KV/index cache read per token of context | 132.0 KiB | 138.0 KiB | 0.957× |
| Decode arithmetic added per token of context, FLOPs | 138 k | 143 k | 0.97× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 4,927 | 3,710 | 1.3× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 59,354 | 1.01× | 0.035 | 3.9 |
| 8 | 67,661 | 0.97× | 0.242 | 5.0 |
| 64 | not measured | | | |

Logits are computed for the last position only, as a prompt needs. Not measured at 64 rows: at 64 rows the process died with a CUDA illegal memory access. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.95.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 11.4 | 1.12× | 1,546 |
| 8 | 11.5 | 1.12× | 1,546 |
| 64 | 11.7 | 1.11× | 1,546 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 100 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 35 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `relative_attention_reference` | 42% | the method's plugin |
| `RelativeSelfAttention.forward` | 33% | the method's plugin |
| `ReferenceLM._block` | 9% | shared model code |
| `Block.forward` | 8% | shared model code |
| `FlexibleMLP.forward` | 7% | shared model code |

## Sources

- Paper: [Inkling: content-dependent relative position logits](https://huggingface.co/thinkingmachines/Inkling)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/inkling_rel/__init__.py
- Records: `results/methods/inkling_rel.json`, `results/runs/inkling_rel.json`
