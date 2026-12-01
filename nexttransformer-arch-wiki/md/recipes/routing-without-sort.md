# Route without uncovered operators

> Use when: a design selects experts, blocks or tokens.

Use `argmax` or `topk` for the choice and advanced indexing to apply it; both pass the audit. Avoid `sort`,
`index_select`, `index_add` and `logsumexp` until the ledger has rules for them.

## Related

- [An operator the ledger cannot charge fails the cost audit](../pitfalls/ledger-coverage.md)
