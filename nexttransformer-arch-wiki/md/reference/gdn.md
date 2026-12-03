# Gated DeltaNet · GDN

> Shrink the memory with one gate per head, then correct it.

`gdn` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost +0.317% from the anchor

## Mechanism

- S ← α(I − βkkᵀ)S + βkvᵀ with one α per head and token
- log α = −exp(A_log)·softplus(W_a x + dt_bias); conv + SiLU, L2 q/k, sigmoid β
- Output RMSNorm × gain × SiLU gate; FLA chunk kernels

A scalar, input-dependent forget gate per head (the Mamba2 form) decays the state before a delta-rule correction. Gate parameters follow the FLA layer's initialization. The training kernel broadcasts the head gate through FLA's chunked KDA kernel, which is mathematically identical.

## Limits of this implementation

Pure GDN, without the hybrid attention layers of the GDN-H1/H2 or Qwen3-Next models. On Hopper with Triton 3.5 the dedicated GDN kernel is guarded off (FLA #640), so the equivalent KDA kernel with a broadcast gate is used.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6673 | 26 of 45 |
| CORE at update 46,875 | 30.55 | 34 of 45 |
| BPB against Dense Baseline | +0.0028 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9193 | 0.8605 | 0.8224 | 0.7987 | 0.7826 | 0.7670 | 0.6673 |
| Gap to Dense | +0.0184 | +0.0156 | +0.0099 | +0.0039 | +0.0001 | −0.0027 | +0.0028 |

Rank 29 at update 2,000, rank 26 at the end: **steady**. The learning-rate decay lowered BPB by 0.0997 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 26,605 | 4,157 | 6.4× |
| of which in the forward pass | 7,426 | 1,239 | 6.0× |
| Distinct operators | 40 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: backend, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.4% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/gdn.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 20,629 | 21,964 |
| Training throughput relative to Dense Baseline, same job | 0.94 | 0.86 |
| Median time per update, seconds | 6.35 | 5.97 |
| Peak memory per GPU, GiB | 108.2 | 96.3 |
| Model FLOPs utilisation | 65.3% | 69.6% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.55 G | 1.70 G | 0.92× |
| KV/index cache stored at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| Growth of KV/index cache read per token of context | 0.0 KiB | 138.0 KiB | 0.000× |
| Fixed recurrent / conv state per row, MiB | 17.9 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 7,689 | 3,710 | 2.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 43,274 | 0.74× | 0.047 | 4.2 |
| 8 | 72,325 | 1.04× | 0.227 | 5.2 |
| 64 | 75,814 | 1.04× | 1.729 | 13.1 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 70,019 tokens per second at 64 rows (1.04× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.47.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 45.2 | 4.41× | 2,772 |
| 8 | 46.0 | 4.48× | 2,772 |
| 64 | 47.7 | 4.52× | 2,772 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 34.3 ms per token (3.41× the Dense Baseline). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 47 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `_gdn_chunks` | 34% | shared model code |
| `LinearMixer.forward` | 27% | shared model code |
| `CausalDepthwise.forward` | 8% | shared model code |
| `_to_chunks` | 7% | shared model code |
| `ReferenceLM._block` | 6% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/gdn.json`, `results/runs/gdn.json`
