# Measured training cost

Training speed and memory on the reference hardware, **NVIDIA H20**, for the methods measured so far. All of them are within 1% of the same audited training FLOPs.

| Method | Final BPB rank | Tokens per second per GPU | Against Dense | Seconds per update | Peak memory, GiB | Utilisation of FLOPs | With exact speedups, against Dense | Operator calls against Dense |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 17 | 21,825 | 1.00 | 6.01 | 75.0 | 68.9% | 1.00 | 1.0× |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 6 | 13,413 | 0.61 | 9.77 | 116.3 | 42.4% | 0.57 | 7.1× |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 3 | 11,644 | 0.53 | 11.26 | 101.3 | 36.9% | 0.47 | 3.5× |
| [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | 4 | 11,543 | 0.53 | 11.36 | 103.4 | 36.6% | 0.47 | 3.6× |
| [MSAR](../reference/msar.md) | 5 | 10,846 | 0.51 | 12.08 | 114.0 | 34.6% | 0.47 | 3.3× |
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 2 | 10,528 | 0.48 | 12.45 | 106.7 | 33.5% | 0.42 | 3.6× |
| [Hydra](../reference/hydra.md) | 1 | 10,383 | 0.48 | 12.62 | 109.7 | 33.0% | 0.42 | 4.5× |

## How it was measured

- 1 × NVIDIA H20-3e (140 GiB), 8 micro-batches of 8 rows per GPU and update, one GPU's share of the formal update, bfloat16, the formal data stream, 12 updates after 5 warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. It ran out of memory at 16 rows per micro-batch.
- 8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, 12 updates after 5 warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.
- The numbers come from the reference trainer's own per-update events in a bounded run (`--smoke-steps 17`); medians over 12 updates.
- One GPU and eight GPUs agree: per-GPU throughput of the same method differs by 1% to 2% between the two settings.
- Two runs of the Dense Baseline in the same job differ by less than 0.3%.

## Reading it

- Equal FLOPs are far from equal time. The depth-attention trunk with Canon layers trains at about half the speed of the Dense Baseline and needs about 26 GiB more memory per GPU; the two entries with a hashed memory are slower still.
- The exact speedups help the Dense Baseline most, so every other method falls further behind it on that path.
- Operator calls point in the right direction but do not order the methods: mHC has the most calls and is faster than the depth-attention models.
- Prefill is measured for every method on the [inference cost](inference.md) page, and decode for four methods on [measured decode cost](decode.md).
