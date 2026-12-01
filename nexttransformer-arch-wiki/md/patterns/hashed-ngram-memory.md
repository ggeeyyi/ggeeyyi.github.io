# Hashed n-gram memory

Status: **heavily explored**

> Use when: never by default. Read the two pitfalls first; this is the attractor most sessions fell into.

## What it is
Each position hashes its trailing bigram (and trigram) into embedding tables and reads the result. The lookup costs no
FLOPs in the ledger, so the tables are parameters without a charge: 0.34 to 0.49 billion of them in the two formal runs.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | −0.0067 | 35.99 | +2.90 | 0.8069 | 4 → 3 | 1.36 B |
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 0.6552 | −0.0092 | 35.51 | +2.42 | 0.8011 | 1 → 2 | 1.85 B |
| [Hydra](../reference/hydra.md) | 0.6550 | −0.0095 | 37.04 | +3.94 | 0.8046 | 2 → 1 | 1.78 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- N-gram AttnRes-Canon adds the lookup to the token embedding. BPB improves by 0.0025; CORE falls by 0.48.
- Hydra reads the memory as one more depth source and never adds it to the input, on a deeper and narrower trunk. BPB
  improves by 0.0028 and CORE rises by 1.05. Depth and the read path changed together, so the cause is not isolated.
- In research, most memory variants led their control by 0.0015 to 0.0082 dev BPB at 1,024 to 2,048 updates.
- 162 of the 223 candidates in the first six v2 sessions carried such a memory.

## Not yet tried
- Hydra's trunk without the memory, and Hydra's read path at 23 layers, as formal runs.
- The memory on a trunk other than AttnRes-Canon.

## Related

- [Lookup tables are free parameters](../pitfalls/free-lookup-parameters.md)
- [Validation BPB and CORE can disagree](../pitfalls/bpb-core-divergence.md)
- [The optimizer group of a new parameter depends on its name and shape](../pitfalls/optimizer-groups.md)
- [Add a lookup table](../recipes/register-a-lookup-table.md)
- [Depth and width reallocation](depth-width-reallocation.md)
