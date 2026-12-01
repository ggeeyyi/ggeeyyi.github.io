# Reference hardware

Measured speed and memory are reported on one machine type: **NVIDIA H200** (141 GiB per GPU).

## What is measured

| Metric | How |
|---|---|
| Training throughput, tokens per second per GPU | `python -m nexttransformer.native.benchmark` at the formal global batch of 1,048,576 tokens |
| Training throughput relative to Dense Baseline | the method's throughput divided by the Dense Baseline's, measured in the same session on the same node |
| Median step time | the benchmark's `median_step_seconds` |
| Peak memory per GPU | the benchmark's peak allocated and reserved bytes |
| Model FLOPs utilisation | audited FLOPs per token × tokens per second, divided by the GPUs' peak FLOPs per second |
| Decode throughput and prefill latency | no tool in the repository yet; to be defined |

## Settings to record with every number

- GPU model and count. Eight GPUs match the protocol's data-parallel size.
- Micro-batch per GPU and accumulation steps, the compile setting, the precision, and the PyTorch and CUDA versions.
- Warm-up and measured updates. The benchmark's defaults are 5 and 12.
- Whether a fused kernel was used for the mixer.

## Status

0 of 50 methods measured. A method's page shows "not measured" until a record exists. The MoE track measures throughput with its own harness on GPUs of the same memory size; those numbers are on the multi-stream residual pattern page.
