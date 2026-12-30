RaceNext 数据系统 V1

2026-10-15 当前状态：PR #38–#41 已合并；正式 Run #38691682744 为生产 Workflow、动态监测、生命周期过滤、官网公告处理及部分字段证据继承提供真实生产证据，工程 P0 阶段性交付完成。质量与规模化效率继续观察，字段 Artifact 跨运行恢复及自动部署仍未验收；完整数字与边界见 [P0 生产 Closeout](RACE_DATA_MAINTENANCE_P0_20261014.md#2026-10-15-生产验收-closeout)。Human Review by Exception 及既有官网身份复用规则继续有效。赛事生命周期决定维护优先级：已确认完赛的 Edition 退出日常事实监测、Discovery 和当前 Verification Alert，历史资产及公开页面保留；日期/身份不明继续监测。统一判定及跨年独立核验规则见[自动维护标准 V1](RACE_DATA_AUTOMATION_STANDARD_V1.md#edition-生命周期与日常维护优先级2026-10-15-human-decision)。Auto Apply OFF；自动部署默认关闭，Merge 不等于发布授权。第十四节及历史 Run 保留各自日期的事实。

一、数据系统的目标
RaceNext 不是一个赛事信息聚合网站。
长期目标是建立：
Race Graph × Runner Graph

让 RaceNext 能够回答：
什么比赛值得跑？
哪场比赛适合我？
如果决定参赛，我应该如何准备？

Race Graph 是这一能力的基础。
RaceNext 数据系统的核心目标不是拥有最多赛事数据，而是：
以尽可能低的长期维护成本，持续拥有真实、结构化、最新、可复用的赛事事实。

核心原则：
真实 > 完整
可持续维护 > 一次性丰富
结构化资产 > 页面文案
多端复用 > 分端维护
二、Race Graph 核心模型
RaceNext 正式赛事模型统一为：
Event
长期赛事品牌。
例如：
上海马拉松
HK100
宁海越野挑战赛
Edition
某一届具体赛事。
例如：
2026 上海马拉松
2026 HK100
Edition 承载：
- 届次日期
- 地点
- 报名状态
- 官方来源
- Hero 图片
- 当届内容与服务关系
Category
某一届赛事下的具体组别。
例如：
Marathon
100K
60K
25K
Category 承载：
- 距离
- 爬升
- 关门
- 出发时间
- 起终点
- 报名入口
- 组别资格

Category 的 `distanceKm` 表示赛事官方对外公布的组别标称距离，优先使用经过核验的官方正式组别口径。例如 UTNH-100、CNH-60、YNH-25 分别保存 `100`、`60`、`25`；公路马拉松的官方组别距离为 `42.195 km` 时保留 `42.195`，不得机械取整，也不得根据组别名称自行猜测。

实际赛道距离是另一种数据语义，可以与组别标称距离同时正确。例如 CNH-60 的组别标称距离为 `60 km`，官网赛道实际距离为 `58.8 km`；该差异不构成 `Category.distanceKm` 的事实冲突，不得用 GPX / GPS 或其他实际赛道测量值直接覆盖组别标称距离。当前不新增 `actualDistanceKm` 等字段。

小程序赛事详情页 Core Facts 中的「距离」使用 `Category.distanceKm`，优先帮助跑者识别赛事组别；当前不在核心赛事信息中额外展示实际赛道距离，也不修改已有页面结构。若未来 Race Strategy、路线分析或其他经过验证的用户需求需要实际赛道距离，再独立评估字段扩展，不提前扩展 Schema。

核心关系：
Event 1:N Edition

Edition 1:N Category

这一模型已经冻结。
除非真实业务出现无法表达的问题，不再重新设计。
三、Stable Identity
RaceNext 必须区分：
- sourceRecordId
- eventId
- editionId
- categoryId
- page slug
不能再把来源 ID、页面 URL、赛事品牌和具体届次混为同一个 ID。
Category ID 不依赖：
- 数组 index
- displayOrder
组别重新排序、新增其他组别，都不会改变已有 Category ID。
稳定 ID 是未来以下能力的基础：
- 我的赛事
- Race Strategy
- 分享
- 收藏
- Runner Graph
- 历史比赛
- 多端同步
- AI 决策
四、数据来源体系
RaceNext 不依赖单一赛事聚合平台。
正式采用 Source Registry。
每一届核心 Edition 可以绑定多个来源。
来源分四层：
Tier 1｜Official
官方赛事网站、官方报名页、赛事公告、赛事规程、赛事手册等。
Tier 2｜Trusted
RunChina、Zuicool、协会、可信赛事平台等。
Tier 3｜Media
可信媒体与行业媒体。
Tier 4｜UGC
跑者帖子、论坛、小红书、个人博客等。
Official Facts 与 Runner Feedback 必须严格分离。
赛事日期、距离、起点、关门等事实优先以 Tier 1 / Tier 2 确认。
Tier 3 / Tier 4 主要用于：
- 交叉验证
- 真实体验
- Runner Feedback
- RaceNext 内容判断
五、数据获取方式
RaceNext 当前支持两类数据获取。
1. Structured Sources
例如：
RunChina
Zuicool
通过 Connector：
Fetch → Normalize → Merge
直接进入结构化赛事数据流程。
2. Unstructured Official Sources
例如：
赛事官网
赛事公告
竞赛规程
官方 PDF
通过：
Fetch → Document Extraction → Fact Extraction
转换成结构化 Fact Candidate。
两类来源最终汇合到同一套 Race Graph Pipeline。
RaceNext 不为每个赛事单独开发一个 Parser。
否则赛事规模扩大后维护成本会线性甚至指数增长。
六、Source Discovery
当现有来源无法找到目标赛事时，RaceNext 可以主动寻找新的数据源。
来源寻找顺序：
已注册官方来源
↓
可信结构化来源
↓
Official Domain Discovery
↓
未来 Web Search Discovery
每日监测复用已登记 Source Registry 的官方身份。Discovery 找到的新公告在实际正文及当届字段 Gate 通过后可进入既有事实链路；跨域或身份/适用性不明仍需审核。能力实现与新版全量生产效果分别验收。
Search 的职责只是：
找到可能可靠的数据源。

Search Result 不能直接修改 Race Graph。
发现的新页面先成为：
Source Candidate

可信赛事官网内的新公告通过实际正文、当届身份及字段作用域校验后，可复用已批准官网身份，不要求逐页人工登记 Registry；其他新身份或跨域来源仍需审核。Source Candidate 不自动成为 Official Fact；官方网页链接第三方报名平台，也不自动赋予该平台所有页面当届官方事实权威性。
长期目标和验收门槛参见 [RaceNext 赛事数据自动维护目标与验收标准 V1](RACE_DATA_AUTOMATION_STANDARD_V1.md)。
七、AI 在数据系统中的角色
AI 的主要价值是：
将非结构化官方信息转换成结构化 Fact Candidate。

例如：
官方网页：
“100 公里组累计爬升约 4986 米，关门时间 24 小时。”
AI 可以转换为：
- distanceKm
- elevationGain
- cutoffTimeHours
但每个 Fact 必须同时拥有：
- Source
- Evidence
- Confidence
AI 不负责决定：
哪个值是真相。

最终仍通过确定性的：
Validation → Diff → Risk Policy
判断是否进入 Race Graph。
核心原则：
Precision > Recall。

宁可不知道，也不要编造。
八、自动更新机制
RaceNext 已完成 12 场核心赛事检查、人工触发生产闭环与 Human Review / Merge 验证；2026-10-09 首次自然 `schedule` 已执行。GitHub Actions 同时支持 `workflow_dispatch` 和每日 `schedule`：UTC 00:23，即 Asia/Shanghai 08:23 的计划时间。当前生产 Auto Apply 固定关闭，事实候选进入 Pending / Human Review；接受的事实变更仍需 Git 合并及必要的部署。

早期 Scheduled Run 因开放 Data PR 跳过整轮监测的行为已由 Phase 1A 修复：当前在安全校验后延续同一个 Data-only PR；多个 PR、基线冲突或无法持久化时 Fail Closed。没有新 Pending 或 meaningful durable state 时不创建 PR。每日任务按当前有效生命周期集合检查，不把历史已完赛 Edition 计为漏检。
数据生命周期：
Source
↓
Fetch
↓
Normalize / Extraction
↓
Identity Check
↓
Validation
↓
Diff
↓
Risk Classification
↓
Pending（Human Review）
↓
Canonical Race Graph
Fact Candidate 是具有正确 Event / Edition / Category 身份、直接 Evidence，并通过 Validation、Diff 与 Risk Policy 的明确新值；当前只能走 Pending / Human Review。Verification Alert 则是在关键事实可能过时、冲突或来源失效、但尚无可靠新值时发出复核信号；它不能推测 Candidate 或修改 Canonical，已在运行报告中实现，仍不是可直接 Apply 的事实记录。来源级检查、抽取 Hash 与 Critical Fact Freshness 不能混为一谈。真实字段证据才可安全继承为 VERIFIED_INHERITED，不能提高本轮新提取计数。详见 [自动维护标准 V1](RACE_DATA_AUTOMATION_STANDARD_V1.md)。
Low Risk
如报名状态、报名日期、报名链接。
当前即使可信来源 + 验证通过 + 无冲突，也只进入 Pending / Report。Source Registry 尚未实现 field-level authority，Phase 4B-1 的正式 Workflow 已硬性关闭 Canonical auto apply。
High Impact
如：
- 比赛日期
- 比赛地点
- 距离
- 爬升
- 起跑时间
- 起终点
- 关门时间
自动发现变化，但默认 Pending Review。
Structural
如：
- 新赛事
- 新届次
- 新组别
- 组别删除
- 身份冲突
Needs Review。
长期可评估经过充分验证的安全自动更新场景，但不改变当前字段风险规则，也不提前打开 Auto Apply。监测必须持续、Pending / State 必须可恢复且重复运行幂等；连续性已由 Phase 1A 验收；这不等于字段核验覆盖或低人工维护成本已达标。
九、Canonical Race Graph
RaceNext 当前正式事实源：
race-graph-v1.json

Canonical 只保存：
RaceNext 当前已经接受的正式赛事事实。

Raw Source、Pending、Discovery Candidate、Evidence 等运营数据不等于 Canonical。
未来即使迁移到：
- Database
- CMS
- Data Service
Canonical Race Graph 的业务模型和 Public Contract 应继续保持稳定。
十、Public Distribution
Canonical 不直接暴露给客户端。
数据经过：
Publish Eligibility
↓
Public DTO
↓
Remote Read Layer
再提供给：
- 微信小程序
- Web
- 未来其他客户端
当前公开接口：
GET /api/races
GET /api/races/:editionId
只暴露产品需要的赛事事实。
不暴露：
- source
- evidence
- confidence
- mergeTrace
- pending
- source health
- AI usage
- Pipeline 内部信息
原则：
内部数据治理能力和用户产品数据接口分离。

### 赛事发布与可选地点字段

2026-11-24 Human Decision。赛事和组别是否可公开，以及单个可选事实是否可展示，分别判断。Edition 继续通过现有身份、来源及赛期检查。Category 在仅缺少起点或终点（可同时缺少未核实 CP）时，须满足以下条件才可公开核心事实。

- 当届同组的官方或合作报名平台直接证据须与字段绑定，支持组别名称、标称距离、总关门时长和赛期内的完整发枪数组。已填写的爬升、下降、报名入口及起终点也须有对应证据。
- 未确认地点保留 `null` 及内部缺字段记录，公开端不显示。不得从主会场、其他组别或历史届次推断。若直接来源已经给出但尚未解决地点取值，或存在内部风险标记、冲突占位或核心事实证据不足，仍须按既有规则阻断。
- 住宿按单条推荐单独判断。推荐理由实质依赖未证实的本届起终点、检录口、清晨通路或交通条件时，暂缓该卡片，保留原内容及 Action。

本次实现适用于上述地点缺口，保留已有字段级治理和重大冲突保护。黄山组别的实际发布和住宿审查见 [PR #58 发布验收](PR58_PRODUCTION_RELEASE_CLOSEOUT_20261124.md)。

### 已确认分枪但具体枪次尚未公布

2026-12-30 Human Decision。已具备独立参赛决策价值的赛事和组别，在当届身份、赛期、组别、标称距离、关门时长和起终点均有直接证据，其他发布条件通过且没有重大冲突时，可以单独暂缓未公布完整的分枪时间。审核时保留公告、已知范围和关门口径，在组别治理记录中标明缺少 `startTimes`，仅公开已经核实的内容。不得把大会时间、首枪、区间端点或往届枪次填成个人出发时间。未完成核验时 `startAt` 和 `startTimes` 均为 `null`，客户端隐藏该行。

未公布与来源冲突应分别处理。不得清空有争议的事实绕过审核，不与上述缺失地点的例外叠加。正式分枪公告发布后按原有审核流程补齐。本批实例见[西湖半马及舟山 TDH-65](FOUR_RACES_20261230.md)。

十一、多端原则
RaceNext 的长期原则：
底层统一，小程序体验优先，多端适配。

Web 与微信小程序：
目标共享：
- Event
- Edition
- Category
- Race Guide
- Accommodation
- Strategy 等核心内容资产
可以不同：
- 页面结构
- 交互
- 信息密度
- 折叠方式
- CTA
不能不同：
同一个赛事事实。

当前微信小程序已消费 Public Race Graph；Web 赛事页面仍保留原有数据链路，尚未完成全面迁移。这里描述的是统一数据资产的约束，不是“Web 已全部改用 Public DTO”的交付声明。

长期坚持：
产品体验小程序优先，数据资产多端优先。
十二、内容与 Race Graph 的关系
赛事事实与编辑内容分离。
Race Guide
默认作用域：
Edition
Trail Race Strategy
默认作用域：
Edition + Primary Category
Accommodation
MVP 默认作用域：
Edition
RaceNext 内容继续坚持三层：
1. Official Facts
2. Real Runner / Media Feedback
3. RaceNext Judgment
不能将 Runner Feedback 写成官方事实，也不能把 RaceNext 判断伪装成用户评价。
十三、数据规模化原则
RaceNext 不以：
“有多少场赛事”

作为第一优先级。
优先确保核心赛事：
- 有稳定 ID
- 有可靠来源
- 有最新事实
- 可以持续自动检查
- 可以多端复用
- 可以形成 Race Intent
先：
5 场
再：
20–50 场核心赛事
再根据用户需求扩展。
而不是：
先做 1500 场低质量赛事库。
长期真正有价值的数据资产顺序是：
Race Graph

↓
Race Intent / My Races

↓
Runner Graph

↓
Decision

↓
Race Result

这是 RaceNext 的数据复利路径。
十四、当前状态
截至 2026-10-10（运行细节见 [RaceNext Data Foundation V1](../data/RACENEXT_DATA_FOUNDATION_V1.md)）：
已完成
- Event → Edition → Category
- Stable ID
- Data Governance
- Structured Connector
- Race Data Update Pipeline Core
- 12-Race Monitoring
- Diff Engine
- Risk Classification
- Pending Review
- Canonical Persistence
- Source Registry
- Official HTML / Text PDF Fetch
- Document Extraction
- Qwen Fact Extraction
- Manual GitHub Workflow
- Daily GitHub Workflow（08:23 Asia/Shanghai）
- Open Automation PR Guard
- Public Remote Read Layer
已定义、但不能当作每日自动监测已验证能力
- Official Domain Discovery 与 Source Approval 的治理路径
- 新公告持续发现及最小结构完整性检查
已冻结
RaceNext Data Foundation Architecture
不再为规模预建新的数据基础设施；现有 Pipeline 的 P0 事实可信度与监测连续性修复仍需推进。
首次自然定时运行已完成
- 2026-10-09，Run 37893100277：**Pipeline Execution Success = PASS；Critical Fact Accuracy Maintenance = NOT VERIFIED**。12 场已纳入检查，但北京马 2026、广州马 2026、HK100 2027 三项已知报名状态变化未由该轮主动识别；三项事实错误随后通过独立 Hotfix 修复上线。
- PR #6 已完成 Human Review 并合入 main：厦门马起点保留 Pending，柴古报名 URL 与宁海两项报名日期被 Rejected；**无 Canonical 修改**。合并 Ingestion State 不等于关键事实已核验。

Phase 4B-1 已通过真实 GitHub Runner、Data-only PR、Human Review 与 Human Merge 验证生产闭环；Phase 4B-2 已有首次自然定时执行证据，但事实维护有效性仍有 P0 缺口。Provider Credential 只保证 Fact Extraction Adapter 可以运行，不代表 Candidate 正确。当前 Workflow 不提供开启 auto apply 的 input，Canonical 自动写入固定为 0。

核心赛事的最小结构完整性检查仍是待验证要求：未来应比较官方页面列出的 Category 数量与身份、Canonical 已有 Category，以及明显缺失的 Category 和目标字段，不能在找到第一条匹配后提前停止。该检查只应产生候选或 Review 问题，不自动创建 Category，也不改变冻结的 Event → Edition → Category 模型。

HK100 2027 的 The Grand Sam 是连续完成 The Third、The Half 与 HK100 的组合挑战，不是单一物理赛事 Category。现有 Category 语义不应为此被扭曲；当前保留官方 Source / Evidence，但 Detail V1.1 不将其显示为普通 Category，是否扩展组合挑战模型留待真实业务需求评估。
这一事项不影响已经上线的产品，但数据可信度修复需独立推进。
十五、暂不建设
当前不建设：
- Database
- CMS
- 审核后台
- Web Search Provider
- OCR
- Queue
- Worker
- Vector Database
- RAG
- GraphQL
- 105 / 1500 场全量数据
- 实时更新系统
任何未来基础设施投入必须回答：
它是否正在解决真实用户增长、真实数据维护或真实商业问题？

否则默认不做。
十六、下一阶段
RaceNext 微信小程序已上线；报名状态 Hotfix 与图片优化已上线并 CLOSED。创业主线转向真实用户验证、获客验证与商业验证，而不是把产品功能进度等同于创业进展。

数据自动维护工程 P0 已于 2026-10-15 阶段性交付；事实核验覆盖、变化发现效果与单位赛事维护成本继续观察，不能把工程交付视为质量与规模化效率达标。冻结的各阶段目标、非目标与验收门槛参见 [自动维护标准 V1](RACE_DATA_AUTOMATION_STANDARD_V1.md)。不因此重新设计已冻结的 Event → Edition → Category 架构，也不预建复杂基础设施。

### 报名事实与读取时展示

2026-12-18 Human Review，2026-12-21 [服务端上线并通过正式版真机验收](PR66_PRODUCTION_RELEASE_CLOSEOUT_20261221.md)。Edition 的 registrationStatus、registrationOpenDate 和 registrationCloseDate 仍保存已审核事实。Public API 在读取时统一计算普通跑者能否提交新申请，仅返回原有 registrationStatus 枚举。时间经过可影响展示及已有 Verification Alert，不写回 Canonical，不创建官方证据或触发 Apply。Auto Apply OFF。

- 当届、字段绑定、时间与适用范围均可靠且无相反证据时，普通报名和可提交申请的预报名均可显示报名中，无须每日重新声明。报名中不承诺余位。只有开始时间不能无限延长开放状态。普通申请有明确截止且无未决后续阶段时才映射为报名已结束。
- 明确关闭、取消、完赛、抽签及候补优先。延期按新核准时间处理。明确重开优先于旧截止。没有新截止时，直接开放观察仅支持观察当地日，过后不回退到已失效的旧截止。已有报满、关闭或渠道冲突时不能仅靠时间判开放。分组、补录、候补及缴费分别核实，阶段无法判断时返回 unknown。
- 2026-12-30 Human Decision 仅适用于[舟山越野东海 2027 默认报名入口](FOUR_RACES_20261230.md)。主办方开报时间已到，当前绑定的最酷入口已核实开放且渠道有效期明确，可从核验后展示报名中。已有报满、关闭等相反证据时停止按渠道判定开放。渠道到期后如无新依据返回 unknown，不能推断全赛事关闭，不改赛事级截止。
- 精确时间要求显式偏移，起点包含、终点不包含。日期级边界按赛事时区比较日历日，当天不猜具体时刻。非法、倒置、缺乏证据或作用域有争议时保守处理。逐届适用范围与例外须附审计依据。
- 列表与详情在运行时共用解析器，每次响应只取一次时钟。仅这两个 API 使用 120 秒共享缓存，浏览端立即复验，过期必须重验。客户端保留原有展示和请求时机。正常网络下重新请求的目标为 10 分钟内更新，已有页面不主动刷新。
