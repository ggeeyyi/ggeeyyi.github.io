# Compare against a control at the same update

> Use when: deciding whether a candidate is better than its parent.

1. Train the control in the same runtime to every update at which you will read a candidate. Data order and seed are
   fixed, so the two runs see the same batches.
2. Read candidate minus control at the same update. Never compare across updates or with a published validation
   number: research reads the dev split.
3. Look the gap up in the trust table of `tables/proxy-fidelity` before acting on it.
4. Read at two lengths. A gap that grows is stronger evidence than a larger gap that shrinks.
5. Do not extend a candidate past the last update of its control.

## Related

- [A small gap at 2,000 updates is close to a coin flip](../pitfalls/small-early-gaps.md)
- [Early gaps shrink to about a third](../pitfalls/early-gaps-shrink.md)
- [Proxy fidelity](../tables/proxy-fidelity.md)
