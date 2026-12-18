# 报名状态 P0 · 2026-12-18

待 Human Review。本地验证完成，未部署、未提审、未执行事实 Apply。[逐届审计及候选对照](REGISTRATION_AUDIT_20261218.md) · [长期规则](RACENEXT_DATA_SYSTEM_V1.md#报名事实与读取时展示)

## 生产基线与问题

- main `b6f49755f223f322869df2bd88e8efabb4d3cbac`。北京时间 16:57 起只读生产列表及全部 33 个详情，HTTP 200，95 组。33 个状态与 main、列表、详情一致。10 场已过赛期，首页过滤后当日 23 场。生产列表返回 Nginx、x-nextjs-cache STALE、s-maxage=300 与 stale-while-revalidate=3600，不能据此断定另有 CDN 或已缓存一小时。
- 原 Public DTO 逐字返回历史状态。Verification Alert 只能提醒人工核实。早期 raceDecision 按链接推开放，不能复用。原首页仅绘制日期和地区，详情独立映射，wx.request 没有业务结果持久缓存，但返回页面保留旧数据。
- [#46](https://github.com/zlwison-maker/RaceNext/pull/46) Open，`0d5bee890897959b7f70efa9cbadd5fe5c524a81`。相对 main 仅 Pending 和 State。main 两者分别 37、51 条，Data PR 为 68 个唯一 ID（11 applied、39 rejected、2 approved、16 pending）及 139 条 State。State 截至 12/18 13:47，119 条抓取成功不代表 119 条已核实。[#63](https://github.com/zlwison-maker/RaceNext/pull/63) Draft `3f58f41`，两个时间仍未正式应用。[#65](https://github.com/zlwison-maker/RaceNext/pull/65) 为上次发布文档。未改动上述分支。

## 实现和边界

- `lib/registrationDisplay.ts` 与 `lib/raceGraphPublic.ts` 在一次读取内共享时刻。两个 API 使用运行时路由。仅对赛事 API 设置浏览端立即复验、共享缓存 120 秒、必须重验。两份发布清单比较也共用时钟。保留原严格断言，若清单生成和上线校验跨越节点，需按同一提交重新生成、复验，不可忽略差异。
- `types/publicRaceGraph.ts` 兼容追加可选 registrationPlan。未确认可报名时旧枚举值为 unknown。按 12/18 17:00 固定时间，33 场中 14 场保留关闭事实，9 场展示计划（4 场预报名期内、3 场预报名期已过、1 场普通计划期内、1 场普通计划期已过），10 场无可靠全局结论，含未知隐藏的抱福脚。
- 小程序共用 racePresentation 文案，首页原摘要行末尾留出状态位置，详情保留既有样式。页面返回只刷新状态，不清空图片、组别、标签或曝光记录。离线保留上次结果。无常驻刷新或计时任务。
- 预报名、分组及多轮范围由现有字段证据和逐届复核限定，新增特殊赛制仍需识别。没有官方有效期时，同日适用上限是保守展示策略，并非主办方承诺。不会检测刚刚报满、动态补录或渠道实际库存。本次没有改图谱、Registry、Pending、State、监测或 Workflow。Auto Apply OFF。

## 本地验证

| 检查 | 结果 |
| --- | --- |
| Node 固定时钟与详情 ViewModel | 44/44，通过 `node --test --experimental-strip-types tests/registrationDisplay.test.ts tests/miniprogramRaceDetail.test.ts` |
| 全量、类型、Lint、默认构建 | npm test 542/542。typecheck、typecheck:miniprogram、lint（现有 tsc）及 build 通过。两个 API 均为 ƒ |
| 真实 HTTP | 本地 next start。列表及 33 详情均 200，状态及计划一致。对生产快照仅剔除 registrationStatus 和 registrationPlan 后逐响应深比较完全一致 |
| 无需重建的跨界验证 | 一次构建、同一进程，用仓库外 preload 注入 Date.now，逐时刻通过 HTTP 比较列表、详情及缓存头。无生产调试参数。BUILD_ID、进程号、Canonical 和 Pending 的摘要未变 |
| 存储校验 | Canonical SHA-256 `3afd8b7d73af30d81c90b1288c84a11dd7b15a10e012317ec933ead9527cdf7c`，Pending `d23ec0f33f60dfaba5a6afec543c0b5249b8b95f63f74177503b8e8779856dda` |
| 线上新版本、真机与外部缓存时延 | NOT RUN。基线只读核查和本地验证不能替代生产验收 |

北京时间下，同进程验证温岭 12/17 09:59:59 → 10:00 从未开始转未知。峨眉山 12/18 23:59 → 次日 00:00 从未知转预报名期已过。仁寿 12/19、20、21 日依次为期内、未知、期过。武汉 12/25 13:59:59 → 14:00 从期内转期过。仅表示预报名窗口，未推断抽签结果或缴费状态。

## 后续授权发布

1. Human 审阅动态策略与审计中的事实线索。未经确认不写入正式数据。后续若触及 Canonical 或 Registry，合并后主动按 PR #62 完成 Data PR 基线检查、历史保护、prepare 和安全同步。
2. 本次没有 Canonical 变更，不能依赖仅匹配该路径的自动部署。另行授权服务端发布，保留回滚点，复查原有缓存是否仍命中。核对正常 URL 的 Age、Cache-Control、时间节点前后列表和详情、33 场回归和无内部字段泄漏。
3. 正式版 1.0.1 对 unknown 不显示，无法表达计划。服务端先发可消除过时声明。要完整显示计划和首页状态需另外上传、提审、发布小程序。验收老版本与新版本，真机核对长城市名、报名状态、前后台及详情返回、弱网、分享。正常网络下重访以 10 分钟内更新为验收目标。
