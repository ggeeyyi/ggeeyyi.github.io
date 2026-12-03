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
| Kimi Delta Attention · KDA | 21.7 | 46.4 | 37.7 | 22.9 | 34.6 |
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

## Compiled and CUDA-Graph stateful decode (five architectures including MLA)

To separate Python/kernel-launch overhead from weight and KV-cache HBM bandwidth, five architectures—including a step decoder for [MLA QK-Norm](../reference/mla_qknorm.md) (checked against full-sequence FP32 forward on the GPU to `max_error_over_std = 1.25e-5`, `argmax_agreement = 1.0`)—were timed in fixed-shape steady state under `eager`, `torch.compile` (Inductor default), and `torch.compile(mode="reduce-overhead")` (CUDA Graphs) on one **NVIDIA H20** in BF16 (median of 30 steps after 6 warm-up steps, `--unbounded-kv`).

### 1 row (eager vs compile vs CUDA Graph)

| Context | Method | Eager, ms | Compile, ms | CUDA Graph, ms | CUDA Graph, tok/s | CUDA Graph × Dense | Speedup vs eager |
|---:|---|---:|---:|---:|---:|---:|---:|
| 512 | Dense Baseline | 10.53 | 4.73 | **2.59** | 386.1 | 1.00× | 4.06× |
| 512 | AttnRes-Canon | 42.47 | 23.91 | **7.89** | 126.7 | 3.05× | 5.38× |
| 512 | Kimi Delta Attention · KDA | 22.36 | 10.32 | **4.15** | 240.8 | 1.60× | 5.38× |
| 512 | DeepSeek Sparse Attention · DSA | 29.15 | 7.63 | **3.77** | 265.5 | 1.45× | 7.74× |
| 512 | Multi-head Latent Attention · MLA + QK-norm | 12.99 | 6.60 | **3.08** | 324.5 | 1.19× | 4.22× |
| 2,048 | Dense Baseline | 10.65 | 4.77 | **2.91** | 343.9 | 1.00× | 3.66× |
| 2,048 | AttnRes-Canon | 41.32 | 24.32 | **8.06** | 124.1 | 2.77× | 5.13× |
| 2,048 | Kimi Delta Attention · KDA | 22.29 | 10.22 | **4.15** | 240.7 | 1.43× | 5.36× |
| 2,048 | DeepSeek Sparse Attention · DSA | 29.63 | 7.76 | **3.91** | 255.9 | 1.34× | 7.58× |
| 2,048 | Multi-head Latent Attention · MLA + QK-norm | 13.88 | 6.38 | **3.70** | 270.0 | 1.27× | 3.75× |
| 8,192 | Dense Baseline | 12.18 | 4.94 | **3.43** | 291.5 | 1.00× | 3.55× |
| 8,192 | AttnRes-Canon | 43.56 | 24.08 | **8.74** | 114.5 | 2.55× | 4.99× |
| 8,192 | Kimi Delta Attention · KDA | 23.11 | 10.22 | **4.16** | 240.6 | 1.21× | 5.56× |
| 8,192 | DeepSeek Sparse Attention · DSA | 29.87 | 7.60 | **4.32** | 231.2 | 1.26× | 6.91× |
| 8,192 | Multi-head Latent Attention · MLA + QK-norm | 14.72 | 7.00 | **6.14** | 163.0 | 1.79× | 2.40× |

### 64 rows (eager vs compile vs CUDA Graph)

| Context | Method | Eager, ms | Compile, ms | CUDA Graph, ms | CUDA Graph, tok/s | CUDA Graph × Dense | Speedup vs eager |
|---:|---|---:|---:|---:|---:|---:|---:|
| 512 | Dense Baseline | 12.65 | 10.49 | **9.70** | 6,595.9 | 1.00× | 1.30× |
| 512 | AttnRes-Canon | 41.10 | 25.40 | **16.51** | 3,875.7 | 1.70× | 2.49× |
| 512 | Kimi Delta Attention · KDA | 23.44 | 11.11 | **8.62** | 7,427.0 | 0.89× | 2.72× |
| 512 | DeepSeek Sparse Attention · DSA | 32.71 | 8.19 | **6.94** | 9,217.5 | 0.72× | 4.71× |
| 512 | Multi-head Latent Attention · MLA + QK-norm | 41.61 | 20.50 | **19.45** | 3,291.2 | 2.00× | 2.14× |
| 2,048 | Dense Baseline | 32.73 | 30.72 | **29.90** | 2,140.5 | 1.00× | 1.09× |
| 2,048 | AttnRes-Canon | 44.30 | 39.46 | **36.73** | 1,742.3 | 1.23× | 1.21× |
| 2,048 | Kimi Delta Attention · KDA | 23.22 | 11.12 | **8.65** | 7,398.0 | 0.29× | 2.68× |
| 2,048 | DeepSeek Sparse Attention · DSA | 31.19 | 8.75 | **7.46** | 8,579.4 | 0.25× | 4.18× |
| 2,048 | Multi-head Latent Attention · MLA + QK-norm | 145.22 | 67.68 | **66.61** | 960.9 | 2.23× | 2.18× |
| 8,192 | Dense Baseline | 113.58 | 111.38 | **110.50** | 579.2 | 1.00× | 1.03× |
| 8,192 | AttnRes-Canon | 125.66 | 120.07 | **117.37** | 545.3 | 1.06× | 1.07× |
| 8,192 | Kimi Delta Attention · KDA | 23.95 | 11.11 | **8.63** | 7,419.1 | 0.08× | 2.78× |
| 8,192 | DeepSeek Sparse Attention · DSA | 32.58 | 9.95 | **8.54** | 7,492.5 | 0.08× | 3.81× |
| 8,192 | Multi-head Latent Attention · MLA + QK-norm | 561.01 | 258.39 | **257.31** | 248.7 | 2.33× | 2.18× |

### What compiled and CUDA-Graph decode changes

- **At 1 row, CUDA Graphs remove most of the eager op-launch wall (`3.6×` to `7.6×` faster at `ctx = 2,048`).** Dense Baseline drops from `10.65 ms` to `2.91 ms` (`344 tok/s`), AttnRes-Canon from `41.32 ms` to `8.06 ms` (`124 tok/s`, shrinking its ratio to Dense from `3.88×` eager to `2.77×`, and `2.55×` at `ctx = 8,192`), KDA from `22.29 ms` to `4.15 ms` (`1.43×` Dense, `1.21×` at `8,192`), and DSA from `29.63 ms` to `3.91 ms` (`1.34×` Dense, `1.26×` at `8,192`).
- **At 64 rows and long context (`8,192`), CUDA Graphs expose true cache-bandwidth scaling.** KDA (`8.63 ms`, `7,419 tok/s`, **`12.8×` faster than Dense**) and DSA (`8.54 ms`, `7,493 tok/s`, **`12.9×` faster than Dense**) leap far ahead of full attention (`110.50 ms`), while AttnRes-Canon's overhead shrinks to just **`1.06×` Dense** (`117.37 ms`) once KV-cache reads dominate.
- **MLA (`mla_qknorm`) needs weight absorption for decode speed, not just latent caching.** Caching the compressed latent (`c_kv`, `k_pe`) cuts KV-cache capacity by **`9.6×`** (`0.104×`/layer: `8.1 MiB/row` vs `70.8 MiB/row` at `ctx = 512`, `122 MiB/row` vs `1,104 MiB/row` at `ctx = 8,192`), allowing far larger batches to fit in GPU memory. At fixed `B = 64`, however, a non-absorbed step decoder that materializes `kv_b_proj(c_kv)` over all cached tokens every step runs at `66.6 ms` (`2.23×` Dense) at `ctx = 2,048` and `257.3 ms` (`2.33×` Dense) at `ctx = 8,192` even under CUDA Graphs; realizing MLA's decode throughput win requires folding `W_UK^T` into `W_Q` and `W_UV` into `W_O` (weight absorption).

## How it was measured

- Each decoder was first checked against the full-sequence forward in FP32 on a CPU (and on the GPU for MLA): the logits of every position agree to within 2e-5 of the logit spread for the Dense Baseline, AttnRes-Canon, KDA and MLA (`1.25e-5` on GPU). For DSA they agree exactly until the first position that selects, and afterwards differ only where tokens with exactly equal index scores are chosen in a different order. In bfloat16 on the GPU the mean difference is about 1% of the logit spread.
- Timing: one NVIDIA H20, bfloat16, PyTorch 2.9.1 (`stepdecode.py` eager: 8 warm-up + median of 40 steps; `compiled_decode.py` eager/compile/CUDA-Graph: 6 warm-up + median of 30 steps).
- By default `stepdecode.py` enforces `ReferenceLM`'s `sequence_len` sliding window (`2,048` tokens on `L` layers and `512` on `S` layers); for the `8,192` and `16,384` KV-scaling study above, `--unbounded-kv` is passed explicitly so full-attention layers attend over the entire long cache.
- Calls are counted by a dispatch hook on one step of the decoder.

## Limits

- **One-token table proxy vs compiled decode**: for the ~39 methods without a step decoder, the single-token forward on the [efficiency table](efficiency.md) remains an eager `B=1` op-launch proxy (excluding KV-cache HBM traffic and `torch.compile`/CUDA-graph fusion). As the five-architecture compiled study above shows, CUDA Graphs compress single-row launch overheads by `3.6×–7.6×` while preserving the sharp long-context separation between constant/sparse caches (`kda`, `dsa`) and full KV caches.
- The decoders are a measuring device. They are not an admitted implementation, and no result of the reference protocol depends on them.
- Five architectures have full stateful decoders (`dense_full`, `attnres_full_canon_abcd`, `kda`, `dsa`, `mla_qknorm`); MLA is timed without weight absorption.
