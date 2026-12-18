# 开源社区怎么提升 code2video 的画面：元素数量和精细度

摘录 v1，2026-12-18。配合[方案网页](https://ggeeyyi.github.io/code2video-swarm-harness/)和[实施方案](PLAN.md)的 4.6、5.11 两节。这份文档只回答一个问题：别人用什么办法让画面里的东西更多、每样东西更细。

## 怎么读

- **查了什么。** X 上约 60 条分享（长提示词、规则文件、skill、做法复盘）；22 个开源项目读了规则原文，另外约 30 个只看了仓库页；Blender 4.5 手册和源码里和散布、实例化、置换有关的部分；几个 CC0 素材库的许可和接口；用大模型生成 3D 场景的论文；衡量画面“丰富程度”的研究。
- **标注。** 没有标注的条目，我读到了原文。“部分”是只读了其中几段。“转述”是原文没读到，内容来自别人的引用或检索摘要。
- **数字。** 星数、点赞数是 2026-12-18 当天页面上的数。帖子和 skill 里说的效果都是作者自己的说法。
- **没有一条在本机跑过。** 哪些要先试，列在第 8 节。

## 1. 五条结论

1. **热门的 skill 包多数在教克制，不教加密。** HyperFrames（约 11 万星）写的是“一个主体胜过一群”，Remotion 的 skill 写“不要加多余的元素”，arjun988 的布景 skill 写“停，不要把每个面都摆满”，Anthropic 的 canvas-design 写“不要再加图形，把已有的修精”。想要元素尽量多，就得自己写一套密度优先的规则，并且写明哪些地方不许摆（第 5 节）。
2. **数量来自数据、循环和散布，不来自 agent 一件一件地摆。** 让模型逐个摆放的公开系统，一个场景是十几到一百件。上万的数量来自数据文件加生成器。上百万的数量来自实例化散布（2.2 节）。
3. **只加数量不够。** 一条转述的帖子说，另一位作者做的航拍场景有 4 万多棵树、22 个机位，花了 40 多个小时，看起来仍然像游戏。@AmirMushich 的提示词里写：细节密度比更多的零件更值。@Nyxera0x 写：加点不算数。
4. **精细度的规则比数量的规则成熟，最好的几条都按像素算。** 倒角分几段、颗粒做多细、贴图要多大，都可以从物体在成片里占多少像素算出来（第 3 节）。
5. **几乎所有来源都说，质量主要来自检查。** 做的人不给自己打分；审的人没看过制作过程；审片意见要带数字，能直接照做（第 4 节）。

## 2. 元素数量

### 2.1 做法

| 做法 | 具体的数或原话 | 出处 |
|---|---|---|
| 先写清单，再建模 | 25–50 个有真实名字的零件；每个零件先在 `parts.json` 里写尺寸；一个数据文件里每栋楼一行，写轮廓、高度、材料、住户、把握程度 | X：[@AmirMushich](https://x.com/AmirMushich/status/2121983534931890604)、[@semichenkko](https://x.com/semichenkko/status/2125607927939551327)、[@alexalbert__](https://x.com/alexalbert__/status/2102466524934271381) |
| 数量写在数据和循环里 | “数量在循环里，不在模型的意图里”；用规则生成一座城：固定比例尺，50 条环路，每条路有路牌 | X：[@0xCodio](https://x.com/0xCodio/status/2112196074400035278)、[@RezAIT00](https://x.com/RezAIT00/status/2129648692613234759)（部分） |
| 每类元素写一个可复用的生成器 | 立面、屋顶、凸窗、雨篷、招牌、路灯、电车、马车各一个，再按数据文件装配 | X：[@alexalbert__](https://x.com/alexalbert__/status/2102466524934271381) |
| 两级数量 | 几个大件之外，再放约 260 个小件；外壳上开窗让里面看得见；“加点不算数” | X：[@Nyxera0x](https://x.com/Nyxera0x/status/2118689860437315679) |
| 配额分遍 | 每个房间至少 10 件大物；再要 10 件；然后是墙上的、天花板上的；最后在每件能放东西的大物上面放小物。每一项写数量，写“相同还是各异” | [Holodeck 的提示词](https://github.com/allenai/Holodeck/blob/main/ai2holodeck/generation/prompts.py) |
| 完成度量表 | 每层架子多于 5 件；每个桌面、台面、架子上都有小物；空白少于 50 %；超过 30 % 是空的就给 5 分以下；要求评审“仔细数物体” | [SceneWeaver 的评审代码](https://github.com/Scene-Weaver/SceneWeaver/blob/main/Pipeline/app/evaluation.py) |
| 三层密度同时有 | 宏观：地形轮廓、水系、道路、聚落。中层：主体建筑、桥、崖、树丛、道具。细碎：地被、石头、花、杂物、材质的打散 | [OpenMontage 的 3d-asset-generation](https://github.com/calesthio/OpenMontage/blob/main/.agents/skills/3d-asset-generation/SKILL.md) |
| 三个距离都看 | 全景、区域、人眼高度各出一张。“只看航拍会藏住坏掉的接触，只看近景会藏住空的世界” | 同上 |
| 素材下限 | 至少 8 个不同模型、4 个语义类别、3 层地表材质；前景、中景、背景都有带贴图的东西；主要物体不能看着像没贴图的方块或圆锥 | [OpenMontage 的 threejs-world-generation](https://github.com/calesthio/OpenMontage/blob/main/.agents/skills/threejs-world-generation/SKILL.md) |
| 分层散布 | 先冠层，再灌木，再前景；每平方米密度是上限，再按泊松间距、坡度、高度过滤；每层一个集合和一个种子；地被只铺在看得见的地方 | [EL4CTEO 的 environment-kits](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-environment-kits/SKILL.md) |
| 重复的东西共用一个网格 | 起步示例用一个网格放了 420 棵树；17 张画做成 570 张立牌沿机位路径摆放 | [varg 的 blender-code-film](https://github.com/vargHQ/skills/blob/main/blender-code-film/SKILL.md)；[OpenShanshui](https://github.com/flowith-ai/OpenShanshui)（部分） |
| 重复的东西要各不相同 | 缩放 0.8–1.2，绕竖轴 0–360°；“整齐的阵列看着假”；配件要有变体：转角 2–4 种，填充板 3–5 种，门窗 2–4 种 | [arjun988 的 geometry-nodes 和 environment-artist](https://github.com/arjun988/blender-skills/tree/main/.claude/skills)；[blender-mcp 的场景指南](https://github.com/ahujasid/blender-mcp/blob/main/src/blender_mcp/guides/scene.md) |
| 使用痕迹成组摆 | 选一件发生过的事（没吃完的饭、用过的工作台），摆 3–7 件道具，再加 1–2 处磨损或贴花；小东西靠着大东西摆 | [arjun988 的 set-dressing](https://github.com/arjun988/blender-skills/blob/main/.claude/skills/set-dressing/SKILL.md) |
| 不放人，也要放人用过的痕迹 | 开着的店铺、摆出来的货、系着的船、旗、用过的器物、灯、烟熏的痕迹，把画面填满 | X：[@Khazix0918](https://x.com/Khazix0918/status/2132291944424558742)（提示词是转述） |
| 让人在做事 | “把场景做得非常细，里面的人在做看起来真实的事” | X：[@sharifshameem](https://x.com/sharifshameem/status/2131472455046930477)（提示词是转述） |
| 按种类和距离带列散布清单 | 主体附近的散布物逐类点名；花园一张清单；20–40 米外放剪影 | X：[@maxt3chno](https://x.com/maxt3chno/status/2130770865784545652) |
| 比例参照物和生命层 | 人约 24 像素高，线缆、栏杆、窗、管线；然后是鸟、尘、落叶。顺序是地形和天空、主体、植被、生命，每加一层出一张检查帧 | [three.js cinematic skill](https://github.com/michaelheina/threejs-cinematic-skill-for-agents/blob/main/skills/threejs-cinematic-scenes/SKILL.md) |
| 画面一直有新东西 | 每 2–4 秒出现一样新东西；超过 3 秒没有变化算一条警告 | X：[@xilo2991](https://x.com/xilo2991/status/2104912748794589515)；[HyperFrames 的 review](https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/review.md) |
| 先粗后细，只在相机去的地方细 | 先生成会被重复散布的小资产；占位物只在机位路径需要的地方换成各不相同的细模；植物和石头的散布半径、松针这类微粒的散布半径分开设 | [Infinigen 的配置文档](https://github.com/princeton-vl/infinigen/blob/main/docs/source/ConfiguringInfinigen.md) |
| 密度不挡主体 | 聚落、道路、河流、主体的视线通道设禁入区；道具离每条机位路径 5 米以外；要清出视线就按实例编号删，不挪相机 | OpenMontage；varg |
| 把密度做成一个要查的旋钮 | `information_density` 1–10，动手之前定，审片时查 | [OpenMontage 的 taste-direction](https://github.com/calesthio/OpenMontage/blob/main/skills/meta/taste-direction.md) |

### 2.2 每种做法能到什么量级

| 做法 | 量级 | 依据 |
|---|---|---|
| 大模型一件一件地摆 | 每个场景十几到一百件 | SceneWeaver 平均 36.5 件，Holodeck 22–32 件，SceneCraft “最多一百件”。SceneAssistant 自己写：物体很多的复杂场景仍然做不好。（[SceneWeaver 论文](https://arxiv.org/html/2509.20414v2)、[Holodeck 论文](https://arxiv.org/html/2312.09067)） |
| 一条长提示词里点名的零件 | 25–50 个大件，加几百个小件 | @AmirMushich、@Nyxera0x |
| 一个脚本里共用网格 | 几百件 | varg 的 420 棵树；OpenShanshui 的 570 张立牌 |
| 数据文件加生成器 | 上万到十万 | 我们的香港片：主城区 87,769 条楼的体量，来自公开测绘数据。CityX 报告每平方公里 3.83 亿个三角形，用 18 个建筑生成器和 16,933 个静态资产（[论文](https://arxiv.org/html/2407.17572v4)） |
| 实例化散布 | 百万到千万 | 推算，没有实测，见 2.3 |
| 电影制作的参考量级 | 一个场景几千万个实例 | 迪士尼公开的海岛场景：3,930 万个实例（转述） |

另一个要点：这些系统里，位置都不是模型直接给的。Holodeck 的对照里，模型直接写坐标的布局得分是 0.364，交给约束求解器是 0.706。所以模型负责决定放什么、和谁挨着、放多密，位置交给求解器和散布节点算。

### 2.3 在 Blender 4.5 上怎么落：散布和实例化

不需要装插件，4.5 自带的节点就够（[手册](https://docs.blender.org/manual/en/4.5/modeling/geometry_nodes/point/distribute_points_on_faces.html)）。

- **散布。** Distribute Points on Faces：密度的单位是每平方米多少个点；泊松模式带最小间距；密度会乘上一个属性，所以顶点组、画出来的图、程序场都能当遮罩；点带稳定的 id，改密度时不会整体跳。
- **实例。** Instance on Points 配 Collection Info：每个点按 id 从一个集合里挑一个原型。
- **不要做的三件事。** 不要 Realize（手册：输入里有很多复杂几何的实例时性能会差很多）。不要让被实例化的物体自己再带 Geometry Nodes 实例（2023 年的一个缺陷单：几百个这样的实例就多占几百 MB，4.5 上是否还这样没有验证）。不要指望每个实例有各自的置换（手册：Cycles 不支持）。
- **按机位裁掉看不见的。** Camera Info 节点给出投影矩阵，可以在节点里把画面外的点先删掉。Cycles 还有相机剔除和距离剔除（`scene.cycles.use_camera_cull`、`use_distance_cull`，物体上各有一个开关，开关要设在被实例化的源物体上）。
- **每个实例的变化放在着色器里。** Object Info 节点的 Random 是每个实例一个随机数，用它改颜色和粗糙度；Geometry 节点的 Random per Island 可以让一个网格里的每片叶子、每块木板不一样。
- **用 Python 数实例。** `depsgraph.object_instances` 能遍历所有实例，拿到矩阵和随机编号。检查脚本靠它。
- **内存估算（推算，没有实测）。** 按 4.5 源码里的结构体数，每个实例在 Cycles 的物体表里占 240 字节；加上加速结构，按每个 0.4–0.5 KB 估：100 万个约 0.5 GB，1000 万个约 5 GB。OptiX 后端有一个实例数上限，可能在 1.3 亿左右（转述）。H100 有 80 GB 显存，纸面上够。这是第一个要做的探针。

### 2.4 素材和生成器

| 来源 | 有什么 | 许可 | 在 4.5 上怎么用 |
|---|---|---|---|
| [Infinigen](https://github.com/princeton-vl/infinigen)（7,601 星） | 182 个自然类生成器（地形 26、材质 50、天气和流体 19、小植物 30、生物 39、散布 11 等）；79 个室内物体生成器；23 个散布配方（草、蕨、苔、地衣、落叶、枯枝、卵石、松果、蘑菇、常春藤、积雪等）。全部是程序生成，不用外部素材 | BSD-3-Clause | 它钉在 `bpy==4.2.0` 和 Python 3.11，所以单独开一个环境当离线的“烘焙房”：`generate_individual_assets -f 生成器名 -n 数量 --save_blend` 批量出 .blend，再链接进 4.5 的场景。室内物体的网格不够密，文档自己说了。Infinigen 2 还是预览版 |
| [Poly Haven](https://polyhaven.com) | 1,004 张环境光贴图、877 套贴图、522 个模型 | CC0 | 接口不要密钥，每个模型带贴图密度和面数。标准：模型贴图密度不低于每米 2048 像素，贴图不小于 8192×8192，一般覆盖 1.8 米以上；倒角要做在模型上，不靠法线贴图（[标准](https://docs.polyhaven.com/en/technical-standards/models)） |
| [ambientCG](https://docs.ambientcg.com/api/v3/assets/) | 2,062 套材质，另有贴花、叶片图集、地形 | CC0 | 有接口。贴花和叶片图集正好补细碎层 |
| Kenney、Quaternius | 低模道具和角色 | CC0（Quaternius 部分是不许转卖的 QAL） | 只当远景的填充 |
| Objaverse | 几十万个模型 | 大部分是 CC-BY，CC0 只有约 3,500 个 | 要逐个按许可过滤，记署名 |
| 建筑 | 没有找到能后台跑的可靠插件：Blosm 的源码是 GPL，但通过 Gumroad 发行，没有命令行用法；building_tools（MIT）停在 Blender 4.0 | | 自己做：公开数据给轮廓和高度，立面用门、窗、阳台模块拼的节点组 |
| 树和地形 | Modular Tree（GPL）和 Easy Tree，都要求 4.5 以上；A.N.T. Landscape（GPL，4.2 以上）；自带的 Ocean 修改器 | 见左 | 插件可以后台安装：`blender --command extension install`。先烘出 20–50 棵树的库，再实例化 |

建议的规矩：本地镜像加一张清单，每个素材一行，记来源、许可、署名、贴图密度、真实尺寸、面数、校验值。默认只收 CC0。风格不要混：低模道具和扫描模型不放进同一个画面（blender-mcp 的指南）。

### 2.5 生命层

| 要什么 | 开源的办法 | 说明 |
|---|---|---|
| 鸟群、鱼群、兽群 | Blender 自带的 boids 粒子 | 先烘焙，再把带动画的网格实例到粒子上（后半句没有核实） |
| 车流和行人轨迹 | [SUMO](https://sumo.dlr.de/docs/Simulation/Output/FCDOutput.html)（EPL-2.0）：从 OpenStreetMap 建路网，逐步输出每辆车、每个人的位置、朝向、速度 | 没有现成的 Blender 导入器，要写一个几十行的解析脚本。城市几何和车流用同一份地图数据，车才会在路上 |
| 人 | [MPFB](https://github.com/makehumancommunity/mpfb2)：代码 GPLv3，自带的人体、衣服、骨架、姿势是 CC0 | 5–10 个人物乘 3–5 段走路或站立循环，烘成缓存，沿路径实例化，每个实例错开时间。只放中远景 |
| 招牌和文字 | Blender 的文字物体可以用脚本生成 | 店名、路牌、海报、车牌、标签，由模型出一张词表。便宜，观感提升大 |
| 环境里的动 | 植被的风、海面、旗和布、飘的微粒 | 模拟只做一次，烘成数组，渲染时按时间查表（HyperFrames、brief2mp4 的规则），这样并行渲染的每一帧才对得上 |
| 背景里的人当剪影 | 远处的人做成简单形体，用景深虚掉 | [digitalsamba 的 blender skill](https://github.com/digitalsamba/claude-code-video-toolkit/blob/main/.claude/skills/blender/SKILL.md)（部分） |

## 3. 精细度

### 3.1 做法

| 做法 | 具体的数或原话 | 出处 |
|---|---|---|
| 硬边全部倒角 | “Bevel hard edges”；主体不许是基本体搭出来的 | X：[@semichenkko](https://x.com/semichenkko/status/2125607927939551327)、@AmirMushich；[carl-3d-ppt](https://github.com/LearnPrompt/carl-3d-ppt) |
| 倒角分几段，按像素算 | 投影半径 r 像素、分 n 段时，误差是 r × (1 − cos(π/n))，按成片尺寸选 n。同一种工艺做出来的零件，受光的圆角半径要一致 | [EL4CTEO 的 hardsurface-modeling](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-hardsurface-modeling/SKILL.md) |
| 看得懂的构造细节 | 旋钮坐在一个有缝的座圈上；开口有边、里面凹进去；材质交界处有一条真实的棱 | 同上 |
| 材质不许平涂，每种写四样 | 底色、变化、磨损、脏污聚在哪 | X：[@maxt3chno](https://x.com/maxt3chno/status/2130770865784545652) |
| 磨损有原因、有位置 | 边缘磨损在手会碰到的地方和外露的角，下面露出正确的底材；污垢在凹处和紧固件根部；灰在朝上、擦不到的面，同时改粗糙度；锈更粗糙、不再是金属；磨损之间留出干净的区域 | [EL4CTEO 的 surface-detail](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-pbr-materials/references/surface-detail.md) |
| 旧化做成一个共用的节点组 | 掉漆、灰、水渍、指纹做成一组程序层，所有材质都接它；招牌和贴纸先当印刷品做，再做旧 | X：[@hayashimon1](https://x.com/hayashimon1/status/2113270193233535378) |
| 曲率和遮蔽遮罩烘一次 | 按零件组烘成 1–2K 的遮罩，再用物体空间的噪声打散 | X：@maxt3chno |
| 均匀的程序旧化上面，再加一处有故事的 | 每块板的上沿往下流水渍，长 0.5–3 米；每个檐口下面有污；最低 3 米有溅上去的泥；朝上的面积沙。“程序磨损是均匀的，参考图里通常有一处大的衰败” | [three.js cinematic skill 的 hero-materials](https://github.com/michaelheina/threejs-cinematic-skill-for-agents/blob/main/skills/threejs-cinematic-scenes/references/hero-materials.md)（部分） |
| 颗粒按像素定 | 100 mm 宽的面在画面里占 500 像素时，0.4 mm 的颗粒只有 2 像素宽。再细会变成噪点，或者被降噪抹掉 | [EL4CTEO 的 pbr-materials](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-pbr-materials/SKILL.md) |
| 微细节放在粗糙度里 | 不放在凹凸里；同一组遮罩同时驱动粗糙度、高度；法线贴图和置换只用一个 | [Scenario Labs 的 texturing-shading](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender)（部分） |
| 粗糙度要有变化 | “往粗糙度里混一点噪声，任何平的材质都会少一点 CG 感”；底色在 0.02–0.9 之间；金属度只取 0 或 1 | [blender-mcp 的材质指南](https://github.com/ahujasid/blender-mcp/blob/main/src/blender_mcp/guides/materials.md)；[RobLe3](https://github.com/RobLe3/cc-blender-skill) |
| 贴图按真实尺寸铺 | 映射的缩放 = 表面的米数 ÷ 贴图的米数；优先用覆盖面积大的贴图；相邻零件用物体坐标、同一个比例 | blender-mcp；EL4CTEO |
| 按距离选手段 | 特写：几何加法线加粗糙度。中景：法线加粗糙度。远景：底色加粗糙度。背景：贴花或面片 | [arjun988 的 realistic-style](https://github.com/arjun988/blender-skills/blob/main/.claude/skills/realistic-style/SKILL.md) |
| 网格密度按像素定 | 所有网格的分辨率用“每个面几个像素”定义，取相机在整条路径上离它最近的那一刻 | Infinigen 的配置文档 |
| 相机到得了的地方用真几何 | 一片一片的叶子，叶片有颜色差别、透光、叶脉和卷曲；树皮置换；螺纹；瓦垄。“不要棒棒糖树” | X：[@Ayu_AI_0912](https://x.com/Ayu_AI_0912/status/2103737016726782428)、[@MrTacticalX](https://x.com/MrTacticalX/status/2115877603428958649)、@AmirMushich |
| 面数上限放开 | 取消文件大小上限后，一座桥从约 4 万面到 48 万面以上。要 100 倍的细节时附上最差的特写截图，不要只说“再优化一下” | [carl-3d-ppt 的文章](https://www.woshipm.com/ai/6510234.html)（部分） |
| 物体不用标签也认得出 | “镜子是镀银的玻璃，有一道亮边和一个支架，不是一根条” | [HyperFrames 的 spec](https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/spec.md) |
| 没有东西共面 | 至少错开 1 cm；地面标线画进贴图；植被用射线落地，不写死高度 | X：[@theoardley](https://x.com/theoardley/status/2120124748159996152)；carl-3d-ppt |
| 用光把细节照出来 | 大光源显形体，小光源显纹理；金属和玻璃用大的反光板和黑卡；浮雕用掠射光 | Scenario Labs；[EL4CTEO 的 lighting-lookdev](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-lighting-lookdev/SKILL.md) |
| 做不细的就藏起来 | 贴近镜头的叶子要虚得很厉害，清晰的近处叶子会露出多边形；远山隔着雾拍；450 米以外的灌木只是点，要换成看得出树干的树，成组放 | three.js cinematic skill |
| 收尾时保住细节 | 辉光只给最亮的点；高光在源头压，不靠全局调低辉光；颗粒加在时间滤波之后；检查降噪后的细边 | HyperFrames；three.js cinematic skill；varg |
| 高于交付尺寸渲染再缩小 | “4K 渲染缩到 1080p，鳍上的细脉还是清楚的” | X：@Nyxera0x |
| 关键的帧多给采样 | 开头的几帧 512 采样，其余 128 | X：@AmirMushich |

### 3.2 贴图要多大：按镜头算

想让贴图的一个像素对上成片的一个像素，物体表面需要的贴图密度是

每米像素 = 画面宽度 ÷（2 × 机位到物体的距离 × tan(水平视角的一半)）

全画幅 36 mm 宽时，tan(水平视角的一半) = 18 ÷ 焦距。4K（3840 宽）、35 mm 镜头时，就是 3733 ÷ 距离（米）。

- Poly Haven 的下限是每米 2048 像素，在这个镜头下只够机位在 1.8 米以外。
- 一张 8K 贴图铺 1.8 米，够到 0.8 米。
- 再近，就要换更大的贴图，或者叠一层频率高 5–20 倍的细节法线。

这个公式是推导，不是哪份标准里的。电影行业没有统一的贴图密度标准；一般做法是按镜头里最近的那一帧定。

### 3.3 Blender 4.5 上的限制

- **倒角。** 倒角修改器会改轮廓，是默认做法。倒角着色节点只改明暗，手册说它可能让渲染慢 20 %，建议只在修改器处理不了的网格上用。
- **真置换。** 自适应细分在 4.5 里还是实验功能，用 Python 属性就能打开（`scene.cycles.feature_set = 'EXPERIMENTAL'`，物体上 `cycles.use_adaptive_subdivision`）。它不会给每个实例各自细分。所以只用在不重复的主体表面：近处的地面、墙、崖壁。Blender 5.0 起它转正，并且支持实例。后台渲染下的表现没有验证。
- **旧化遮罩。** 倒角节点和环境遮蔽节点是随机采样的，直接拿来做阈值会闪。Scenario Labs 的 skill 里写：对这种实时遮罩做阈值，不管采样多少，都会留下 17–18 % 既不是 0 也不是 1 的金属度。先烘成贴图或顶点色再用。
- **曲率。** Pointiness 是按顶点算的，网格不够密时磨损会抹满整个面，这时改用烘焙。

## 4. 检查和迭代

| 做法 | 具体的数或原话 | 出处 |
|---|---|---|
| 做的人不给自己打分 | 每做完一间屋，把渲染图和客户的照片发给一个没看过任何过程的新评审 | X：[@everestchris6](https://x.com/everestchris6/status/2120175941616128277)；varg；HyperFrames |
| 审片的回答能直接照做 | 先答是或否；最多五个问题，从最严重的排起；每个带一个有数字的改法；再说哪些已经好了。口味问题给两版，标 A 和 B，让评审挑 | 同上 |
| 问“这是实拍还是渲染” | 第二轮提示词：它看起来还是像电子游戏；用子 agent 判断真假；通过之前不要停 | X：@Khazix0918（转述）、[@sharifshameem](https://x.com/sharifshameem/status/2131472455046930477) |
| 这个评审的弱点 | 它抓得住丑，抓不住错：一个历史错误被放过去了。事实要另外用清单和数据查 | X：[@sanshaokeji](https://x.com/sanshaokeji/status/2132436711645089859) |
| 第二个模型不要看第一个模型的解释 | 问法：“这是什么我不说，请列出不对劲的地方。”有记录：拿到解释的第二个模型，朝同一个方向错了 | X：[@posi_posi8](https://x.com/posi_posi8/status/2085949882653868536)（部分） |
| 密度要量 | 把参考图和渲染图都裁到主体的包围盒，数暗像素的占比，要达到参考图的 0.8。有一个模型对着这个数改了一轮，从 0.57 到 0.80 | X：@Nyxera0x |
| 每个阶段打印规模 | 每个阶段结束打印三角形数；预算写明：重复件实例化，总数约 70 万三角形以内，贴图不超过 2K | X：@maxt3chno |
| 先看场景数据，再看图 | 实例数按来源分、坡度抽样、接触距离、逐帧的脚底高度。“先报事实，再给意见” | EL4CTEO；digitalsamba；[ecc 的 blender-motion-state-inspection](https://github.com/affaan-m/ecc/blob/main/skills/blender-motion-state-inspection/SKILL.md) |
| 先做质量样板 | 先精修一组柱梁、斗拱和屋檐当样板，通过后再扩到全场；先证明最难的那一段 | X：[@Khazix0918](https://x.com/Khazix0918/status/2097201246973366417)；[cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles)；[make-the-film](https://github.com/JamesDimachkie/make-the-film) |
| 特写当证据 | 每个加了细节的阶段出一张特写；检查点出 100 % 的裁切；多帧的小图只是预览，会藏住小毛病 | X：@maxt3chno、@AmirMushich；[Cinetic](https://github.com/Leonxlnx/cinetic)（部分） |
| 前后对比用裁切 | 同一机位、同一时刻，新旧上下叠放。640 像素的小图看不出细微变化 | three.js cinematic skill |
| 对照组 | 先给忠实的一版，再只去掉一个机制，姿态、光、镜头、构图都锁住 | cpp-3d-styles |
| 动的东西看连续帧 | 运动里才出现的毛病（重影、闪烁）只能用连续帧看；能看视频的模型发现了“60 帧的片子里手是按 24 帧在动” | X：[@dkundel](https://x.com/dkundel/status/2131522632688291959)；three.js cinematic skill |
| 不给整片打 10 分 | “分数找不出要改的东西”；意见写成：时间点、位置、问题、怎么改、什么保持不变 | HyperFrames 的 review（SceneWeaver 相反，用 0–10 分，但每档配了具体条件） |
| 形容词变成数字，禁用清单越用越长 | 第一次渲染之后，把模型又用上的默认做法逐条写进禁用清单 | HyperFrames 的 spec |
| 改正写回规则 | “我纠正你的时候，把这条纠正写进这个文件”；先把失败归类、改成 skill 的一条，再修产品 | X：@semichenkko；RobLe3 |
| 一轮只改一个变量 | 说清楚改什么、什么不动 | X：[@aehyok](https://x.com/aehyok/status/2129862627300106385)；Krea 的提示词 |
| 轮数有上限 | 最多 3 轮修正，然后给人看（@semichenkko、OpenMontage）。另一派相反：不通过不停（@Khazix0918、@sharifshameem）。前一派有人在场，后一派是无人值守加一个硬测试 | |

**量画面丰富程度，公开研究怎么说。** 对 4,000 张照片的人工评分，单个指标里和“看起来复杂”相关最高的是物体数（0.49），边缘密度 0.42，JPEG 压缩率 −0.27（[Nagle 和 Lavie，2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7277246)）。分割出的区域数加类别数，在几个场景数据集上的等级相关是 0.78–0.89（[论文](https://arxiv.org/html/2403.03134v3)）。两点要注意：这些研究量的是“看起来复杂”，杂乱和噪点也会让分数变高；没有找到在大量渲染画面上验证过的指标。所以数东西比算像素统计可靠，像素统计只用来和同一个镜头的上一版比。

## 5. 方向相反的规则

这些规则出自同一批热门的包。密度优先的 harness 要逐条决定怎么处理。

| 规则 | 出处 | 建议的处理 |
|---|---|---|
| “一个主体胜过一群。” | HyperFrames 的 3D 参考（约 11 万星） | 只用在片头和字幕镜头 |
| “不要加多余的元素。” | Remotion 的 skill | 同上 |
| “停，不要把每个面都摆满。”“不要给只当背景的区域过多细节。” | arjun988 的 set-dressing 和 environment-artist | 改成：每个能放东西的面都要有东西，但成组摆，留出通道。背景的细节用散布和贴花，不用 agent 的时间 |
| “不要再加图形，把已有的修精。” | Anthropic 的 canvas-design | 留作最后一遍的规则：前面加够，最后一遍只修不加 |
| “不要让场景拥挤。” | SceneWeaver 的设计提示词 | 不用形容词，用空白占比和禁入区来定 |
| “画面的明暗关系成立之前，不要在几何细节上花功夫。” | RobLe3 的 blender-pro-workflow | 采纳：先定机位和光，再加细 |
| “挡住主体的密度不算制作细节。” | OpenMontage | 采纳：视线通道是禁入区 |
| 画面太满算缺陷 | 讲解类视频的评审提示词（TheoremExplainAgent） | 只用在讲解镜头 |

## 6. 最值得读的原文

按对“元素数量和精细度”的用处排。

1. [OpenMontage](https://github.com/calesthio/OpenMontage)（89,417 星，AGPL-3.0）的 `3d-asset-generation` 和 `threejs-world-generation` 两个 skill。数量门槛写得最具体，并且点名 Blender 4.5 LTS。许可是 AGPL，只借规则，不抄代码。
2. [SceneWeaver](https://github.com/Scene-Weaver/SceneWeaver)（175 星，BSD-3-Clause）的 `evaluation.py`。带数字的完成度量表。
3. [Holodeck](https://github.com/allenai/Holodeck)（587 星，Apache-2.0）的 `prompts.py`。配额分遍的提示词。
4. [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills)（6,672 星，MIT）：environment-kits、pbr-materials 和它的 surface-detail、hardsurface-modeling、rendering。按像素算的规则大多出自这里。工具面向 Blender 5.2 和 5.3，规则和版本无关。
5. X 上 [@maxt3chno 的水下椰子屋提示词](https://x.com/maxt3chno/status/2130770865784545652)。找到的提示词里，密度和表面写得最细的一条：一个阶段一个可重跑的脚本，每个阶段出小图加一张特写，写明预算。
6. X 上 [@AmirMushich 的 OBJECT STROBE](https://x.com/AmirMushich/status/2121983534931890604)（1,403 赞）。零件清单、每帧只由帧号决定、检查点的 100 % 裁切、关键帧多采样。
7. X 上 [@Nyxera0x 的剖面图“岗位说明”](https://x.com/Nyxera0x/status/2118689860437315679)（907 赞，2,181 收藏）。两级数量和暗像素占比。
8. X 上 [@semichenkko 的 13 条规则](https://x.com/semichenkko/status/2125607927939551327)（2,301 收藏，203 万次查看）和 [@hayashimon1 的七步](https://x.com/hayashimon1/status/2113270193233535378)（原帖 5,400 赞）。
9. [three.js cinematic skill](https://github.com/michaelheina/threejs-cinematic-skill-for-agents)（373 星，MIT）。星数不高，但数字最多，作者说都是在真实项目里和导演一轮轮调出来的。旧化、比例参照物、生命层的规则可以直接搬到 Blender。
10. [Scenario Labs 的 Blender skill](https://github.com/scenario-labs/skills)（5,150 星，MIT）。灯光写得最像电影的一份，每条规则注明出自哪位 Blender 艺术家。
11. [varg 的 blender-code-film](https://github.com/vargHQ/skills)（110 星，MIT）。唯一一个专门为“后台 Blender、一个脚本做整部片”写的 skill，支持 4.2 以上。
12. [Infinigen 的配置文档](https://github.com/princeton-vl/infinigen/blob/main/docs/source/ConfiguringInfinigen.md)。先粗后细、按像素定网格密度，是成熟的程序化系统怎么分配细节的最清楚的说明。
13. [HyperFrames](https://github.com/heygen-com/hyperframes) 的 `spec.md` 和 `review.md`（109,864 星，Apache-2.0）。形容词变数字、越用越长的禁用清单、可度量的审片。
14. [cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles) 和 [make-the-film](https://github.com/JamesDimachkie/make-the-film)（917 星，Apache-2.0）。先证明最难的一段、保留工作样片当对照、对照组只去掉一个机制。make-the-film 的工具说明里还有两条和我们直接相关：后台的 EGL 可能悄悄落到 CPU；H100 没有硬件编码器。

两份索引可以以后再挖：[awesome-opus-5.5-video](https://github.com/zhuyansen/awesome-opus-5.5-video)（3,347 个作品，723 个附了提示词所在的回复链接）和 [awesome-gpt-6.3-astra](https://github.com/flowith-ai/awesome-gpt-6.3-astra)（2,896 个作品，其中 300 个是 Blender）。

## 7. 我们两部 Blender 片的现状

统计方法：在项目自己的 `.py` 文件里（不含第三方目录和虚拟环境），数出现某种写法的行数和文件数。这是粗指标，换一种写法就数不到。第三部（MV）用的是 numpy 和 OpenCV，不是 Blender，不在表里。

| 手段 | 香港 1945–2026（301 个文件） | 《潮线》（413 个文件） |
|---|---|---|
| 凹凸节点 | 40 行，28 个文件 | 29 行，22 个文件 |
| 程序纹理节点（噪声、Voronoi 等） | 17 行，15 个文件 | 70 行，45 个文件 |
| 倒角修改器 | 22 行，17 个文件 | 11 行，11 个文件 |
| 倒角着色节点 | 14 行，14 个文件 | 1 行 |
| 图像贴图 | 28 行，13 个文件（每个年代一张城市地表图，不是材质贴图） | 21 行，12 个文件 |
| 体积着色 | 3 行 | 25 行，25 个文件 |
| 曲率遮罩（Pointiness） | 0 | 10 行，10 个文件 |
| 每个实例的随机量（Object Info） | 0 | 8 行，8 个文件 |
| 真置换 | 0 | 2 行 |
| 法线贴图 | 0 | 1 行 |
| 环境遮蔽节点 | 0 | 0 |
| Geometry Nodes | 6 行，1 个文件（海岸线随年份变化的动画） | 0 |
| Geometry Nodes 散布 | 0 | 0 |
| 粒子系统 | 0 | 0 |
| 集合实例或物体实例 | 0 | 2 行，1 个文件 |
| 细分曲面 | 0 | 0 |
| 贴花 | 0 | 0 |
| 文字物体 | 2 行 | 0 |
| 景深 | 0 | 1 行 |

读法：

- 两部片都做了一部分表面工作：凹凸、程序纹理、倒角。
- 两部片都没有任何散布或实例化系统。香港片主城区的 87,769 条楼是盒子状的体量，用 numpy 直接写进网格（`foreach_set` 和 `from_pydata` 共 81 行）。数量在宏观这一层已经有了，但每栋楼没有各自的随机量，立面上也没有门窗、阳台、招牌这一层。
- 两部片都没有贴花、细分曲面、环境遮蔽遮罩。香港片没有曲率遮罩，也没有每个实例的颜色和粗糙度变化。这和它的报告里自己写的问题对得上：窗光和水中倒影太均匀；楼面过于整齐；树冠成团；石面和窗格显得规律。
- 香港片的任务书要求安装 EL4CTEO/blender-skills，也装了（32 个 skill，45 个工具）。环境检查阶段试了 6 个工具，5 个通过。之后的成片代码里没有任何一处调用它。原因有三个：工具面向 Blender 5.x；skill 要新开的会话才会加载，而且没有哪个会话被要求用它；没有任何检查逼着用。

## 8. 没查到、没核实的

- **没有一条在本机跑过。** Blender 4.5 上的兼容性都是各项目自己的说法。
- **实例的内存和上限。** 240 字节是我按源码结构体数的；1.3 亿的上限来自检索摘要。H100 上的实测值要自己量。嵌套实例的内存问题在 4.5 上是否还在，没有验证。
- **自适应细分**在后台渲染、4K、GPU 上的表现和内存，没有验证。
- **X 上没有找到**专门为影视级密度写的、完整的 Blender 加 Cycles skill 包。X 上有的主要是长提示词和规则文件片段。
- **没有找到**“每平方米多少件道具”这种按面积给的密度规则。帖子里的数量都是按物体给的。EL4CTEO 和 arjun988 给了散布密度的示例值（每平方米 0.02 到 2 个点），是起点，不是标准。
- **没有找到**给大型室外场景的 Cycles 设置（采样、光程、实例内存）。找到的 Cycles 数字都是产品镜头的。
- **回复串读不到。** 几条帖子的做法写在回复里，只有在别处找到回复编号时才读到了。
- **转述的内容：** @Khazix0918 12 月 14 日那篇的提示词原文；“40 亿 token、22 个机位、4 万多棵树”那条；@sharifshameem 两条提示词的全文；迪士尼海岛场景的实例数。
- **没有打开的仓库：** xilo-opus-video、brief2mp4、cinematic-skill、cinecode、cutaway、leonxlnx/taste-skill、HyperFrames 的付费风格模板。
- **许可没有逐个核对：** remotion-dev/skills 和 anthropics/skills 的仓库页上没有标许可；blender-mcp 同时有 GPL-3.0 和一份 MIT 文件。
- **画面指标。** 没有哪个自动指标在大量渲染画面上和人的判断做过验证。门槛要用自己的镜头标定。
- 完整的调研笔记（英文，三份，每条带来源）留在本地，没有发布。
