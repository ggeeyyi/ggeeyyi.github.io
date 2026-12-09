# nanolize 提示词审计（prompt-audit）

2026-12-09　目标模型 Claude Fable 5.2 (claude-fable-5-2)

## 0. 前提

- 审计对象：`NVlabs/nanolize` 的 main 分支，提交 `7924214e0b423096f5aa33aa61e98450fb0cdc4a`（全新克隆，908 个文件）。
- 目标模型：Claude Fable 5.2 (claude-fable-5-2)，来自你的要求；Claude 路线本身也已经固定用它（`_claude_session.py:90`），effort 为 `high`。
- 范围：整个仓库。仓库还会调用别的提供方（默认 runner 是 `codex exec`，另有 Antigravity 和 Pi 的适配器）；这些只记录、不审计，也不建议把任何非 Claude 的文件改成 Claude。
- **git 历史没有查**：本机 git 是 2.34.1，低于指南要求的 2.45。来源（provenance）只取自代码注释和 docstring；注释里没有依据的，写作 “unknown - lookup skipped”，建立在它上面的发现最多是 Low / flag。main 只有 24 个提交，blame 大多也只会指向导入提交。
- 没有运行任何项目代码，也没有在项目里运行解释器；计数只用搜索、`wc`、`awk`、`jq` 对明确的文件路径做。
- 这台机器上的 `grep` 实际是 ugrep（有的版本会跳过 `.gitignore` 列出的文件）；目录搜索都加了指南要求的排除项。
- 信号搜索是收窄过的：只对 `prompts.json`、三个 `SKILL.md` 和 9 份 references、`AGENTS.md`、以及 9 个 harness 源文件做，不是全树。
- 仓库里没有运行日志或会话记录（`docs/data/` 下两个 JSON 是能力图计划），所以没有来自真实运行的次数。
- 没读的文件：`mcp_config.json`、`.codex-plugin/mcp.json`（MCP 配置，只报路径）；仓库里没有 `.env`、凭据或私钥文件，也没有 `.claude/` 目录。
- .env files, credential files, private keys, and a coding agent's settings and MCP files are outside this audit, so a prompt or model ID kept in one may not have been checked.
- 只提建议，没有改动仓库里的任何文件。

## 1. 最重要的几点

**提示词目录本身很干净。** `src/nanolize/prompts/prompts.json` 的 471 条里，压力用语、“一步一步想”、角色套话、已退役的模型名、给模型看的 token 上限都是 0 命中；全大写强调只有 1 处。禁令大多带着原因，约束对应着 harness 里真实存在的检查。按指南的话说：一个表面干净的地方，审计就应该说它干净，不去动它。

**问题在量，而且集中在 host 层。** 主 skill 有 279KB（P2），一个工具描述有 35K 字符（P1）；controller 指南 81KB、每轮都发（P9，成本部分见 harness 报告的 H2）。

**其余是零星的遗留**：两处改名留下的 “plugin's”（P3）、一句工作方法（P4）、一句评测行话（P5）、一个大写的 EVERY（P6）。都有补丁。

## 2. 各组数量

| 组 | 含义 | 发现数 |
|---|---|---|
| 1a | 压力用语 | 1（P6） |
| 1b | 已被 API 功能取代的脚手架 | 0（JSON 提取那一套记在 harness 报告 H3） |
| 1c | 过度指定 | 3（P4、P5、P7） |
| 1d | 残留 | 2（P8、P9） |
| 1e–1g | 其余 | 0 |
| 2 | skill 和配置文件 | 2（P2、P3） |
| 3 | 工具描述 | 1（P1） |
| 4 | 请求配置和结构 | 0（缓存顺序记在 harness 报告 H2） |

按把握：High 1，Medium 5，Low 3。按动作：rewrite 3，remove 2，flag 4。

## 3. 清单：有哪些提示词

- **提示词目录** `src/nanolize/prompts/prompts.json`：471 条，8,034 行，一句一行；`docs/prompts.md` 是生成的副本，测试里有摘要。按角色的字节数：

| 角色 | 条数 | 字节 |
|---|---|---|
| test_designer | 216 | 139,294 |
| controller | 7 | 105,131 |
| author | 129 | 104,838 |
| test_designer + test_reviewer | 16 | 30,757 |
| test_reviewer | 15 | 29,699 |
| review_chat | 3 | 17,762 |
| author + host | 72 | 11,794 |
| host | 1 | 9,787 |
| examiner | 4 | 7,904 |
| judge | 2 | 5,094 |
| solver | 1 | 2,637 |
| 多个角色共用 | 5 | 1,815 |

- **适配器里拼上去的文字**（不在目录里）：`_claude_session.py:77` OFFLINE、`claude_controller.py:43` HAND_IN、时钟行、重试提醒、`claude_role.py:115` 的答案文件说明。
- **skill**：

| 文件 | 行 | 字节 |
|---|---|---|
| `skills/nanolize-run/SKILL.md` | 3,526 | 279,265 |
| `skills/nanolize/SKILL.md` | 588 | 43,947 |
| `skills/simplify-code/SKILL.md` | 375 | 36,160 |
| `skills/nanolize-run/references/（6 份）` | 2,370 | 203,227 |
| `skills/simplify-code/references/（3 份）` | 624 | 42,170 |

- **指令文件**：`AGENTS.md`（13 行）。没有 `CLAUDE.md`、规则文件、自定义命令或子代理定义。
- **工具描述**：`src/nanolize/mcp_server.py` 里 51 个工具的 docstring，共约 11 万字符；job 工具的摘要在 `job_tools/` 里（没有读）。
- **MCP 服务器说明**：目录里的 `host.mcp_instructions`，9,788 字符。

## 4. 信号计数（prompts.json）

| 信号 | 命中 | 组 |
|---|---|---|
| 全大写强调（MUST / NEVER / IMPORTANT…） | 1 | 1a |
| 连续感叹号 | 0 | 1a |
| try to / if possible | 0 | 1a |
| “You are a helpful / expert …” | 0 | 1a |
| think step by step / 草稿区 | 0 | 1b |
| think harder / think less | 0 | 1b |
| 每 N 次工具调用做某事 | 0 | 1b |
| STEP 1 / STEP 2 式流程 | 0 | 1c |
| do not hallucinate | 0 | 1c |
| Remember, / Again, | 0 | 1d |
| 已退役的模型名 | 0 | 1d |
| 抑制更新（don't narrate…） | 0 | 1d |
| 给模型看的 token 上限 | 0 | 4 |
| 评测用语（grader / rubric / hidden） | 11 | 1c |
| delegate / sub-agent | 23 | 1d |
| double-check / verify again | 2 | 1d |
| 以 Do not / Never / Avoid 开头的行 | 81 | 1c |

有命中的几项逐条看过：评测用语 11 处里 9 处是 examiner / judge 对自己产出物的要求（保留），2 处见 P5、P7；delegate 的 23 处大多是 controller 的 follow（把步骤交回主线），其余是和工具白名单一致的禁止委派（保留）；81 行禁令大多带原因或对应 harness 的检查（保留）。三个 SKILL.md、references 和 AGENTS.md 上：大写强调、模型名之外的版本钉死、PR 号、“想清楚”类指令都是 0；模型名只在 `skills/nanolize/SKILL.md` 出现，和适配器里的默认值一致。

## 5. 发现（按把握从高到低）

### P6　judge 提示词里的 “Run EVERY supplied check”，是整个目录唯一的大写强调

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:2858` |
| **Evidence** | `prompts.json:2858` — `Run EVERY supplied check with the frozen acceptance_runner below` |
| **Pattern** | 第 1a 组 压力用语：全大写强调：一个词全大写。 |
| **Why obsolete** | 当前模型会过度响应强调；同一段已经有 “Executing at least one real check is required…” 这样的事实约束。影响很小，但它是文档里明确的一类。 |
| **Confidence** | High（高） |
| **Action** | rewrite（改写）。改成小写 every（见补丁 hunk 7）。（proposed.patch 的 hunk 7） |

### P1　start_execution_review 的描述 35,316 字符、37 个参数；51 个工具描述共约 11 万字符

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/mcp_server.py:1261`<br>`src/nanolize/mcp_server.py:1308` |
| **Evidence** | `mcp_server.py:1261` — `"""Start a detached owner-configured review; a browser submission starts each job.`<br>`mcp_server.py:1308` — `check_notes in the receipt, when present, names the retained checks of the default selection` |
| **Pattern** | 第 3 组 工具描述：把整本手册写进描述：工具描述里写了回执每个字段的含义、各种拒绝情形、与其他工具的先后关系，等于把参考手册嵌进了描述。 |
| **Why obsolete** | 描述在每次请求里都占上下文；审计指南把“嵌在描述里的协议和手册”归为放错位置，应该挪到 skill 的渐进加载里。这里还叠加了 H1：超过上限的部分 host 根本看不到。10 个工具超过 2,048 字符，5 个超过 4,096。 |
| **Confidence** | Medium（中） |
| **Action** | rewrite（改写）。描述只留：做什么、什么时候用、参数含义、一句“回执字段见 references/events-and-results.md”。回执手册放进 skill 的 references。 |

### P2　skills/nanolize-run/SKILL.md 有 3,526 行、279KB（约 7 万 token），调用时整份进上下文

| 项 | 内容 |
|---|---|
| **Location** | `skills/nanolize-run/SKILL.md:143`<br>`skills/nanolize-run/SKILL.md:2130`<br>`skills/nanolize-run/SKILL.md:2466`<br>`skills/nanolize-run/SKILL.md:3008` |
| **Evidence** | `SKILL.md:143` — `## Stage 01 — Discover (you)`<br>`SKILL.md:2130` — `## Stage 02 — Select scope (the user)`<br>`SKILL.md:2466` — `## Stages 03–06 — observe`<br>`SKILL.md:3008` — `## When the run is unattended` |
| **Pattern** | 第 2 组 skill 文件：一次读不完的 SKILL.md：一个 skill 正文覆盖全部六个阶段；仅“阶段 01”一节就有 1,987 行。references/ 下已有 6 份参考（共 203KB），但主文件没有拆。 |
| **Why obsolete** | 指南的信号是“SKILL.md 一次读不完”。host 在阶段 01 时并不需要阶段 03–06 和无人值守的近 500 行；整份加载既占上下文，也让后面的规则离使用它的时刻很远。这份文件我只读了前 147 行并扫了信号，没有逐段判断，所以只标记、不给删改。 |
| **Confidence** | Medium（中） |
| **Action** | flag（只标记）。按现有标题拆成 references/stage-01-discover.md、stage-02-select.md、stages-03-06-observe.md、unattended.md，主文件保留角色分工、开始前确认、各阶段入口和“什么时候读哪一份”。 |

### P3　controller 指南里两处 “plugin's”，全目录只有这两处

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:2099`<br>`src/nanolize/prompts/prompts.json:2397`<br>`src/nanolize/prompts/prompts.json:2093` |
| **Evidence** | `prompts.json:2099` — `The tools do each stage's work with plugin's own kernels and keep every observation`<br>`prompts.json:2397` — `advice.next is plugin's repair policy applied to this job's ledger`<br>`prompts.json:2093` — `You control one nanolize rewrite job` |
| **Pattern** | 第 2 组：改名留下的旧称呼：同一份指南开头说的是 “one nanolize rewrite job”，这两句却说 “plugin's own kernels”“plugin's repair policy”，连冠词都没有。 |
| **Why obsolete** | controller 是一个不读源码的独立会话，它的世界里没有“插件”这个东西；这个词指什么只能猜。目录里别处都写 nanolize's。 |
| **Confidence** | Medium（中） |
| **Action** | rewrite（改写）。两处改成 nanolize's（见补丁 hunk 4）。改完要按仓库规则重新生成 docs/prompts.md 和测试里的摘要。（proposed.patch 的 hunk 4） |

### P4　author 提示词里的一句工作方法：“一次只修一个根因”

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:56` |
| **Evidence** | `prompts.json:56` — `Fix one root cause or related capability group at a time.` |
| **Pattern** | 第 1c 组 过度指定：教模型怎么做：在修复说明中间规定了做事的步调，没有给出原因，也不是 harness 检查的东西。 |
| **Why obsolete** | 当前模型自己安排修复顺序通常比规定的步调好；一次调用里有多个互不相关的失败时，这句话会让它少修。同一段的其他句子（保持其他行为、verifier 怎么筛）是事实和约束，保留。 |
| **Confidence** | Medium（中） |
| **Action** | remove（删除）。删掉这一句（见补丁 hunk 5）。属于会改变行为的改动，要测。（proposed.patch 的 hunk 5） |

### P5　solver 提示词里 “Never search for hidden graders.”，与后面一句具体的话重复

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:2820`<br>`src/nanolize/prompts/prompts.json:2828` |
| **Evidence** | `prompts.json:2820` — `Never search for hidden graders.`<br>`prompts.json:2828` — `Acceptance is run after you finish by an independent judge, with checks that are not in your workspace by design` |
| **Pattern** | 第 1c 组 过度指定：评测用语：先用评测行话说一遍（hidden graders），八行后再用具体的话说一遍（验收脚本不在工作区，不要去找）。 |
| **Why obsolete** | 告诉模型“有隐藏的评分器”会让它把任务当成考试来做；后面那句已经把事实和该做的事说清楚了。examiner 提示词里的 “Task prompts cannot reveal grader answers.” 是对它产出物的要求，保留。 |
| **Confidence** | Medium（中） |
| **Action** | remove（删除）。删掉 2820 行，保留 2828 行（见补丁 hunk 6）。（proposed.patch 的 hunk 6） |

### P7　“Evaluation isolation” 这段话也发给不在评测里的角色

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:2907`<br>`src/nanolize/prompts/prompts.json:2908`<br>`src/nanolize/prompts/prompts.json:2914` |
| **Evidence** | `prompts.json:2907` — `Evaluation isolation: this is a fresh, independent session.`<br>`prompts.json:2908` — `or search for another evaluation run.`<br>`prompts.json:2914` — `token counts in your answer are not metering evidence.` |
| **Pattern** | 第 1c 组 过度指定：评测用语：shared.isolation 接在 controller、test designer、test reviewer、review chat 的载荷后面，用的是评测口吻。 |
| **Why obsolete** | 对正式 job 里的 controller 说“这是评测”，可能让它按被考的方式行事。没有证据说明造成了问题，所以只标记。 |
| **Confidence** | Low（低） |
| **Action** | flag（只标记）。需要时把开头改成中性的 “Session isolation”，“another evaluation run” 改成 “another run”。不提供 hunk。 |

### P8　三句让模型“在全新上下文里开始”的话，其实是 harness 自己做的事

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:28`<br>`src/nanolize/prompts/prompts.json:385`<br>`src/nanolize/prompts/prompts.json:386` |
| **Evidence** | `prompts.json:28` — `Start in a fresh context without the original analysis conversation.`<br>`prompts.json:385` — `Use a fresh agent context that has not read the original's tests.`<br>`prompts.json:386` — `Do not inherit the analysis agent's conversation or cached implementation.` |
| **Pattern** | 第 1d 组 残留：模型无法执行的状态描述：会话是不是全新的由适配器决定（--no-session-persistence、空目录），模型自己做不了什么。 |
| **Why obsolete** | 这些句子像是 host 自己当 author 的早期流程留下的；现在 author 永远是 harness 启动的新会话。保留也无害，所以只标记。 |
| **Confidence** | Low（低） |
| **Action** | flag（只标记）。确认没有“host 直接读这段话”的路径后可以删。 |

### P9　controller 指南的“Environments”和“Acceptance and delivery”两节是很长的窄条件链，每轮都发

| 项 | 内容 |
|---|---|
| **Location** | `src/nanolize/prompts/prompts.json:2118`<br>`src/nanolize/prompts/prompts.json:2454`<br>`src/nanolize/prompts/prompts.json:2481` |
| **Evidence** | `prompts.json:2118` — `Decide from the context; open a file only to look something up.`<br>`prompts.json:2454` — `Do not spend rounds rereading what the context already shows.`<br>`prompts.json:2481` — `Prefer one batch of mechanical work over many small rounds, or delegate it (follow)` |
| **Pattern** | 第 1d 组 残留：越补越长的条件链：指南 81KB 里相当一部分是“某种情况下某个字段是什么意思”的说明；同时有三句话劝模型少开文件、少用轮次。 |
| **Why obsolete** | 每轮都发的文字越长，劝它少读就越像是在补偿。轮次有真实成本（每轮一个新会话），所以这三句有依据，不删；但窄条件的说明可以放进每轮工作区里按需读（工作区已有 contract.json、knowledge/）。和 H2 一起处理更合适。 |
| **Confidence** | Low（低） |
| **Action** | flag（只标记）。先做 H2 的测量；如果缓存修好了，这一条的成本问题基本消失，只剩注意力问题，再决定要不要拆。 |

## 6. 按保留清单留下的

- 禁止委派的四处（`prompts.json:2758, 2817, 2851, 2908`）：和工具白名单、隔离设计一致。
- 审批门（`prompts.json:5178`，在用户仓库里建分支前先问）：范围明确，是真实的不可逆操作。
- `prompts.json:2475–2477` 让 controller 别过早交付：和明确的停止条件成对出现。
- `prompts.json:271` 禁止自带 tokenizer：带了原因。
- examiner 的 “Task prompts cannot reveal grader answers.”（`:2756`）：是对产出物的要求。
- 各处重复但一致的规则（skill 和 host 说明里的同一条）：一致的重复不算问题。
- host 说明里写的默认值（50%、6、2）和代码一致，不是过期事实。

## 7. 怎么验证

This audit did not run your code or prompts, so it has not measured what any change does on your project. Test each change before you rely on it.

| 发现 | 怎么测 |
|---|---|
| P6 | judge 的记录里每个任务实际运行的检查数是否仍等于提供的检查数。 |
| P1 | 改完后让 host 只凭描述选工具并填参数，对照改前的调用是否一致。 |
| P2 | 拆分后跑一次完整的 tqdm 流程，看 host 是否在进入每个阶段时读了对应文件。 |
| P3 | python scripts/prompt_catalog.py format；python scripts/sync_prompt_docs.py；跑 prompt 目录的测试。 |
| P4 | 同一个候选、同一批 failed_obligations，对比有无这一句时一次 repair 调用修掉的检查数。 |
| P5 | task-effort 研究里同一批任务，对比 solver 是否仍然不去找验收脚本。 |
| P7 | — |
| P8 | — |
| P9 | — |

改了 `prompts.json` 之后，按 `AGENTS.md` 要跑 `python scripts/prompt_catalog.py format` 和 `python scripts/sync_prompt_docs.py`，并更新测试里的摘要。

## 8. 下一步

P3–P6 四个补丁互不影响，可以一起进一个 PR；P1、P2 是结构调整，建议和 harness 报告的 H1 一起做。

## 附：读了什么

**完整读过**
- src/nanolize/runners/_claude_session.py（1,279 行）
- claude_author.py
- claude_controller.py
- claude_role.py
- runners/__init__.py
- AGENTS.md
- src/nanolize/prompts/README.md
- prompts.json 里的主提示词：author.prompt、author.prompt.controller_job、author.contract.instructions、controller.guide、controller.trial、controller.correction、examiner / solver / judge、shared.isolation、test_designer.prompt、test_reviewer.prompt、review_chat.prompt、review_chat.advice、host.mcp_instructions

**读了一部分**
- src/nanolize/execution.py（9,668 行；读了常量、runner 调用和 author 进程部分）
- src/nanolize/strategies/controller.py（2,039 行；读了约一半：常量、admission、answer_schema、consult、_prompt、_context）
- src/nanolize/effort_runner.py、leaf_test_design.py 的开头和 run_agent
- src/nanolize/mcp_server.py（服务器设置和 start_execution_review 描述的前 110 行；51 个描述只量了长度）
- skills/nanolize-run/SKILL.md 的前 147 行

**只扫了信号**
- prompts.json 其余约 430 条（反馈文本、原因码、policy）
- 三个 SKILL.md 和 9 份 references
- 9 个 harness 源文件的信号计数

**没有读**
- strategies/advice.py、fixed.py、job_tools/*（只数了 40 个工具）、controller_memory.py、effort*.py 的其余部分
- Antigravity 和 Pi 的适配器、.pi/extensions/nanolize.ts、各插件清单
- docs/、tests/、前端
- mcp_config.json、.codex-plugin/mcp.json（MCP 配置，按规则只报路径不读）
