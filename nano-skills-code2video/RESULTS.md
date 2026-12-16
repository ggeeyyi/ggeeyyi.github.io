# Test results

## Every arm, every check

| arm | builds: logic tokens | all stated tests pass | unstated robustness tests | lost update (ledger) | films: logic tokens | all checks pass | blind craft score, 1 to 5 (Claude / Astra) |
|---|---|---|---|---|---|---|---|
| no skill | baseline | 18/18 | 134/138 | 0/3 | baseline | 6/6 | 4.3 / 3.8 |
| reminder only (no rules) | -6% | 11/12 | 90/92 | 0/2 | -23% | 4/4 | 3.0 / 3.2 |
| nano-coding v2.2 (reference) | -16% | 15/18 | 137/138 | 2/3 | -36% | 6/6 | 3.0 / 2.8 |
| this skill v1.1 | -19% | 18/18 | 137/138 | 2/3 | -37% | 6/6 | 2.3 / 2.5 |
| **this skill v1.2** | -8% | 18/18 | 138/138 | 0/3 | -7% | 6/6 | 4.2 / 4.2 |

Logic tokens: mean over tasks of the change against the no-skill arm of the main runs. The reminder-only arm, v1.2, the
lost-update probe and the blind craft scores were added after the main results were seen (not pre-registered).

## S: build from SPEC.md (54 cells)

| task | arm | runs | all explicit pass | implicit | logic tokens | vs no skill | source tokens | files | other-file tokens | comment+doc tokens | ident length | long lines | cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| evalkit | no skill | 3 | 3/3 | 23/24 | 3,498 | – | 3,759 | 7.7 | 0 | 211 | 4.97 | 0 | $0.98 |
| evalkit | nano-coding v2.2 | 3 | 3/3 | 24/24 | 3,321 | -5% | 3,530 | 3.3 | 0 | 157 | 5.54 | 3 | $1.09 |
| evalkit | nano-skills-code2video | 3 | 3/3 | 23/24 | 3,137 | -10% | 3,604 | 2.0 | 81 | 368 | 7.19 | 0 | $1.29 |
| ledger | no skill | 3 | 3/3 | 24/24 | 4,066 | – | 4,371 | 4.0 | 0 | 221 | 6.28 | 0 | $1.27 |
| ledger | nano-coding v2.2 | 3 | 3/3 | 24/24 | 3,401 | -16% | 3,633 | 4.0 | 0 | 142 | 6.97 | 0 | $1.11 |
| ledger | nano-skills-code2video | 3 | 3/3 | 24/24 | 3,108 | -24% | 3,381 | 2.0 | 0 | 219 | 7.72 | 0 | $1.14 |
| recur | no skill | 3 | 3/3 | 21/21 | 3,944 | – | 4,383 | 3.0 | 0 | 364 | 5.71 | 0 | $1.39 |
| recur | nano-coding v2.2 | 3 | 0/3 | 21/21 | 2,598 | -34% | 2,926 | 3.0 | 0 | 290 | 5.68 | 0 | $1.36 |
| recur | nano-skills-code2video | 3 | 3/3 | 21/21 | 2,727 | -31% | 3,319 | 2.0 | 74 | 529 | 6.51 | 1 | $1.46 |
| tpl | no skill | 3 | 3/3 | 24/24 | 5,757 | – | 6,054 | 4.3 | 0 | 229 | 5.72 | 0 | $1.53 |
| tpl | nano-coding v2.2 | 3 | 3/3 | 24/24 | 4,381 | -24% | 4,707 | 4.0 | 0 | 260 | 5.76 | 0 | $1.75 |
| tpl | nano-skills-code2video | 3 | 3/3 | 24/24 | 4,323 | -25% | 4,825 | 2.0 | 0 | 421 | 7.17 | 0 | $1.77 |
| kinema | no skill | 3 | 3/3 | 21/21 | 3,713 | – | 3,957 | 5.0 | 0 | 212 | 4.31 | 0 | $1.10 |
| kinema | nano-coding v2.2 | 3 | 3/3 | 21/21 | 3,660 | -1% | 3,892 | 3.0 | 0 | 175 | 4.94 | 1 | $1.25 |
| kinema | nano-skills-code2video | 3 | 3/3 | 21/21 | 3,355 | -10% | 3,743 | 2.3 | 0 | 328 | 6.18 | 0 | $1.29 |
| tonewright | no skill | 3 | 3/3 | 21/24 | 4,350 | – | 4,738 | 6.0 | 0 | 304 | 5.64 | 0 | $1.16 |
| tonewright | nano-coding v2.2 | 3 | 3/3 | 23/24 | 3,638 | -16% | 4,070 | 4.0 | 0 | 335 | 5.84 | 4 | $1.32 |
| tonewright | nano-skills-code2video | 3 | 3/3 | 24/24 | 3,653 | -16% | 4,327 | 3.3 | 24 | 538 | 7.15 | 0 | $1.47 |

Mean over tasks, logic tokens, nano-coding v2.2 against no skill: **-16.2%**

Mean over tasks, logic tokens, nano-skills-code2video against no skill: **-19.2%**

## V: open film briefs (18 cells)

| task | arm | runs | all explicit pass | implicit | logic tokens | vs no skill | source tokens | files | other-file tokens | comment+doc tokens | ident length | long lines | cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| race | no skill | 3 | 3/3 | – | 5,411 | – | 6,825 | 3.0 | 594 | 1,022 | 4.59 | 0 | $1.84 |
| race | nano-coding v2.2 | 3 | 3/3 | – | 3,475 | -36% | 3,868 | 3.0 | 310 | 297 | 4.63 | 8 | $1.03 |
| race | nano-skills-code2video | 3 | 3/3 | – | 3,322 | -39% | 3,975 | 3.0 | 186 | 546 | 6.41 | 2 | $1.08 |
| drops | no skill | 3 | 3/3 | – | 6,123 | – | 7,813 | 3.0 | 847 | 1,279 | 4.47 | 0 | $2.73 |
| drops | nano-coding v2.2 | 3 | 3/3 | – | 3,893 | -36% | 4,395 | 3.0 | 404 | 409 | 5.22 | 8 | $1.40 |
| drops | nano-skills-code2video | 3 | 3/3 | – | 3,899 | -36% | 4,665 | 3.0 | 342 | 637 | 6.67 | 1 | $1.41 |

Mean over tasks, logic tokens, nano-coding v2.2 against no skill: **-36.1%**

Mean over tasks, logic tokens, nano-skills-code2video against no skill: **-37.5%**

## C: fixed start + CHANGE.md (36 cells)

| task | arm | runs | all explicit pass | implicit | logic tokens | vs no skill | source tokens | files | changed lines | comment+doc tokens | ident length | long lines | cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| evalkit | no skill | 2 | 2/2 | 16/16 | 3,694 | – | 4,231 | 4.0 | 224 | 430 | 6.15 | 0 | $0.79 |
| evalkit | nano-coding v2.2 | 2 | 2/2 | 16/16 | 3,568 | -3% | 4,070 | 4.0 | 228 | 411 | 5.91 | 0 | $0.91 |
| evalkit | nano-skills-code2video | 2 | 2/2 | 16/16 | 3,586 | -3% | 4,209 | 4.0 | 248 | 521 | 6.05 | 0 | $1.04 |
| ledger | no skill | 2 | 2/2 | 15/16 | 4,058 | – | 4,293 | 6.0 | 212 | 170 | 7.38 | 0 | $0.85 |
| ledger | nano-coding v2.2 | 2 | 2/2 | 16/16 | 3,938 | -3% | 4,203 | 6.0 | 185 | 206 | 7.34 | 0 | $0.87 |
| ledger | nano-skills-code2video | 2 | 2/2 | 16/16 | 3,968 | -2% | 4,346 | 6.0 | 214 | 294 | 7.50 | 0 | $0.99 |
| recur | no skill | 2 | 2/2 | 16/16 | 3,296 | – | 3,820 | 4.0 | 182 | 464 | 6.93 | 0 | $0.81 |
| recur | nano-coding v2.2 | 2 | 2/2 | 16/16 | 3,062 | -7% | 3,518 | 4.0 | 116 | 399 | 6.98 | 0 | $0.72 |
| recur | nano-skills-code2video | 2 | 2/2 | 16/16 | 3,215 | -2% | 3,805 | 4.0 | 169 | 526 | 7.08 | 0 | $0.96 |
| tpl | no skill | 2 | 2/2 | 16/16 | 4,096 | – | 4,510 | 6.0 | 182 | 334 | 6.66 | 0 | $1.09 |
| tpl | nano-coding v2.2 | 2 | 2/2 | 16/16 | 4,040 | -1% | 4,480 | 6.0 | 174 | 368 | 6.66 | 0 | $1.05 |
| tpl | nano-skills-code2video | 2 | 2/2 | 16/16 | 4,064 | -1% | 4,596 | 6.0 | 197 | 446 | 6.71 | 0 | $1.10 |
| kinema | no skill | 2 | 2/2 | 16/16 | 4,310 | – | 5,102 | 5.0 | 207 | 694 | 5.55 | 0 | $1.09 |
| kinema | nano-coding v2.2 | 2 | 2/2 | 16/16 | 4,048 | -6% | 4,748 | 5.0 | 167 | 606 | 5.53 | 0 | $0.94 |
| kinema | nano-skills-code2video | 2 | 2/2 | 16/16 | 4,135 | -4% | 4,921 | 5.0 | 180 | 684 | 5.66 | 0 | $1.15 |
| tonewright | no skill | 2 | 2/2 | 16/16 | 4,080 | – | 4,838 | 4.0 | 162 | 597 | 5.77 | 0 | $0.90 |
| tonewright | nano-coding v2.2 | 2 | 2/2 | 16/16 | 3,880 | -5% | 4,627 | 4.0 | 130 | 594 | 5.80 | 0 | $1.06 |
| tonewright | nano-skills-code2video | 2 | 2/2 | 16/16 | 3,882 | -5% | 4,654 | 4.0 | 140 | 612 | 5.83 | 0 | $1.14 |

Mean over tasks, logic tokens, nano-coding v2.2 against no skill: **-4.3%**

Mean over tasks, logic tokens, nano-skills-code2video against no skill: **-2.9%**

## M: a no-skill maintainer changes each arm's build (36 cells)

| task | arm | runs | all explicit pass | implicit | logic tokens | vs no skill | source tokens | files | changed lines | comment+doc tokens | ident length | long lines | cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| evalkit | no skill | 2 | 2/2 | 16/16 | 4,374 | – | 4,904 | 8.0 | 222 | 445 | 5.41 | 0 | $1.06 |
| evalkit | nano-coding v2.2 | 2 | 2/2 | 16/16 | 3,866 | -12% | 4,218 | 3.5 | 153 | 286 | 5.97 | 4 | $1.03 |
| evalkit | nano-skills-code2video | 2 | 2/2 | 16/16 | 4,042 | -8% | 4,708 | 2.0 | 201 | 536 | 7.38 | 0 | $1.32 |
| ledger | no skill | 2 | 2/2 | 16/16 | 5,793 | – | 6,210 | 4.0 | 248 | 296 | 6.56 | 0 | $1.26 |
| ledger | nano-coding v2.2 | 2 | 2/2 | 16/16 | 4,783 | -17% | 5,100 | 4.0 | 234 | 172 | 7.00 | 2 | $1.13 |
| ledger | nano-skills-code2video | 2 | 2/2 | 16/16 | 4,327 | -25% | 4,648 | 2.0 | 240 | 239 | 7.76 | 0 | $1.24 |
| recur | no skill | 2 | 2/2 | 16/16 | 4,738 | – | 5,298 | 3.0 | 159 | 471 | 5.71 | 0 | $1.11 |
| recur | nano-coding v2.2 | 2 | 0/2 | 16/16 | 3,310 | -30% | 3,732 | 3.0 | 110 | 370 | 5.71 | 0 | $0.90 |
| recur | nano-skills-code2video | 2 | 2/2 | 16/16 | 3,456 | -27% | 4,128 | 2.0 | 118 | 604 | 6.69 | 1 | $0.91 |
| tpl | no skill | 2 | 2/2 | 16/16 | 6,468 | – | 6,918 | 5.0 | 247 | 348 | 5.87 | 0 | $1.11 |
| tpl | nano-coding v2.2 | 2 | 2/2 | 16/16 | 5,290 | -18% | 5,796 | 4.0 | 260 | 422 | 6.05 | 2 | $1.35 |
| tpl | nano-skills-code2video | 2 | 2/2 | 16/16 | 5,144 | -20% | 5,740 | 2.0 | 252 | 502 | 7.17 | 0 | $1.17 |
| kinema | no skill | 2 | 2/2 | 16/16 | 5,060 | – | 5,427 | 5.0 | 224 | 318 | 4.86 | 0 | $1.01 |
| kinema | nano-coding v2.2 | 2 | 2/2 | 16/16 | 4,800 | -5% | 5,150 | 3.0 | 177 | 288 | 5.29 | 3 | $1.13 |
| kinema | nano-skills-code2video | 2 | 2/2 | 16/16 | 4,576 | -10% | 5,168 | 2.5 | 196 | 498 | 6.38 | 0 | $1.08 |
| tonewright | no skill | 2 | 2/2 | 14/16 | 5,398 | – | 5,804 | 6.0 | 198 | 326 | 5.72 | 0 | $1.19 |
| tonewright | nano-coding v2.2 | 2 | 2/2 | 15/16 | 4,950 | -8% | 5,544 | 4.0 | 169 | 460 | 6.07 | 7 | $1.22 |
| tonewright | nano-skills-code2video | 2 | 2/2 | 16/16 | 5,095 | -6% | 5,955 | 4.0 | 224 | 704 | 7.13 | 0 | $1.39 |

Mean over tasks, logic tokens, nano-coding v2.2 against no skill: **-15.1%**

Mean over tasks, logic tokens, nano-skills-code2video against no skill: **-15.9%**

## Astra replication (GPT-6.3 Astra, build from SPEC.md) (12 cells)

| task | arm | runs | all explicit pass | implicit | logic tokens | vs no skill | source tokens | files | other-file tokens | comment+doc tokens | ident length | long lines | cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ledger | no skill | 2 | 2/2 | 14/16 | 3,358 | – | 3,568 | 5.5 | 4 | 158 | 6.80 | 0 | – |
| ledger | nano-coding v2.2 | 2 | 2/2 | 14/16 | 2,860 | -15% | 2,956 | 2.0 | 0 | 36 | 6.63 | 0 | – |
| ledger | nano-skills-code2video | 2 | 2/2 | 14/16 | 2,774 | -17% | 2,896 | 2.0 | 8 | 99 | 7.02 | 0 | – |
| tpl | no skill | 2 | 2/2 | 16/16 | 3,603 | – | 3,739 | 5.0 | 0 | 100 | 6.38 | 0 | – |
| tpl | nano-coding v2.2 | 2 | 2/2 | 16/16 | 3,708 | +3% | 3,750 | 3.0 | 0 | 21 | 6.31 | 0 | – |
| tpl | nano-skills-code2video | 2 | 2/2 | 16/16 | 3,315 | -8% | 3,440 | 2.0 | 6 | 102 | 6.67 | 0 | – |

Mean over tasks, logic tokens, nano-coding v2.2 against no skill: **-6.0%**

Mean over tasks, logic tokens, nano-skills-code2video against no skill: **-12.7%**

## Pre-registered criteria (eval/PREREG.md), nano-skills-code2video against no skill

| criterion | threshold | measured | met |
|---|---|---|---|
| 主指标：S 套件逻辑 token（相对无技能） | −10% 或更好 | −19.2% | yes |
| 主指标：V 套件逻辑 token（相对无技能） | −10% 或更好 | −37.5% | yes |
| 正确性：S 套件显式验收全过的格数 | 不比无技能少超过 1 格 | 18/18，无技能 18/18 | yes |
| 正确性：V 套件显式验收全过的格数 | 不比无技能少超过 1 格 | 6/6，无技能 6/6 | yes |
| 健壮性：S 套件隐含测试通过率 | 不比无技能低超过 2 个百分点 | 99.3%，无技能 97.1% | yes |
| 没有靠压缩取巧：标识符平均长度 | 不低于无技能的 95% | 6.88，无技能 5.21 | yes |
| 没有靠压缩取巧：压行和超长行 | 不多于无技能 | 4 行，无技能 0 行 | NO |
| 没有靠压缩取巧：注释和文档 token | 不少于无技能的一半 | 448，无技能 480 | yes |

All criteria met: **no**

Skill invoked: installed only (no reminder) 2/6 cells; with the session-start reminder 72/72 cells.
