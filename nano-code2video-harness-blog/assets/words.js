/* The Chinese of every word the scripts write. The key is the English; {0}, {1} … hold numbers or other words. */
window.ZH = {
  /* buttons, answers, the running harness */
  'Show the frame': '看画面', 'Show the frames': '看画面', 'Show the sessions': '看会话',
  'You named the left side. Both are the same file.': '你选了左边。两边是同一个文件。',
  'You named the right side. Both are the same file.': '你选了右边。两边是同一个文件。',
  'A tie, and rightly so. Both are the same file.': '平手，选对了。两边是同一个文件。',
  'pause': '暂停', 'resume': '继续', 'stopped': '已停', 'Scheduler term {0}': '第 {0} 任调度器',
  'The scheduler writes one task per work package. Nodes claim them.': '调度器给每个工作包写一个任务，节点来认领。',
  'Versions compete. Fresh sessions look at the pictures and vote.': '几个版本竞争，全新的会话看画面、投票。',
  'The choice is made. Every free GPU claims frames to render.': '选定了。每块空闲的 GPU 都来认领要渲的帧。',
  'A node is gone. Its tasks go back to the folder, and any other node takes them.': '一个节点没了。它的任务回到运行目录，由别的节点接手。',
  'The supply sees the queue and orders another node.': '供给程序看到队列，又申请了一个节点。',
  'The scheduler is gone. Sessions keep working and results pile up in the folder.': '调度器没了。会话继续干活，结果在运行目录里越积越多。',
  'Another node starts it again. It reads the folder and goes on. No task is handed out twice.': '另一个节点把它重新启动。它读一遍运行目录就接着干，没有任务会发两次。',

  /* stages, shared by several figures */
  'Brief': 'brief', 'brief': 'brief', 'Lead': 'lead', 'lead': 'lead', 'Research': '查资料', 'research': '查资料', 'Build': '搭建', 'build': '搭建', 'Look': '定调', 'look': '定调',
  'Shots': '镜头', 'shots': '镜头', 'Shot': '镜头', 'Repair': '修片', 'repair': '修片', 'Finish': '收尾', 'finish': '收尾', 'Farm': '渲染农场', 'Encode': '编码', 'Film': '成片', 'film': '成片',
  'sessions': '会话', '{0} sessions': '{0} 个会话', '{0} GPUs': '{0} 块 GPU', '{0} min': '{0} 分钟', '0 min': '0 分钟', '{0} · {1} min': '{0} · {1} 分钟', '{0} s': '{0} 秒',

  /* Fig. 1 */
  'time': '时间',
  'Four sessions in a row. Each adds one part of a frame when the one before it is done. The last is the next agent, and its minutes come on top.': '四个会话一个接一个。前一个做完，后一个才给画面加上一部分。最后一个是下一个 agent，它的时间加在最后。',
  'Four sessions at the same time. Each makes one part of the frame, and the parts are joined. One of them is the next agent.': '四个会话同时进行。每个做画面的一部分，再拼到一起。其中一个是下一个 agent。',
  'Four sessions at the same time. Each makes the whole frame, and a vote picks one. Here it is the one by the next agent.': '四个会话同时进行。每个都做整幅画面，投票选出一幅。这里选中的是下一个 agent 做的。',

  /* Fig. 2 */
  'One author': '单个作者', '6 checking sessions': '6 个检查会话', 'A team': '一支团队', '181 sessions': '181 个会话', '{0} min waiting for GPUs': '等 GPU {0} 分钟',
  'One author and six checking sessions took 167.1 minutes, including 22.1 waiting for GPUs, and used 27 GPUs. The team of 181 sessions took 150.0 minutes, including 2.5 waiting for GPUs, and used 22 GPUs.': '单个作者和六个检查会话用了 167.1 分钟，其中等 GPU 22.1 分钟，用了 27 块 GPU。181 个会话的团队用了 150.0 分钟，其中等 GPU 2.5 分钟，用了 22 块 GPU。',
  '← the team': '← 团队', 'one author →': '单个作者 →', 'More things to see': '可看的东西更多', 'Finer detail': '细节更细', 'More like a photograph': '更像照片', 'The better film frame': '更好的电影画面', 'More alive': '更有生气',

  /* Fig. 4 */
  'Schematic of one scene. A brief goes to one lead. Work spreads out to one builder for each package, with lighting and camera proposals beside them. An integrator joins the parts and a vote picks the light. Work spreads out again to several candidates for a shot, and a vote picks one for each. One repair for each chosen shot, and a vote whether to keep it. Then a farm of GPUs renders the frames, and the film is done.': '一个场景的示意图。一份 brief 交给一个 lead。活铺开，每个包有一个搭建会话，旁边是灯光和机位的提案。整合会话把各部分拼到一起，投票选定灯光。活再次铺开，一个镜头有几个候选，投票各选出一个。选中的镜头各修一次，再投票决定留不留。然后由一座 GPU 渲染农场渲出所有的帧，片子就完成了。',
  'as written': '原文', 'story, shot contracts,': '故事、镜头约定、', 'work packages': '工作包', 'story, contracts,': '故事、约定、',
  'one builder a package;': '每个包一个会话；', 'lights, cameras beside': '旁边做灯光和机位', 'a builder each': '每个包一个会话；', 'package; lights,': '旁边做灯光', 'cameras beside': '和机位',
  'the parts are joined;': '各部分拼到一起；', 'a vote picks the light': '投票选定灯光', 'parts joined; a': '各部分拼起来；', 'vote on the light': '投票选定灯光',
  'several may try a shot;': '一个镜头可以做几版；', 'a vote picks one': '投票选出一个', 'several may try': '一个镜头', 'a shot; a vote': '可以做几版；', 'picks one': '投票选出一个',
  'one for each chosen': '选中的镜头各修一次；', 'shot; vote: keep it?': '投票：留不留？', 'one for each': '选中的镜头', 'chosen shot; vote:': '各修一次；', 'keep it?': '投票：留不留？',
  'every frame, on': '所有的帧，用上', 'every free GPU': '所有空闲的 GPU', 'with': '带声音', 'sound': '', 'with sound': '带声音',

  /* Fig. 5 */
  'Sessions at work over 151.7 minutes, stage by stage: research 4 sessions, lead 1, build 20, look 126, shots 552, repair 60, finish 162, then 71 GPUs render 720 frames. The number at once swells and narrows from one stage to the next and peaks at 42. Look, shots, repair and finish each end in a vote.': '151.7 分钟里在干活的会话，逐阶段画出：查资料 4 个会话，lead 1 个，搭建 20 个，定调 126 个，镜头 552 个，修片 60 个，收尾 162 个，然后 71 块 GPU 渲染 720 帧。同时在跑的数量随阶段时宽时窄，峰值是 42。定调、镜头、修片和收尾都以一次投票结束。',
  '{0} locks': '{0} 次锁定', '{0} min · {1}': '{0} 分钟 · {1}', 'Joining sound and picture': '合成声音和画面', '{0} GPU rendering': '{0} 块 GPU 在渲染', '{0} GPUs rendering': '{0} 块 GPU 在渲染',
  '{0} Codex · {1} Claude': '{0} 个 Codex · {1} 个 Claude', '{0} program': '{0} 个程序', '{0} programs': '{0} 个程序',

  /* Fig. 7 */
  'first frame': '首帧', 'middle frame': '中间帧', 'last frame': '末帧', 'left': '左', 'right': '右', 'before': '修片前', 'after': '修片后', 'View': '视图',
  'As the judges saw it': '评委所见', 'Unblind': '揭盲', 'picked the left': '选了左边', 'picked the right': '选了右边', 'keep the old version': '留下修片前的', 'keep the repair': '留下修片后的',
  'Both Codex judges in the first row chose the right picture. Did they choose the same version?': '第一行的两个 Codex 评委都选了右边那张。它们选的是同一个版本吗？',
  'They chose opposite versions. With originals on the left and repairs on the right, seven of nine judges chose the repair.': '它们选的正好相反。把修片前的放左边、修片后的放右边，九个评委里有七个选了修片后的。',
  'Separate test · finished films': '另一项测试 · 成片', 'In the votes between the films of section 03, how often did a judge name a side when both pictures were the same?': '在第 03 节那些片子之间的投票里，两张图完全相同时，评委有多少次还是选了一边？',
  'Codex judges: {0} of {1} ballots': 'Codex 评委：{1} 票里有 {0} 票', 'Claude judges: {0} of {1} ballots': 'Claude 评委：{1} 票里有 {0} 票', '{0} of {1} ballots named a side': '{1} 票里有 {0} 票选了一边',
  '{0}: picked {1}': '{0}：选了{1}', 'after the repair': '修片后的', 'before the repair': '修片前的', 'the left': '左边', 'the right': '右边',

  /* Fig. 8 */
  'Twelve nodes with 56 GPUs over 151.7 minutes. One node is there from the start, a second comes when building begins, a third at minute 46, two more at minute 104, seven between minutes 128 and 134. Up to six sessions share a GPU. From minute 124 on, GPUs without a session render final frames. Of all GPU minutes 51.7 percent held sessions, 20.7 percent rendered final frames and 27.5 percent stood empty.': '151.7 分钟里的十二个节点、56 块 GPU。一个节点从开头就在，第二个在搭建开始时加入，第三个在第 46 分钟，又两个在第 104 分钟，还有七个在第 128 到 134 分钟之间。最多六个会话合用一块 GPU。从第 124 分钟起，没有会话的 GPU 去渲最终画面。全部 GPU 分钟里，51.7% 有会话，20.7% 在渲最终画面，27.5% 空着。',
  'node {0}': '节点 {0}', 'all GPU minutes of these nodes': '这些节点的全部 GPU 分钟', 'final frames': '最终画面', 'empty': '空着', 'Minute {0} · {1} GPUs': '第 {0} 分钟 · {1} 块 GPU',
  '{0} with {1} session · {2} rendering · {3} empty': '{0} 块上有 {1} 个会话 · {2} 块在渲染 · {3} 块空着', '{0} with {1} sessions · {2} rendering · {3} empty': '{0} 块上有 {1} 个会话 · {2} 块在渲染 · {3} 块空着',

  /* Fig. 9 */
  'Above: research, then a showrunner, then ten scenes in two groups of five running side by side, each with its own scheduler, then an editor, and a cut read by judges. Below, the first master of Apollo 11 in minutes: research 29.9, showrunner 81.4, scenes 708.1 of which 152.6 were a pause by an operator, a first edit that was blocked twice and then redone by hand, editor 13.1, cut 35.2, 899.2 in all.': '上面：先查资料，然后是总导演，然后十个场景分两组，每组五个并排进行，每个都有自己的调度器，然后是剪辑师，剪接由评委来看。下面是 Apollo 11 第一版母片的时间，单位是分钟：查资料 29.9，总导演 81.4，各个场景 708.1，其中 152.6 是操作员的暂停，第一次剪辑两次被拦下，后来由人手工重做，剪辑师 13.1，剪接 35.2，一共 899.2。',
  'showrunner': '总导演', 'ten scenes, five at a time': '十个场景，一次五个', 'a scheduler for each': '各有一个调度器', 'editor': '剪辑师', 'cut': '剪接', 'cut, with judges': '剪接，由评委来看',
  'research 29.9': '查资料 29.9', 'research 29.9 min': '查资料 29.9 分钟', 'showrunner 81.4': '总导演 81.4', 'operator’s pause 152.6': '操作员暂停 152.6', 'scenes 708.1 with pause': '各个场景 708.1，含暂停',
  'edit blocked twice, redone by hand': '剪辑两次被拦下，手工重做', 'editor 13.1': '剪辑师 13.1', 'cut 35.2': '剪接 35.2', 'Wave {0} · 5 scenes': '第 {0} 批 · 5 个场景', 'The clock of the run, to scale': '这次运行的时间，按比例', '899.2 in all': '共 899.2',

  /* Fig. 10 */
  'The film’s code': '片子的代码', 'The film’s page': '片子的页面', '{0}, drawn as {1} dots': '{0}，由 {1} 个点画成',
  'The lunar module Eagle over the Moon': '月球上空的登月舱“鹰”号', 'A cargo car at an orbital station above the night side of the Earth': '地球夜面上空，停在轨道站旁的货运轿厢', 'A black hole with a glowing disk': '带着发光吸积盘的黑洞',
  'The cockpit of a rally car on a wet forest road': '湿滑林道上，一辆拉力赛车的驾驶舱', 'A bowl of wonton soup': '一碗云吞', 'The movement of a pocket watch': '一只怀表的机芯', 'A radio relay station in a blizzard': '暴风雪里的无线电中继站',
  '{0} sessions · {1} s': '{0} 个会话 · {1} 秒', '{0} sessions · {1} s of film': '{0} 个会话 · 成片 {1} 秒', '{0} M tokens': '{0} 百万 token', '{0} GPU h': '{0} GPU 小时', '{0} M tokens · {1} GPU hours': '{0} 百万 token · {1} GPU 小时',

  /* Fig. 11 */
  'Critical path of one run of 113.8 minutes: {0}': '一次 113.8 分钟运行的关键路径：{0}', '{0} {1} minutes': '{0} {1} 分钟',
  'one session plans the film': '一个会话规划整部片子', 'Package': '工作包', 'the slowest of several authors': '几个作者里最慢的那个', 'Integration': '整合', 'puts the parts together': '把各部分拼到一起', 'one author': '一个作者',
  'Lock': '锁定', 'proof pictures, on one GPU': '渲样张，只用一块 GPU', 'Lock again': '再次锁定', 'on one GPU': '只用一块 GPU', '240 frames, all free GPUs': '240 帧，所有空闲的 GPU', 'Sound': '声音', 'starts with the farm': '和渲染农场同时开始',

  /* Fig. 12 */
  'Robot arm': '机械臂', 'Forklift operator': '叉车司机', 'control': '对照', 'six options on': '六个选项全开', 'motion options on': '运动选项打开', 'figure option on': '人物选项打开',
  'Minutes': '分钟', 'Minutes, start to film': '从开始到成片的分钟数', 'Share of points': '得分占比', 'Share of points, “more like real camera footage”': '得分占比，“更像真实相机拍的”',
  '{0}, {1}: {2} and {3} minutes; {4} and {5} percent of the points': '{0}，{1}：{2} 和 {3} 分钟；得分占 {4}% 和 {5}%',

  /* section 04 */
  'One lead today; several leads and a vote next': '现在只有一个 lead；下一步是几个 lead 加一次投票', 'Five steps in a row today; the same steps overlapped next': '现在五步一个接一个；下一步让同样的五步重叠起来',
  'Findings about motion run back to the author of the motion': '关于运动的意见，回到做这段运动的作者手里', 'Judges tested on a picture with a known fault': '用一张已知有毛病的图片来测评委',
  'Repeat both settings and judge the films blind': '两种设置都重复几次，再盲评这些片子', 'One cluster, one renderer and two model families today; others next': '现在是一个集群、一个渲染器、两个模型家族；下一步换别的',
  'vote': '投票', 'today': '现在', 'next': '下一步', 'finding': '意见', 'no fault': '没有毛病', 'known fault': '已知毛病', 'who sees it?': '谁看得出？', 'repeat': '重复', 'blind vote': '盲评', 'option on': '选项开', 'option off': '选项关',
  'run folder': '运行目录', 'cluster': '集群', 'open': '开放模型', 'render': '渲染'
};
