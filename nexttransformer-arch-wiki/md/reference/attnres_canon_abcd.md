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

## Sources

- Paper: [Physics of Language Models: Part 4.1, Architecture Design and the Magic of Canon Layers](https://arxiv.org/abs/2512.17351)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/attnres_canon_abcd/__init__.py
- Records: `results/methods/attnres_canon_abcd.json`, `results/runs/attnres_canon_abcd.json`
