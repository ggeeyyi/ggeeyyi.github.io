# Ouro · LoopLM

> Train across depths, then refine the exit gate.

`ouro` · family **looped** · 9 layers, FFN 6144 · 0.61 B parameters · training cost -0.304% from the anchor

## Mechanism

- 3 prelude + 3 core blocks × up to 3 recursions; each recursion also executes 3 coda blocks and the head
- Joint objective: exit-weighted cross entropy minus 0.1 × exit entropy
- The final 1,024 updates train only the gate, continuing the same data stream and schedule

Every recursion passes through the coda and language-model head. An exit distribution weights the depth-specific losses. A final stage freezes the backbone and trains only the gate; inference exits according to cumulative halting probability.

## Limits of this implementation

The reference path evaluates all recursions. The temporal definition of adjacent-depth gate supervision must be recorded with each implementation version.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.7047 | 44 of 45 |
| CORE at update 46,875 | 27.70 | 41 of 45 |
| BPB against Dense Baseline | +0.0403 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9249 | 0.8674 | 0.8356 | 0.8197 | 0.8111 | 0.7954 | 0.7047 |
| Gap to Dense | +0.0240 | +0.0225 | +0.0231 | +0.0248 | +0.0286 | +0.0257 | +0.0403 |

Rank 37 at update 2,000, rank 44 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.0907 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,024 | 4,157 | 1.0× |
| of which in the forward pass | 1,198 | 1,239 | 1.0× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: core_layers, layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.61 B | 1.36 B | 0.4× |
| Lookup parameters (read by index, not by a matrix product) | 0.30 B, 49.7% | 0.65 B, 48.3% | −352 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/ouro.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 17,084 | 19,671 |
| Training throughput relative to Dense Baseline, same job | 0.78 | 0.78 |
| Median time per update, seconds | 7.67 | 6.66 |
| Peak memory per GPU, GiB | 88.8 | 58.1 |
| Model FLOPs utilisation | 54.6% | 62.8% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.22 T | 3.18 T | 1.01× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.62 G | 1.70 G | 0.95× |
| KV/index cache stored at 2,048 tokens of context, MiB | 117 | 276 | 0.42× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 117 | 276 | 0.42× |
| Growth of KV/index cache read per token of context | 36.0 KiB | 138.0 KiB | 0.261× |
| Decode arithmetic added per token of context, FLOPs | 37 k | 143 k | 0.26× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,523 | 3,710 | 0.9× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 † | 45,927 | 0.83× | 0.045 | 3.5 |
| 8 † | 51,689 | 0.80× | 0.317 | 16.0 |
| 64 | not measured | | | |

Logits are computed for the last position only, as a prompt needs. † With the logits of every position: this method's readout could not be reduced to the last position. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.53.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 10.3 | 1.00× | 1,829 |
| 8 | 10.3 | 1.01× | 1,829 |
| 64 | 10.5 | 0.99× | 1,829 |

With a cache to read, 64 rows are estimated at 18 ms per token at 2,048 tokens of context and 36 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 63% | shared model code |
| `ReferenceLM._block` | 12% | shared model code |
| `Block.forward` | 11% | shared model code |
| `MLP.forward` | 10% | shared model code |

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Scaling Latent Reasoning via Looped Language Models](https://arxiv.org/abs/2510.25741)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/ouro.json`, `results/runs/ouro.json`
