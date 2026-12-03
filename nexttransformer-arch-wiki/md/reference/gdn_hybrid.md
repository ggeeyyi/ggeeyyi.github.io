# Hybrid GDN + MHA 3:1

> Three gated delta blocks, then one full-attention block.

`gdn_hybrid` · family **hybrid** · 24 layers, FFN 5760 · 1.40 B parameters · training cost +0.672% from the anchor

## Mechanism

- Full causal MHA at one-based layers 4, 8, 12, 16, 20, and 24, with 12 query and 12 KV heads; all other layers use GDN.
- GDN uses input-dependent scalar decay per head, delta-rule correction, length-4 causal convolutions, L2-normalized q/k, sigmoid beta, and gated normalized output. The fla_chunk64 backend uses FLA's equivalent chunked KDA kernel with a broadcast per-head gate.
- The native shell retains untied embeddings, ReLU-squared FFNs, RMSNorm, smear, backout, and learned residual/x0 coefficients. Native QK normalization and RoPE apply to MHA; VE is present at one-based even layers, including every MHA layer.
- Packed rows use native BOS best-fit packing. GDN state resets at each row boundary, not at every BOS; causal attention may cross document boundaries inside a row.
- Single-stage, from-scratch BF16 training uses the shared Muon+AdamW protocol: seed 42, 49.152B input tokens, 1,048,576 tokens per update, and 46,875 updates. CORE evaluates all 22 tasks at steps 8000, 16000, 24000, 32000, 40000, and 46875; periodic validation and independent final BPB remain separate.

A 24-layer, 1.399B-parameter hybrid repeating GDN, GDN, GDN, full causal MHA six times: 18 GDN layers and 6 MHA layers. The 3:1 layout follows Qwen3-Next, while the mixers and shared shell retain this repository's GDN and native MHA adaptations. Width is 1536, with 12 heads of dimension 128, FFN width 5760, vocabulary 32768, and a 2048-token context. Blocks have independent weights; this is not a recursive or weight-tied model.

## Limits of this implementation

A repository adaptation of the Qwen3-Next 3:1 layout, not a reproduction of its gated-attention, GQA, partial-RoPE, or MoE architecture, and not the Gated DeltaNet paper's H1/H2 hybrid. The completed run used FLA for GDN and deterministic SDPA with FlashAttention disabled for MHA; do not infer FlashAttention throughput from this result. Theoretical training FLOPs include forward, backward, and optimizer work, not measured hardware speed. Single-seed 2K-context results do not establish statistical superiority, long-context quality, or inference memory/speed gains. BPB, CORE and per-run provenance belong in the associated run record; this card alone does not establish a matched run or an accepted full-Dense comparison. A separate 512-update pilot and distributed fresh-process resume acceptance on the training cluster have not been evidenced. The submitted run completed; final acceptance remains subject to maintainer review.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6620 | 10 of 45 |
| CORE at update 46,875 | 33.37 | 16 of 45 |
| BPB against Dense Baseline | −0.0025 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9000 | 0.8442 | 0.8102 | 0.7890 | 0.7753 | 0.7608 | 0.6620 |
| Gap to Dense | −0.0009 | −0.0007 | −0.0023 | −0.0058 | −0.0072 | −0.0089 | −0.0025 |

Rank 9 at update 2,000, rank 10 at the end: **steady**. The learning-rate decay lowered BPB by 0.0988 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 21,865 | 4,157 | 5.3× |
| of which in the forward pass | 6,131 | 1,239 | 4.9× |
| Distinct operators | 41 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: backend, layers, mlp_width |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.40 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.8% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/gdn_hybrid.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 20,546 | 22,348 |
| Training throughput relative to Dense Baseline, same job | 0.94 | 0.88 |
| Median time per update, seconds | 6.38 | 5.87 |
| Peak memory per GPU, GiB | 101.6 | 89.7 |
| Model FLOPs utilisation | 65.3% | 71.0% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.01× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.60 G | 1.70 G | 0.94× |
| KV/index cache stored at 2,048 tokens of context, MiB | 72 | 276 | 0.26× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 72 | 276 | 0.26× |
| Growth of KV/index cache read per token of context | 36.0 KiB | 138.0 KiB | 0.261× |
| Fixed recurrent / conv state per row, MiB | 14.0 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 37 k | 143 k | 0.26× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 6,972 | 3,710 | 1.9× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 49,765 | 0.85× | 0.041 | 4.2 |
| 8 | 70,874 | 1.02× | 0.231 | 5.2 |
| 64 | 74,137 | 1.02× | 1.768 | 13.1 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 68,663 tokens per second at 64 rows (1.02× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.35.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 38.0 | 3.70× | 2,663 |
| 8 | 38.3 | 3.73× | 2,663 |
| 64 | 38.8 | 3.68× | 2,663 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 32.0 ms per token (3.18× the Dense Baseline). With a cache to read, 64 rows are estimated at 32 ms per token at 2,048 tokens of context and 32 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 41 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `_gdn_chunks` | 29% | shared model code |
| `LinearMixer.forward` | 22% | shared model code |
| `CausalSelfAttention.forward` | 10% | shared model code |
| `CausalDepthwise.forward` | 7% | shared model code |
| `ReferenceLM._block` | 7% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/gdn_hybrid.json`, `results/runs/gdn_hybrid.json`
