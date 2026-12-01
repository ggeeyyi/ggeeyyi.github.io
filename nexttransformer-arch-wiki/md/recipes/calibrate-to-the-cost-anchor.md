# Calibrate a design to the cost anchor

> Use when: a design's training cost is outside 1% of the anchor.

Trade layers against FFN width. Published designs give working points:

| Layers | FFN | Example |
|---|---|---|
| 23 | 6144 | Dense Baseline, AttnRes-Canon |
| 27 | 4608 | Hydra |
| 24 | 5760 | Hybrid GDN + MHA 3:1 |
| 22 | 6528 | Hybrid GDN + MHA 1:1 |
| 21 | 6272 | Gated Attention, elementwise |
| 26 | 6144 | GQA, MLA (fewer attention parameters) |

Steps:
1. Run the static cost audit on the design at 23 layers and FFN 6144.
2. If it is over, lower the FFN width first; if far under, add layers.
3. Use a calibration grid to bracket the anchor, then pick the point nearest zero error.
4. Record the final error. A change of depth is itself a design change (see the reallocation pattern).

## Related

- [An operator the ledger cannot charge fails the cost audit](../pitfalls/ledger-coverage.md)
- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
