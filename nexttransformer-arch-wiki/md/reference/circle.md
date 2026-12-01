# Circle Loop

> After the first circuit, every block becomes an exit.

`circle` · family **looped** · 15 layers · 0.93 B parameters · training cost +0.083% from the anchor

## Mechanism

- 3 prelude + 9 core blocks + 3 coda, with 9–27 in-loop block executions
- A target average core depth of 17.5; state-change features and unfolded-position biases inform halting
- Exited states freeze and stop providing in-loop KV; the coda reunites all tokens

A block-level computation-allocation method. All tokens complete the first circuit. A shared halter then uses the current state and its change to decide whether to continue, executing later core steps only for surviving tokens.

## Limits of this implementation

Differs from the earlier Circle-ST design that retained KV from exited tokens. Incremental KV-cache decoding is not implemented.

## Result

No audited final result under the reference protocol.

## Complexity and static cost

No per-operator cost record or admitted configuration for this method in the repository.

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

- Circle Loop · method specification
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/circle.py
- Records: `results/methods/circle.json`, `results/runs/circle.json`
