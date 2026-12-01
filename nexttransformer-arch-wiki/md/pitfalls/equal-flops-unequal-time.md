# Equal FLOPs is not equal time

> Symptom: two designs within 1% of the cost anchor are treated as equally expensive to train and to serve.

## What happens
The protocol fixes training FLOPs per token. Parameters, memory and speed are reported, not controlled. Matrix
products are over 99% of the FLOPs of every method, so the composition of the FLOPs does not separate designs. The
number of operators that have to run does.

| Method | Training cost from the anchor | Operator calls in one update | × Dense | Lookup parameters vs Dense |
|---|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | +0.05% | 4,157 | 1.0 | +0 M |
| [Standard Residual](../reference/residual_standard.md) | +0.04% | 3,819 | 0.9 | +0 M |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | +0.16% | 7,336 | 1.8 | +0 M |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | +0.49% | 14,352 | 3.5 | +0 M |
| [Hydra](../reference/hydra.md) | +0.64% | 18,745 | 4.5 | +436 M |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | +0.04% | 29,397 | 7.1 | +0 M |
| [Kimi Delta Attention · KDA](../reference/kda.md) | +0.43% | 26,881 | 6.5 | +0 M |
| [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | +0.67% | 21,865 | 5.3 | +0 M |
| [Mixture of Block Attention · MoBA](../reference/moba.md) | +0.02% | 14,020 | 3.4 | +50 M |
| [Native Sparse Attention · NSA](../reference/nsa.md) | −0.87% | 67,168 | 16.2 | +0 M |

## Evidence that it shows up in time
- MoE track, measured on one harness: mHC has 0.91% more training FLOPs and 0.67 of the baseline's throughput.
- Arena v1: AttnRes-Canon took 1.66 times the time per update of AttnRes at 0.48% more audited FLOPs, without a
  fused kernel.
- On the reference hardware the depth-attention trunk with Canon layers trains at about half the speed of the Dense Baseline at equal FLOPs; see [measured training cost](../tables/measured.md).

## What to do
- Read [the complexity table](../tables/complexity.md) for a candidate's parent before building on it.
- Between candidates whose quality gap is inside the noise, prefer the one with fewer operator calls, fewer added
  parameters and less source.
- A design that needs a fused kernel to be fast should say so in its proposal; the operator count is taken from the
  backend the cost proof traced.

## Related

- [Complexity and static cost](../tables/complexity.md)
- [Reference hardware](../tables/reference-hardware.md)
- [Lookup tables are free parameters](free-lookup-parameters.md)
- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)
