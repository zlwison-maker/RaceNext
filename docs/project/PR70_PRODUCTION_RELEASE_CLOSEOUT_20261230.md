# PR #70 发布结项 · 扬州、西湖、黄岩九峰、越野东海

**2026-12-30 已结项。** Human 已确认开发版真机验收通过，授权四场原图及 Cover、Hero、Share 正式公开使用，并在上线后确认微信正式版 1.0.1 真机验收通过。本轮仅发布服务端 API 和媒体，未改动、上传、提审或发布小程序。以下时间均为北京时间。

## 生产版本与回滚

- [PR #70](https://github.com/zlwison-maker/RaceNext/pull/70) 审核 Head 为 `986d222dabe1793149d881176e9325214ccdcc7e`，本地全量测试 559/559 通过，[GitHub CI 通过](https://github.com/zlwison-maker/RaceNext/actions/runs/52763923216)。合并后的文件树与验收版相同。
- [合并提交](https://github.com/zlwison-maker/RaceNext/commit/22b5f2af19e447a4c6191e7f5a013a2aae8a806c)与腾讯云实际部署 SHA 均为 `22b5f2af19e447a4c6191e7f5a013a2aae8a806c`。[自动部署任务](https://github.com/zlwison-maker/RaceNext/actions/runs/52768394142)跳过。经腾讯云工作台校验增量包，在独立目录构建，切换前后各验证 39 个接口和 111 个图片路径。
- 切换后 PM2 在线，Nginx 正常，PM2 错误日志新增 0 字节。[上一生产版本](PR68_PRODUCTION_RELEASE_CLOSEOUT_20261229.md) `8d169bb4f5ac37c3a27162f593a8eb8c2f06b539` 保存在服务器 `/home/ubuntu/RaceNext-before-pr70-8d169bb-20261230`。已核对旧提交与构建标识，未执行回滚。

## 公网验收证据

| 检查 | 结果 |
| --- | --- |
| 22:08 发布前 | [公开列表](https://racenext.run/api/races)与 34 场详情共 35/35 HTTP 200。98 个独立组别、103 个展示项 |
| 22:38 发布后 | 列表与 38 场详情共 39/39 HTTP 200，报名状态一致，共享缓存 120 秒。原 34 场列表项与详情业务对象逐字段一致 |
| 22:38–22:40 带发布 SHA 的请求 | 39/39 HTTP 200，与发布清单一致。111/111 个图片路径 HTTP 200，文件与验收版逐字节一致 |
| 微信正式版兼容 | 使用 1.0.1 代码回放公网响应，公开 105 个独立组别，另有黄龙 T2、T3 共 5 个分日展示项。详情合计 110 项，当日首页过滤后 24 场 |
| 住宿与分享 | [18 条原始携程 Action](inputs/four-20261230/HOTEL_ACTIONS_ORIGINAL.txt)逐字符保留，17 张公开卡模拟跳转与原始参数一致。四场分享路径与图片核对通过。Human 另行确认线上真机验收通过 |

发布清单的 `publicHash` 为 `26ac2000e115b6a32b2a025cef79b8f809a92d0612e715872bc0f02a5dae7048`，对应验收时的动态报名状态。

## 四场上线范围

| 生产详情 | 独立组别 | 公开酒店 | 上线时的展示与保留事项 |
| --- | ---: | ---: | --- |
| [扬州半马](https://racenext.run/api/races/yangzhou-half-marathon-2027) | 1 | 5 | 预报名窗口内显示报名中。07:40、08:00 两枪 |
| [西湖半马](https://racenext.run/api/races/west-lake-half-marathon-2027) | 1 | 3 | 预报名窗口内显示报名中。具体分枪待公布。底层保留 130 分钟，暂隐藏关门卡片，指南写明「2小时10分钟（按最后一枪起算）」 |
| [黄岩九峰](https://racenext.run/api/races/huangyan-jiufeng-trail-2027) | 2 | 4 | 报名未开始。大众组 12 月 31 日 10:00 开报，精英组独立处理。两组均为 30K |
| [越野东海舟山](https://racenext.run/api/races/trail-donghai-zhoushan-2027) | 3 | 5 | 默认渠道已核实，显示报名中。65K、30K、20K 分别展示 6、4、3 个赛道点，含终点。65K 具体分枪待公布，TDH+ 仅在指南说明 |

舟山默认渠道有效期至 2027-02-28 23:59:59，届时如无新依据，状态回到 `unknown`。未写入全赛事截止时间。西湖亚朵音乐缺携程 Action，Pagoda 武林广场缺当届早班交通依据，两家继续 HOLD。两场越野策略未公开。详见[开发交接及证据](FOUR_RACES_20261230.md)和[图片预览](inputs/four-20261230/preview.jpg)。

## 数据自动维护连续性

按 PR #62 将本次 main 合并提交同步至现有 [Data PR #46](https://github.com/zlwison-maker/RaceNext/pull/46)。同步前 Head 为 `4ae2bfbe28d066932dd382176ee5ca835705bcb7`，同步后为 [`d61a865f7a4c4b7b08d6007c13067f1f6b16bdbf`](https://github.com/zlwison-maker/RaceNext/commit/d61a865f7a4c4b7b08d6007c13067f1f6b16bdbf)。分支正常合并，未强推、关闭或重建。

- Canonical、Source Registry 与 main 一致。相对 main 仅 Pending 和 Source State 有差异。两文件与同步前逐字节一致，保留所有 Change ID、Evidence 和审核历史。
- 同步时 80 个唯一 Change ID，11 applied、39 rejected、2 approved、28 pending。Source State 149 条。
- 同步前预演和同步后按远端提交隔离回放既有 prepare 均通过，结果为 `continue`。未手动触发监测，未将回放计为自然运行验收。Auto Apply 保持 OFF。
