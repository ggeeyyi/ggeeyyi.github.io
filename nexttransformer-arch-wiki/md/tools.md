# Tools

The wiki and the checks below are meant to be called, not only read. This page is the contract of a prototype (`tools.py`) that runs on the wiki's own data; in the arena each tool would be one Gym operation, computed by trusted code and free of charge.

## Wiki tools

| Tool | Input | Returns | Cost |
|---|---|---|---|
| `wiki_search` | query, kind, limit | pages with path, title, type and a snippet | free |
| `wiki_read` | path | the page in Markdown, its type and the pages that link to it | free |
| `wiki_trust` | gap, update | how often a gap of this size kept its sign in the published runs, and the expected final gap | free |
| `wiki_similar` | candidate, limit | the published methods closest in structure, by shared components and static cost, with their result, efficiency and pages to read | free |
| `cite_check` | proposal | for each claim whether the cited page contains the number | free |

## Regularisation tools

| Tool | Input | Returns | Cost |
|---|---|---|---|
| `profile_candidate` | candidate | operator calls, distinct operators, source size, options, parameters, lookup parameters, each against the Dense Baseline; throughput and memory on the reference hardware when measured; and the inference figures: decode arithmetic, eager B=1 one-token op-launch proxy, KV-cache stored and read growth, prefill and the causality check | free (static) or included in a training job (measured) |
| `check_gates` | candidate | for every gate: value, limit, verdict, and the class the candidate falls into (OOM at formal micro_batch=16 triggers formal_micro_batch_memory -> heavy class; OOM even at micro_batch=8 fails hard peak_memory_gib) | free |
| `acceptance_margin` | parent, child, sigma | the gain the child must show over its parent, raised by added complexity/cost or lowered to -noise_line for pure simplifications | free |
| `lineage_report` | chain | gain and added complexity at every step of the chain | free |
| `efficiency_report` | candidate, parent | levels A to E for training speed, memory, prefill, decode latency and decode scaling; the hardware and inference verdicts; the components that issue most operator calls; the closest published designs; the quality-cost frontier; and, with a parent, the gain required | free; measured parts appear once a training job or the probe has run |
| `kernel_ceiling` | candidate, builders, assign | the bracket for the candidate on this GPU: measured today, attained by implementations the sub-agents delivered and trusted code checked, the modelled ceiling and the arithmetic bound; with the plan, the components where the headroom is, and the analyst's judgement | the model: CPU seconds; the sub-agents: model tokens, capped per agent; the timing of what they deliver: one short GPU job |
| `frontier` | throughput | the published methods no other method beats on both quality and training speed, and the best published result at this cost or cheaper | free |

## Gates of this cohort

A first calibration against the published methods, not a decision.

| Gate | Kind | Limit | Effect |
|---|---|---:|---|
| Training throughput against Dense, on NVIDIA H20: measured, or predicted by the probe before any training | hard | at least 0.33 | rejected |
| Peak memory per GPU (must fit within 140 GiB at micro-batch ≥ 8 rows) | hard | 140 GiB | rejected |
| Training throughput against Dense, on NVIDIA H20 | budget | at least 0.5 | heavy class |
| Formal micro-batch memory fit (no OOM at 16 rows per GPU) | budget | fits at micro_batch = 16 | heavy class |
| Lookup parameters added to the Dense shell | budget | 100 M | heavy class |
| Parameters against Dense | budget | 1.25× | heavy class |
| Plugin source | budget | 400 lines | heavy class |
| Settings changed plus declared options | budget | 16 | heavy class |
| Operator calls of a one-token forward against Dense | budget | 3× | heavy class |
| Growth of the cache read with context against Dense | budget | 1.05× | heavy class |
| Causality check | hard | logits before a changed token must not move | rejected |

A hard gate rejects a candidate before any training is paid for. A budget gate does not reject: it moves the candidate to the heavy class, which is ranked in its own cells of the archive.

## What these gates do to the published methods

Of 42 methods with a profile, 2 would be rejected and 7 would be in the heavy class.

| Method | Final BPB rank | Verdict | Gate |
|---|---:|---|---|
| [Hydra](reference/hydra.md) | 1 | heavy class | relative_throughput, added_lookup_parameters_m, parameters_x_dense, one_token_calls_x_dense, cache_read_growth_x_dense |
| [N-gram AttnRes-Canon](reference/ngram_canon_attnres.md) | 2 | heavy class | relative_throughput, added_lookup_parameters_m, parameters_x_dense, options, one_token_calls_x_dense |
| [AttnRes-Canon](reference/attnres_full_canon_abcd.md) | 3 | heavy class | one_token_calls_x_dense |
| [Gated AttnRes-Canon](reference/canon_depth_lab.md) | 4 | heavy class | one_token_calls_x_dense |
| [MSAR](reference/msar.md) | 5 | heavy class | relative_throughput, formal_micro_batch_memory, plugin_lines |
| [Manifold-Constrained Hyper-Connections · mHC](reference/mhc.md) | 6 | heavy class | one_token_calls_x_dense |
| [Gated Linear Attention · GLA](reference/gla.md) | 24 | rejected | relative_throughput, peak_memory_gib |
| [DeltaNet](reference/deltanet.md) | 37 | rejected | relative_throughput, peak_memory_gib |
| [ELU-Norm](reference/elu_qknorm.md) | 42 | heavy class | formal_micro_batch_memory |

## Acceptance margin

A child replaces its parent in a cell only if it gains at least the noise line, max(2σ, ε) with σ = 0.0004 and ε = 0.001, scaled by what it adds or removes: `factor = max(0, 1 + 0.5 × complexity_delta + 0.5 × cost_delta)`. Complexity delta sums added/removed source lines, options and lookup parameters, each as a fraction of its budget; cost delta uses measured 8-GPU slowdown when available, otherwise the **64-row prefill probe throughput prediction** (`r = 0.95`, `4%` median error), falling back to operator-call doublings (`r = 0.23`) only when neither exists. **Simplification rule:** when a child is strictly simpler/faster (`net weighted delta < −0.05` with neither axis increasing) and its BPB stays within the noise band (`gain ≥ −max(2σ, ε)`), it is accepted (`simplification_within_noise`, `required_gain = −max(2σ, ε)`). The weights are placeholders.

| Step | Final BPB gain | Required | Accepted | Operator calls × Dense | Lookup added | Source added |
|---|---:|---:|---|---|---:|---:|
| Standard Residual → Block Attention Residuals · AttnRes | +0.0110 | 0.0011 | yes | 0.92 → 1.76 | +0 M | +0 |
| Block Attention Residuals · AttnRes → AttnRes-Canon | +0.0024 | 0.0013 | yes | 1.76 → 3.45 | +0 M | +123 |
| AttnRes-Canon → Hydra | +0.0028 | 0.0040 | no | 3.45 → 4.51 | +436 M | +183 |
| AttnRes-Canon → N-gram AttnRes-Canon | +0.0026 | 0.0045 | no | 3.45 → 3.6 | +492 M | +227 |
| AttnRes-Canon → Gated AttnRes-Canon | −0.0002 | 0.0012 | no | 3.45 → 3.61 | +0 M | +3 |
| Dynamic-KV ShortConv · MLP output → Static ShortConv · MLP output | +0.0026 | −0.0010 | yes | 1.87 → 1.51 | +0 M | −30 |
| Manifold-Constrained Hyper-Connections · mHC → SimpleHC | −0.0012 | −0.0010 | no | 7.07 → 1.35 | +0 M | +82 |
| Dense Baseline → Static ShortConv · MLP output | +0.0022 | 0.0012 | yes | 1.0 → 1.51 | +0 M | +77 |
| Gated DeltaNet · GDN → Hybrid GDN + MHA 3:1 | +0.0053 | 0.0010 | yes | 6.4 → 5.26 | +0 M | +0 |

Gain is positive when the child's final BPB is lower. A child that is over a budget gate would be judged in the heavy class instead, against the best of that class.

## One call: the efficiency report

`efficiency_report` puts the answers an agent needs about a candidate's cost into one return value: how dear it is on each axis, why, what the closest published designs cost, and what result it has to reach to be worth that cost. Below is the report for [AttnRes-Canon](reference/attnres_full_canon_abcd.md) with [Block Attention Residuals · AttnRes](reference/attnres.md) as its parent.

### Levels

| Axis | Value | Level |
|---|---:|:---:|
| Training speed | 0.53 of Dense | C |
| Training memory | 101.3 GiB of 140 | C |
| Prefill speed | 0.48 of Dense at one row | D |
| Decode latency, one row | 3.81× Dense | D |
| Decode cost as context grows | 1.0× Dense | B |
| Added lookup parameters | +0 M | A |
| Source size | 123 lines | C |

Levels: A: better than the Dense Baseline; B: at its level; C: dearer, within the budget line; D: beyond the budget line (heavy class); E: beyond the hard limit.

Verdict: hardware-friendly **C**, inference-friendly **D**, cost class **heavy** (over budget on: `one_token_calls_x_dense`). Each verdict is the worst level of its axes: training speed and memory for hardware, prefill and the two decode axes for inference.

### Where the cost comes from

| Component | Share of the operator calls of a one-token forward | Defined in |
|---|---:|---|
| `depth_attention` | 63% | shared model code |
| `CanonAttention.forward` | 18% | the method's plugin |
| `Canon.forward` | 8% | the method's plugin |
| `FullCanonAttnRes._ordinary_hidden` | 6% | the method's plugin |

### The closest published designs

| Method | Similarity | Shared components | Final BPB rank | Training speed, × Dense | Decode latency, × Dense | Cost class |
|---|---:|---|---:|---:|---:|---|
| [Gated AttnRes-Canon](reference/canon_depth_lab.md) | 0.92 | `depth_attention`, `CanonAttention.forward`, `Canon.forward` | 4 | 0.53 | 3.97 | heavy |
| [N-gram AttnRes-Canon](reference/ngram_canon_attnres.md) | 0.71 | `depth_attention`, `CanonAttention.forward`, `Canon.forward` | 2 | 0.48 | 3.81 | heavy |
| [Hydra](reference/hydra.md) | 0.62 | `depth_attention`, `CanonAttention.forward`, `Canon.forward` | 1 | 0.48 | 4.97 | heavy |

Pages the report points to for a design with these traits (many operators per token): [Decode FLOPs do not rank methods](pitfalls/decode-flops-do-not-rank.md), [Equal FLOPs is not equal time](pitfalls/equal-flops-unequal-time.md).

### The bar to clear

- Against its parent: a gain of 0.0013 BPB is required; the observed final gain is 0.0024, so the step is accepted.
- Against the field: at 0.53 of the Dense Baseline's training speed or faster, the best published result is 0.6589 (Manifold-Constrained Hyper-Connections · mHC, 0.61). No published method is both better and at least as fast, so this one is on the frontier.

## The quality-cost frontier

Published methods that no other method beats on both final BPB and training speed, from 42 measured methods. A new design is worth its cost only if it lands below this line.

| Method | Final BPB | Training speed, × Dense |
|---|---:|---:|
| [RetNet · Retention](reference/retnet.md) | 0.6797 | 1.06 |
| [Standard Residual](reference/residual_standard.md) | 0.6712 | 1.03 |
| [Gated Attention · elementwise](reference/gated_attention.md) | 0.6667 | 1.01 |
| [Dense Baseline](reference/dense_full.md) | 0.6645 | 1.00 |
| [Hybrid GDN + MHA 1:1](reference/gdn_hybrid_swa.md) | 0.6629 | 0.99 |
| [Hybrid GDN + MHA 3:1](reference/gdn_hybrid.md) | 0.6620 | 0.94 |
| [Block Attention Residuals · AttnRes](reference/attnres.md) | 0.6602 | 0.89 |
| [SimpleHC](reference/simplehc.md) | 0.6601 | 0.84 |
| [Manifold-Constrained Hyper-Connections · mHC](reference/mhc.md) | 0.6589 | 0.61 |
| [AttnRes-Canon](reference/attnres_full_canon_abcd.md) | 0.6578 | 0.53 |
| [N-gram AttnRes-Canon](reference/ngram_canon_attnres.md) | 0.6552 | 0.48 |
| [Hydra](reference/hydra.md) | 0.6550 | 0.48 |

## Sub-agents: the kernel ceiling

`efficiency_report` says what a candidate costs as it is written. `kernel_ceiling` answers a different question: what would its best implementation attain on this GPU. It is the one tool here that is not a lookup: it launches sub-agents, and it returns a bracket instead of a number.

| Step | Who | What happens | Cost |
|---|---|---|---|
| 1. Model | trusted code | Trace the candidate, group the trace into the kernels of an ideally fused implementation, price each with the measured [hardware capability](tables/hardware-capability.md), rank the components by the time the model says they lose today | CPU, about a minute |
| 2. Analyse | one analyst sub-agent | Read the code of the components, say what is irreducible, where the model is too optimistic or too pessimistic, and give a judged range | one agent session |
| 3. Build | one builder sub-agent per component and strategy, in parallel | Write an implementation of one component that computes the same function: with ordinary operators, with a hand-written kernel, or by restructuring the computation. Deliver a file of patches and a claim | one agent session each |
| 4. Check | trusted code | Run every delivered implementation against the reference: logits and every parameter gradient, on two inputs, on a CPU and then on the GPU. The sub-agents' own claims are not used | CPU, then seconds of GPU |
| 5. Measure | trusted code | Time the reference and each implementation that passed, alone and combined where they touch different components: prefill and one training micro-batch | one short GPU job |
| 6. Report | trusted code | The bracket: measured today, attained by the best checked implementation, modelled ceiling, arithmetic bound | – |

What keeps it honest:

- **An implementation is a file of patches, nothing else.** It names attributes of the model code and their replacements; the patches are applied while the check and the timing run, and nothing on disk changes. A sub-agent is started with file and shell tools only: no web tools, no job system, no commits, no GPU. It may read the repository and is told to write only in its own directory of the run. In the prototype this is a restriction of the session's tools, not a sandbox.
- **Equivalence is decided by trusted code, not by the sub-agent.** In FP32 the limits are logits within 1e-3 of their spread and every gradient within 5e-3 of its norm. In BF16 the reference run in FP32 is the truth, and an implementation may be at most 1.25× as far from it as the BF16 reference is. An implementation that fails on the CPU is not timed; one that fails on the GPU is timed but not counted.
- **The two sides are kept apart.** The modelled ceiling is an estimate from above; the attained level is a measurement from below. The tool never reports the model as an achievement.
- **One call is one round.** A further round would start from the best checked implementation and the components that still lose time; the kernel-optimisation systems this design borrows from stop when a round no longer moves the measurement. The prototype does not chain rounds yet.

The design follows published kernel-optimisation agents: profile and compare against a hardware bound first, then let parallel workers explore, and accept only what passes a correctness check against a trusted reference before it is benchmarked. What is different here is the target: not a faster kernel for one operator, but the attainable speed of a whole architecture.

### A run: AttnRes-Canon

One analyst and 3 builders, started together; each took 10 to 12 minutes.

| Level | Training, tokens/s per GPU | Of the arithmetic bound | Basis |
|---|---:|---:|---|
| Measured today, the current code | 11,644 | 0.37 | eight GPUs, formal settings |
| Measured today with the exact speedups of the shared shell | 11,977 | 0.38 | eight GPUs, formal settings |
| **Attained by a checked implementation** | 16,957 | 0.54 | 1.46× on one 1-GPU training micro-batch (11,756 to 17,196 tokens/s), applied via Amdahl's law to the forward+backward portion of the first row (effective 8-GPU step speedup 1.46×, optimizer/DDP/data overhead unscaled) |
| Modelled ceiling | 22,970 | 0.73 | ideal fusion priced with the hardware table |
| Arithmetic bound | 31,522 | 1.00 | every FLOP at the trainer's constant for this GPU |

The analyst, after reading the code, judged the ceiling to lie between 20,400 and 24,600 tokens/s per GPU, and proposed the order in which to build: `depth_attention`, `CanonMLP.forward`, `CanonAttention.forward`.

| Implementation | FP32 check | BF16 logit error, × reference | BF16 gradient error, × reference | Training | Prefill, 64 rows | Peak memory, GiB | Counted |
|---|---|---:|---:|---:|---:|---:|---|
| `Canon.forward` (hand-written kernel) | passed, 1e-05 | 1.00× (identical logits) | 1.00× | 1.35× | 1.50× | 90 (90) | yes |
| `depth_attention` (hand-written kernel) | passed, 1e-05 | 1.75× | 1.79× | 1.05× | 0.99× | 90 (90) | no |
| `depth_attention` (ordinary operators) | passed, 1e-05 | 1.01× | 1.00× | 1.07× | 1.03× | 90 (90) | yes |
| `Canon.forward` (hand-written kernel) + `depth_attention` (hand-written kernel) | passed, 1e-05 | 1.75× | 1.79× | 1.44× | 1.48× | 86 (90) | no |
| `Canon.forward` (hand-written kernel) + `depth_attention` (ordinary operators) | passed, 1e-05 | 1.01× | 1.00× | 1.46× | 1.57× | 90 (90) | yes |

Training and prefill are speedups over the reference timed in the same process; peak memory is followed by the reference's in brackets; the BF16 columns are the implementation's error against the FP32 truth as a multiple of the BF16 reference's own error.

An implementation is counted when it passes two checks by trusted code. In FP32 on the GPU: logits within 1e-3 of their spread and every gradient within 5e-3 of its norm, on two inputs. In BF16, where a fused kernel rounds at other points than the reference and exact agreement cannot be asked: the reference run in FP32 is taken as the truth, the BF16 reference is itself 0.015 of the logit spread away from it on average, and an implementation may be at most 1.25× as far. 2 of 5 rows fail this: they agree with the reference in FP32 and lose precision in BF16, so their speed is shown and not counted.

The analyst found an error in the model during this run: a square was priced as a transcendental function. The ceiling in its brief was 22,604; the table shows the corrected model.

The full table of modelled ceilings is on the [kernel ceiling](tables/kernel-ceiling.md) page.
