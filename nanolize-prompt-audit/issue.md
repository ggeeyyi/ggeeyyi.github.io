# 提示词一致性审计：main 33ad9e91 上 172 处不一致（2 高 19 中）；分支 rule-alignment 修复 8、部分修复 8，改动新带来 40 处

对 `main` 的 `33ad9e91` 做了一次提示词一致性审计，之后又按同样的办法读了分支 `claude/rule-alignment`（见后半）：把 `src/nanolize/prompts/prompts.json` 的 104 条、三个 skill 和参考文件、MCP 工具和 job 工具的说明全部读了一遍，找提示词彼此之间、以及提示词和代码之间对不上的地方。

完整结果在这里，每条都有两边的原文引文、代码位置、建议改法和审查记录，可以按严重度、读者、原因筛选：

**https://ggeeyyi.github.io/nanolize-prompt-audit/**

## 结果

- 共报告 206 条，5 条被评审否定后撤回，其余归并成 **172 个问题**：高 2、中 19、低 151。
- 评审判断会让 agent 走错一步的有 77 个（很可能 7、可能 70）；其余 95 个是两处说法不同，但读者手里另有明确的话指出正确做法。
- 按类型：文字与代码不符 106 个，是最大的一类，多数是代码改了、某一处文字没跟上；同一读者读到两条指向不同做法的规则 21 个；两处文字的事实、数字或名称不同 18 个；为某种配置加的文字和基础文字冲突 11 个；两个角色被告知的不一致 9 个；一词两义或没说哪条优先 7 个。
- 提示词里出现的工具名、参数名、状态、事件码、字段名做过一次机械核对，没有发现代码里不存在的名字。

## 高（2 个）

- [R1-A-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-A-01)：graph-contract 作业绑定结构索引时，`relied_on` 要求保留原版内部名字，策略却说只有对外约定固定名字
- [R1-C-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-01)：第二次评审被告知 `unchanged` 之外的函数都是新写或改过的，而这份名单被截到五个，vitest / Jest 文件恒为空

## 中（19 个）

- [R1-A-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-A-04)：优化调用被要求加速“仍比原版慢的基准测试”，但它的反馈里只有状态，没有任何 finding
- [R1-C-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-03)：Jest 和 vitest 的对外约定说明称整模块引入会被拒绝，但写成 `path:=` 的模块只有整体引入才能通过
- [R1-D-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-D-01)：run skill 说 Node 项目设计的测试是 vitest 文件并让 host 传 vitest 模板，代码还会设计 Jest 文件
- [R3-P-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-P-02)：`A repository without tests` 对所有仓库说作业会自己设计测试，Node 项目没装 vitest 或 Jest 时什么都设计不出
- [R3-P-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-P-04)：第 6 步按“Node 项目”讲 vitest 规则，作业按选择判定：选中的能力有 Python 文件时 Submit 因缺 pytest 模板被拒
- [R5-U3-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R5-U3-02)：第 6 步说保留 vitest 检查的清单 `needs no test_template`，项目的 vitest 配置不收集设计目录时设计的文件跑不到任何测试
- [R1-B-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-B-01)：`controller.guide` 说超时的检查是缺口、不证明候选版本有 bug，作业却把候选版本上的超时算作失败
- [R1-C-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-04)：设计者被告知约定列出的程序用 `runpy` 运行来测，评审者却被告知不在名字文件里的项目名字都不公开
- [R1-D-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-D-02)：`start_execution_review` 的描述说只有 GPU 性能测量去 `gpu_partition`，run skill 和代码把所有需要 GPU 的批次都送去
- [R1-D-06](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-D-06)：第 10 步说测试设计者只写小的处理器基准测试，测试设计者的指示和 claims 参考却让它们为 `gpu` claim 写 GPU 基准测试
- [R1-E-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-E-01)：run skill 阶段 03-06 一处要求对可恢复的停止作业直接 resume，同一节另一处禁止未经用户要求就 resume
- [R2-G-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-G-01)：`reference.json` 说借出的资源文件可能被检查原样比较，同一条说明和另外几处却禁止照抄任何借出文件
- [R2-I-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-I-01)：迁移段落让设计者凡理由里没有私有名字就原样接收原版测试，但转换给不能原样成立的测试也写这种理由
- [R2-K-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-K-02)：因运行时间用完而暂停的作业显示 `resume_available: true`，skill 只说“resume it”，工具却拒绝这样的恢复
- [R3-N-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-N-01)：作者 prompt 让作者对照原版的 `pyproject.toml` 处理依赖解析失败，但没有任何作者调用能借到这个文件
- [R3-N-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-N-04)：重合度说明写的是逐函数比较、不比签名和注释，实际只对 Python 文件如此，其他源文件整份比较
- [R3-P-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-P-01)：host 的三处文字只给 Python 的条目写法，TypeScript / JavaScript 能力的测试设计只认 `Export name of path` 条目
- [R4-T1-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R4-T1-01)：分部分写的能力组里，每个部分都被告知其余借出文件由别的部分来写，源码旁的资源文件却不属于任何部分
- [R4-T2-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R4-T2-01)：host 被告知并行模式才让最多四个作者同时写、`max_parallel_agents` 管并发，模式关着时首次实现里含多个 scope 的层照样最多四个同时写

低的 151 个见页面。

## 方法（第一次审计）

五轮“查找、独立评审、第二次评审、查找方表态”，共 75 个 subagent。每条必须有两边的逐字引文（脚本核对过确实存在），至少两位不同的评审都没有推翻，并且查找方接受评审最后的措辞和评级，才算成立。五轮新报告的条数是 54、50、48、38、16。

## 局限

- 全部结论来自读提示词和代码，没有为了验证某一条去实际运行 nanolize；“代码会这样做”是读出来的。
- 严重度和“会不会误导”是评审 agent 的判断，不是实测的出错率。
- 第五轮仍有新发现，低严重度的不一致很可能还有。

## 分支 claude/rule-alignment（末端 b3098e3f，包含 main 的 PR #78）

用同样的办法又读了这个分支，回答两个问题：原来的 172 个问题在分支上各是什么状态；改动有没有带来新的不一致。结果已并进同一个页面（顶部“分支之后”一节，每条下面有“在分支上”一栏）。

- 原来的 172 个问题：**修复 8 个**（全部是分支自己的提交）、**部分修复 8 个**（分支 4、PR #78 4）、**3 个多了出现的场合**（文字没改，对照的行为变了）、**153 个原样还在**。
- **两个高都还在**：R1-A-01 涉及的文字和代码都没动；R1-C-01 只修了 vitest / Jest 那一半，pytest（默认）那一半原样，仍评为高。19 个中里修复 2 个、部分修复 3 个、14 个原样。
- 改动**新带来 40 个不一致，全部是低**：分支自己的提交带来 10 个，PR #78 带来 30 个；评审判断会让 agent 走错的 22 个。另有 7 个是 `33ad9e91` 上就有、这次才发现的。
- 读下来没有问题的：作者 prompt 的改写（三段改成插槽，拼出来逐字相同）；从代码搬进目录册的文字；vitest / Jest / Node 三份设计者文字之间及其与静态关卡；“拒绝码表”里设计者被拒时读到的说明；PR #78 加进 run skill 的事件码、状态字段和命令名。

### 分支修复的（8 个）

- [R1-C-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-03)：Jest 和 vitest 的对外约定说明称整模块引入会被拒绝，但写成 `path:=` 的模块只有整体引入才能通过
- [R1-C-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-04)：设计者被告知约定列出的程序用 `runpy` 运行来测，评审者却被告知不在名字文件里的项目名字都不公开
- [R1-C-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-02)：修订指示说 `revise` 里的文件都被测试评审者读过并否决，其实其中也有没人读过、因依赖被移除能力而被拒的文件
- [R2-I-07](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-I-07)：vitest / Jest 文件的评审者读的是为 Python 点号名字写的约定段落，名字文件却是 `path:export` 行
- [R4-T3-06](https://ggeeyyi.github.io/nanolize-prompt-audit/#R4-T3-06)：scope 试跑的一种拒绝语让测试设计者去看失败函数在 `the kept capabilities` 之外用到了什么，它却不知道作业保留了哪些能力
- [R2-G-08](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-G-08)：`contract.json` 说写在 build、dist、target、`.next` 目录里的文件会被拒，工作区顶层的这些目录其实被无提示地略过
- [R2-I-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-I-03)：scenario 段落说 harness 会拒绝含带装饰器、`yield` 或其他参数的 scenario 函数的文件，实际只是拿掉该函数、文件继续
- [R2-I-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R2-I-04)：scenario 段落只讲了 case 名字的格式，代码还会剔除名字里带原版测试名的函数，段落自己的示例就可能被剔除

### 部分修复的（8 个）

分支：

- [R1-C-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-01)：第二次评审被告知 `unchanged` 之外的函数都是新写或改过的，而这份名单被截到五个，vitest / Jest 文件恒为空
- [R3-O-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-O-01)：scope 试跑退回迁移测试文件时让设计者 `Take out what needs a removed capability`，迁移规则却把少断言、改输入算作否决理由
- [R1-C-07](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-C-07)：评审者的基础文字说不因文件没解释什么而否决，性能和迁移的附加段却要求因 docstring 或说明不足而否决
- [R4-T3-08](https://ggeeyyi.github.io/nanolize-prompt-audit/#R4-T3-08)：vitest 和 Jest 的设计者被告知 `leaf_external_names` 是约定为它的 leaf 能力固定的全部 export，列表被截断时其余部分只写在文字里

PR #78：

- [R1-D-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-D-01)：run skill 说 Node 项目设计的测试是 vitest 文件并让 host 传 vitest 模板，代码还会设计 Jest 文件
- [R5-U3-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R5-U3-02)：第 6 步说保留 vitest 检查的清单 `needs no test_template`，项目的 vitest 配置不收集设计目录时设计的文件跑不到任何测试
- [R1-E-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-E-01)：run skill 阶段 03-06 一处要求对可恢复的停止作业直接 resume，同一节另一处禁止未经用户要求就 resume
- [R5-U1-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#R5-U1-04)：作者被告知错误位置在自己的代码里、编译错误 `lie in your files`，作业保留原版文件时这个位置可能在保留的文件里

### 多了出现场合的（3 个）

- [R3-N-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#R3-N-02)：构建失败的说明说原版构建文件 `is lent to you`，但原版构建文件只在特定布局下才会借给这次调用
- [R4-T3-05](https://ggeeyyi.github.io/nanolize-prompt-audit/#R4-T3-05)：修订段落说 `excluded` 的条目对文件顶替过的测试 `does not count`，同一 prompt 的迁移段落却要在 `excluded` 里声明漏掉的部分
- [R1-D-09](https://ggeeyyi.github.io/nanolize-prompt-audit/#R1-D-09)：阶段 02 说只有用户改了才传 `check_validation`，阶段 01 第 6 步却要求没有保留的 pytest 检查时必须传 `test_template`

### 分支自己的提交新带来的（10 个）

- [B1-FC-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FC-01)（很可能误导）：Jest 段让设计者用 `await import(path)` 取未编译的 `.mjs` 源文件，同一 prompt 的对外约定段却拒绝项目文件的 `import()`
- [B1-FA-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FA-01)（可能误导）：Node 自检段说作者自己在顶层写 `tsconfig.json` 就会调用编译器，同一次调用的另外几处却不许写，没装 TypeScript 的工作区里写了也不调用
- [B1-FC-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FC-02)（可能误导）：graph-contract 清单上设计者可以把原版测试 `as it is` 接过来，评审者却按分支新增的否决理由否决这类测试常有的断言
- [B1-FD-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FD-02)（可能误导）：`error_cases_only` 这条要求加文件的说明发给 leaf 能力的每个会话，后续会话却被要求只为自己那批原版测试写文件
- [B2-GE-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GE-01)（可能误导）：借出 release 的规则列了算作加载的写法和九个不要自用的名字，关卡还把任何对象上的 `_load`、`_findPath`、`requireMock` 等成员算进去
- [B2-GG-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GG-01)（可能误导）：试跑的 `leaves` 被说成作业会交给设计者的每个 leaf 能力，分支之后约定没有固定 export 的 leaf 能力不派设计者，试跑照样列出
- [B3-HB-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HB-01)（可能误导）：分支新写的三处文字说顶层构建产物目录里的东西只是不进候选版本，读草稿的函数却会进这些目录，遇到链接就拒绝
- [B1-FE-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FE-04)（不太会误导）：独立修复里，发布版缺陷的反馈说 contract 里没有那条规则，同一工作区的 `contract.json` 却在 `own_releases.rule` 下有它
- [B2-GC-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GC-02)（不太会误导）：payload 列出被排除能力的设计者都读到文件还会在去掉这些能力的原版上运行、失败就被拒，benchmark 文件从不这样跑，没有可用的树时都不跑
- [B3-HA-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HA-01)（不太会误导）：事件参考和设计事件只给出迁移测试被略去一部分的两种原因，分支之后因作业不保留某个能力而略去的部分也记在同一个键下

### PR #78 新带来的（30 个）

- [B2-GI-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GI-02)（很可能误导）：试跑答 `collected` true 并给出设计文件的位置，作业在常用目录那次运行没通过时却不试别处、不设计测试
- [B1-FB-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FB-03)（可能误导）：`transform_failed` 的说明把所指文件说成作者自己写的，代码对 plan 原样保留（carried）的文件也给这种条目
- [B1-FB-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FB-04)（可能误导）：vitest 下保留文件缺模块，同一次失败在修复反馈里出现三次，前两条说明归到作者代码，第三条说可能只有所有者能补
- [B1-FD-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FD-01)（可能误导）：去掉所选之外内容的那棵树（scope baseline）在 PR #78 之后还少了整体保留的能力旁边的文件，拒绝语仍把原因说成被移除的能力
- [B1-FE-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FE-01)（可能误导）：两处文字给出“单个字符串的加载何时算数”的封闭名单，关卡还把绑定到别的名字的 `process` 模块算进去
- [B1-FF-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FF-01)（可能误导）：run skill 说状态里的 `other_code` 表示所有者把作业带到了别的代码上，代码给每个代码与会话不同的作业都加这个字段
- [B1-FF-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FF-02)（可能误导）：run skill 靠 hold 事件之后没有 `queued` 或 `resuming` 事件认定作业在所有者手里，撤回 hold 的恢复却不写事件
- [B1-FG-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FG-01)（可能误导）：原样保留的文件要的模块这一版没有时，controller 被要求花一次修复且不记 unknown，作者却被告知该由所有者补文件、写进没人读的报告
- [B1-FG-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FG-02)（可能误导）：`controller.guide` 把错误的 origin 列成四个值，PR #78 之后 issue 里还有 `carried`，含义只告诉了作者
- [B2-GF-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GF-01)（可能误导）：`resume_execution_job` 的拒绝语让调用方带 `adopt_runtime` 恢复，这个 MCP 工具没有该参数，run skill 说那由所有者决定
- [B2-GF-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GF-03)（可能误导）：run skill 说所有者的 hold 看事件 `owner_hold_requested` 就能认出，但 hold 已暂停的作业不写事件，host 照规则恢复会把它解除
- [B2-GH-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GH-04)（可能误导）：run skill 说 workspace root 的安装检查列表为空，代码只按根 `package.json` 有没有 name 和 version 判断
- [B2-GI-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GI-01)（可能误导）：试跑里 `designed_tests` 的 `remedy` 把原因写成配置的收集模式不含试过的位置，文件被收集到但运行没通过时代码也写这句
- [B3-HC-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HC-01)（可能误导）：run skill 让 host 对 hold 之后带 `result` 结束的作业都说所有者手动完成，最后一步期间提出的 hold 其实由作业自己的 worker 交付
- [B3-HC-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HC-03)（可能误导）：run skill 说测试文件都已知时才会说 `cut too coarsely`，经项目自己 launcher 启动测试的检查却没被读，也不进 `unnamed_checks`
- [B1-FD-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FD-03)（不太会误导）：测试设计者被告知“设计还提交了性能文件”时坏掉的检查会拿掉所有 leaf 能力的设计文件，代码看的是有没有性能记录，没提交性能文件时也有
- [B1-FF-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FF-03)（不太会误导）：`skills/nanolize/SKILL.md` 对 `closing` 只写两种做法，run skill 给无人值守的运行在它们之前加了第三种做法
- [B1-FF-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FF-04)（不太会误导）：第 11 步对 vitest 和 Jest 都把 `remedy` 展开成 vitest 的三种做法，Jest 的 `remedy` 写的是别的办法
- [B1-FF-05](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FF-05)（不太会误导）：`capture_capability_baseline` 的描述没跟上 PR #78：树还会去掉跟着整体保留能力的文件，那时没有可 lock 的
- [B1-FG-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B1-FG-03)（不太会误导）：run skill 两次说设计测试在项目自己测试旁边的 `nanolize_contracts/`，别处写的位置还包括 leaf 能力的源码旁边
- [B2-GE-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GE-03)（不太会误导）：`controller.guide` 把 `fails_in_scope_baseline` 只归因于选择移除的内容，PR #78 之后那棵树还少掉整体保留的能力所带的文件
- [B2-GF-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GF-04)（不太会误导）：run skill 说在所有者手里的作业状态只有三种，手动调用结束后本来就在等节点或预算的作业却按原来的等待原因 `paused`
- [B2-GF-06](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GF-06)（不太会误导）：`validity.limitations` 说 Jest 下测试文件顶层和 describe 体里对 leaf 能力的调用照原样运行，分支的设计步骤说它们会抛错
- [B2-GG-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GG-02)（不太会误导）：simplify-code 的 rewrite 参考仍说作者能借到所依赖能力和上层能力的资源文件，PR #78 之后只挨着整体保留能力的资源文件不借给任何调用
- [B2-GG-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GG-03)（不太会误导）：scope check 的 remedy 说带 `beside` 的资源文件 `is lent to no call`、每个候选版本都没有，run skill 和代码都不是这个说法
- [B2-GH-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GH-03)（不太会误导）：run skill 讲 `unreachable_resources` 的那一条开头仍说没有保留能力的源码在旁边，PR #78 之后这一类也列出就在保留能力源码旁边的文件
- [B2-GH-06](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GH-06)（不太会误导）：事件参考说 `designed_tests_break_check` 之后作业再抓取一次基线，设计文件全部撤掉时用的是之前存下的基线
- [B3-HB-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HB-02)（不太会误导）：`transform_failed` 的说明只讲语法不被接受，代码对构建输出里任何带位置的 `ERROR:` 行都给这种条目，解析不了的 import 也算
- [B3-HB-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HB-03)（不太会误导）：事件 `author_wrote_nothing` 把 `The scope is unwritten` 当事实告诉 host，代码只知道会话没改文件、原版路径上没有文件
- [B3-HC-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HC-02)（不太会误导）：run skill 讲 scope baseline 的那一段开头已说那棵树还去掉整体保留的能力所带的文件，后面的句子和作业的事件、暂停仍只说被移除的能力

### 之前就有、这次才发现的（7 个）

- [B2-GA-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GA-03)（可能误导）：TypeScript 编译错误的说明称 `elsewhere` 数的是别人的文件，代码把路径不是从树顶写起的作者文件错误也数进去
- [B2-GC-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GC-04)（可能误导）：只在原版上跑了一次的设计文件（失败，或超过 light 限制）也被加上 `not_repeated_identically`，设计者读到的是测试 `did not repeat`
- [B2-GA-01](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GA-01)（不太会误导）：`verifier-files.json` 说它列的每个路径放的都是原版自己的文件，分支之后列表开头是作业自己设计的测试所在的目录
- [B2-GA-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GA-02)（不太会误导）：独立修复里 `contract.json` 说修复会得到失败断言比较了什么，同一工作区的 `feedback.json` 却写 `Diagnostic statuses only`
- [B2-GC-03](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GC-03)（不太会误导）：vitest / Jest 的测试设计者仍读到文件不给目标对象的属性赋值才被接受，这个条件只对 pytest 文件检查
- [B2-GE-02](https://ggeeyyi.github.io/nanolize-prompt-audit/#B2-GE-02)（不太会误导）：`controller.guide` 说基线带着设计出来并被接受的测试重新抓取并以此为准，抓取却可能把这些文件再拿掉，记录里仍算 accepted
- [B3-HB-04](https://ggeeyyi.github.io/nanolize-prompt-audit/#B3-HB-04)（不太会误导）：`reference.json` 说 `omitted_files` 数的是大小限制挡在调用之外的文件，一百个以外的资源文件在计数之前就被截掉、不在其中

方法：11 个 agent 逐条核对旧条目的现状，另一批评审专门找反例，有变化或有分歧的再过第二位评审；找新问题做了三轮（按角色读改动的文字；沿线索、对照拒绝码表、扫新写进代码的文字；把代码 diff 逐个 hunk 读完），每条经两次评审，原 agent 对每次改动表态，最后没有未决项。三轮新报告是 25、28、8 条。同样全部是静态阅读，没有实际运行验证。
