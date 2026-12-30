# PR #68 发布结项 · 2027 Outopia 第八届黄龙极限耐力赛

**2026-12-29 已结项。** Human 已确认发布前真机验收和上线后微信正式版 1.0.1 真机验收均通过，并明确同意原图及背景延展后的 Cover、Hero、Share 正式公开使用。本轮仅发布服务端 API 和媒体，未修改、上传、提审或发布小程序。以下时间均为北京时间。

## 生产版本与回滚

- [PR #68](https://github.com/zlwison-maker/RaceNext/pull/68) 审核提交为 `17b6f9472a7f5b7791c2f4bca56f0bbb353f82c2`。[CI 通过](https://github.com/zlwison-maker/RaceNext/actions/runs/52434013134)，本地全量测试 550/550 通过。合并后的文件树与审核版相同。
- [合并提交](https://github.com/zlwison-maker/RaceNext/commit/8d169bb4f5ac37c3a27162f593a8eb8c2f06b539) 与实际部署 SHA 均为 `8d169bb4f5ac37c3a27162f593a8eb8c2f06b539`。[自动部署任务](https://github.com/zlwison-maker/RaceNext/actions/runs/52438266144) 跳过。通过腾讯云工作台校验增量包，在独立目录构建，切换前后各验证 35 个接口和 93 个图片文件。
- 12:00 复核 PM2 在线、Nginx 正常。切换时 PM2 错误日志新增 0 字节，检查前 20 分钟内未见相关 Nginx 错误。
- [上一生产版本](PR66_PRODUCTION_RELEASE_CLOSEOUT_20261221.md) `c8fb822451ec7997907d4ff27d7ec4f8b66cbd7c` 保存在服务器 `/home/ubuntu/RaceNext-before-pr68-c8fb822-20261229`。已核对旧提交和构建标识，未执行回滚。

## 公网验收证据

| 检查 | 结果 |
| --- | --- |
| 发布前后 | [公开列表](https://racenext.run/api/races)从 33 场增至 34 场。公开独立组别从 95 个增至 98 个。原 33 场列表项及详情业务对象与发布前逐字段一致 |
| 12:01 普通请求 | 列表和 34 场详情共 35/35 HTTP 200，列表与详情报名状态一致，均保留 120 秒共享缓存 |
| 12:01–12:03 带发布 SHA 的请求 | 35/35 HTTP 200，与发布清单一致，未发现内部治理数据泄漏 |
| 图片 | 91 个去重展示文件及黄龙原图、分享源共 93/93 HTTP 200，与审核版逐字节一致 |
| 客户端 | 使用 1.0.1 代码回放公网响应，黄龙八项切换、分枪、分享路径、四条携程模拟跳转通过。Human 随后确认正式版真机验收通过 |

发布清单的 `publicHash` 为 `810bc6390898c4828d2bdca3c075ad2068223fd055898d0689819c0412623c34`。该值对应发布时的动态报名状态。

## 黄龙展示与保留事项

[黄龙详情](https://racenext.run/api/races/huanglong-extreme-endurance-race-2027)对应五种报名选择。15K、30K、50K 是三个单日组，T2 和 T3 分别展示两天和三天的赛程。全库 98 个公开独立组别加 5 个分日展示项，共 103 个展示项。22K 仅属 T3 第一天。单日 30K、50K 保留双枪，组合赛对应日仅显示第二枪。未扩展多日赛 Schema。

12 月 29 日发布前复查[最酷报名页](https://reg.zuicool.com/22668)，五项均列出报名入口。12 月 31 日 23:59:59 仅为该渠道截止时间。全渠道状态未确认，API 返回 `unknown`，1.0.1 隐藏该标签。

五条携程 Action 原文保留。太阳河国际大酒店、雲熙客栈、古城一号院和朵兰达 V 公开。云漫·山奢缺少清晨到达大湾村摆渡点的证据，继续 HOLD。CP、GPX、策略及最终积分等仍按[开发交接与当届证据](HUANGLONG_2027_INTEGRATION_20261225.md)处理。

## 数据自动维护连续性

按 PR #62 规则将上述 main 合并提交同步到现有 [Data PR #46](https://github.com/zlwison-maker/RaceNext/pull/46)。同步前 Head 为 `6a2fab5b17a6689fa51f5a7a985a9158f8a8d27f`，同步后为 [`c49e05cac98170b9aff5450643526f32bd4c3a90`](https://github.com/zlwison-maker/RaceNext/commit/c49e05cac98170b9aff5450643526f32bd4c3a90)。PR 保持开放，未强推或重建。

- Canonical、Source Registry 与 main 一致。相对 main 仅 Pending 和 Source State 有差异。两文件与同步前逐字节一致，保留全部 Change ID、Evidence 和审核历史。
- 同步时 80 个唯一 Change ID，11 applied、39 rejected、2 approved、28 pending。Source State 147 条。
- 同步前预演和同步后按远端提交隔离回放既有 prepare 均通过，结果为 `continue`。未手动触发生产监测，未将回放计为自然监测验收。Auto Apply 保持 OFF。未处理 PR #63。
