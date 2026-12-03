# Block AttnRes with Canon layers A–D

> AttnRes's learned depth mixture, plus short causal convolutions on every sublayer input, on q, k, v and in the MLP.

`attnres_canon_abcd` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.337% from the anchor

## Mechanism

- Block AttnRes trunk: 8 depth groups, one zero-initialized pseudo-query per sublayer and for the readout
- Canon-A/C: a 4-tap causal depthwise convolution with a residual on every attention and FFN input
- Canon-B on q, k, v and Canon-D on the 6144-wide MLP hidden; all Canon weights start at zero

Block AttnRes (8 groups of 3,3,3,3,3,3,3,2 blocks) with Canon layers at all four positions: a causal depthwise convolution over the last four tokens, added to its input, on every sublayer input after the depth read (A, C), on q, k and v before rotary embedding and QK-norm (B), and on the MLP hidden before the squared ReLU (D). Canon weights start at zero, so the model starts as attnres. The 138 Canon layers (six per block) add 1,271,808 parameters; calibrated to +0.337% of the shared budget at 23 layers / FFN 6144.

## Limits of this implementation

Found by an LLM agent with NextT-Gym in arena v1 (involvement L2) and selected on the dev split at a 2,000-update prefix with one seed; no formal run yet, so it has no published result. The gym's selection measured −0.00212 BPB against attnres at that prefix; gaps that small may change after the learning-rate decay of a full run. The Canon layers are eager PyTorch depthwise convolutions without fused kernels: in the gym trainer one update took 1.47 times attnres's time, a property of this implementation rather than of the method. Parameters, memory and speed are outcomes, not controls.

## Result

No audited final result under the reference protocol.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 10,510 | 4,157 | 2.5× |
| of which in the forward pass | 2,412 | 1,239 | 1.9× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | 112 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/arena-v1-stage3-20261103/attnres_canon_abcd.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 13,150 | 13,555 |
| Training throughput relative to Dense Baseline, same job | 0.60 | 0.54 |
| Median time per update, seconds | 9.97 | 9.67 |
| Peak memory per GPU, GiB | 101.2 | 89.2 |
| Model FLOPs utilisation | 41.7% | 42.9% |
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
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 9,077 | 3,710 | 2.4× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 31,679 | 0.54× | 0.065 | 4.1 |
| 8 | 37,143 | 0.53× | 0.441 | 5.4 |
| 64 | 38,494 | 0.53× | 3.405 | 16.3 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 36,981 tokens per second at 64 rows (0.55× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 6.21.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 26.0 | 2.53× | 4,880 |
| 8 | 26.3 | 2.56× | 4,880 |
| 64 | 26.8 | 2.54× | 4,880 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 65 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `depth_attention` | 44% | shared model code |
| `CanonAttention.forward` | 27% | the method's plugin |
| `Canon.forward` | 12% | the method's plugin |
| `CanonAttnRes._ordinary_hidden` | 9% | the method's plugin |
| `CanonAttnRes._attention_branch` | 4% | shared model code |

## Sources

- Paper: [Physics of Language Models: Part 4.1, Architecture Design and the Magic of Canon Layers](https://arxiv.org/abs/2512.17351)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/attnres_canon_abcd/__init__.py
- Records: `results/methods/attnres_canon_abcd.json`, `results/runs/attnres_canon_abcd.json`
