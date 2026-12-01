# An operator the ledger cannot charge fails the cost audit

> Symptom: the static cost audit fails on a model that runs.

## What happens
Every operator with a floating-point output must be known to the ledger. Indexing and shape operators are charged
nothing; arithmetic and matrix products have rules; anything else is unknown and the candidate is not admitted. At
the time of writing `sort`, `index_select`, `index_add` and `logsumexp` have no rule. `topk`, `gather`, `index` and
`where` are covered.

## What to do
- Express routing with `argmax` or `topk` plus advanced indexing.
- Probe an operator with a tiny plugin through the static audit before building on it.

## Related

- [Route without uncovered operators](../recipes/routing-without-sort.md)
- [Calibrate a design to the cost anchor](../recipes/calibrate-to-the-cost-anchor.md)
