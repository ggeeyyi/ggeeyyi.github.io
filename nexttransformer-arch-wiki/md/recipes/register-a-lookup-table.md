# Add a lookup table

> Use when: a design needs an embedding-style table.

1. Check the pitfall on free parameters; the table must be justified by more than its size.
2. Place the table where an AdamW embedding group picks it up, and confirm it in the optimizer's group listing.
3. Project the lookup with a zero-initialised matrix so that the model starts as its parent.
4. Research profiles bound memory, which bounds table size. Price the candidate before training to find the bound.

## Related

- [Lookup tables are free parameters](../pitfalls/free-lookup-parameters.md)
- [The optimizer group of a new parameter depends on its name and shape](../pitfalls/optimizer-groups.md)
