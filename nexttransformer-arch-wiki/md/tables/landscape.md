# Landscape

All 45 runs with an audited final result under the reference protocol, best BPB first.

| Rank | Method | Family | Final BPB | CORE | CORE rank | BPB at 2,000 | Rank at 2,000 | Start |
|---:|---|---|---:|---:|---:|---:|---:|---|
| 1 | [Hydra](../reference/hydra.md) | others | 0.6550 | 37.04 | 1 | 0.8046 | 2 | steady |
| 2 | [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | residual | 0.6552 | 35.51 | 5 | 0.8011 | 1 | steady |
| 3 | [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | residual | 0.6578 | 35.99 | 3 | 0.8069 | 4 | steady |
| 4 | [Gated AttnRes-Canon](../reference/canon_depth_lab.md) | others | 0.6580 | 35.92 | 4 | 0.8068 | 3 | steady |
| 5 | [MSAR](../reference/msar.md) | residual | 0.6583 | 36.75 | 2 | 0.8101 | 8 | steady |
| 6 | [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | residual | 0.6589 | 35.33 | 6 | 0.8103 | 10 | steady |
| 7 | [SimpleHC](../reference/simplehc.md) | residual | 0.6601 | 35.11 | 7 | 0.8086 | 6 | steady |
| 8 | [Block Attention Residuals · AttnRes](../reference/attnres.md) | residual | 0.6602 | 34.00 | 11 | 0.8107 | 11 | steady |
| 9 | [Hyper-Connections · HC](../reference/hc.md) | residual | 0.6617 | 35.09 | 8 | 0.8126 | 18 | slow starter |
| 10 | [Hybrid GDN + MHA 3:1](../reference/gdn_hybrid.md) | hybrid | 0.6620 | 33.37 | 16 | 0.8102 | 9 | steady |
| 11 | [Static ShortConv · MLP output](../reference/sconv_out.md) | others | 0.6623 | 34.53 | 9 | 0.8097 | 7 | steady |
| 12 | [Hybrid GDN + MHA 1:1](../reference/gdn_hybrid_swa.md) | hybrid | 0.6629 | 33.66 | 13 | 0.8107 | 12 | steady |
| 13 | [Hybrid GDN + QSA](../reference/qsa_hybrid.md) | hybrid | 0.6638 | 33.00 | 20 | 0.8218 | 27 | slow starter |
| 14 | [Hybrid GDN + SWA](../reference/gdn_hybrid_swa512.md) | hybrid | 0.6638 | 33.09 | 19 | 0.8148 | 21 | slow starter |
| 15 | [XSA · Exclusive Self Attention](../reference/xsa.md) | others | 0.6641 | 31.73 | 28 | 0.8116 | 14 | steady |
| 16 | [Kimi Delta Attention · KDA](../reference/kda.md) | linear | 0.6644 | 31.06 | 31 | 0.8214 | 26 | slow starter |
| 17 | [Dense Baseline](../reference/dense_full.md) | baseline | 0.6645 | 33.10 | 18 | 0.8125 | 17 | steady |
| 18 | [Gated Attention · headwise](../reference/gated_attention_headwise.md) | others | 0.6647 | 34.27 | 10 | 0.8113 | 13 | steady |
| 19 | [Dynamic-KV ShortConv · MLP output](../reference/sconv_dynamic_out.md) | others | 0.6649 | 33.39 | 15 | 0.8081 | 5 | fast starter |
| 20 | [Native Sparse Attention · NSA](../reference/nsa.md) | sparse | 0.6651 | 33.78 | 12 | 0.8117 | 15 | steady |
| 21 | [DeepSeek Sparse Attention · DSA](../reference/dsa.md) | sparse | 0.6652 | 31.77 | 27 | 0.8130 | 19 | steady |
| 22 | [Inkling REL](../reference/inkling_rel.md) | others | 0.6657 | 33.17 | 17 | 0.8145 | 20 | steady |
| 23 | [SeerAttention-style](../reference/seer.md) | sparse | 0.6659 | 30.81 | 33 | 0.8220 | 28 | steady |
| 24 | [Gated Linear Attention · GLA](../reference/gla.md) | linear | 0.6663 | 31.11 | 30 | 0.8225 | 30 | slow starter |
| 25 | [Gated Attention · elementwise](../reference/gated_attention.md) | others | 0.6667 | 33.58 | 14 | 0.8123 | 16 | fast starter |
| 26 | [Gated DeltaNet · GDN](../reference/gdn.md) | linear | 0.6673 | 30.55 | 34 | 0.8224 | 29 | steady |
| 27 | [Hybrid MoBA + MHA](../reference/moba_hybrid.md) | hybrid | 0.6676 | 32.74 | 21 | 0.8179 | 23 | steady |
| 28 | [Qwen Sparse Attention · QSA](../reference/qsa.md) | sparse | 0.6681 | 29.82 | 37 | 0.9393 | 45 | slow starter |
| 29 | [Hybrid DeltaNet + MHA](../reference/deltanet_hybrid.md) | hybrid | 0.6703 | 29.90 | 36 | 0.8302 | 36 | slow starter |
| 30 | [Hybrid KDA + MLA-NoPE](../reference/kda_hybrid.md) | hybrid | 0.6712 | 31.54 | 29 | 0.8257 | 34 | steady |
| 31 | [Standard Residual](../reference/residual_standard.md) | residual | 0.6712 | 31.95 | 26 | 0.8234 | 31 | steady |
| 32 | [Mixture of Block Attention · MoBA](../reference/moba.md) | sparse | 0.6714 | 31.04 | 32 | 0.8257 | 32 | steady |
| 33 | [Grouped-Query Attention · GQA](../reference/gqa.md) | others | 0.6714 | 32.62 | 22 | 0.8189 | 24 | fast starter |
| 34 | [Multi-head Latent Attention · MLA + QK-norm](../reference/mla_qknorm.md) | others | 0.6732 | 32.53 | 23 | 0.8285 | 35 | steady |
| 35 | [Multi-Query Attention · MQA](../reference/mqa.md) | others | 0.6743 | 31.96 | 25 | 0.8212 | 25 | fast starter |
| 36 | [Fixed Recursive](../reference/fixed_recursive.md) | looped | 0.6757 | 32.45 | 24 | 0.8173 | 22 | fast starter |
| 37 | [DeltaNet](../reference/deltanet.md) | linear | 0.6760 | 28.34 | 39 | 0.8390 | 39 | steady |
| 38 | [RetNet · Retention](../reference/retnet.md) | linear | 0.6797 | 29.36 | 38 | 0.8381 | 38 | steady |
| 39 | [Gated Slot Attention · GSA + QK-norm](../reference/gsa_qknorm.md) | linear | 0.6826 | 28.17 | 40 | 0.8445 | 40 | steady |
| 40 | [MLA-NoPE + QK-norm](../reference/mla_nope_qknorm.md) | others | 0.6830 | 27.65 | 42 | 0.8497 | 41 | steady |
| 41 | [Universal Transformer · ACT](../reference/ut_act.md) | looped | 0.6866 | 30.07 | 35 | 0.8257 | 33 | fast starter |
| 42 | [ELU-Norm](../reference/elu_qknorm.md) | linear | 0.6970 | 23.04 | 45 | 0.8696 | 42 | steady |
| 43 | [Huginn · Recurrent-depth](../reference/huginn.md) | looped | 0.7009 | 27.26 | 43 | 0.8722 | 43 | steady |
| 44 | [Ouro · LoopLM](../reference/ouro.md) | looped | 0.7047 | 27.70 | 41 | 0.8356 | 37 | fast starter |
| 45 | [DeepLoop](../reference/deeploop.md) | looped | 0.7145 | 25.45 | 44 | 0.9250 | 44 | steady |
