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
- Records: `results/methods/gdn_hybrid.json`, `results/runs/gdn_hybrid.json`
