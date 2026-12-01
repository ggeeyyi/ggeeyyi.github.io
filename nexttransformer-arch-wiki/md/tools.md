# Tools

The wiki and the checks below are meant to be called, not only read. This page is the contract of a prototype (`tools.py`) that runs on the wiki's own data; in the arena each tool would be one Gym operation, computed by trusted code and free of charge.

## Wiki tools

| Tool | Input | Returns | Cost |
|---|---|---|---|
| `wiki_search` | query, kind, limit | pages with path, title, type and a snippet | free |
| `wiki_read` | path | the page in Markdown, its type and the pages that link to it | free |
| `wiki_trust` | gap, update | how often a gap of this size kept its sign in the published runs, and the expected final gap | free |
| `cite_check` | proposal | for each claim whether the cited page contains the number | free |

## Regularisation tools

| Tool | Input | Returns | Cost |
|---|---|---|---|
| `profile_candidate` | candidate | operator calls, distinct operators, source size, options, parameters, lookup parameters, each against the Dense Baseline; throughput and memory on the reference hardware when measured; and the inference figures: decode arithmetic, one-token operator calls, cache read growth, prefill and the causality check | free (static) or included in a training job (measured) |
| `check_gates` | candidate | for every gate: value, limit, verdict, and the class the candidate falls into | free |
| `acceptance_margin` | parent, child, sigma | the gain the child must show over its parent, raised by what it adds in complexity and cost | free |
| `lineage_report` | chain | gain and added complexity at every step of the chain | free |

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

Of 42 methods with a profile, 6 would be rejected and 8 would be in the heavy class.

| Method | Final BPB rank | Verdict | Gate |
|---|---:|---|---|
| [Hydra](reference/hydra.md) | 1 | heavy class | relative_throughput, added_lookup_parameters_m, parameters_x_dense, one_token_calls_x_dense, cache_read_growth_x_dense |
| [N-gram AttnRes-Canon](reference/ngram_canon_attnres.md) | 2 | heavy class | relative_throughput, added_lookup_parameters_m, parameters_x_dense, options, one_token_calls_x_dense |
| [AttnRes-Canon](reference/attnres_full_canon_abcd.md) | 3 | heavy class | one_token_calls_x_dense |
| [Gated AttnRes-Canon](reference/canon_depth_lab.md) | 4 | heavy class | one_token_calls_x_dense |
| [MSAR](reference/msar.md) | 5 | heavy class | plugin_lines |
| [Manifold-Constrained Hyper-Connections · mHC](reference/mhc.md) | 6 | heavy class | one_token_calls_x_dense |
| [Native Sparse Attention · NSA](reference/nsa.md) | 20 | rejected | operator_calls_x_dense |
| [DeepSeek Sparse Attention · DSA](reference/dsa.md) | 21 | rejected | operator_calls_x_dense |
| [SeerAttention-style](reference/seer.md) | 23 | rejected | operator_calls_x_dense |
| [Gated Linear Attention · GLA](reference/gla.md) | 24 | rejected | operator_calls_x_dense |
| [Qwen Sparse Attention · QSA](reference/qsa.md) | 28 | rejected | operator_calls_x_dense |
| [Multi-head Latent Attention · MLA + QK-norm](reference/mla_qknorm.md) | 34 | heavy class | cache_read_growth_x_dense |
| [DeltaNet](reference/deltanet.md) | 37 | rejected | operator_calls_x_dense |
| [MLA-NoPE + QK-norm](reference/mla_nope_qknorm.md) | 40 | heavy class | cache_read_growth_x_dense |

## Acceptance margin

A child replaces its parent in a cell only if it gains at least the noise line, max(2σ, ε) with σ = 0.0004 and ε = 0.001, raised by what it adds: 1 + 0.5 × added complexity + 0.5 × added cost. Added complexity is the sum of added source, options and lookup parameters, each as a fraction of its budget; added cost is the growth in operator calls in doublings, or the measured slowdown once it exists. The weights are placeholders.

| Step | Final BPB gain | Required | Accepted | Operator calls × Dense | Lookup added | Source added |
|---|---:|---:|---|---|---:|---:|
| Standard Residual → Block Attention Residuals · AttnRes | +0.0110 | 0.0015 | yes | 0.92 → 1.76 | +0 M | +0 |
| Block Attention Residuals · AttnRes → AttnRes-Canon | +0.0024 | 0.0016 | yes | 1.76 → 3.45 | +0 M | +123 |
| AttnRes-Canon → Hydra | +0.0028 | 0.0040 | no | 3.45 → 4.51 | +436 M | +183 |
| AttnRes-Canon → N-gram AttnRes-Canon | +0.0026 | 0.0045 | no | 3.45 → 3.6 | +492 M | +227 |
| AttnRes-Canon → Gated AttnRes-Canon | −0.0002 | 0.0012 | no | 3.45 → 3.61 | +0 M | +3 |
| Dense Baseline → Static ShortConv · MLP output | +0.0022 | 0.0014 | yes | 1.0 → 1.51 | +0 M | +77 |
| Gated DeltaNet · GDN → Hybrid GDN + MHA 3:1 | +0.0053 | 0.0010 | yes | 6.4 → 5.26 | +0 M | +0 |

Gain is positive when the child's final BPB is lower. A child that is over a budget gate would be judged in the heavy class instead, against the best of that class.
