# Hardware capability

What one **NVIDIA H20** (the H20-3e variant, 140 GiB) attains on each class of primitive work, measured with the best kernel available for the class. An estimate of what a new kernel could reach should start from these numbers and not from the specification sheet: a kernel for a new architecture cannot be expected to beat the best existing kernel for the same class of work on the same GPU.

Measured 2026-12-02, PyTorch 2.9.1+cu128, CUDA 12.8, bfloat16 unless noted. The trainer's constant for this GPU is 148 TFLOP/s; fractions below are of that number.

## Matrix products

| Work | Precision | Attained, TFLOP/s | Fraction of the constant | Seconds per call |
|---|---|---:|---:|---:|
| FFN up, 16 rows of 2,048 tokens | bfloat16 | 139.6 | 0.94 | 4.43e-03 |
| FFN down, 16 rows of 2,048 tokens | bfloat16 | 137.9 | 0.93 | 4.48e-03 |
| attention projection, 16 rows of 2,048 tokens | bfloat16 | 137.3 | 0.93 | 1.13e-03 |
| readout to the vocabulary, 16 rows of 2,048 tokens | bfloat16 | 140.6 | 0.95 | 2.35e-02 |
| low-rank gate, rank 16 | bfloat16 | 53.5 | 0.36 | 3.01e-05 |
| FFN up, 64 rows of 2,048 tokens | bfloat16 | 141.8 | 0.96 | 1.74e-02 |
| FFN up, 1 token | bfloat16 | 1.6 | 0.01 | 1.14e-05 |
| FFN up, 8 tokens | bfloat16 | 13.2 | 0.09 | 1.15e-05 |
| FFN up, 64 tokens | bfloat16 | 99.3 | 0.67 | 1.22e-05 |
| FFN up, 512 tokens | bfloat16 | 125.7 | 0.85 | 7.69e-05 |
| FFN up, 4096 tokens | bfloat16 | 138.1 | 0.93 | 5.60e-04 |
| FFN up, 16 rows of 2,048 tokens | float32 | 31.2 | 0.21 | 1.98e-02 |
| FFN down, 16 rows of 2,048 tokens | float32 | 30.8 | 0.21 | 2.01e-02 |
| attention projection, 16 rows of 2,048 tokens | float32 | 30.3 | 0.20 | 5.10e-03 |
| low-rank gate, rank 16 | float32 | 8.5 | 0.06 | 1.90e-04 |
| FFN up, 1 token | float32 | 1.3 | 0.01 | 1.47e-05 |
| FFN up, 8 tokens | float32 | 3.7 | 0.02 | 4.11e-05 |
| FFN up, 64 tokens | float32 | 18.4 | 0.12 | 6.57e-05 |
| FFN up, 512 tokens | float32 | 27.1 | 0.18 | 3.56e-04 |
| FFN up, 4096 tokens | float32 | 30.5 | 0.21 | 2.53e-03 |
| per-head product, 192 matrices of 2,048 by 128 by 128 | bfloat16 | 128.7 | 0.87 | 1.00e-04 |
| FFN up with the weight cast from FP32 at every call, 16 rows of 2,048 tokens | bfloat16 | 140.7 | 0.95 | 4.40e-03 |

## Softmax attention

| Work | Forward, TFLOP/s | Forward and backward, TFLOP/s | Backward time over forward time | Bytes moved, GB/s | Seconds per forward |
|---|---:|---:|---:|---:|---:|
| causal attention, 16 rows of 2,048 tokens, 12 heads of 128 | 80.3  | 64.2  | 2.73  | 155 | 2.60e-03 |
| causal attention, 16 rows of 1,024 tokens, 12 heads of 128 | 70.8  | 54.7  | 2.87  | 273 | 7.37e-04 |
| causal attention, 64 rows of 2,048 tokens, 12 heads of 128 | 82.5  | – | – | 159 | 1.01e-02 |
| causal attention, 1 row of 2,048 tokens, 12 heads of 128 | 51.3  | 45.4  | 2.38  | 99 | 2.54e-04 |
| one query over a cache of 2,048 tokens, 1 row | – | – | – | 508 | 2.48e-05 |
| one query over a cache of 2,048 tokens, 64 rows | – | – | – | 678 | 1.19e-03 |
| one query over a cache of 8,192 tokens, 64 rows | – | – | – | 683 | 4.72e-03 |
| one query over a cache of 16,384 tokens, 8 rows | – | – | – | 1,248 | 6.45e-04 |

Arithmetic is counted as the cost ledger counts causal attention. The kernel is PyTorch's scaled dot-product attention; FlashAttention-3 was not available in this environment.

## Streaming passes, reductions, lookups, selection and convolution

| Class | Work | Attained | Note |
|---|---|---:|---|
| streaming | copy, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 3,663 GB/s |  |
| streaming | add two tensors into a third, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 3,954 GB/s |  |
| streaming | scale in place, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 3,736 GB/s |  |
| streaming | RMS norm, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 1,758 GB/s | reads once for the norm and once to scale in an unfused kernel |
| streaming | ReLU then square as two operators, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 3,517 GB/s | two passes; a fused kernel needs one |
| streaming | tanh, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 2,419 GB/s |  |
| streaming | sigmoid, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 2,497 GB/s |  |
| streaming | weighted sum of 8 tensors, one operator each, 100 MB activation (16 rows of 2,048 tokens, width 1,536) | 2,993 GB/s | each term makes a temporary; a fused kernel reads every source once and writes once |
| streaming | copy, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 3,781 GB/s |  |
| streaming | add two tensors into a third, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 3,906 GB/s |  |
| streaming | scale in place, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 3,884 GB/s |  |
| streaming | RMS norm, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 2,725 GB/s | reads once for the norm and once to scale in an unfused kernel |
| streaming | ReLU then square as two operators, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 3,564 GB/s | two passes; a fused kernel needs one |
| streaming | tanh, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 2,490 GB/s |  |
| streaming | sigmoid, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 2,379 GB/s |  |
| streaming | weighted sum of 4 tensors, one operator each, 1.6 GB activation (64 rows of 2,048 tokens, width 6,144) | 3,256 GB/s | each term makes a temporary; a fused kernel reads every source once and writes once |
| streaming | cast a 6,144 by 1,536 weight from FP32 to BF16 | 3,583 GB/s |  |
| streaming | copy 8 GiB | 3,813 GB/s |  |
| streaming | ReLU, square, scale and add in one compiled kernel, 16 rows of 2,048 tokens, width 6,144 | 4,142 GB/s | what a fused epilogue attains |
| streaming | the same four operators unfused | 1,230 GB/s | rate counted on the three tensors a fused kernel would touch |
| reduction | cross entropy over 32,768 logits for 32,768 tokens, FP32 | 1,269 GB/s |  |
| reduction | softmax over 32,768 logits for 32,768 tokens, FP32 | 2,154 GB/s |  |
| reduction | soft cap of the logits as three operators, FP32 | 1,327 GB/s |  |
| reduction | sum over the width, 100 MB activation | 1,649 GB/s |  |
| lookup and gather | embedding lookup, 32,768 rows of 1,536 from a 32,768-row table | 1,551 GB/s |  |
| lookup and gather | scatter-add of 32,768 rows of 1,536 into the table (embedding gradient) | 290 GB/s |  |
| lookup and gather | lookup of 262,144 rows of 256 from a 4-million-row table (2 GiB) | 798 GB/s |  |
| lookup and gather | gather 256 keys of 128 for each of 256 queries, 16 rows and 12 heads | 403 GB/s | rate counted on the gathered output |
| selection | top 256 of 2,048 scores for 32,768 queries | 87 GB/s |  |
| selection | top 256 of 8,192 scores for 64 queries (one decode step) | 26 GB/s |  |
| convolution | causal depthwise convolution over 4 positions, 16 rows of 2,048 tokens, 1,536 channels | 238 GB/s |  |
| convolution | causal depthwise convolution over 4 positions, 16 rows of 2,048 tokens, 6,144 channels | 239 GB/s |  |

A rate in GB/s counts the bytes of the tensors the work reads and writes.

## Chunked linear recurrences

| Work | Tokens per second | Seconds per call |
|---|---:|---:|
| scalar-decay linear attention, chunk kernel, 16 rows of 2,048 tokens | 50,254,128 | 6.52e-04 |
| gated delta rule, chunk kernel, 16 rows of 2,048 tokens | 15,400,987 | 2.13e-03 |

## Launching a kernel

| Work | Microseconds |
|---|---:|
| one tiny operator issued from Python (eager) | 4.44 |
| one RMS norm of a single token issued from Python (eager) | 6.87 |
| one FFN-up product for a single token issued from Python (eager) | 12.06 |
| one tiny kernel replayed from a captured graph | 1.03 |

## Reading it

- **Large matrix products run at 137 to 141 TFLOP/s, 93% to 95% of the constant.** They are the one class that comes close to the specification. In FP32 the same products reach about 31 TFLOP/s.
- **Below about 64 tokens a matrix product costs the same 11 µs whatever its size**: the time is the launch and the read of the weight, not arithmetic. That is the regime of decoding one row.
- **Attention attains 80 TFLOP/s forward, 54% of the constant**, and its backward takes 2.7 times the forward.
- **A streaming pass moves about 3.8 TB/s.** Four elementwise operators fused into one kernel attain 4,142 GB/s on the tensors they touch; the same four issued one by one, 1,230 GB/s: fusion is worth a factor of 3.4 here.
- **The library's depthwise convolution moves 239 GB/s, 16 times less than a streaming pass.** A convolution over four positions is a stencil and could be written as one pass.
- **Selection is the slowest class**: top-k reads 87 GB/s.
- **A kernel issued from Python costs 4.4 µs; replayed from a captured graph, 1.0 µs.**

## How it was measured

- One GPU, nothing else running on it; each number is the median of seven timed repeats after two warm-up calls, with enough calls between two synchronisations to last about 0.4 s.
- Shapes are those of the reference model: width 1,536, FFN width 6,144, 12 heads of 128, 32,768 tokens in the vocabulary, micro-batches of 16 rows of 2,048 tokens.
- The script is `capability.py` beside the wiki's sources; rerun it for another GPU model before using the ceiling estimates there.
