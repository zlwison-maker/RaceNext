# Pending changeId Collision P0 修复交接 · 2026-10-29

状态：**2026-11-02 生产连续性修复 P0 验收 PASS**。仅结项工程运行、changeId collision 故障及历史数据连续性；来源覆盖、事实准确性和规模化维护成本尚未验收。

原交接在 2026-10-29 的状态为“代码修复待 Human Review；生产 P0 尚未关闭”。下列故障、隔离重放、工程验证和原验收计划保留原貌；最新生产证据与质量诊断见本文末尾。

## 基线与范围

- main：`b4624c666166e3951e01ba95de609a64b5ebc22e`。
- 修复分支：`codex/pending-changeid-collision-20261029`，独立临时 Worktree。
- [现有 Data PR #46](https://github.com/zlwison-maker/RaceNext/pull/46) 只读基线：`2b46abd99eca1836c47090ed94c72ba377106371`。
- main Pending 36 条；PR #46 Pending 43 条（21 pending / 14 rejected / 8 applied），State 82 个来源记录。
- 本 PR 仅修改 Durable Pending 身份比较、相关测试及本交接；不包含任何 `data/`、Workflow、UI 或配置修改。
- Auto Apply OFF；不派发 Workflow、不 Merge、不部署、不审批事实、不改写 PR #46。

## 真实故障与根因

已读取 GitHub job logs，以下五次运行都在 `mergeDurablePendingChanges()` 抛出相同错误：

| 日期 | Run | 结果 |
| --- | --- | --- |
| 10-23 | [39903671132](https://github.com/zlwison-maker/RaceNext/actions/runs/39903671132) | 相同 changeId collision |
| 10-24 | [40063798624](https://github.com/zlwison-maker/RaceNext/actions/runs/40063798624) | 相同 changeId collision |
| 10-25 | [40163741564](https://github.com/zlwison-maker/RaceNext/actions/runs/40163741564) | 相同 changeId collision |
| 10-27 | [40454462833](https://github.com/zlwison-maker/RaceNext/actions/runs/40454462833) | 相同 changeId collision |
| 10-28 | [40640847907](https://github.com/zlwison-maker/RaceNext/actions/runs/40640847907) | 相同 changeId collision |

冲突记录：`chg-9834639d42eb109c8315f709`。

- Event / Edition：`hengqin-marathon` / `hengqin-marathon-2026`。
- Category：null；实体：Edition；字段：`registrationOpenDate`。
- Current：`2026-08-18T10:00:00+08:00`。
- Options：`2026-08-18T10:00:00+08:00`、`2026-09-21T10:00:00+08:00`。
- 来源分别为 `hengqin-marathon-official-2026::announcement:7549c4f386ca39f947307b61` 与 `hengqin-marathon-result-2026`。
- [报名公告](https://www.hengqinmarathon.com/news_detail-280.html) 的原证据为“从8月18日10:00报名启动”；[抽签/缴费公告](https://www.hengqinmarathon.com/news_detail-285.html) 的原证据为“今日（9月21日）10:00起 抽签结果查询与缴费通道同步开放”。
- 原记录 `pending / conflict=true / applyBlocked=true`；这项候选语义冲突仍需人工判断，本次没有选定任一事实、改变来源权威性或放宽 Validation。

### 身份比较不一致

[realExtraction.ts](../../scripts/race-update/realExtraction.ts) 中：

1. `createConflictChangeId()` 仅用 Event / Edition / Category / Entity / Field 和 option 的 value / sourceIds 生成 ID，不包含抓取元数据。
2. 旧 `durableIdentity()` 却比较整个 `candidateOptions`，包括每条 Evidence 的 fetchedAt、contentHash、locator、confidence，同时比较主来源 contentHash。
3. 相同 option/source scope 再次提取仍生成原 ID，只要抓取元数据变化，就触发误报；`findEquivalentPendingChange()` 原来排除所有 conflict，无法处理这条合法重复路径。

已用 PR #46 原记录复现：**只改变 `candidateOptions[0].evidence[0].fetchedAt`，旧代码就抛出上述原始错误**。修复后这项变动、Hash/locator/confidence 变动与完整提取重放均可幂等处理。

证据限制：10-28 失败 Artifact 只有 Discovery report/ledger，没有当次 Incoming Pending 或完整模型响应。因此不能声称恢复了该失败请求的逐字 payload。这里的精确差异来自可重现的单变量回归与原记录；真实日志确认的是同一记录、同一故障路径。10-22 成功 Artifact 提供原始冲突候选的来源与提取证据。

### 为什么 10-26 成功不代表故障已消失

[Run 40271959530](https://github.com/zlwison-maker/RaceNext/actions/runs/40271959530) 的正式 Artifact 显示：上述两个来源都 fetch success，但 `extractionStatus=extraction_error`、`providerErrorCode=network_error`、`rawCandidateCount=0`。未重建这组冲突，因而没有触发合并缺陷。

两来源的 observed Hash 已分别变为 `4b2ce1acd3dc6ce2b3fffbc4dbc9d25699438682f4ec99a777e2ca79afd9571e`（报名公告）及 `03f5ed5bd6afa13f309f4915489c9f9348254282d231e7caa6bbfacfb652b7c6`（抽签公告），区别于 10-22 的 `c3f36ea2…` / `f83e8761…`。这属于真实抓取状态变化，不是新的事实审批。本轮不改变抓取或模型重试策略。

10-26 总体 checked=67、failed=50、model calls=19、new Pending=0；Workflow success 不能代替事实准确性或连续有效处理验收。10-27、28 已恢复 PR #46 最新 head 后仍复发。

## 最小修复与保护

- 保持两种 changeId 生成算法原样，不迁移或重建旧 ID。
- Conflict 身份仅比较实质 option value / source scope，排除抓取元数据；保留主来源身份，并补充 Event、Entity、currentValue、conflict 类型比较，阻止同 ID 的目标、旧值或候选集合错配。
- 普通非 conflict 候选继续绑定原 contentHash/value；不同实质值不做等价合并。
- Pending 状态下，仅按原有“sourceId + 规范化证据文字”规则追加新实质 Evidence，保留全部旧证据；同时将新证据附着到对应 option。相同文字的重复抓取沿用原有去重规则，不用新抓取覆盖旧证据。
- 修复同批新增记录的 byId 引用：Map 指向 Store 内克隆，避免后续证据合并修改调用者对象或丢失追加证据。
- 已审核记录原样保留。相同 ID 携带新实质证据时，明确报 `reviewed_evidence_changed` 并停止，由人工处理；不静默忽略，也不改写审核状态或新增自动审批。
- 真正目标/旧值/候选值/来源作用域不一致仍抛错；`PendingChangeCollisionError` 的 message 包含 JSON 诊断（code、reason、changeId、双方 Edition/Category/Field/source scope 与身份摘要），可从失败日志追踪，不输出 URL、凭据、原始证据或候选值。
- 合并仍发生于文件持久化之前。保留 `Pending Write → Pending Reload/Verify → State Write`，不承诺跨文件事务原子性。

## 回归证据

[测试](../../tests/raceUpdateContinuity.test.ts) 与 [最小真实记录 Fixture](../../tests/fixtures/hengqinPendingCollision.ts) 覆盖：完全重复、抓取元数据变化、新证据、不同候选事实、九类实质身份错配、所有已审核状态、同批多次重试、普通候选 hash/value 保护，以及实际 prepare/finish CLI 的本地单一开放 Data PR 两轮延续。

旧连续性测试主要合并普通候选和原样重复对象，没有“真实 conflict 再提取、嵌套 Evidence 元数据改变”的场景，因此未触发本次缺陷。

### PR #46 完整快照隔离重放

实际输入固定为 PR #46 上述 head 的完整 Pending/State（不是用 main 的 36 条替代）：

- Pending SHA-256：`88f9726b4a5847dba057e0125ddc5ac59e7648402938ff532c2f793601e11b36`。
- State SHA-256：`87312d3a1275be521a22bbdcd0447d3adda6608fc669add9acd29c64eb0cb562`。
- 使用当前 main Canonical/Registry，只在内存复用官方身份补入运行时派生公告来源。
- 页面文字由上述 Durable Evidence 重建；Provider 为确定性测试输出，无网络、付费模型或生产写入。此项验证合并/持久化路径，不代替网页事实准确性验收。
- 重放时钟显式设为两天，仅为测试输入，不冒充真实审核或生产运行时间。

| 隔离重放 | Pending 前→后 | 新增 / 重复 ID | 提取 | State |
| --- | --- | --- | --- | --- |
| Round 1（测试时钟 10-29） | 43 → 43 | 0 / 0 | 2 个匹配来源，各 1 个 accepted candidate；2 次 mock 调用 | Pending 回读成功后，两目标来源 success |
| Round 2（测试时钟 10-30） | 43 → 43 | 0 / 0 | 强制再提取，结果仍幂等；2 次 mock 调用 | 继承前轮 State，Pending 回读后成功保存 |
| 随后普通重跑 | 43 → 43 | 0 / 0 | 两来源 unchanged；0 次模型调用 | 未重复提取 |

两轮所有 43 条记录逐项 deepEqual，包括 14 rejected / 8 applied 的审核历史、21 pending 的状态、全部旧 Evidence。除两个目标来源外，State 其余记录逐项不变。每轮另注入 Pending 写入失败，证明 State 文件字节不变；真正 collision 的提取失败也证明临时 Pending/State 零写入。Canonical / Registry 均不变，auto_apply change 为 0。

本机隔离证据目录：`/private/tmp/racenext-pending-collision-evidence-20261029/`，包含只读日志、原 Artifact、固定快照、`replay.mts`、`isolated-replay/summary.json` 与两份重放 Artifact。该目录不提交，临时文件并非长期生产证据存储。

## 工程验证

| 命令 | 结果 |
| --- | --- |
| `node --test --experimental-strip-types tests/raceUpdateContinuity.test.ts tests/raceUpdatePhase3.test.ts tests/realExtractionArtifact.test.ts` | PASS，60 / 60 |
| `npm test` | PASS，453 / 453；无跳过 |
| `npm run typecheck` | PASS |
| `npm run typecheck:miniprogram` | PASS |
| `npm run lint` | PASS |
| `npm run build` | 环境阻断：Turbopack CSS worker 绑定临时端口被拒绝，`Operation not permitted`；授权外部执行后仍复现 |
| `npm run build -- --webpack` | PASS，同一项目现有 Next.js 构建器，无配置变更 |
| `git diff --check` | PASS |

既有 Data-only、Secret Scan、Public Fact/API、安全持久化和 PR 连续性回归由完整测试覆盖。本 PR 是 Code PR，不能将其代码差异冒称为通过生产 Data-only Allowlist。初次受限环境下模拟服务也曾遇到本机端口 EPERM；允许本机隔离服务后，正式记录的定向与全量测试均通过。

## 合并后生产验收计划（本轮不执行）

1. Human Review 通过代码 PR 后再 Merge；确认最新 main、PR #46 head、历史审核状态及无竞争性 queued/in_progress Run。若其他人更新数据，以最新基线重新核对，禁止覆盖。
2. 优先等现有每日 Workflow；如确需手动执行，先独立请求 Human 授权，评估仅写 Pending/State、模型费用、单一 Data PR 延续与 Auto Apply OFF，不在本轮 dispatch/retry。
3. 确认 prepare 从同一安全 Data PR 恢复完整 Pending/State，不关闭、重建或强推 #46；两个真实生产周期均须有效完成，而非因相关来源全失败绕开路径。
4. 逐来源检查上述横琴公告的 fetch、identity、extraction、Hash、候选与 Pending ID。相同 conflict 可复用原 ID；新实质证据须保留；不同 option/source scope 不得混并。真实语义冲突继续人工处理。
5. 每轮核对历史 Change ID、reviewedAt/appliedAt/status/Evidence；新增记录只来自实际候选，无重复。Pending 持久回读后才提交成功 State，不得只看 Workflow 绿色。
6. 两轮均确认 Canonical/Registry 不变、Auto Apply OFF、Data-only/Secret Scan/完整测试 PASS、单一 Data PR 连续延续，异常日志可追踪且无敏感信息。
7. 对新的安全 collision 或模型/来源失败停止并保留证据，不自动反复重跑、不关闭 Guard。记录默认构建器在 CI 的真实结果；本机构建环境限制不得冒充默认构建 PASS。
8. 只有两轮真实有效运行及 Pending/State 安全验收完成后，才记录 Production Closeout；本地 Replay PASS 和 Draft PR 均不足以关闭本 P0。

## 2026-11-02 生产连续性 P0 结项与质量诊断

### 验收结论与范围

Human 已确认生产 Review PASS。本轮独立读取四轮 GitHub Run 元数据、完整 job log、每轮 `race-update-report-<Run ID>` Artifact 内的五份报告，以及 PR #46 的逐轮 Git 提交，结论一致：**原定两轮有效自然监测与历史数据保护条件已由四轮满足，生产连续性修复 P0 正式验收 PASS**。不是来源质量、事实准确性或 Phase 2–3 成本门槛 PASS。

本次文档基线 main：`7f554f574a23e5c88eefd71dcbdf7f2015b36c01`；PR #47 修复 Merge：`43ebb8b29fd32693f1852636c0d9675c1e186bb8`，是四轮运行代码的祖先。以下日期为北京时间，四轮均 `event=schedule`、首个 attempt、completed/success；没有将手动重跑或本地 Fixture 计入生产轮数。

| 自然运行 | 官方有效处理 / 其中本轮新提取成功 | Pending 前→后 | PR #46 本轮结束 Head | 完整测试 |
| --- | ---: | ---: | --- | ---: |
| 10-29 [40826744392](https://github.com/zlwison-maker/RaceNext/actions/runs/40826744392) | 24 / 9 | 43 → 44 | `b274f683913f66d9956f8576e4c0d113c04263fb` | 453 / 453 |
| 10-30 [41011738585](https://github.com/zlwison-maker/RaceNext/actions/runs/41011738585) | 23 / 10 | 44 → 44 | `8340a81051bb9ee44c7545f1d8a026a1710824f5` | 459 / 459 |
| 10-31 [41174621572](https://github.com/zlwison-maker/RaceNext/actions/runs/41174621572) | 23 / 4 | 44 → 45 | `7e9287566acbd5db596828e118b08f266588dc70` | 459 / 459 |
| 11-01 [41280854109](https://github.com/zlwison-maker/RaceNext/actions/runs/41280854109) | 23 / 8 | 45 → 45 | `251a9c2ba3178d2b2c83a71c99ebfe64de260ef8` | 459 / 459 |

“有效处理”包含成功提取及安全 unchanged，不等于全部新调用。四轮都有本轮新提取成功的官方来源，非空跑。横琴 `news_detail-280.html` / `news_detail-285.html` 在 10-29、10-30 均为 fetch success、identity matched、extraction success，复用了旧冲突 ID，未再触发中断。后两轮 280 公告因 `ARTICLE_EDITION_APPLICABILITY_UNCLEAR` 留在异常复核，未进入提取；285 继续成功。不能宣称两篇公告四轮都成功，也不能把语义争议消失当作 collision 修复的效果。

- PR #46 保持单一 Open Data PR；截至核对时 Head 为 `251a9c2ba3178d2b2c83a71c99ebfe64de260ef8`，相对 main 仅含 Pending / State。手工合并 PR #48/#50 后的普通 merge 迁移与定时运行提交分开辨认，没有计作生产运行或自动 Canonical 更新。
- 逐轮检查所有旧 Change ID、status、reviewedAt、appliedAt、Evidence 和 candidateOptions：旧记录全部 deepEqual，无重复 ID。以 10-29 结束的 44 条为基线，最终 45 条中的原 44 条完全未变；最新为 23 pending / 14 rejected / 8 applied。
- State 82 个 `(editionId, sourceId)` 身份逐轮完整保留，检查/成功提取元数据正常推进；不把“记录保留”误写为整个 State 文件字节不变。
- 每轮 `canonicalWrites=0`、`lowRiskCanonicalUpdates=[]`、所有 source `canonicalWritten=false`、`autoApplyLowRisk=false`；bot 提交逐一只改 Pending / State，Canonical / Registry 与各自本轮基线字节一致。跨日 Canonical 的人工 CP 发布不能误算为自动写入。
- 四轮 Data-only、Secret Scan、165 项定向测试、完整测试、48 项 Public Fact Gate、TypeScript 和 `CONTINUITY_RESULT=DATA_PR_UPDATED` 均 PASS。沿用 Pending 写入→回读校验→State 写入安全边界，不宣称跨文件事务原子性。
- `phase3-real-extraction.json` 内 `dryRun:true` 是提取阶段不直接写 Canonical 的合同；外层生产持久化由 `localPersistenceCompleted=true`、finish 日志与真实 bot 提交共同证明，不能据此误判空跑。
- 10-30→10-31→11-01 日志均明确恢复上一成功 Run 的 Discovery、Operations、Evidence Artifact；安全继承字段分别为 14 / 24 / 19。本轮还逐项核对继承来源的同 Hash、URL、身份、skipped 请求及直接字段证据。字段 Artifact 跨运行恢复现已获得真实生产证据，不再沿用 10-15 的“尚未验证”结论。
- 最终 Pending SHA-256：`b34fcb00b436decd91d15e6c83b98d851256b28b421233a5b7aae9c2c656ad3c`；State SHA-256：`a93c3843463500b5ee298899c250735470838e7c2d965b923883aaa621ace2f5`。

四轮 Workflow 没有 Build Step，本次不宣称 CI 默认构建或自动部署已通过。手工 CP 发布及真机 QA 是独立验收，不替代自动部署验收。Artifact retention 仍为 30 天；本机诊断下载在 `/private/tmp/racenext-p0-closeout-20261102/`，不是永久生产证据库。

### 数据质量实测

| Run 日期 | Healthy / 监测 | 来源 checked / failed | 新核验 / 安全继承 / 总检查项 | Alerts（HIGH / REVIEW） | 模型调用 | 新增 / 去重 Pending |
| --- | --- | --- | --- | --- | ---: | --- |
| 10-29 | 4 / 15 | 66 / 40 | 9 / 17 / 294 | 15（5 / 10） | 18 | 1 / 5 |
| 10-30 | 3 / 15 | 65 / 39 | 12 / 14 / 294 | 17（6 / 11） | 16 | 0 / 5 |
| 10-31 | 4 / 15 | 66 / 41 | 11 / 24 / 294 | 15（5 / 10） | 13 | 1 / 2 |
| 11-01 | 3 / 15 | 66 / 40 | 8 / 19 / 294 | 16（6 / 10） | 15 | 0 / 5 |

**已有直接证据：**

1. 19 场公开历史 Edition 中，北京、西安、成都、贡嘎因已结束退出日常事实监测，15 场分母正确；保留历史页面与数据。Discovery 的 19 场 Ledger 扫描口径不能混为事实监测分母。
2. [dailyCheck.ts](../../scripts/race-update/dailyCheck.ts) 的 HEALTHY 要求有有效官方来源且所有本轮来源均成功/unchanged；有一个失败就可能 PARTIAL。11-01 为 3 HEALTHY / 9 PARTIAL / 3 FAILED；宁海 3 个官方 JSON 有效但其他来源失败，仍为 PARTIAL。广州马、重庆马、广州100来源数量较少且大多处理成功，常为 HEALTHY；绍兴在 11-01 两来源均抓取失败而转 FAILED。HEALTHY 不是字段准确率，也不能靠删除失败来源抬高指标。
3. 每轮 294 个关键字段检查中，46 个 Canonical 值缺失/unknown，213–222 个本轮未验证；新核验+安全继承仅 26–35 项，占 8.8%–11.9%。11-01 为 27/294。CoursePoint 不在该检查合同中；“本轮未验证”不等于已获 Human Review 的 Canonical/CP 错误。
4. 四轮 263 次来源处理有 160 次失败/无效；原因分解见下表。每日约 40 不能全部称为抓取失败。

| 环节 / 四轮累计次数 | 实际原因 | 可修复性与边界 |
| --- | --- | --- |
| fetch / 82 | HK100 十个来源每轮 HTTP 403，累计 40；HTTP 567 为 4、受限响应正文为 4；通用 fetch failed 为 17、明确超时为 1；404 为 4；JPEG 为 8；超体积为 4 | 403/567/受限页是当前访问限制，不绕过防护；JPEG/体积是当前文本链路能力边界，优先可读官方文字替代。本轮不做 OCR 或扩限。AIMS 404 可核对 URL；通用 fetch failed 尚不能区分 DNS/TLS/网络/站方问题，不能保证可修复。 |
| identity / 41 | 28 次 year missing 导致 uncertain；13 次别名/届次不匹配；包括缺年官网/图库和共享报名平台 | 优先核对当届文章/规程与确切 URL。域名可信不能代替当届、组别身份；真正缺失或冲突仍 HOLD，不放宽 Identity Gate。 |
| validation / 36 | 每轮 8–10 个来源全部候选未过确定性校验：组别作用域、原文引用、标称/实际距离、报名阶段、日期精度等 | 是字段提取/内容适用性问题，部分是模型错误，部分是正文不支持目标字段；保留严格拒绝，不将其一概称为网页不可访问。每轮已有 4 个同 Hash 的确定性失败请求被安全跳过，不能假称此前没有缓存。 |
| provider / 1 | 10-30 广州100 `network_error` | 单次 Provider 网络错误；需小样本复测，不能据此归因全部来源失败或扩大重试。 |

5. 四轮模型共 62 次报告调用、230,792 Tokens；428 个本轮候选接受 81、拒绝 347（约 81.1%）。接受不等于新增正确事实。账单、实际重试计费、Human 分钟数和漏报真值集缺失，不能计算货币节省或规模化效率。
6. 累计 63 次 Alert 呈现中 57 次为重复；6 次新增/重现涉及 5 个唯一 ID，横琴生命周期 Alert 有消失后重现。Operations 去重已工作，不能把 15–17 个存量 Alert 都算每天新增人工任务。11-01 仍有 39 个来源/证据异常；它们不是 39 条 Fact Pending，也不全是重新申请 Source Approval。

### 新 Pending 的价值与 Human 优先级

- 10-29 绍兴半马终点 `chg-41fb6f93698d6bcc41f7c00e`：官方报名须知支持终点定位，但旧值“奥体中心东南侧（解放大道与洋江西路交叉口）”与候选“奥体中心东南侧(终点，设在解放大道与洋江西路交叉口)”指向相同位置。**合理判断为措辞差异，尚未证明真实地点发生变化**，不因 high_impact 标签就算高价值变化。
- 10-31 横琴 `chg-32e3e80855ca07581756ad66`：将报名开始从 8-18 改为 9-21，唯一直接 Evidence 是“今日（9月21日）10:00起 抽签结果查询与缴费通道同步开放”。**证据不支持 registrationOpenDate，属于阶段语义误映射，应优先交 Human 拒绝/处理**。当前 `risk=low / conflict=false / applyBlocked=false`，但 Auto Apply OFF 阻止其自动落地；旧冲突 `chg-9834639d42eb109c8315f709` 仍原样 pending/blocked，不能因没有 collision 就视为争议已解决。本轮不更改任何审核状态。
- 因而四轮有两条新记录，但尚不能举证一个高价值的真实赛事事实变化；“44→45”也不能用作数据质量提高的证明。发现有用的来源退化/证据风险，与发现正确的新赛事事实，应分开验收。
- Human 应优先核对临近比赛的绍兴、柴古、宁海的日期/发枪与起终点证据，以及厦门报名状态越过截止边界、官方来源全部无效等高影响风险。11-01 的六个 HIGH 是福州、HK100、绍兴、深圳马、厦门的官方有效来源缺失及厦门生命周期复核；不能仅按 HIGH 数量判断事实已错。
- 23 条待审中另有厦门同组起点相同候选值的三个不同 ID；这是同义待审负担，不是重复 Change ID。贡嘎两条历史报名链接可按既有生命周期规则由 Human 低优先级关闭/拒绝；宁海标称距离、CNH-60 多波次起跑及 ITRA 爬升精度争议继续独立审核，不从实际路线距离推翻 100/60/25。均不在本轮处理。

### 前三瓶颈与下一步最小验证建议（本轮不实施）

1. **来源可访问性与当届作用域覆盖**：fetch+identity 占失败 123/160；仅 HK100 403 就占 40/160。建议先选临近比赛或高权重来源做一组有界只读复测，核对失效 URL、官方文字替代、当届文章；遇访问防护或无直接证据明确保留限制。预期提高有效覆盖，成本低至中（估计，需先验证）；建议样本 5–8 个来源、连续三轮有效处理率目标 ≥80%，同时错误届次接入为 0，不能通过移除失败项改分母。
2. **字段语义及同义 Diff**：347 个拒绝仍挡不住横琴阶段误映射，绍兴措辞变化又产生高影响待审。建议用这两个真实反例和现有冻结距离/波次反例，做小规模离线人工标注回放；不需新系统。预期减少误报与无价值 Pending，成本低；验收目标为已标注错误报名阶段接受数=0、同义地点新 Pending=0，真实高影响差异仍保留 Human Review，旧 ID/审核历史零改写。这里是下一轮验证目标，不是已实现能力。
3. **可复用证据覆盖与重复处理成本**：跨运行恢复已通过，但有效核验仅约一成。横琴结果公告四轮 Hash 均不同，而关键报名误映射的引用相同，持续购买提取；**正文是否真的未变、是否模板/动态内容造成 Hash 波动，目前无法确定**，Artifact 未保留足够完整逐字正文来归因。建议只读对照正文/快照 Hash 与证据，再用既有合同验证稳定正文复用。成本低至中；目标为稳定、已验证样本重复模型调用=0，字段/身份/规则/生命周期变化时错误继承=0，并记录每次有效变化的调用、Tokens、Human 分钟数，才评估收益。不得只调高 Verified 数或拿成功 Hash 替代直接证据。

以上是诊断和待 Human 决策的验证建议。没有实现、派发生产运行、修改 Workflow/数据/Registry、合并/关闭 PR #46、开启 Auto Apply 或执行部署。本次 Docs-only 提交仅做链接、数字、范围和 whitespace 检查，不声称重新运行业务测试。


## 2026-11-02 P1 字段语义最小修复（待 Human Review，未生产验收）

开发基线 `47269aee67d9959445356eacd98389022faa1de3`，即已合并的 PR #51。PR #46 本轮只读核对为 Open，Head `150151696e39286cf06fbc5996703a4f13b58272`，45 条 Pending / 82 条 State；不修改或迁移其分支。前述 P0 结项不因本 P1 改写。

### 规则与边界

- `registrationOpenDate` / `registrationCloseDate` 必须在直接引用中绑定明确的全局报名开始/截止日期与时间；预报名、抽签结果、缴费和模糊发布日期拒绝。按分句区分“明确报名开始，后续中签缴费”，不会因同段另有缴费就拒绝正确报名事实。范围起止端点不能互换，跨年仍受既有届次规则约束。
- 仅对格式、有限的起终点角色说明和已有描述性扩展进入现有 `semantic_review`，无新 Fact Pending、无 `evidenceVerifiedAt`、不计入 VERIFIED。新增格式/角色分流不绕过 Category 作用域校验；方位、门号/楼层/数字变化仍保留高影响待审，null→直接地点仍为真实候选。不改变全局 `sameFactValue` 或 Apply 旧值检查。
- 明确多个波次或起跑时间列表时，不得压成单一 `startAt`；保留完整 `startTimes`、原顺序和高影响审核。单一发枪时间加关门时间不是两个波次。未新增 Schema、Pipeline 或规则引擎。

### 25 项固定回放前后对照

完整值、引用、来源、标注和旧结果保存在 [固定样本](../../tests/fixtures/factSemanticReplay.json)，[回归测试](../../tests/raceUpdateSemanticReplay.test.ts)逐项断言。真实生产引用保留，但上下文为隔离重建，Replay Hash 仅对应该片段，不冒充历史全文 Hash。宁海两条 rejected 反例在空历史场景暴露原语义缺口；带原审核记录时仍必须保持 rejected 且零新增。

修复前 17/25 符合人工标注，修复后 25/25；不是生产准确率或泛化能力指标。

| # | 样本 | 修复前 | 修复后 |
| --- | --- | --- | --- |
| 1 | 横琴抽签/缴费误作报名开始 | `pending` | `rejected` |
| 2 | 绍兴终点角色说明 | `pending` | `semantic_review` |
| 3 | 宁海预报名开始 | `pending` | `rejected` |
| 4 | 宁海预报名结束 | `pending` | `rejected` |
| 5 | 明确报名开始 | `no_change` | `no_change` |
| 6 | 明确报名截止 | `pending` | `pending` |
| 7 | 明确报名及后续缴费 | `pending` | `pending` |
| 8 | 缴费截止误作报名截止 | `pending` | `rejected` |
| 9 | 模糊报名信息日期 | `pending` | `rejected` |
| 10 | 报名时间精度丢失 | `rejected` | `rejected` |
| 11 | 从窗口推断报名状态 | `rejected` | `rejected` |
| 12 | 错误届次报名日期 | `rejected` | `rejected` |
| 13 | 地点括号标点差异 | `pending` | `semantic_review` |
| 14 | 地点描述性扩展 | `semantic_review` | `semantic_review` |
| 15 | 缺失地点到直接事实 | `pending` | `pending` |
| 16 | 真实方位变化 | `pending` | `pending` |
| 17 | 无终点语义 | `rejected` | `rejected` |
| 18 | 错误组别地点 | `rejected` | `rejected` |
| 19 | 标称距离60km | `no_change` | `no_change` |
| 20 | 实际赛道58.8km | `rejected` | `rejected` |
| 21 | 近似距离 | `rejected` | `rejected` |
| 22 | 完整两波 | `no_change` | `no_change` |
| 23 | 波次顺序改变 | `pending` | `pending` |
| 24 | 单元素startTimes | `rejected` | `rejected` |
| 25 | 两波压为startAt | `pending` | `rejected` |

### 历史保护、版本成本与误杀风险

原横琴 collision Fixture 的历史记录保持原貌；其缴费引用在新规则下应拒绝，不再伪称有效报名证据。原持久化/collision 测试使用明确标注的合成有效报名冲突，继续覆盖同 ID 冲突、正常/强制重复、Pending 失败时 State 不前进、持久回读和历史审核保留；另测真实旧冲突在拒绝缴费候选后仍原样保留。没有审批、拒绝或清理任何正式 Pending。

Prompt `v1.4 → v1.5`、Processing `v4 → v5` 沿用现有版本合同，使旧结果和旧 VERIFIED 证据不能跳过新校验。没有 force-extract、额外重试、缓存改造或手动生产运行。基于 PR #46 最新 State 和 11-02 的生命周期过滤做只读估算：14 个日常 Edition、53 个基础来源，其中 3 个 deterministic-json 不调用模型；其余 50 个基础模型来源里 12 个最近成功/unchanged、3 个 validation_error；仍适用 Edition 的 11 个历史公告 State 中另有 7 个成功/unchanged、4 个 validation_error。假设内容不变、原 Artifact 完整恢复、这些公告仍 eligible 且抓取/身份都通过，旧跳过机会最多约 **19 个成功来源 + 7 个确定性失败来源 = 26 个一次性复验调用**；不是必然增加 26 次，也不能把所有 82 条 State 算作调用。抓取/身份失败仍不会买模型；两个版本同步失效只触发同一轮复验，不叠加两轮。新版本成功或确定性失败后，连续相同 Hash 的第二轮复用原合同跳过，专项测试验证零额外 Provider 调用。

潜在误杀：未覆盖的表达、跨句省略、混合阶段且无法明确绑定日期、非 HH:mm 波次时间、未识别的地点措辞仍可能漏检或进入异常复核。本次有限规则不证明可理解任意公告；拒绝不等于来源错误。旧错误 Pending 不会被本修复自动改状态，仍需 Human 独立处理。

下一轮自然运行观察：错误报名阶段新增 Pending=0；已知地点同义新增 Pending=0且不计 Verified；真实地点/时间/距离变化及冲突仍可见；记录拒绝理由、语义分流数及误杀正例；分开记录一次性版本复验与后续重复调用，并检查原 Pending/State、PR #46、Auto Apply OFF、Canonical 自动写入 0。只有真实运行证据才能评价生产质量，离线通过不能替代验收。

### 本次离线验收与变更范围

- 25 项固定样本全部符合人工标注；包含边界/历史/版本回归的专项文件 31/31，完整 `npm test` 490/490，`prePublishFactGate.test.ts` 10/10。`npm run typecheck`、`npm run typecheck:miniprogram`、`npm run lint`、`git diff --check` 均 PASS。完整测试包含原连续性/碰撞/去重及 API 回归；使用临时目录和本机模拟服务，无真实模型请求。没有声称运行生产 Data-only CLI 来接受 Code PR；原安全边界由相关回归测试继续覆盖。
- 仅修改 realExtraction、Qwen 提示、处理版本、直接相关 Fixture/测试及本 Handoff；Canonical / Pending / State / Registry / Workflow / API / 小程序 / types / lib 全部零修改。原横琴历史 conflict Fixture 常量逐字保留，新增合成输入与原证据明确区分。
- Draft Code PR 待 Human Review；未合并、未部署、未触发生产监测。生产质量、真实误杀率、成本收益均待后续自然运行验收。

## 2026-11-17 状态同步

- [PR #52](https://github.com/zlwison-maker/RaceNext/pull/52) 已合并，merge commit `3f752f68686b1fdd20ef54fc8d3ee04f2a68adf8`；事实语义最小修复进入自然监测。上文“待 Human Review / 未生产验收”保留为 2026-11-02 的历史时点结论。
- GitHub Actions 显示 2026-11-03 至 11-16 的 Race Data Update Run #37–#50 共 14 次均为 `Scheduled / completed successfully`。连续成功证明工程运行持续，但不证明事实变化发现准确率或维护成本改善。
- [PR #46](https://github.com/zlwison-maker/RaceNext/pull/46) 仍为 Open，Head `5e81744eb521cb8159b8021aebbed354f04937bf`；当前 47 条累计记录为 35 rejected / 8 applied / 4 pending，State 82。11-16 的 commit `5e81744` 已正式写入 21 条 Human Reject，不得继续描述为仅有审核建议。
- [Draft PR #53](https://github.com/zlwison-maker/RaceNext/pull/53) 承载上海马 2026、厦门马 2027 两条已批准起点及对应治理 / 测试修改，仍为 Open Draft，尚未合并、部署或迁回 PR #46。不得把隔离预演的 35 rejected / 10 applied / 2 pending 记为当前正式账本。
- `Auto Apply = OFF`；PR #46 审核 / 合并、PR #53 发布、数据质量、变化发现能力、人工维护成本及自动部署继续分别验收。本节只同步状态，不执行任何审核、Apply、Merge、Workflow 或部署操作。

## 2026-11-30 生产监测基线故障结项

**Human Review PASS，工程运行与历史数据连续性恢复。** 11-21 至 11-26 六轮定时监测均在 `Prepare continuous monitoring baseline` 被 `MAIN_BASELINE_CONFLICT` 拦截。PR #55（`75fc754`）首次更新 Canonical 与 Source Registry，PR #58（`70d57b1`）和 #60（`339f6f6`）继续更新两份基线。发布记录确认了账本完整与 PR #46 开放状态，发布收尾未执行 Data PR 基线同步。安全检查在来源发现与事实监测前拦截了这六轮。[首个失败](https://github.com/zlwison-maker/RaceNext/actions/runs/44880213909) · [最近失败](https://github.com/zlwison-maker/RaceNext/actions/runs/45784817317)

11-27 在独立工作区将 `main` `b1adf18a658c0e53cac299f87bf6abc16fafb0aa` 普通合并到 PR #46 原分支，Head 从 `c243b49d3a290415adf349de34d087fd5d0a6fb7` 推进到 `2c48648f6fe55a09a345486525733c1b193dde06`。同步时 48 条 Pending 和 83 条 Source State 逐字节一致，Canonical 和 Registry 与 main 逐字节一致，PR 差异仅 Pending / State。隔离预演通过现有 `prepare`、`finish`、Data-only、Secret Scan 和 61 项定向测试。[同步提交](https://github.com/zlwison-maker/RaceNext/commit/2c48648f6fe55a09a345486525733c1b193dde06) · [PR #46](https://github.com/zlwison-maker/RaceNext/pull/46)

| 北京时间 | 运行 | 新增候选 | 脱敏报告和字段 Evidence | PR #46 推进至 |
| --- | --- | ---: | --- | --- |
| 11-27 14:18 | [手动 45951036896](https://github.com/zlwison-maker/RaceNext/actions/runs/45951036896) | 8 | [Artifact](https://github.com/zlwison-maker/RaceNext/actions/runs/45951036896/artifacts/15177081561) | `295bdbf` |
| 11-27 16:48 | [定时 45968590489](https://github.com/zlwison-maker/RaceNext/actions/runs/45968590489) | 0 | [Artifact](https://github.com/zlwison-maker/RaceNext/actions/runs/45968590489/artifacts/15184350866) | `f044559` |
| 11-28 16:06 | [定时 46124220741](https://github.com/zlwison-maker/RaceNext/actions/runs/46124220741) | 0 | [Artifact](https://github.com/zlwison-maker/RaceNext/actions/runs/46124220741/artifacts/15254988380) | `688316f` |
| 11-29 15:43 | [定时 46239274034](https://github.com/zlwison-maker/RaceNext/actions/runs/46239274034) | 0 | [Artifact](https://github.com/zlwison-maker/RaceNext/actions/runs/46239274034/artifacts/15301023158) | `bf770d4` |

四轮均以 `b1adf18` 通过 `prepare`，完成来源发现、生产监测、数据范围及脱敏检查、报告上传和原 PR 连续更新。Auto Apply OFF，Canonical 自动写入均为 0。按四轮真实提交核对，手动轮完整继承 48 条历史记录并新增 8 条，三轮定时检查逐条保留全部 56 条及其 Evidence、审核状态。Source State 的来源 ID 由 83 增至 115，逐轮保留旧 ID。同一轮的来源可访问性仍有波动，本结项仅覆盖工程运行和账本连续性。事实准确率、来源覆盖率及人工维护成本仍待验收。[发布收尾检查](README.md#发布收尾data-pr-基线同步)
