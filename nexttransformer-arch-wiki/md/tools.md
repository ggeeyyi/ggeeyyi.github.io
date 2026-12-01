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
| `profile_candidate` | candidate | operator calls, distinct operators, source size, options, parameters, lookup parameters, each against the Dense Baseline; throughput and memory on the reference hardware when measured; and the inference figures: decode arithmetic, one-token operator calls, cache read growth, prefill and the causality check | free (static) or included in a training job (measured) |
| `check_gates` | candidate | for every gate: value, limit, verdict, and the class the candidate falls into | free |
| `acceptance_margin` | parent, child, sigma | the gain the child must show over its parent, raised by what it adds in complexity and cost | free |
| `lineage_report` | chain | gain and added complexity at every step of the chain | free |
| `efficiency_report` | candidate, parent | levels A to E for training speed, memory, prefill, decode latency and decode scaling; the hardware and inference verdicts; the components that issue most operator calls; the closest published designs; the quality-cost frontier; and, with a parent, the gain required | free; measured parts appear once a training job or the probe has run |
| `frontier` | throughput | the published methods no other method beats on both quality and training speed, and the best published result at this cost or cheaper | free |

## Gates of this cohort

A first calibration against the published methods, not a decision.

| Gate | Kind | Limit | Effect |
|---|---|---:|---|
| Operator calls against Dense, on the reference backend | hard | 10× | rejected |
| Training throughput against Dense, on NVIDIA H20 | hard | at least 0.33 | rejected |
| Peak memory per GPU | hard | 140 GiB | rejected |
| Training throughput against Dense, on NVIDIA H20 | budget | at least 0.5 | heavy class |
| Lookup parameters added to the Dense shell | budget | 100 M | heavy class |
| Parameters against Dense | budget | 1.25× | heavy class |
| Plugin source | budget | 400 lines | heavy class |
| Settings changed plus declared options | budget | 16 | heavy class |
| Operator calls of a one-token forward against Dense | budget | 3× | heavy class |
| Growth of the cache read with context against Dense | budget | 1.05× | heavy class |
| Causality check | hard | logits before a changed token must not move | rejected |

A hard gate rejects a candidate before any training is paid for. A budget gate does not reject: it moves the candidate to the heavy class, which is ranked in its own cells of the archive.

## What these gates do to the published methods

Of 42 methods with a profile, 2 would be rejected and 8 would be in the heavy class.

| Method | Final BPB rank | Verdict | Gate |
|---|---:|---|---|
| [Hydra](reference/hydra.md) | 1 | heavy class | relative_throughput, added_lookup_parameters_m, parameters_x_dense, one_token_calls_x_dense, cache_read_growth_x_dense |
| [N-gram AttnRes-Canon](reference/ngram_canon_attnres.md) | 2 | heavy class | relative_throughput, added_lookup_parameters_m, parameters_x_dense, options, one_token_calls_x_dense |
| [AttnRes-Canon](reference/attnres_full_canon_abcd.md) | 3 | heavy class | one_token_calls_x_dense |
| [Gated AttnRes-Canon](reference/canon_depth_lab.md) | 4 | heavy class | one_token_calls_x_dense |
| [MSAR](reference/msar.md) | 5 | heavy class | relative_throughput, plugin_lines |
| [Manifold-Constrained Hyper-Connections · mHC](reference/mhc.md) | 6 | heavy class | one_token_calls_x_dense |
| [Gated Linear Attention · GLA](reference/gla.md) | 24 | rejected | relative_throughput |
| [Multi-head Latent Attention · MLA + QK-norm](reference/mla_qknorm.md) | 34 | heavy class | cache_read_growth_x_dense |
| [DeltaNet](reference/deltanet.md) | 37 | rejected | relative_throughput |
| [MLA-NoPE + QK-norm](reference/mla_nope_qknorm.md) | 40 | heavy class | cache_read_growth_x_dense |

## Acceptance margin

A child replaces its parent in a cell only if it gains at least the noise line, max(2σ, ε) with σ = 0.0004 and ε = 0.001, raised by what it adds: 1 + 0.5 × added complexity + 0.5 × added cost. Added complexity is the sum of added source, options and lookup parameters, each as a fraction of its budget; added cost is the growth in operator calls in doublings, or the measured slowdown once it exists. The weights are placeholders.

| Step | Final BPB gain | Required | Accepted | Operator calls × Dense | Lookup added | Source added |
|---|---:|---:|---|---|---:|---:|
| Standard Residual → Block Attention Residuals · AttnRes | +0.0110 | 0.0011 | yes | 0.92 → 1.76 | +0 M | +0 |
| Block Attention Residuals · AttnRes → AttnRes-Canon | +0.0024 | 0.0015 | yes | 1.76 → 3.45 | +0 M | +123 |
| AttnRes-Canon → Hydra | +0.0028 | 0.0040 | no | 3.45 → 4.51 | +436 M | +183 |
| AttnRes-Canon → N-gram AttnRes-Canon | +0.0026 | 0.0045 | no | 3.45 → 3.6 | +492 M | +227 |
| AttnRes-Canon → Gated AttnRes-Canon | −0.0002 | 0.0012 | no | 3.45 → 3.61 | +0 M | +3 |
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

- Against its parent: a gain of 0.00148 BPB is required; the observed final gain is 0.0024, so the step is accepted.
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
