# Tried and not better

Each entry states the conditions. An entry at research length is a prior, not a verdict: one attempt at 2,000
updates has been wrong often (see `pitfalls/small-early-gaps`).

| Change | Tested on | Length | Attempts | Result |
|---|---|---|---|---|
| Sigmoid gate on the attention output | Dense Baseline, AttnRes-Canon | formal | 3 | No BPB gain; CORE up on Dense only |
| Input-conditioned convolution taps | Dense Baseline with ShortConv | formal | 1 | Loses the gain of static taps |
| Removing rotary positions | MLA | formal | 1 | 0.0097 BPB and 4.88 CORE worse |
| Positive ELU features with fixed q/k scale | linear attention | formal | 1 | Last of the linear family |
| Sparse attention in place of full attention | hybrid with GDN | formal | 2 | 0.0009 to 0.0018 BPB worse |
| A deeper layout | the Arena v1 search parent | 2,000 updates | 1 | No gain |
| Value embeddings on every layer | the Arena v1 search parent | 2,000 updates | 1 | No gain |
| MoE feed-forward layers | the Arena v1 search parent | 2,000 updates | 1 | No gain |
| Hashed memory added to the token embedding | AttnRes-Canon | formal | 1 | BPB better, CORE worse |

## Related

- [Attention output gates](../patterns/attention-output-gates.md)
- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)
