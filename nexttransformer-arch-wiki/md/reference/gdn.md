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

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Gated Delta Networks: Improving Mamba2 with Delta Rule](https://arxiv.org/abs/2412.06464)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/gdn.json`, `results/runs/gdn.json`
