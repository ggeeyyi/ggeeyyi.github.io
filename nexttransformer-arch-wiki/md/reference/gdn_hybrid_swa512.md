# Hybrid GDN + SWA

> Alternating gated delta blocks and 512-key sliding-window attention at 2K context.

`gdn_hybrid_swa512` · family **hybrid** · 24 layers, FFN 6016 · 1.40 B parameters · training cost +0.290% from the anchor

## Mechanism

- GDN at one-based odd layers and SWA at even layers, repeated twelve times. SWA uses a left window of 511 plus the current token.
- GDN uses input-dependent scalar decay per head, delta-rule correction, length-4 causal convolutions, L2-normalized q/k, sigmoid beta and gated normalized output. The fla_chunk64 backend uses the chunked KDA kernel with a broadcast per-head gate.
- The native shell retains untied embeddings, ReLU-squared FFNs, RMSNorm, smear, backout and learned residual/x0 coefficients. SWA retains QK normalization, RoPE and the native value-embedding placement.
- Formal training from random initialization used seed 42, 49.152B input tokens, 46,875 updates and the common Muon+AdamW recipe. All 189 validation events and six complete CORE-22 evaluations are included.

H03-SWA512 uses 24 independent layers alternating 12 GDN and 12 sliding-window attention blocks. Each attention query sees up to 512 keys, including itself. Width is 1536, with 12 heads of dimension 128, FFN width 6016, a 32768-token vocabulary, and a 2048-token training context. This is a completed configuration of the frozen gdn_hybrid_swa implementation.

## Limits of this implementation

Single-seed, 2K-context result from frozen source revision 4926c5de832968957cd84411b1fa24ca0ada81c4. The 2048-window result uses 22 layers and FFN width 6528, while this 512-window result uses 24 layers and FFN width 6016, so their difference also includes depth and FFN changes. Training used FLA for GDN and deterministic SDPA with FlashAttention disabled for SWA. CORE used a site CUDA-graph evaluation wrapper with original-shape forward checks; its source and validation evidence are archived with the run. Timing includes site pacing. The results cover the fixed 2K protocol; long-context quality and deployment speed require separate measurements.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6638 | 14 of 45 |
| CORE at update 46,875 | 33.09 | 19 of 45 |
| BPB against Dense Baseline | −0.0007 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9048 | 0.8489 | 0.8148 | 0.7922 | 0.7787 | 0.7655 | 0.6638 |
| Gap to Dense | +0.0039 | +0.0040 | +0.0023 | −0.0026 | −0.0038 | −0.0042 | −0.0007 |

Rank 21 at update 2,000, rank 14 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1017 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 16,009 | 4,157 | 3.9× |
| of which in the forward pass | 4,517 | 1,239 | 3.6× |
| Distinct operators | 41 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 4: backend, layers, mlp_width, sliding_window |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.40 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.6% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/runs/gdn_hybrid_swa512/proofs/gdn_hybrid_swa.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 17,623 | 19,306 |
| Training throughput relative to Dense Baseline, same job | 0.81 | 0.76 |
| Median time per update, seconds | 7.44 | 6.79 |
| Peak memory per GPU, GiB | 94.1 | 82.2 |
| Model FLOPs utilisation | 55.8% | 61.1% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.56 G | 1.70 G | 0.92× |
| KV/index cache stored at 2,048 tokens of context, MiB | 36 | 276 | 0.13× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 36 | 276 | 0.13× |
| Growth of KV/index cache read per token of context | 0.0 KiB | 138.0 KiB | 0.000× |
| Fixed recurrent / conv state per row, MiB | 9.3 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 5,934 | 3,710 | 1.6× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 48,082 | 0.82× | 0.043 | 4.2 |
| 8 | 58,311 | 0.84× | 0.281 | 5.2 |
| 64 | 60,477 | 0.83× | 2.167 | 12.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 56,874 tokens per second at 64 rows (0.84× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.57.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 31.3 | 3.05× | 2,441 |
| 8 | 31.5 | 3.07× | 2,441 |
| 64 | 32.1 | 3.04× | 2,441 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 17.3 ms per token (1.70× the Dense Baseline). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 43 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 23% | shared model code |
| `_gdn_chunks` | 23% | shared model code |
| `LinearMixer.forward` | 16% | shared model code |
| `ReferenceLM._block` | 8% | shared model code |
| `Block.forward` | 7% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/4926c5de832968957cd84411b1fa24ca0ada81c4/nexttransformer/models/lm.py
- Records: `results/methods/gdn_hybrid_swa512.json`, `results/runs/gdn_hybrid_swa512.json`
