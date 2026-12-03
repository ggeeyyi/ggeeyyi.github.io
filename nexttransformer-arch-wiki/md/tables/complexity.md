# Complexity and static cost

Five static measures for the 44 published methods that have a per-operator cost proof, computed from existing records: the cost proofs, the admitted configurations and the plugin sources. Every method here is within 1% of the same training FLOPs, so the differences below are what FLOPs do not show.

| Method | Family | Operator calls | × Dense | Forward calls | Distinct operators | Traced backend | Plugin lines | Settings changed | Plugin options | Parameters | Lookup share | Lookup vs Dense |
|---|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | baseline | 4,157 | 1.0 | 1,239 | 32 | reference | – | 0 | 0 | 1.36 B | 48.3% | +0 M |
| [Standard Residual](../reference/residual_standard.md) | residual | 3,819 | 0.9 | 1,168 | 31 | reference | – | 0 | 0 | 1.36 B | 48.3% | +0 M |
| [SimpleHC](../reference/simplehc.md) | residual | 5,600 | 1.3 | 1,493 | 31 | reference | 82 | 0 | 4 | 1.36 B | 48.2% | +0 M |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | residual | 7,336 | 1.8 | 2,136 | 33 | reference | – | 1 | 0 | 1.36 B | 48.3% | +0 M |
| [Block AttnRes with Canon layers A–D](../reference/attnres_canon_abcd.md) | residual | 10,510 | 2.5 | 2,412 | 35 | reference | 112 | 0 | 1 | 1.36 B | 48.2% | +0 M |
| [Hyper-Connections · HC](../reference/hc.md) | residual | 11,273 | 2.7 | 1,859 | 31 | reference | – | 2 | 0 | 1.36 B | 48.2% | +0 M |
| [MSAR](../reference/msar.md) | residual | 13,539 | 3.3 | 2,294 | 39 | reference | 600 | 0 | 1 | 1.36 B | 48.2% | +0 M |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | residual | 14,352 | 3.5 | 3,453 | 35 | reference | 123 | 0 | 0 | 1.36 B | 48.2% | +0 M |
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | residual | 14,974 | 3.6 | 3,507 | 35 | reference | 350 | 0 | 22 | 1.85 B | 61.9% | +492 M |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | residual | 29,397 | 7.1 | 13,083 | 35 | reference | – | 4 | 0 | 1.35 B | 48.3% | +0 M |
| [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | hybrid | 12,874 | 3.1 | 4,204 | 33 | reference | – | 2 | 0 | 1.45 B | 48.5% | +50 M |
| [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | hybrid | 14,720 | 3.5 | 4,143 | 41 | fla_chunk64 | – | 4 | 0 | 1.33 B | 45.4% | −50 M |
| [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | hybrid | 16,009 | 3.9 | 4,517 | 41 | fla_chunk64 | – | 4 | 0 | 1.40 B | 46.6% | +0 M |
| [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | hybrid | 19,983 | 4.8 | 6,085 | 37 | fla_chunk64 | – | 3 | 0 | 1.40 B | 46.6% | +0 M |
| [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | hybrid | 21,754 | 5.2 | 5,981 | 41 | fla_chunk64 | – | 8 | 0 | 0.79 B | 6.3% | −604 M |
| [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | hybrid | 21,865 | 5.3 | 6,131 | 41 | fla_chunk64 | – | 3 | 0 | 1.40 B | 46.8% | +0 M |
| [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | hybrid | 38,677 | 9.3 | 16,355 | 47 | fla_chunk64 | – | 3 | 0 | 1.41 B | 46.6% | +0 M |
| [ELU-Norm](../reference/elu_qknorm.md) | linear | 5,445 | 1.3 | 1,444 | 34 | fla_chunk64 | – | 3 | 0 | 1.46 B | 48.2% | +50 M |
| [RetNet · Retention](../reference/retnet.md) | linear | 12,828 | 3.1 | 4,620 | 38 | fla_chunk64 | – | 2 | 0 | 1.41 B | 46.4% | +0 M |
| [Gated DeltaNet · GDN](../reference/gdn.md) | linear | 26,605 | 6.4 | 7,426 | 40 | fla_chunk64 | – | 2 | 0 | 1.41 B | 46.4% | +0 M |
| [Kimi Delta Attention · KDA](../reference/kda.md) | linear | 26,881 | 6.5 | 7,426 | 40 | fla_chunk64 | – | 2 | 0 | 1.41 B | 46.3% | +0 M |
| [Gated Linear Attention · GLA](../reference/gla.md) | linear | 759,040 | 182.6 | 236,506 | 36 | reference | – | 1 | 0 | 1.41 B | 46.4% | +0 M |
| [DeltaNet](../reference/deltanet.md) | linear | 1,286,745 | 309.5 | 410,819 | 35 | reference | – | 2 | 0 | 1.46 B | 48.1% | +50 M |
| [Mixture of Block Attention · MoBA](../reference/moba.md) | sparse | 14,020 | 3.4 | 4,594 | 32 | reference | – | 2 | 0 | 1.46 B | 48.2% | +50 M |
| [Native Sparse Attention · NSA](../reference/nsa.md) | sparse | 67,168 | 16.2 | 19,041 | 34 | reference | – | 3 | 0 | 1.38 B | 47.4% | +0 M |
| [Qwen Sparse Attention · QSA](../reference/qsa.md) | sparse | 68,603 | 16.5 | 40,431 | 38 | reference | – | 1 | 0 | 1.38 B | 47.5% | +0 M |
| [SeerAttention-style](../reference/seer.md) | sparse | 71,547 | 17.2 | 41,903 | 37 | reference | – | 3 | 0 | 1.38 B | 47.2% | +0 M |
| [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | sparse | 77,464 | 18.6 | 41,290 | 39 | reference | – | 3 | 0 | 1.32 B | 45.9% | −50 M |
| [Ouro · LoopLM](../reference/ouro.md) | looped | 4,024 | 1.0 | 1,198 | 34 | reference | – | 3 | 0 | 0.61 B | 49.7% | −352 M |
| [Fixed Recursive](../reference/fixed_recursive.md) | looped | 4,283 | 1.0 | 1,289 | 32 | reference | – | 2 | 0 | 0.93 B | 48.8% | −201 M |
| [Universal Transformer · ACT](../reference/ut_act.md) | looped | 4,488 | 1.1 | 1,374 | 35 | reference | – | 3 | 0 | 0.74 B | 47.5% | −302 M |
| [DeepLoop](../reference/deeploop.md) | looped | 4,807 | 1.2 | 1,505 | 32 | reference | – | 5 | 0 | 0.74 B | 47.5% | −302 M |
| [Huginn · Recurrent-depth](../reference/huginn.md) | looped | 5,804 | 1.4 | 2,429 | 32 | reference | – | 5 | 0 | 0.87 B | 46.3% | −252 M |
| [Inkling REL](../reference/inkling_rel.md) | others | 4,040 | 1.0 | 1,052 | 34 | reference | 264 | 2 | 3 | 1.29 B | 46.7% | −50 M |
| [SSSL](../reference/sssl.md) | others | 4,289 | 1.0 | 1,283 | 32 | reference | – | 2 | 0 | 1.38 B | 47.3% | +0 M |
| [Gated Attention · elementwise](../reference/gated_attention.md) | others | 4,432 | 1.1 | 1,197 | 32 | reference | 63 | 2 | 1 | 1.31 B | 46.2% | −50 M |
| [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | others | 4,586 | 1.1 | 1,251 | 32 | reference | 77 | 1 | 5 | 0.74 B | 6.8% | −604 M |
| [XSA · Exclusive Self Attention](../reference/xsa.md) | others | 4,732 | 1.1 | 1,400 | 32 | reference | 52 | 0 | 0 | 1.36 B | 48.3% | +0 M |
| [Gated Attention · headwise](../reference/gated_attention_headwise.md) | others | 4,824 | 1.2 | 1,308 | 32 | reference | 63 | 0 | 1 | 1.36 B | 48.2% | +0 M |
| [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | others | 5,392 | 1.3 | 1,615 | 32 | reference | 77 | 1 | 5 | 0.74 B | 6.8% | −604 M |
| [Static ShortConv · MLP output](../reference/sconv_out.md) | others | 6,273 | 1.5 | 1,423 | 34 | reference | 77 | 0 | 1 | 1.36 B | 48.2% | +0 M |
| [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | others | 7,782 | 1.9 | 1,837 | 34 | reference | 107 | 0 | 1 | 1.36 B | 48.1% | +0 M |
| [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | others | 15,019 | 3.6 | 3,522 | 35 | reference | 126 | 0 | 5 | 1.36 B | 48.2% | +0 M |
| [Hydra](../reference/hydra.md) | others | 18,745 | 4.5 | 4,547 | 35 | reference | 306 | 2 | 14 | 1.78 B | 61.2% | +436 M |

## How to read it

- **Operator calls** are the operators charged in one traced training update: forward, backward and optimizer. They measure how fragmented the computation is, not how much of it there is. The count depends on the traced backend: the `reference` backend of a linear mixer runs its recurrence as many small operators, while a chunked kernel (`fla_chunk64`) folds them. Compare methods on the same backend.
- **Distinct operators** counts operator names across the three phases.
- **Plugin lines** are code lines of the plugin package and of any plugin it imports. Methods built into the shared model code have none to count.
- **Settings changed** counts configuration fields that differ from the Dense Baseline; **plugin options** counts the options a plugin declares. A built-in method may also read shared fields at their default, which this does not count.
- **Lookup share** is the fraction of parameters read by index: the token embedding, the shell's value embeddings and any table a method adds. The Dense shell is already about half lookup parameters, so read the last column for what a method adds.
- Indexing operators cost no FLOPs and are not in the cost proofs, so memory traffic is not visible here.

No per-operator record in the repository for: Circle Loop, Gated Slot Attention · GSA + QK-norm, Grouped-Query Attention · GQA, LoopFormer-Fixed2, Mixture-of-Recursions · MoR, Multi-Query Attention · MQA.
