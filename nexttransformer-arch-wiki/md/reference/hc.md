# Hyper-Connections · HC

> Four residual streams; every sublayer reads from and writes back to them through learned connections.

`hc` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.558% from the anchor

## Mechanism

- Four residual streams; sublayer k reads stream k mod 4 at initialization (static B=1, identity residual map)
- Dynamic read, write and mixing weights with zero-initialized projections and gate scales of 0.01; parameter-free RMSNorm
- 23 full-attention layers, FFN 6144, value embeddings; native residual scalars and backout frozen and unused

Dynamic Hyper-Connections with expansion rate 4 on the full-attention shell: the embedding is replicated into four streams, each attention and FFN sublayer reads a learned mixture of the streams and writes its output back with learned weights, and the streams are summed before the final norm. Branches stay 1536 wide. At initialization the model reproduces Standard Residual, so the comparison isolates the learned connections.

## Limits of this implementation

Single seed 42. Uses the native parameter-free RMSNorm for the dynamic mappings instead of LayerNorm, and the shared auxiliary AdamW group without weight decay on the dynamic projections. Read results as paired differences from Standard Residual. Gradient norms stayed finite but were larger and spikier than Standard Residual's. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6617 | 9 of 45 |
| CORE at update 46,875 | 35.09 | 8 of 45 |
| BPB against Dense Baseline | −0.0028 | |
| BPB against Standard Residual | −0.0095 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9075 | 0.8470 | 0.8126 | 0.7907 | 0.7762 | 0.7625 | 0.6617 |
| Gap to Dense | +0.0066 | +0.0021 | +0.0001 | −0.0042 | −0.0063 | −0.0073 | −0.0028 |

Rank 18 at update 2,000, rank 9 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1008 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 11,273 | 4,157 | 2.7× |
| of which in the forward pass | 1,859 | 1,239 | 1.5× |
| Distinct operators | 31 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: residual_gate_init, residual_streams |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/hc.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 13,638 | 14,825 |
| Training throughput relative to Dense Baseline, same job | 0.62 | 0.58 |
| Median time per update, seconds | 9.61 | 8.84 |
| Peak memory per GPU, GiB | 128.9 | 116.9 |
| Model FLOPs utilisation | 43.3% | 47.1% |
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
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 6,914 | 3,710 | 1.9× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 33,833 | 0.58× | 0.061 | 4.0 |
| 8 | 38,924 | 0.56× | 0.421 | 5.0 |
| 64 | 40,273 | 0.55× | 3.255 | 12.9 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 38,578 tokens per second at 64 rows (0.57× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 5.62.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 18.7 | 1.82× | 3,600 |
| 8 | 19.3 | 1.88× | 3,600 |
| 64 | 19.6 | 1.85× | 3,600 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 61 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `HyperConnection.read` | 43% | shared model code |
| `CausalSelfAttention.forward` | 35% | shared model code |
| `write` | 7% | shared model code |
| `ReferenceLM._attention_branch` | 6% | shared model code |
| `MLP.forward` | 5% | shared model code |

## Design patterns

- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)

## Sources

- Paper: [Hyper-Connections](https://arxiv.org/abs/2409.19606)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/residual.py
- Records: `results/methods/hc.json`, `results/runs/hc.json`
