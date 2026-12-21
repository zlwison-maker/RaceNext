# PR #66 发布结项 · 动态报名状态

**2026-12-21 已结项。** 服务端发布、公网回归和微信正式版 1.0.1 真机验收均通过。Human 已确认真机验证通过。本次没有修改、上传、提审或发布小程序。以下时间均为北京时间。

## 发布与回滚

- [PR #66](https://github.com/zlwison-maker/RaceNext/pull/66) 审核 Head 为 `ec91d294f06ca5df4d84679c8989f73f0b9cd413`，[CI 通过](https://github.com/zlwison-maker/RaceNext/actions/runs/50272808448)。合并后的 Git tree 与审核版相同。
- 10:01:57 腾讯云完成部署。[合并提交](https://github.com/zlwison-maker/RaceNext/commit/c8fb822451ec7997907d4ff27d7ec4f8b66cbd7c) 与生产 SHA 均为 `c8fb822451ec7997907d4ff27d7ec4f8b66cbd7c`。校验增量包后独立构建，切换前后本机均通过 34 个接口校验。PM2 在线，Nginx 正常，PM2 错误日志新增 0 字节，发布时段未发现相关 Nginx 错误。
- 上一生产版本 `b6f49755f223f322869df2bd88e8efabb4d3cbac` 保存在服务器 `/home/ubuntu/RaceNext-before-pr66-b6f4975-20261221`。已检查旧提交、工作区及构建标识，未执行回滚。

## 公网验收证据

以发布时钟生成校验清单。[公开列表](https://racenext.run/api/races)和 33 个详情的普通请求、带发布提交参数的独立 Smoke 均通过。列表与详情的报名状态逐场一致，33 场共 95 组。

| 检查 | 结果 |
| --- | --- |
| 10:02:18–10:02:43 首次公网回归 | 34/34 HTTP 200，响应与清单一致 |
| 10:04:49–10:05:16 再次请求相同 URL | 34/34 HTTP 200，逐接口间隔 149–153 秒，响应与清单一致 |
| 缓存 | 两轮均为 `public, max-age=0, s-maxage=120, must-revalidate` |
| 业务数据 | 仅排除列表和详情的 `registrationStatus` 后，34 份响应与发布前逐字段一致。未发现内部治理字段或新增报名字段 |
| 图片 | 下表八场的 Cover 和 Hero 共 16 张，公网字节与合并提交一致 |
| 客户端 | 用 [1.0.1 原始代码](MINIPROGRAM_RELEASE_1_0_1_HANDOFF.md)回放公网响应，33 场、95 组正常解析。12 月 21 日首页按日期过滤后为 22 场 |
| 正式版真机 | Human 于 12 月 21 日确认通过 |

两轮公网请求未跨越实际报名节点。120 秒缓存策略已验证，真实节点后的端到端更新时延未单独测量。已打开的页面需重新请求才能获得新状态。

## 发布时报名状态

| API 状态 | 发布前 | 发布后 |
| --- | ---: | ---: |
| registration_open | 14 | 4 |
| registration_closed | 14 | 18 |
| upcoming | 1 | 0 |
| unknown | 4 | 11 |

共有 11 场展示变化。下表记录正式版 1.0.1 对应文案，未知状态在详情页隐藏。

| 重点赛事 | 发布前 | 发布后 |
| --- | --- | --- |
| 厦门马拉松、广州 100 | 报名中 | 报名已结束 |
| 眉山仁寿半马、TNF100 峨眉山 | 报名中 | 报名已结束 |
| 温岭黄金海岸 | 报名未开始 | 隐藏 |
| 武汉马拉松、无锡马拉松、东海云顶 | 报名中 | 报名中 |

峨眉山与仁寿的日期级截止日分别为 12 月 18 日和 20 日，发布时均已过。温岭只有渠道报满证据，未推断全渠道关闭。另有熊猫蜀道山、黄山徽州古城、Outopia 莫干山云间花径、莫干山 by UTMB、威海 100、大连 100 从报名中转为未知。腾冲高黎贡仍在报名窗口内。

## 事实与维护边界

- [数据系统 V1](RACENEXT_DATA_SYSTEM_V1.md#报名事实与读取时展示)保留官方事实与展示结果分层。服务端读取时判断，沿用客户端原枚举。时间经过不写回事实，不执行 Apply。
- Canonical、Source Registry、Pending、Source State、Workflow 和小程序目录均无差异。服务器四份数据文件与发布基线哈希一致。未触发 PR #62 所规定的 Canonical 或 Registry 变更后同步。
- 发布前后 [PR #46](https://github.com/zlwison-maker/RaceNext/pull/46) 均为 Open，Head 为 `3f2cb78b164f1317653ca7cd6b8676ddfd32bc86`。78 个唯一 Change ID，11 applied、39 rejected、2 approved、26 pending，139 条 Source State。Auto Apply OFF。
- [PR #63](https://github.com/zlwison-maker/RaceNext/pull/63) 保持 Draft，Head 为 `3f58f41512c6d184fe033d13f0ba532d1c52da80`。未应用时间精度候选。未知状态、后续补录等事实继续走现有审核流程。

[12 月 18 日审计快照](REGISTRATION_AUDIT_20261218.md) · [开发交接及固定时钟测试](REGISTRATION_DISPLAY_HANDOFF_20261218.md)
