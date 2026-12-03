# Gated Attention · headwise

> One sigmoid gate per head, computed from the block input, scales each head's SDPA output before the output projection.

`gated_attention_headwise` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.107% from the anchor

## Mechanism

- Y'_h = Y_h · σ(X w_h) for each of the 12 heads, before c_proj; X is the block's pre-normalized input
- w: bias-free 1536 × 12 output_gate, c_q's uniform initialization, AdamW (auxiliary group)
- Dense's shell otherwise: 23 full-attention layers, FFN 6144, value embeddings, RoPE and QK norm

The Dense Baseline's full causal attention with the paper's headwise gate: each head's SDPA output Y_h is multiplied by one score σ(X w_h), where X is the block's pre-normalized input. The scores come from a bias-free 1536 × 12 layer, output_gate, initialized with c_q's uniform rule and trained by AdamW in the auxiliary group; c_q, c_k, c_v and c_proj stay with Muon. The gate adds 0.42M parameters and 0.06% compute, so the calibrated shell is Dense's own: 23 layers, FFN 6144, 12 value-embedding tables.

## Limits of this implementation

Single seed 42. It differs from the Dense Baseline only by the gate, so the pair isolates the headwise gate at matched compute. The official code appends the gate scores to q_proj and trains every weight with AdamW; here they come from a separate layer so that they can stay with AdamW while c_q uses Muon. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6647 | 18 of 45 |
| CORE at update 46,875 | 34.27 | 10 of 45 |
| BPB against Dense Baseline | +0.0002 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8993 | 0.8437 | 0.8113 | 0.7930 | 0.7822 | 0.7696 | 0.6647 |
| Gap to Dense | −0.0016 | −0.0012 | −0.0012 | −0.0019 | −0.0003 | −0.0001 | +0.0002 |

Rank 13 at update 2,000, rank 18 at the end: **steady**. The learning-rate decay lowered BPB by 0.1049 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,824 | 4,157 | 1.2× |
| of which in the forward pass | 1,308 | 1,239 | 1.1× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 63 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/gated-attention-20261105/gated_attention_headwise.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 21,538 | 23,456 |
| Training throughput relative to Dense Baseline, same job | 0.98 | 0.92 |
| Median time per update, seconds | 6.09 | 5.59 |
| Peak memory per GPU, GiB | 77.2 | 65.3 |
| Model FLOPs utilisation | 68.1% | 74.1% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.70 G | 1.70 G | 1.00× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,963 | 3,710 | 1.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 57,587 | 0.98× | 0.036 | 4.0 |
| 8 | 68,426 | 0.99× | 0.239 | 4.8 |
| 64 | 71,678 | 0.99× | 1.829 | 11.0 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 66,466 tokens per second at 64 rows (0.98× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.82.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 11.9 | 1.16× | 2,105 |
| 8 | 12.0 | 1.17× | 2,105 |
| 64 | 12.3 | 1.16× | 2,105 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 36 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `GatedAttention.forward` | 67% | the method's plugin |
| `ReferenceLM._block` | 12% | shared model code |
| `Block.forward` | 10% | shared model code |
| `MLP.forward` | 9% | shared model code |

## Design patterns

- [Attention output gates](../patterns/attention-output-gates.md)

## Sources

- Paper: [Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free](https://arxiv.org/abs/2505.06708)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/gated_attention_headwise/__init__.py
- Records: `results/methods/gated_attention_headwise.json`, `results/runs/gated_attention_headwise.json`
