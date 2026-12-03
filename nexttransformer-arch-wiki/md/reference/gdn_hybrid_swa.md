# Hybrid GDN + MHA 1:1

> Alternating gated delta and full-attention blocks; the registered 2048-key window spans the whole 2K context.

`gdn_hybrid_swa` · family **hybrid** · 22 layers, FFN 6528 · 1.33 B parameters · training cost -0.542% from the anchor

## Mechanism

- Sliding-window causal MHA (window 2048: left window 2047 plus the current token) at one-based even layers 2, 4, ..., 22, with 12 query and 12 KV heads; GDN at one-based odd layers 1, 3, ..., 21. At sequence length 2048, the window reaches the first token from every query, equivalent to full causal MHA.
- GDN uses input-dependent scalar decay per head, delta-rule correction, length-4 causal convolutions, L2-normalized q/k, sigmoid beta, and gated normalized output. The fla_chunk64 backend uses FLA's equivalent chunked KDA kernel with a broadcast per-head gate.
- The native shell retains untied embeddings, ReLU-squared FFNs, RMSNorm, smear, backout, and learned residual/x0 coefficients. Native QK normalization and RoPE apply to SWA layers; the alternating even-layer VE rule places VE on all 11 SWA layers and on no GDN layer.
- Packed rows use native BOS best-fit packing. GDN state resets at each row boundary, not at every BOS; causal attention may cross document boundaries inside a row.
- Single-stage, from-scratch BF16 training uses the shared Muon+AdamW protocol: seed 42, 49.152B input tokens, 1,048,576 tokens per update, and 46,875 updates. CORE evaluates all 22 tasks at steps 8000, 16000, 24000, 32000, 40000, and 46875; periodic validation and independent final BPB remain separate.

A 22-layer, 1.330B-parameter hybrid alternating GDN and sliding-window attention (SWA) eleven times: 11 GDN layers at one-based odd layers and 11 SWA layers at even layers. The 1:1 layout follows the Gated DeltaNet H1 recipe (lit_gpt gated_delta_per_layer=2) with a registered 2048-token window, while the mixers and shared shell retain this repository's GDN and native attention adaptations. At the 2048-token training context, the 2048-key window (left window 2047 plus the current token) covers every causal key, so SWA layers compute full causal attention and this model evaluates a 1:1 GDN/global-attention alternation at 2K context. Width is 1536, with 12 heads of dimension 128, FFN width 6528, vocabulary 32768, and a 2048-token context. Blocks have independent weights; this is not a recursive or weight-tied model.

## Limits of this implementation

A repository adaptation of the Gated DeltaNet H1 1:1 GDN + SWA layout. Because the registered 2048-key sliding window equals the 2048-token training context, the window never truncates keys during 2K training or evaluation, making this run a 1:1 GDN/full-attention comparison rather than a sub-context local-window test. Unlike the official lit_gpt SWA, the attention layers retain native QK normalization and VE. The completed run used FLA for GDN and deterministic SDPA with FlashAttention disabled for SWA; do not infer FlashAttention throughput from this result. Theoretical training FLOPs include forward, backward, and optimizer work, not measured hardware speed. Single-seed 2K-context results do not establish statistical superiority, long-context quality, or inference memory/speed gains. BPB, CORE and per-run provenance belong in the associated run record; this card alone does not establish a matched run or an accepted full-Dense comparison. The recorded software source hashes reflect a launch-environment patch on top of the frozen training source while model and protocol hashes and cost proofs are identical; the patch diff, a separate 512-update pilot, and distributed fresh-process resume acceptance on the training cluster have not been evidenced. The submitted run completed; final acceptance remains subject to maintainer review.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6629 | 12 of 45 |
| CORE at update 46,875 | 33.66 | 13 of 45 |
| BPB against Dense Baseline | −0.0016 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9002 | 0.8434 | 0.8107 | 0.7899 | 0.7766 | 0.7640 | 0.6629 |
| Gap to Dense | −0.0007 | −0.0015 | −0.0018 | −0.0050 | −0.0059 | −0.0057 | −0.0016 |

Rank 12 at update 2,000, rank 12 at the end: **steady**. The learning-rate decay lowered BPB by 0.1011 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 14,720 | 4,157 | 3.5× |
| of which in the forward pass | 4,143 | 1,239 | 3.3× |
| Distinct operators | 41 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 4: backend, layers, mlp_width, sliding_window |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.33 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.60 B, 45.4% | 0.65 B, 48.3% | −50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/gdn_hybrid_swa.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 21,617 | 24,016 |
| Training throughput relative to Dense Baseline, same job | 0.99 | 0.94 |
| Median time per update, seconds | 6.06 | 5.46 |
| Peak memory per GPU, GiB | 89.8 | 77.9 |
| Model FLOPs utilisation | 67.9% | 75.4% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.16 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.61 G | 1.70 G | 0.95× |
| KV/index cache stored at 2,048 tokens of context, MiB | 132 | 276 | 0.48× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 132 | 276 | 0.48× |
| Growth of KV/index cache read per token of context | 66.0 KiB | 138.0 KiB | 0.478× |
| Fixed recurrent / conv state per row, MiB | 8.5 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 68 k | 143 k | 0.48× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 5,444 | 3,710 | 1.5× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 58,262 | 1.00× | 0.035 | 4.0 |
| 8 | 72,091 | 1.04× | 0.227 | 4.9 |
| 64 | 75,374 | 1.04× | 1.739 | 12.5 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 69,678 tokens per second at 64 rows (1.03× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.80.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 28.6 | 2.79× | 2,239 |
| 8 | 29.2 | 2.84× | 2,239 |
| 64 | 29.5 | 2.80× | 2,239 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 22.8 ms per token (2.27× the Dense Baseline). With a cache to read, 64 rows are estimated at 23 ms per token at 2,048 tokens of context and 23 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 35 ms per token at 2,048 tokens of context.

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
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/gdn_hybrid_swa.json`, `results/runs/gdn_hybrid_swa.json`
