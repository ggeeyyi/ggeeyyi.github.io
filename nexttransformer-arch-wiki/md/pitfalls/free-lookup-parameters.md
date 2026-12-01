# Lookup tables are free parameters

> Symptom: a candidate gains BPB by adding hundreds of millions of table parameters at no charged cost.

## What happens
The ledger charges floating-point work. `gather`, `index` and `index_put` are charged nothing, so an embedding-style
lookup adds parameters without adding cost. The protocol does not limit parameters.

## Evidence
- The two formal runs with a hashed memory hold 0.34 and 0.49 billion table parameters.
- Five of the first six v2 sessions converged on this idea.
- The BPB gain is real (0.0025). The CORE result depends on how the memory is read.

## What to do
- State the table size in the proposal and compare with the parent at equal table size where possible.
- Do not count this as a new direction. It is one cell of the archive, already filled.

## Related

- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Validation BPB and CORE can disagree](bpb-core-divergence.md)
- [Add a lookup table](../recipes/register-a-lookup-table.md)
