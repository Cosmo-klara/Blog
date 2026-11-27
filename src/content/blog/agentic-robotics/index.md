---
title: 'Agentic Robotics 调研'
publishDate: '2026-11-27'
description: '从 RPent、CaP-X、ASPIRE 到双臂插入，梳理机器人 Agent 的原语编排、程序调试和接触反馈。'
tags:
  - Record
  - PaperReading
  - Weekly_work
language: '中文'
---

# Agentic Robotics 调研

在双臂插销任务里，机器人先要决定哪只手持孔件、哪只手拿插销，再把两件零件带到可装配的相对位姿。接触后，插销可能已经进孔，也可能只是顶在孔边。前一阶段主要考验任务分解、感知和规划，后一阶段更依赖对接触的观测。两种失败都可能表现为「插不进去」，但恢复动作很不一样。

这里把 **agentic** 用在机器人系统里能读取执行反馈，并据此调整后续调用、修改程序或迭代训练方案的部分。前四篇分别展示这些改动可以发生在哪里。后三篇关注插入技能本身，分别考察双腕力觉、指尖触觉和双臂协调控制。

## 7 篇论文

| 论文 | 调整的对象 | 双臂或插入证据 |
| --- | --- | --- |
| RPent / Harness VLA | 当前任务的原语调用顺序、参数和终止条件 | 有双臂操作实验，本文用来读 Agent 与 VLA 的接口 |
| CaP-X | 可执行 Python 程序和可复用辅助函数 | 有仿真插销、双臂交接与举升任务，也有双臂实机演示 |
| ASPIRE | 程序修复策略和跨任务的技能库 | 有仿真螺母装配、双臂交接和真机双臂魔方实验 |
| ENPIRE | 训练代码、数据配方和真机实验方案 | 双臂 YAM 工位上的真机插销、GPU 插槽任务 |
| Vision-Force ACT | 根据双腕力/力矩预测连续动作块 | MuJoCo 中两臂分别持孔件和插销 |
| 3D-ViTac | 把接触位置和强度编码进扩散策略 | 真机双臂交接内六角扳手，随后调整并插入盒孔 |
| Learning to Centralize Dual-Arm Assembly | 一个集中策略向两套单臂控制器发目标 | 销件和孔件分别固定在两台 Franka 的末端，验证真机插入 |

## Agent 如何使用机器人执行反馈

### RPent / Harness VLA（2026，arXiv 2607.08448 v5）

RPent 是开源物理 Agent 框架，Harness VLA 是基于它发表的系统工作。论文把 VLA（Vision-Language-Action，视觉语言动作模型）放进可调用的原语库，让 Agent 用当前观测决定何时调用 VLA，以及何时把控制权拿回来。[RPent 项目](https://github.com/RLinf/RPent) · [Harness VLA 论文](https://arxiv.org/html/2607.08448v5)

![Harness VLA 原图 Figure 1，规划器连接观测、两类记忆和原语执行](assets/harness-vla-fig-1.png)

*Harness VLA Figure 1 · 系统结构。 [原图与图注](https://arxiv.org/html/2607.08448v5#S0.F1)*

**读图。** 沿着图里的执行回路看，规划器读取任务和实时观测后，从固定接口中选动作。自由空间移动、旋腕、开合夹爪等由解析原语完成。进入抓取、受约束放置等局部阶段时，规划器调用 `vla_act`，同时给出语言提示、动作块上限和提前返回条件。执行后重新读取观测，再决定是继续、重新定位还是调整阶段。VLA 权重在这套流程里保持冻结。[论文 §2.2–2.3](https://arxiv.org/html/2607.08448v5#S2)

![Harness VLA 原图 Figure 2，组合原语将扰动后的场景带回 VLA 擅长的局部工作区](assets/harness-vla-fig-2.png)

*Harness VLA Figure 2 · 原语组合和 VLA 的工作区间。 [原图与图注](https://arxiv.org/html/2607.08448v5#S1.F2)*

图 2 把扰动理解为机器人离开了冻结 VLA 熟悉的轨迹区域。举个对应的操作例子，物体换位后，可以先用感知定位目标，再用解析动作把末端移到合适的预抓取位姿，然后将局部抓取交给 VLA。探索期允许复位并测试不同顺序。成功后，Agent 将调用轨迹保存成 JSONL，把写死的空间坐标替换为符号化感知查询，供部署时用新观测重新绑定。任务专用记忆保留调用结构，全局记忆保留诸如识别空抓、避免误判完成等经验。论文的部署评估关闭了复位原语。[论文 §2.2](https://arxiv.org/html/2607.08448v5#S2.SS2)

**结果。** LIBERO-Pro 表 3 中，同一冻结 VLA 直接执行得到 50.0%，加上 Harness 后，Codex 和 Claude Code 版本分别为 72.1% 和 82.4%。这些是先在一个参考 seed 上探索、再在保留场景里评测的总体结果。严格零样本的 Goal 子集里，Claude Code 版的位置互换和指令转向分别为 31.0% 和 79.0%，而带记忆时分别为 87.0% 和 87.0%。同一组对照说明，在这些任务里，参考场景里发现的执行顺序对位置扰动尤其重要。[论文 §3.2，表 3、表 5](https://arxiv.org/html/2607.08448v5#S3.SS2)

### CaP-X（2026，arXiv 2603.22435 v2）

CaP-X 由三个部分构成。CaP-Gym 提供机器人 API 和执行环境，CaP-Bench 用不同接口和观测条件比较编码模型，CaP-Agent0 把多轮反馈、程序复用和并行候选加入机器人控制。Agent 实际提交的是可执行的 Python 程序，程序可以保留参数化、循环和失败分支。[论文 §2–4](https://arxiv.org/html/2603.22435v2)

![CaP-X 原图 Figure 2，同一个举起红色方块的任务对应不同抽象层的程序](assets/cap-x-fig-2.png)

*CaP-X Figure 2 · 同一任务使用高层和低层 API 写出的程序。 [原图与图注](https://arxiv.org/html/2603.22435v2#S3.F2)*

**读图。** 左边的程序能调用封装好的抓取操作，右边的程序需要把同类行为拆成更低层的感知、几何和控制调用。CaP-Bench 的 S1/S2 使用高层原语，其中 S1 可使用完整状态，S2 转向感知输入。S3/S4 使用低层原语，S3 的接口文档提供用法示例，S4 仅保留签名和说明。高层 API 能减少程序需要自行解决的子问题。低层 API 则给程序留下调整对齐、动作分段和恢复逻辑的空间。原语抽象和观测条件都会影响测到的成功率。[论文 §3.1–3.3](https://arxiv.org/html/2603.22435v2#S3)

![CaP-X 原图 Figure 7，CaP-Agent0 的程序生成、执行和视觉差分反馈](assets/cap-x-fig-7.png)

*CaP-X Figure 7 · CaP-Agent0 的多轮执行。 [原图与图注](https://arxiv.org/html/2603.22435v2#S3.F7)*

图 7 的反馈回路把执行后的视觉变化整理成结构化文本，供下一轮代码生成使用。例如，预期是抓起物体时，执行前后的对象状态变化可以提示 Agent 是抓空了，还是操作已经推进到下一步。系统还从成功 rollout 中归纳出 9 个经验证的通用原语，并让中心 Agent 综合多条候选方案。这里的迭代主要发生在当前任务的程序，以及可跨任务调用的公共辅助函数里。[论文 §4](https://arxiv.org/html/2603.22435v2#S4)

**结果。** 七项核心任务里，使用低层原语的 CaP-Agent0 在四项上达到或超过人类专家程序的成功率，每项评测 100 次。七项任务包含插销插入、双臂举升和双臂交接，分别统计。专家程序可在测试前经过人工调试，CaP-Agent0 可在运行中使用多轮反馈。论文附录讨论了插入、倾倒这类依赖持续反馈的行为，提出让程序负责任务逻辑和恢复、让 VLA 负责局部执行的混合方向。[论文 §4.1 与附录 A](https://arxiv.org/html/2603.22435v2#S4.SS1) · [附录 A](https://arxiv.org/html/2603.22435v2#A1)

### ASPIRE（2026，arXiv 2607.00272 v2）

ASPIRE 把程序调试的产物变成后续任务可以检索的技能。这里的一条技能可以记录「什么情况下会失败」「该看哪个信号」「如何改写策略」。项目用逐原语的多模态轨迹，给 Agent 提供比整局成功或失败更细的证据。[论文 §2](https://arxiv.org/html/2607.00272v2#S2)

![ASPIRE 原图 Figure 1，协调器、任务 Agent、执行引擎、演化搜索和共享技能库](assets/aspire-fig-1.png)

*ASPIRE Figure 1 · 从程序调试到技能入库。 [原图与图注](https://arxiv.org/html/2607.00272v2#S1.F1)*

**读图。** 协调器给各任务分配 actor。actor 写出的程序经过执行引擎后，返回包括关键帧和逐原语错误在内的轨迹。直接修补遇到瓶颈时，演化搜索并行尝试多种候选程序，再用表现较好的候选和仍未解决的错误生成下一轮。候选修复可提交给独立 verifier，在部分源任务 seed 上复验。协调器检查复现结果与 API 合规性，通过的修复才进共享技能库。[论文 §2.1–2.3](https://arxiv.org/html/2607.00272v2#S2)

![ASPIRE 原图 Figure 2，从导航错误找到可达接近方向并重新感知](assets/aspire-fig-2.png)

*ASPIRE Figure 2 · BEHAVIOR-1K 收音机任务的逐步诊断。 [原图与图注](https://arxiv.org/html/2607.00272v2#S2.F2)*

图 2 的收音机已经被看到，失败发生在导航原语。轨迹里的 `PLANNING_ERROR` 指向落在桌边碰撞缓冲区内的候选目标。修复程序改为从多个角度采样接近点，到达后重新感知，再执行抓取。入库的经验因而可以被别的移动操作任务复用。对应到插入，类似的技能条目可以记下「哪种接触信号触发回撤并重新对齐」，这是一种由论文机制推导出来的用法。[论文 §2.1–2.2](https://arxiv.org/html/2607.00272v2#S2)

**结果。** LIBERO-Pro 的组件消融中，基线、加执行引擎、再加演化搜索的宏平均成功率依次是 14%、62%、72%。Robosuite 表 4 单独报告了 `two_arm_handover`、`two_arm_lift` 和 `nut_assembly`。以 Claude Opus 5.5 为基座时，三项各在 100 个保留试验上达到 100%。前两项是双臂任务，螺母装配是另外的仿真任务。论文还在双臂 YAM 真机上记录了魔方任务中逐步积累的支撑、对齐和防滑经验。[论文 §3.7–3.8、表 4](https://arxiv.org/html/2607.00272v2#S3)

## 双臂插入与接触反馈

### ENPIRE（2026，arXiv 2606.19980 v2）

ENPIRE 给编码 Agent 接上真实机器人实验，使它能提出假设、改训练代码、运行策略，再根据真实结果安排下一轮。实验平台是双臂 6-DoF YAM。任务包括把插销放入直径 4 mm 的孔，以及把 GPU 装进主板的细长插槽。[论文 §2–3](https://arxiv.org/html/2606.19980v2#S2)

![ENPIRE 原图 Figure 2，真机环境构建、策略改进和插入任务](assets/enpire-fig-2.png)

*ENPIRE Figure 2 · 物理实验闭环和任务实例。 [原图与图注](https://arxiv.org/html/2606.19980v2#S0.F2)*

**读图。** 第一个阶段在人的反馈下搭建自动复位和自动验证。第二个阶段由 Agent 使用环境接口迭代策略。插销验证的一个实例融合了视觉对齐、由本体状态推得的插入深度和末端力矩信号。只看销尖与孔口的像素位置，接触孔沿的插销也可能显得对齐。加上深度和受力后，验证器有更多依据区分抵住和插到位。GPU 实验的复位还涉及定位主板与插槽、拔出 GPU、双臂交接和归位。这里的双臂工位和复位分工，与下一篇「两臂分别握持配合件」的插入设置各有侧重。[论文 §2、附录 A.1–A.2](https://arxiv.org/html/2606.19980v2#S2) · [附录 A](https://arxiv.org/html/2606.19980v2#A1)

![ENPIRE 原图 Figure 3，Push-T 和插销任务的真机性能随实验时间变化](assets/enpire-fig-3.png)

*ENPIRE Figure 3 · 真机策略改进曲线与工位扩展。 [原图与图注](https://arxiv.org/html/2606.19980v2#S1.F3)*

**结果。** 插销实验将目标设为真机连续成功 50 次。Agent 尝试了行为克隆、收集在线数据再训练、带行为克隆正则的强化学习等方案。论文的工位扩展实验里，从 1 个 Agent–机器人工位增加到 8 个后，接近满成功率所需墙钟时间从超过 1.5 小时降到约 40 分钟。这个指标包含实验搜索。单次 rollout 的任务指标有固定重试预算，重试可以利用前一次失败的观测。插销实验总结出的训练经验随后以文字交给 GPU 任务的新 Agent。[论文 §3.2–3.4、附录 B](https://arxiv.org/html/2606.19980v2#S3)

### Vision-Force ACT（2026，WRC SARA）

这是直接的双臂 peg-in-hole 设置。两臂在 MuJoCo 中分别持插销和孔件，策略联合预测两臂的动作。标准 ACT（Action Chunking with Transformers）根据多视角图像和关节状态预测一段动作。Vision-Force ACT 在相同框架里加入双腕六维力/力矩观测，用来检验接触反馈对装配的贡献。[论文 §III–IV](https://tusz-agdr.github.io/publication/wrcsara.2026.visionforceact/index.pdf#page=3)

![Vision-Force ACT 原图 Figure 1，左右腕力与力矩进入训练编码和动作预测](assets/vision-force-act-fig-1.png)

*Vision-Force ACT Figure 1 · 力觉进入 ACT 的两条路径。 [论文原图](https://tusz-agdr.github.io/publication/wrcsara.2026.visionforceact/index.pdf#page=3)*

**读图。** 左右腕各提供三个方向的力和三个方向的力矩，分别编码后进入模型。训练时，力觉参与条件变分自编码器（CVAE）的后验推断，让潜变量能表达演示里不同的接触过程。动作预测时，双腕力觉继续与图像、关节状态共同作为条件。保留两侧信号的一个好处是，策略在插销端遇到阻力时，还可以利用孔件端的受力变化。仅把两侧信号压成一个力的大小，就会丢掉载荷方向和分布。[论文 §III](https://tusz-agdr.github.io/publication/wrcsara.2026.visionforceact/index.pdf#page=2)

![Vision-Force ACT 原图 Figure 3，抓取、抬升、双臂接近和最终插入四阶段](assets/vision-force-act-fig-3.png)

*Vision-Force ACT Figure 3 · 一次完整的双臂插入。 [论文原图](https://tusz-agdr.github.io/publication/wrcsara.2026.visionforceact/index.pdf#page=4)*

**结果。** 图 3 的四帧依次是抓取、抬升、接近和插入。每个训练设置独立评测 50 回合，插销碰到孔内预设深度的虚拟块才算成功。50 条演示下，两种策略抬升完成率都是 94%，接近完成率从 68% 升到 86%，最终插入从 40% 升到 68%。200 条演示下，最终成功率从 60% 升到 78%。这组仿真结果表明收益集中在接近与接触阶段。论文使用了双腕力和力矩输入，报告的信号分析以力分量为主，尚需单独消融力矩贡献。[论文 §V，表 III–IV](https://tusz-agdr.github.io/publication/wrcsara.2026.visionforceact/index.pdf#page=5)

### 3D-ViTac（2024 首发，arXiv 2410.24091 v2）

3D-ViTac 把传感器移到夹爪的接触面上。每个传感垫有 256 个触觉单元，每只夹爪装两个垫。对细长扳手而言，指尖接触位置能反映它在夹爪里抓偏了多少。这样，调整物体在手中的姿态时，策略还能利用被手指遮挡的局部信息。[论文 §3–4](https://arxiv.org/html/2410.24091v2#S4)

![3D-ViTac 原图 Figure 3，双臂触觉点和相机点云在同一三维空间融合](assets/3d-vitac-fig-3.png)

*3D-ViTac Figure 3 · 视觉点、触觉点和扩散策略。 [原图与图注](https://arxiv.org/html/2410.24091v2#S4.F3)*

**读图。** 相机深度反投影成视觉点云。触觉侧用传感单元在夹爪上的已知位置和机器人的正向运动学，给每条触觉读数分配三维坐标，随后把两组点送进同一个坐标系，并附上模态标记。PointNet++ 提取联合表示，条件扩散模型根据该表示生成动作。融合之后，策略可以把夹爪上的接触点与物体的三维形状放在一起处理。[论文 §4.2–4.3](https://arxiv.org/html/2410.24091v2#S4)

![3D-ViTac 原图 Figure 4，第三排为扳手抓取、双臂交接、手内调整与入孔](assets/3d-vitac-fig-4.png)

*3D-ViTac Figure 4 · 真机 rollout，第三排为内六角扳手入孔。 [原图与图注](https://arxiv.org/html/2410.24091v2#S5.F4)*

**结果。** 看第三排，右手拿起内六角扳手，左手接过并在手内调整，最终将扳手插入盒孔。这个任务的双臂协作主要发生在交接环节。用 30 条演示训练、评测 20 回合时，纯视觉点云策略的手内调整和全程成功率都是 65%，加入同坐标系的触觉点后，分别达到 95% 和 90%。在这个任务里，是否能把扳手调整到可插的手内姿态，和最后能否入孔直接相关。[论文 §5.2–5.3、表 1](https://arxiv.org/html/2410.24091v2#S5)

### Learning to Centralize Dual-Arm Assembly（2022，Frontiers in Robotics and AI）

这项工作把销件和孔件分别固定在两台 Franka Panda 的末端，将实验集中在双臂对齐和插入。论文用一个集中策略协调两臂，再让各臂的低层控制器独立跟踪。训练在 PyBullet 中完成，随后将同一策略迁移到物理机器人。[论文 §3–4](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/)

![Learning to Centralize Dual-Arm Assembly 原图 Figure 1，仿真和真机上的两台 Franka 分持销件与孔件](assets/dual-arm-assembly-fig-1.png)

*Learning to Centralize Dual-Arm Assembly Figure 1 · 左侧为仿真，右侧为真机。Alles 与 Aljalbout，CC BY。 [原图与图注](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/#F1)*

**读图。** 图 1 两侧采用相同的双臂任务设置。零件预先固定让实验能直接观察对齐和接触，也消除了抓持滑移这一变量。论文的仿真轨迹显示，两台机械臂先相互接近，随后都参与精调和插入。这里的协同发生在装配阶段，和 3D-ViTac 中双臂交接扳手的过程形成互补。[论文 §4–5](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/)

![Learning to Centralize Dual-Arm Assembly 原图 Figure 2，一个集中策略为两个单臂控制器输出目标](assets/dual-arm-assembly-fig-2.png)

*Learning to Centralize Dual-Arm Assembly Figure 2 · 双臂共用策略，各自有低层控制器。Alles 与 Aljalbout，CC BY。 [原图与图注](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/#F2)*

图 2 的集中策略读取两臂的关节状态、力矩和末端位姿，同时为两侧生成控制目标。两个单臂控制器再各自把目标转成关节力矩。策略用 SAC 和稀疏成功奖励训练。迁移到真机时，策略权重直接复用，低层控制参数和限幅按实机需求调整。这给需要双臂同时精调的局部技能提供了一种实现方式。[论文 §3](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/)

**结果。** 论文比较了关节位置、笛卡尔阻抗、可变笛卡尔阻抗三种动作空间。关节位置控制在仿真中能做到 0.5 mm 间隙的插入。真机测试使用 2 mm 间隙和扰动后的初始关节位置，固定增益的笛卡尔阻抗控制成功率最高。这个实验说明，真机迁移对策略输出的动作空间和底层控制器都有要求。[论文 §5.1、§5.3，图 3、图 6](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/#F6)

## 把同一个插入任务放到两层来看

以「左臂持孔件，右臂持插销」为例，高层程序可以根据观测协调双臂到预插入位姿，再调用一个局部技能。局部技能可按相对位姿和连续传感信号推进、修正或中止。在这个例子里，可以借用 Harness VLA 的有界技能调用、CaP-X 的执行后状态差分、ASPIRE 的逐原语故障诊断，以及 ENPIRE 的复位和验证。Vision-Force ACT 与 3D-ViTac 补上了接触阶段的信息来源，一个从腕部读取合力与力矩，另一个在夹爪表面定位接触分布。[Harness VLA §2](https://arxiv.org/html/2607.08448v5#S2) · [CaP-X §4](https://arxiv.org/html/2603.22435v2#S4) · [ASPIRE §2](https://arxiv.org/html/2607.00272v2#S2) · [ENPIRE §2](https://arxiv.org/html/2606.19980v2#S2)

| 执行阶段 | 观测 | 可用于诊断的结果 |
| --- | --- | --- |
| 双臂抓取与对齐 | 部件相对位姿、可达性、夹爪状态 | 抓持丢失、目标不可达、两臂干涉 |
| 初次接触与局部插入 | 相对位姿、推进位移、腕部力/力矩或指尖触觉 | 孔沿接触、手内滑移、卡滞 |
| 到位验证与恢复 | 插入深度、部件稳定性、接触变化 | 完成、需要回撤重对齐、需要重新抓取 |

上表是对这些机制的组合示例。实验上，ENPIRE 的数据体现了真机策略能否在可重复实验中持续改进，Vision-Force ACT 比较了有无双腕力觉对仿真装配的影响，3D-ViTac 验证了真机双臂交接后的手内调整和入孔，双 Franka 实验则展示了两个配合件均由机器人控制时的装配。读成功率时，把工位分工、仿真或真机、是否允许重试、以及指标统计的是单个动作还是整条任务一起看，数值才有可比的语境。[ENPIRE §3](https://arxiv.org/html/2606.19980v2#S3) · [Vision-Force ACT §V](https://tusz-agdr.github.io/publication/wrcsara.2026.visionforceact/index.pdf#page=5) · [3D-ViTac §5](https://arxiv.org/html/2410.24091v2#S5) · [双 Franka 实验图 6](https://pmc.ncbi.nlm.nih.gov/articles/PMC8984145/#F6)
