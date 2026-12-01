# Validation BPB and CORE can disagree

> Symptom: a candidate chosen on BPB ranks lower on CORE, which is what the leaderboard ranks.

## What happens
Over the published runs the two metrics agree in rank with Spearman 0.88. The exceptions follow the
mechanism:
- N-gram AttnRes-Canon has the second-best BPB and a CORE below its parent.
- Linear mixers match Dense on BPB at best and lose about 2 CORE points or more.
- Gates on the Dense Baseline raise CORE without lowering BPB.
- MSAR has the second-best CORE with a BPB behind AttnRes-Canon.

## What to do
- Ask what a change gives the model at long range. Gains that come from local statistics move BPB first.
- Research cannot measure CORE on its own candidates. Say in the proposal which metric the change is expected to move.

## Related

- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Attention output gates](../patterns/attention-output-gates.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
