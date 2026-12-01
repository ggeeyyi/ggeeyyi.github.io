# Hydra

> A deeper, narrower AttnRes-Canon trunk that reads a hashed bigram and trigram memory as one more depth source.

`hydra` · family **others** · 27 layers, FFN 4608 · 1.78 B parameters · training cost +0.640% from the anchor

## Mechanism

- AttnRes-Canon trunk at 27 layers and FFN 4608: zero-initialized pseudo-queries over the embedding and every block output, 4-tap Canon-A/B/C/D
- Hashed n-gram memory: trailing bigram and trigram, two hashes each, four 256-column tables with distinct prime row counts, concatenated, RMS-normalized and projected by a zero-initialized matrix
- The projected memory is one more depth source: each sublayer and the final readout weight it per token; it is never added to the input

The AttnRes-Canon trunk (Full AttnRes, one group per block, with 4-tap Canon layers A–D) at 27 layers and FFN 4608 instead of 23 and 6144, with a hashed n-gram memory. Each position hashes its trailing bigram and trigram, with two hashes each, into four embedding tables of 256 columns whose row counts are distinct primes just below 327,680; the four lookups are concatenated, RMS-normalized and projected to the model width by one zero-initialized matrix. The projected vector is not added to the input: it is one more source of the depth attention, so every sublayer's pseudo-query and the final readout weight it per token. The tables hold 335,525,888 of the 1,780,828,720 parameters, the projection 1,572,864 and the 162 Canon layers 1,327,104; calibrated to +0.640% of the shared budget.

## Limits of this implementation

Found by an LLM agent (Claude Opus 5.5) with NextT-Gym in Arena v2 (involvement L0) and selected on the dev split at a 6,000-update prefix with one seed: 0.77636 dev BPB, level with its 23-layer sibling (0.77634); the agent's reproduction of AttnRes-Canon was trained to 2,000 updates only (0.80791, against 0.80610 for this model). At 46,875 updates the formal run measured −0.00277 periodic validation BPB and +1.05 CORE ×100 against AttnRes-Canon, and +0.29 CORE ×100 against MSAR. These are single-seed observations. The lookup tables hold about a fifth of the parameters but add no matrix arithmetic, so the parameter count is not comparable with methods that spend the same FLOPs on dense weights. The Canon layers are eager PyTorch depthwise convolutions without fused kernels. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6550 | 1 of 45 |
| CORE at update 46,875 | 37.04 | 1 of 45 |
| BPB against Dense Baseline | −0.0095 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8985 | 0.8387 | 0.8046 | 0.7843 | 0.7707 | 0.7564 | 0.6550 |
| Gap to Dense | −0.0025 | −0.0061 | −0.0079 | −0.0106 | −0.0118 | −0.0133 | −0.0095 |

Rank 2 at update 2,000, rank 1 at the end: **steady**. The learning-rate decay lowered BPB by 0.1014 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 18,745 | 4,157 | 4.5× |
| of which in the forward pass | 4,547 | 1,239 | 3.7× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | 306 | built in |  |
| Settings changed from Dense Baseline | 2: layers, mlp_width |  |  |
| Declared plugin options | 14 |  |  |
| Parameters | 1.78 B | 1.36 B | 1.3× |
| Lookup parameters (read by index, not by a matrix product) | 1.09 B, 61.2% | 0.65 B, 48.3% | +436 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/hydra-20261121/hydra.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 10,383 | 10,671 |
| Training throughput relative to Dense Baseline, same job | 0.48 | 0.42 |
| Median time per update, seconds | 12.62 | 12.28 |
| Peak memory per GPU, GiB | 109.7 | 99.6 |
| Model FLOPs utilisation | 33.0% | 33.9% |
| GPU utilisation during the measured updates | 100% | 100% |
| Decode throughput and prefill latency | not measured | not measured |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, 12 updates after 5 warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Design patterns

- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)

## Sources

- Paper: [Over-Tokenized Transformer: Vocabulary is Generally Worth Scaling](https://arxiv.org/abs/2501.16975)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/hydra/__init__.py
- Records: `results/methods/hydra.json`, `results/runs/hydra.json`
