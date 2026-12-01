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

## Sources

- Paper: [Physics of Language Models: Part 4.1, Architecture Design and the Magic of Canon Layers](https://arxiv.org/abs/2512.17351)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/attnres_canon_abcd/__init__.py
- Records: `results/methods/attnres_canon_abcd.json`, `results/runs/attnres_canon_abcd.json`
