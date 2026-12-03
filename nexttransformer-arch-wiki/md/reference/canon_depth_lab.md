# Gated AttnRes-Canon

> AttnRes-Canon with a headwise sigmoid gate on every attention output.

`canon_depth_lab` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.544% from the anchor

## Mechanism

- AttnRes-Canon trunk: 23 depth groups of one block, zero-initialized pseudo-queries over the embedding and every block output, 4-tap Canon-A/B/C/D
- Headwise output gate: one logit per head from a bias-free linear map of the layer input; each head's output × sigmoid before c_proj
- Unused options in the source (sublayer-level depth sources, grouped depth reads, other Canon kernels, SwiGLU) stay at the control's values

The AttnRes-Canon trunk (Full AttnRes, one group per block, with 4-tap Canon layers A–D) with a headwise output gate in every attention layer: a bias-free linear map from the layer input gives one logit per head, and each head's attention output is multiplied by the sigmoid of its logit before the output projection. The map is initialized uniformly in ±sqrt(3/width), so the gates start near one half, and trains in the auxiliary AdamW group. Without the gate the plugin computes exactly AttnRes-Canon. The 23 gates add 423,936 parameters; calibrated to +0.544% of the shared budget at 23 layers / FFN 6144.

## Limits of this implementation

Found by an LLM agent (gpt-6-astra) with NextT-Gym in Arena v2 (involvement L0) and selected on the dev split after 128-update screens with one seed: 1.08614 dev BPB against 1.11444 for its AttnRes-Canon control. At 46,875 updates the formal run measured +0.00020 periodic validation BPB and −0.07 CORE ×100 against AttnRes-Canon, no measurable difference at one seed. The gates start near one half, so the model does not start as AttnRes-Canon. The Canon layers are eager PyTorch depthwise convolutions without fused kernels. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6580 | 4 of 45 |
| CORE at update 46,875 | 35.92 | 4 of 45 |
| BPB against Dense Baseline | −0.0065 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8962 | 0.8396 | 0.8068 | 0.7866 | 0.7731 | 0.7587 | 0.6580 |
| Gap to Dense | −0.0047 | −0.0053 | −0.0057 | −0.0082 | −0.0094 | −0.0111 | −0.0065 |

Rank 3 at update 2,000, rank 4 at the end: **steady**. The learning-rate decay lowered BPB by 0.1007 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 15,019 | 4,157 | 3.6× |
| of which in the forward pass | 3,522 | 1,239 | 2.8× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | 126 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 5 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/canon-depth-lab-20261121/canon_depth_lab.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 11,543 | 11,871 |
| Training throughput relative to Dense Baseline, same job | 0.53 | 0.47 |
| Median time per update, seconds | 11.36 | 11.04 |
| Peak memory per GPU, GiB | 103.4 | 92.6 |
| Model FLOPs utilisation | 36.6% | 37.7% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.70 G | 1.70 G | 1.00× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 13,891 | 3,710 | 3.7× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 27,222 | 0.46× | 0.075 | 4.2 |
| 8 | 32,774 | 0.47× | 0.500 | 6.8 |
| 64 | 34,176 | 0.47× | 3.835 | 27.1 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 32,970 tokens per second at 64 rows (0.49× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.19.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 40.8 | 3.97× | 7,502 |
| 8 | 41.0 | 3.99× | 7,502 |
| 64 | 41.6 | 3.95× | 7,502 |

With a cache to read, 64 rows are estimated at 42 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 75 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `depth_attention` | 61% | shared model code |
| `CanonAttention.forward` | 19% | the method's plugin |
| `Canon.forward` | 8% | the method's plugin |
| `CanonDepthLM._ordinary_hidden` | 6% | the method's plugin |

## Design patterns

- [Attention output gates](../patterns/attention-output-gates.md)

## Sources

- Paper: [Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free](https://arxiv.org/abs/2505.06708)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/canon_depth_lab/__init__.py
- Records: `results/methods/canon_depth_lab.json`, `results/runs/canon_depth_lab.json`
