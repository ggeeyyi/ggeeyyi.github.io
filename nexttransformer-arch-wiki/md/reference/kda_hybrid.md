# Hybrid KDA + MLA-NoPE

> Three Kimi Delta Attention blocks, then one latent-attention block.

`kda_hybrid` · family **hybrid** · 24 layers, FFN 6016 · 0.79 B parameters · training cost +0.426% from the anchor

## Mechanism

- (KDA, KDA, KDA, MLA-NoPE) × 6
- MLA-NoPE: query latent 768, joint KV latent 256, 12 heads, QK/V dimensions 128, no RoPE
- FFN 6016; value embeddings and their gates removed; one joint stage

Repeats KDA, KDA, KDA, full causal MLA-NoPE across 24 layers. KDA keeps the linear family's decay gate, output gate, causal convolution and chunked backend; MLA-NoPE uses a 768-rank query latent, a 256-rank joint key/value latent, 12 heads of 128 and no rotary dimensions. The hybrid omits value embeddings throughout.

## Limits of this implementation

Single seed 42. A registered adaptation, not the released Kimi model: Kimi uses no query compression, a 512-rank KV latent, 32 heads, an extra shared key component and different KDA gating. Trained with FLA KDA and deterministic SDPA without FlashAttention for MLA-NoPE; all value embeddings are disabled. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6712 | 30 of 45 |
| CORE at update 46,875 | 31.54 | 29 of 45 |
| BPB against Dense Baseline | +0.0067 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9224 | 0.8627 | 0.8257 | 0.8022 | 0.7850 | 0.7684 | 0.6712 |
| Gap to Dense | +0.0215 | +0.0179 | +0.0132 | +0.0074 | +0.0025 | −0.0013 | +0.0067 |

Rank 34 at update 2,000, rank 30 at the end: **steady**. The learning-rate decay lowered BPB by 0.0972 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 21,754 | 4,157 | 5.2× |
| of which in the forward pass | 5,981 | 1,239 | 4.8× |
| Distinct operators | 41 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 8: backend, kv_rank, layers, mlp_width, q_rank, qk_nope_dim, qk_rope_dim, v_head_dim |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.79 B | 1.36 B | 0.6× |
| Lookup parameters (read by index, not by a matrix product) | 0.05 B, 6.3% | 0.65 B, 48.3% | −604 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/kda_hybrid.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 19,927 | 21,241 |
| Training throughput relative to Dense Baseline, same job | 0.91 | 0.84 |
| Median time per update, seconds | 6.58 | 6.17 |
| Peak memory per GPU, GiB | 109.0 | 97.0 |
| Model FLOPs utilisation | 63.2% | 67.3% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.60 G | 1.70 G | 0.94× |
| KV/index cache stored at 2,048 tokens of context, MiB | 6.0 | 276 | 0.02× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 6.0 | 276 | 0.02× |
| Growth of KV/index cache read per token of context | 3.0 KiB | 138.0 KiB | 0.022× |
| Fixed recurrent / conv state per row, MiB | 14.0 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 37 k | 143 k | 0.26× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 6,444 | 3,710 | 1.7× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 51,312 | 0.88× | 0.040 | 3.1 |
| 8 | 69,185 | 1.00× | 0.237 | 4.0 |
| 64 | 71,877 | 0.99× | 1.824 | 11.2 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 66,849 tokens per second at 64 rows (0.99× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.12.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 38.0 | 3.71× | 2,447 |
| 8 | 35.7 | 3.47× | 2,447 |
| 64 | 35.7 | 3.39× | 2,447 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 27.6 ms per token (2.74× the Dense Baseline). With a cache to read, 64 rows are estimated at 28 ms per token at 2,048 tokens of context and 28 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 40 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `LinearMixer.forward` | 28% | shared model code |
| `_kda_chunks` | 27% | shared model code |
| `CausalDepthwise.forward` | 8% | shared model code |
| `ReferenceLM._block` | 7% | shared model code |
| `_to_chunks` | 7% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/kda_hybrid.json`, `results/runs/kda_hybrid.json`
