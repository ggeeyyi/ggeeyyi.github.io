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

Reference hardware: **NVIDIA H200**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Value |
|---|---:|
| Training throughput, tokens per second per GPU | not measured |
| Training throughput relative to Dense Baseline, same machine | not measured |
| Median step time at the formal batch, seconds | not measured |
| Peak memory per GPU, GiB | not measured |
| Model FLOPs utilisation | not measured |
| Decode throughput, tokens per second (batch 1 and 64) | not measured |
| Prefill latency at 2,048 tokens, seconds | not measured |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/gdn_hybrid_swa.json`, `results/runs/gdn_hybrid_swa.json`
