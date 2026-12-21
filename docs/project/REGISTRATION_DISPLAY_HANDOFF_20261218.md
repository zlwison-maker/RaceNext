# 报名状态 P0 · 服务端调整交接

2026-12-18，按 Human Review 收缩范围。仅服务端发布可行。待审核，未发布，未执行事实 Apply。[逐届审计及候选对照](REGISTRATION_AUDIT_20261218.md) · [长期规则](RACENEXT_DATA_SYSTEM_V1.md#报名事实与读取时展示)

## 基线

- main `b6f49755f223f322869df2bd88e8efabb4d3cbac`。北京时间 18:03 复取生产列表和全部详情，34 个请求均 HTTP 200，共 33 场 95 组。首页沿用原日期过滤，12 月 18 日显示 23 场。此前 DTO 直接返回静态状态。生产列表有 x-nextjs-cache STALE，缓存头允许共享 300 秒及过期后再验证 3600 秒。未据此断定另有 CDN。
- [#46](https://github.com/zlwison-maker/RaceNext/pull/46) Open，`0d5bee890897959b7f70efa9cbadd5fe5c524a81`。相对 main 仅 Pending 和 State。main 两者分别 37、51 条，Data PR 为 68 个唯一 ID（11 applied、39 rejected、2 approved、16 pending）及 139 条 State。报名字段包含 13 条 pending、2 条 approved，无 registrationStatus 候选。[#63](https://github.com/zlwison-maker/RaceNext/pull/63) Draft `3f58f41`，两条精度更新仍未应用。未改动这些分支。

## 最终改动

- `lib/registrationDisplay.ts` 和 `lib/raceGraphPublic.ts` 按请求时刻计算原枚举。两个路由动态读取，返回 `public, max-age=0, s-maxage=120, must-revalidate`。发布对比清单共用同一时钟，保留所有原有断言。若清单生成和验证跨越节点，按同一提交重建清单复验，不忽略差异。
- 已撤回客户端、Public DTO 和客户端规范的新增改动。首页仍只展示日期和地点，详情使用原映射。未添加页面刷新逻辑。未修改数据、Registry、审核历史、Workflow 或分享。Auto Apply OFF。
- 18:05 固定时钟下，原生产 14 场报名中、14 场报名已结束、4 场未知、1 场未开始。新响应为 5 场报名中、16 场报名已结束、12 场未知。10 场枚举变化，详见审计表。普通预报名可申请时返回开放，不保证实时余位。多渠道或后续阶段不明时返回未知。

## 本地验证

| 检查 | 结果 |
| --- | --- |
| 定向测试 | 45/45。运行 `node --test --experimental-strip-types tests/registrationDisplay.test.ts tests/miniprogramRaceDetail.test.ts` |
| 全量与构建 | npm test 543/543。typecheck、typecheck:miniprogram、lint（现有 tsc）、build、git diff --check 通过。两个路由均为动态 ƒ |
| 服务端范围 | 相对 main，miniprogram、types、data、public、.github 差异为零 |
| 旧客户端代码 | 按 [1.0.1 交接](MINIPROGRAM_RELEASE_1_0_1_HANDOFF.md) 导出 `baa79c57550bd25eb9f8f2ddf407091c7b15aea1`。仅模拟微信环境和请求传输，将正式域名请求转发至本地 next start。使用原 getRaces、getRace、loadRaceDetail、首页筛选及详情 ViewModel。33 份详情与 95 组解析成功，逐一验证原 9 个枚举。核对原 WXML，unknown 返回 null 并隐藏状态及分隔符，抱福脚保持隐藏 |
| 真实 HTTP 回归 | 列表及 33 详情以生产快照对照，仅排除 registrationStatus 后全部深比较一致，无新字段。每次响应验证 HTTP 200 和缓存头 |
| 跨界 | 同一个 next start，仓库外 preload 注入时钟。13 个时点各查列表及详情，加上基线共 60 次 HTTP 请求。BUILD_ID、进程号、Canonical、Registry、Pending 和 State 内容未变。没有生产时钟开关 |
| 线上新版本、外部缓存实测、微信真机 | NOT RUN。生产只读基线与本地兼容性测试不代替线上验收 |

北京时间。温岭 12/17 10 时前未开始，之后因渠道报满且全局状态不明转未知。峨眉山和仁寿的截止日分别为 12/18 和 12/20，当天未知，次日起普通申请结束。武汉 12/25 14 时、东海云顶 12/29 18 时转结束。高黎贡 1/3 18 时后存在条件补录可能，不能直接认定关闭。

## 发布与待审项

- 仁寿官方页的起止精度、厦门及广州 100 的后续事实、各渠道报满及补录线索仍走人工审核。仁寿不提前使用 #63 的 22 时。没有新增定时任务。今后若修改 Canonical 或 Registry，合入 main 后须主动执行 PR #62 的 Data PR 检查、历史保护、prepare 与安全同步。
- 本次未触及 Canonical，不能依赖只匹配该路径的自动部署。获得独立授权后仅部署服务端，保留回滚点，复验普通 URL 的响应、旧缓存和节点后时延。目标为正常网络重访 10 分钟内更新。已打开页面未发起新请求时保持原状态。
- 无须上传、提审或发布小程序。上线后使用正式版 1.0.1 确认列表、详情、未知时隐藏、关闭与开放文案，以及重新进入后状态。微信运行时、网络和真机效果尚未验收。
