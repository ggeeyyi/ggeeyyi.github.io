# 提示词一致性审计（main 33ad9e91）：172 处提示词之间或与代码不一致，2 高 19 中

对 `main` 的 `33ad9e91` 做了一次提示词一致性审计：把 `src/nanolize/prompts/prompts.json` 的 104 条、三个 skill 和参考文件、MCP 工具和 job 工具的说明全部读了一遍，找提示词彼此之间、以及提示词和代码之间对不上的地方。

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

## 方法

五轮“查找、独立评审、第二次评审、查找方表态”，共 75 个 subagent。每条必须有两边的逐字引文（脚本核对过确实存在），至少两位不同的评审都没有推翻，并且查找方接受评审最后的措辞和评级，才算成立。五轮新报告的条数是 54、50、48、38、16。

## 局限

- 全部结论来自读提示词和代码，没有为了验证某一条去实际运行 nanolize；“代码会这样做”是读出来的。
- 严重度和“会不会误导”是评审 agent 的判断，不是实测的出错率。
- 第五轮仍有新发现，低严重度的不一致很可能还有。
