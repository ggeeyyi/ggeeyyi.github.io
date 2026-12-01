# Reference hardware

Measured speed and memory are reported on one machine type: **NVIDIA H20** (the H20-3e variant, 140 GiB per GPU), the hardware the formal runs of the Arena entries were trained on.

## What is measured

| Metric | How |
|---|---|
| Training throughput, tokens per second per GPU | the reference trainer's bounded run, `python -m nexttransformer.train --smoke-steps 17`, at the formal global batch of 1,048,576 tokens |
| Training throughput relative to Dense Baseline | the method's throughput divided by the Dense Baseline's, measured in the same session on the same node |
| Median step time | the median `step_seconds` of the trainer's own per-update events, after 5 warm-up updates |
| Peak memory per GPU | the trainer's `peak_memory_bytes` |
| Model FLOPs utilisation | audited FLOPs per token × tokens per second, divided by the GPUs' peak FLOPs per second |
| Decode throughput and prefill latency | no tool in the repository yet; to be defined |

## Settings to record with every number

- GPU model and count. Eight GPUs match the protocol's data-parallel size.
- Micro-batch per GPU and accumulation steps, the compile setting, the precision, and the PyTorch and CUDA versions.
- Warm-up and measured updates: 5 and 12.
- The execution path: the default one, or `--speedups exact`, which fuses shared components and reproduces the default bit for bit.
- The environment of the formal runs: the same locked dependencies and settings.

## Status

6 of 50 methods measured for training; see [measured training cost](measured.md). A method's page says so until a record exists. The MoE track measures throughput with its own harness on other GPUs; those numbers are on the multi-stream residual pattern page.
