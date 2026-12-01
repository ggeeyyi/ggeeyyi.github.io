# The optimizer group of a new parameter depends on its name and shape

> Symptom: a new table or matrix trains badly, or differently from the same idea in a paper.

## What happens
The fixed optimizer assigns parameters by rule: the output head, the token embedding and `value_embeds` each have an
AdamW group; a few named scalars have their own; every other two-dimensional parameter goes to Muon, grouped by
shape; everything else goes to one AdamW group. A new two-dimensional lookup table therefore gets Muon's
orthogonalised update unless it is registered where an embedding group will pick it up.

## What to do
- Decide which group a new parameter should be in before training, and check `parameter_names` of the groups.
- Research sessions placed hashed tables under `value_embeds` to get the embedding-style AdamW group.

## Related

- [Add a lookup table](../recipes/register-a-lookup-table.md)
