# Research sessions

Every trained candidate of the recorded Arena v2 research sessions: dev BPB against the session's own control at the same update. These are research-level readings (one seed, constant learning rate).

## Session 1

20 candidates registered, 11 trained. Submitted: `lexical_stream_canon`.

| Candidate | Layers | Parameters | Readings: update, dev BPB (gap to control) | |
|---|---:|---:|---|---|
| temporal_depth_memory `136b362b` | 23 | 1.43 B | 64: 1.4387 (+0.0299); 512: 0.9018 (+0.0039); 2,048: 0.8096 (+0.0028) |  |
| temporal_depth_memory `87ae0628` | 23 | 1.36 B | 64: 1.4711 (+0.0623); 512: 0.9026 (+0.0046) |  |
| two_scale_lexical_depth `c188fa76` | 21 | 1.38 B | 64: 1.5307 (+0.1219); 512: 0.9065 (+0.0086) |  |
| lexical_stream_canon `96e106ed` | 23 | 1.42 B | 64: 1.3936 (−0.0153); 512: 0.8978 (−0.0001); 2,048: 0.8064 (−0.0004); 4,096: 0.7861 (−0.0002); 6,144: 0.7780; 8,192: 0.7726; 12,288: 0.7651; 15,692: 0.7598 | submitted |
| temporal_depth_memory `2097e335` | 23 | 1.63 B | 64: 1.4425 (+0.0336); 512: 0.9007 (+0.0028); 2,048: 0.8086 (+0.0018) |  |
| canon_reference_control `745f2b2e` | 23 | 1.36 B | 64: 1.4088; 512: 0.8979; 2,048: 0.8068; 4,096: 0.7863 | control |
| temporal_depth_memory `fc0ecc3e` | 26 | 1.50 B | 64: 1.4946 (+0.0857); 512: 0.9038 (+0.0059) |  |
| lexical_canon_depth `d7865d01` | 23 | 1.43 B | 64: 1.4103 (+0.0015); 512: 0.8963 (−0.0016); 2,048: 0.8066 (−0.0002); 4,096: 0.7865 (+0.0002); 6,144: 0.7785; 8,192: 0.7735 |  |
| lexical_canon_depth `bf74e24f` | 23 | 1.63 B | 512: 0.8955 (−0.0024); 2,048: 0.8067 (−0.0001) |  |
| lexical_stream_canon `91ef3aad` | 23 | 1.62 B | 512: 0.8985 (+0.0006); 2,048: 0.8077 (+0.0009) |  |
| contextual_lexical_writes `a2a4c8c7` | 23 | 1.42 B | 512: 0.8996 (+0.0016); 2,048: 0.8074 (+0.0006) |  |

## Session 2

85 candidates registered, 9 trained. Submitted: `ngram_canon_attnres`.

| Candidate | Layers | Parameters | Readings: update, dev BPB (gap to control) | |
|---|---:|---:|---|---|
| Full AttnRes with Canon layers (baseline reproduction) `b9340562` | 23 | 1.36 B | 256: 0.9770; 1,024: 0.8416; 2,048: 0.8085 | control |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `ac3507ba` | 23 | 1.76 B | 1,024: 0.8373 (−0.0043) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `fbeae864` | 23 | 1.85 B | 1,024: 0.8371 (−0.0045) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `7f79da80` | 23 | 1.76 B | 1,024: 0.8375 (−0.0040) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `cb1f3723` | 23 | 1.85 B | 1,024: 0.8383 (−0.0033) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `c7e2fa1b` | 23 | 1.85 B | 1,024: 0.8368 (−0.0048) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `92e70896` | 23 | 1.85 B | 1,024: 0.8357 (−0.0059) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `82b26e48` | 23 | 1.85 B | 1,024: 0.8335 (−0.0080); 2,048: 0.8015 (−0.0070) | submitted |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `acf6b43e` | 23 | 1.85 B | 1,024: 0.8334 (−0.0082) |  |
| Hashed n-gram memory + Full AttnRes + Canon-A/B/C/D `d12072a2` | 23 | 1.85 B | 32: 1.6882 |  |

## Session 3

81 candidates registered, 7 trained. Submitted: `hydra`.

| Candidate | Layers | Parameters | Readings: update, dev BPB (gap to control) | |
|---|---:|---:|---|---|
| Hydra `0dfce9f9` | 23 | 1.36 B | 2,000: 0.8079 | control |
| Hydra `a5e2eb84` | 23 | 1.83 B | 2,000: 0.8058 (−0.0021) |  |
| Hydra `d6e61f10` | 23 | 1.76 B | 2,000: 0.8064 (−0.0015) |  |
| Hydra `51fe291f` | 23 | 1.83 B | 2,000: 0.8087 (+0.0008) |  |
| Hydra `27034e6f` | 23 | 1.83 B | 2,000: 0.8051 (−0.0028) |  |
| Hydra `9d4538c6` | 23 | 1.83 B | 2,000: 0.8048 (−0.0031); 6,000: 0.7763 |  |
| Hydra `7306b9fd` | 27 | 1.78 B | 2,000: 0.8061 (−0.0018); 6,000: 0.7764 | submitted |

## Session 4

8 candidates registered, 6 trained. Submitted: `canon_depth_lab`.

| Candidate | Layers | Parameters | Readings: update, dev BPB (gap to control) | |
|---|---:|---:|---|---|
| Canon depth mixing research `c378a684` | 23 | 1.36 B | 64: 1.4099; 128: 1.1144 | control |
| Canon attention residuals with n-gram memory `c818d85e` | 23 | 1.76 B | 64: 1.4070 (−0.0030) |  |
| Canon depth mixing research `28eb5245` | 23 | 1.36 B | 64: 1.4714 (+0.0615) |  |
| Canon depth mixing research `bbf93dbc` | 23 | 1.36 B | 64: 1.4063 (−0.0036) |  |
| Canon depth mixing research `4fc640aa` | 23 | 1.36 B | 64: 1.3723 (−0.0377); 128: 1.0861 (−0.0283) | submitted |
| Canon attention residuals with explicit RMS normalization `3235d13c` | 23 | 1.36 B | 64: 1.4033 (−0.0066) |  |
