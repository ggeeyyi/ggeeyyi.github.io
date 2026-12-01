# Protocol constants

| Control | Value |
|---|---|
| Data | ClimbMix at a pinned revision; one tokenizer (32,768 tokens); one global sample order |
| Context | 2,048 tokens |
| Budget | 49.152B input tokens; 1,048,576 tokens per update; 46,875 updates; seed 42 |
| Training cost | within 1% of 4.67239832544785 GFLOPs per input token at admission, 2% cumulatively |
| Optimizer | Muon for block matrices; AdamW groups for embeddings, head and scalars; fixed rates |
| Schedule | warm-up 40 updates; constant until update 16,406; then linear decay to 5% of the peak |
| Evaluation | validation BPB every 250 updates; CORE-22 at 8K, 16K, 24K, 32K, 40K and 46,875 |
| Research signal | training loss and dev-split BPB; the validation shard and CORE-22 are reserved |
| Not controlled | parameters, memory, speed |

Source: the protocol documentation and `nexttransformer/protocol/spec.py`.
