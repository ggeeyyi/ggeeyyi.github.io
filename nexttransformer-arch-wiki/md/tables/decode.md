# Measured decode cost

No published method can decode incrementally through the repository: the shared backbone has a key/value cache path, but the reference model accepts no cache, and generation reruns the whole prefix for every new token. To see what decoding costs, and whether the static figures predict it, four methods were given a token-by-token decoder written against their own modules: [Dense Baseline](../reference/dense_full.md), [AttnRes-Canon](../reference/attnres_full_canon_abcd.md), [Kimi Delta Attention · KDA](../reference/kda.md), [DeepSeek Sparse Attention · DSA](../reference/dsa.md).

## What each decoder carries from one token to the next

| Method | State | Bytes per row at 2,048 tokens of context, MiB | Growth |
|---|---|---:|---|
| Dense Baseline | keys and values of every layer and token | 283 | linear in context |
| AttnRes-Canon | the same cache, plus the last three inputs of every Canon layer; the depth reads mix values of the current position and need no state | 284 | linear in context |
| Kimi Delta Attention · KDA | one 128 × 128 matrix per head and layer in FP32, plus the last three inputs of three convolutions per layer | 18 | none |
| DeepSeek Sparse Attention · DSA | keys and values of every token, plus one 128-dimensional index key per layer and token | 282 | linear in context |

## Milliseconds per decoded token

1 row:

| Context, tokens | Dense Baseline | AttnRes-Canon | Kimi Delta Attention · KDA | DeepSeek Sparse Attention · DSA |
|---:|---:|---:|---:|---:|
| 512 | 10.8 | 39.6 | 22.4 | 29.7 |
| 2,048 | 10.8 | 38.7 | 21.7 | 29.4 |
| 8,192 | 10.7 | 38.8 | 21.7 | 29.3 |
| 16,384 | 10.7 | 38.8 | 21.8 | 29.9 |

8 rows:

| Context, tokens | Dense Baseline | AttnRes-Canon | Kimi Delta Attention · KDA | DeepSeek Sparse Attention · DSA |
|---:|---:|---:|---:|---:|
| 512 | 10.8 | 39.5 | 22.3 | 29.6 |
| 2,048 | 10.8 | 39.4 | 22.3 | 30.0 |
| 8,192 | 12.6 | 39.5 | 22.2 | 29.9 |
| 16,384 | 19.9 | 39.4 | 22.3 | 29.7 |

64 rows:

| Context, tokens | Dense Baseline | AttnRes-Canon | Kimi Delta Attention · KDA | DeepSeek Sparse Attention · DSA |
|---:|---:|---:|---:|---:|
| 512 | 13.2 | 39.8 | 22.9 | 30.6 |
| 2,048 | 33.6 | 44.8 | 22.9 | 31.3 |
| 8,192 | 115.0 | 126.1 | 23.0 | 35.6 |
| 16,384 | out of memory | out of memory | 22.9 | out of memory |

## Does the static estimate predict it

A step cannot finish before the CPU has issued every operator, nor before the GPU has done the work. The model below has three constants, all fitted on the Dense Baseline alone, and is then applied to the other three methods:

- 5.2 µs per operator call;
- arithmetic outside attention at 10.9 TFLOP per second;
- attention over cached tokens at 0.84 TFLOP per second, 13 times dearer per FLOP, because it is a read of the cache and not arithmetic.

Predicted time is the larger of the CPU term and the GPU term.

| Method | Predicted over measured, median | Range over all batch sizes and contexts | Time against Dense at 1 row | Measured calls against Dense | One-token calls of the static trace against Dense |
|---|---:|---:|---:|---:|---:|
| Dense Baseline | 1.00 | 0.85 to 1.17 | 1.00 | 1.00 | 1.00 |
| AttnRes-Canon | 1.18 | 0.77 to 1.21 | 3.57 | 4.34 | 3.68 |
| Kimi Delta Attention · KDA | 0.94 | 0.92 to 0.97 | 2.00 | 1.96 | 2.02 |
| DeepSeek Sparse Attention · DSA | 0.86 | 0.72 to 0.88 | 2.71 | 2.40 | 2.41 |

## A one-token forward stands in for a decode step

Writing a decoder for every method is not needed to know its decode latency. A forward over a single token issues the operators of one decode step; only the cache is missing, and at one row the cache does not matter. The four decoders check this:

| Method | Step decoder, 1 row, ms | One-token forward, ms | One recurrence step, ms | Step decoder at 64 rows and 2,048 tokens, ms | Estimated from the one-token forward |
|---|---:|---:|---:|---:|---:|
| Dense Baseline | 10.8 | 10.3 | – | 33.6 | 30.5 |
| AttnRes-Canon | 38.7 | 39.1 | – | 44.8 | 39.7 |
| Kimi Delta Attention · KDA | 21.7 | 46.4 | 21.4 | 22.9 | 22.0 |
| DeepSeek Sparse Attention · DSA | 29.4 | 36.3 | – | 31.3 | 36.9 |

- For the Dense Baseline and AttnRes-Canon the one-token forward is within 5% of the decoder.
- KDA is trained with a chunk kernel, which has no single-token path: on one token it runs a padded chunk and takes twice as long as a decoder. On the reference backend a one-token forward is one step of the recurrence, and that agrees with the decoder. Every method with a chunk backend is measured this way.
- DSA's forward selects in chunks of 32 queries, which costs about a quarter more than the decoder's single query.
- With these two readings every method on the [efficiency table](efficiency.md) has a decode latency.

## Reading it

- **One row at a time, the time per token is the number of operators.** The Dense Baseline takes 10.8 ms at 512 tokens of context and 10.7 ms at 16,384: context does not matter. AttnRes-Canon takes 3.6 times as long with 4.3 times the calls. Kimi Delta Attention · KDA takes 2.0 times as long with 2.0 times the calls. DeepSeek Sparse Attention · DSA takes 2.7 times as long with 2.4 times the calls.
- **With many rows and a long context, the time per token is the cache that has to be read.** At 64 rows and 8,192 tokens of context: Dense Baseline 115 ms, AttnRes-Canon 126 ms, Kimi Delta Attention · KDA 23 ms, DeepSeek Sparse Attention · DSA 36 ms. The fixed-size state does not grow at all.
- **At the trained length the two effects cross.** At 64 rows and 2,048 tokens: Dense Baseline 34 ms, AttnRes-Canon 45 ms, Kimi Delta Attention · KDA 23 ms, DeepSeek Sparse Attention · DSA 31 ms.
- **Arithmetic per token predicts none of this**: on it the four methods lie between 0.92 and 1.00 of the Dense Baseline.
- **The static trace under-predicts the sparse method** in the cache-bound regime: top-k selection and gathers cost no FLOPs in the ledger, and scoring every cached index key is a read the trace does not label as attention.
- The one-token call count of the static trace orders the four methods as the measurement does and is within 11% of the measured time ratio at one row.

## How it was measured

- Each decoder was first checked against the full-sequence forward in FP32 on a CPU: the logits of every position agree to within 2e-5 of the logit spread for the Dense Baseline, AttnRes-Canon and KDA. For DSA they agree exactly until the first position that selects, and afterwards differ only where tokens with exactly equal index scores are chosen in a different order. In bfloat16 on the GPU the mean difference is about 1% of the logit spread for all four.
- Timing: one NVIDIA H20, bfloat16, eager PyTorch 2.9.1, the cache filled with random values up to the stated context, 8 warm-up steps and the median of 40 steps.
- By default `stepdecode.py` enforces `ReferenceLM`'s `sequence_len` sliding window (`2,048` tokens on `L` layers and `512` on `S` layers); for the `8,192` and `16,384` KV-scaling study above, `--unbounded-kv` is passed explicitly so full-attention layers attend over the entire long cache.
- Calls are counted by a dispatch hook on one step of the decoder.

## Limits

- **Eager `B=1` op-launch proxy only**: one-token counts and timings exclude `torch.compile` and CUDA-graph fusion (and single-token forwards exclude KV-cache HBM traffic). A compiled or CUDA-graphed decoder issues far fewer kernels, shifting the bottleneck from Python dispatch to weight and KV-cache HBM bandwidth.
- The decoders are a measuring device. They are not an admitted implementation, and no result of the reference protocol depends on them.
- Four methods. The other methods have the static figures and a measured prefill only.
