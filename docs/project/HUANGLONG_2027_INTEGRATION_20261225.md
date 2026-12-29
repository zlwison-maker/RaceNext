# 2027 Outopia 第八届黄龙极限耐力赛开发交接

2026-12-29，[PR #68](https://github.com/zlwison-maker/RaceNext/pull/68) 已合并、上线并完成微信正式版 1.0.1 真机验收。Human 已确认图片公开与背景延展授权。下文保留开发阶段的核验记录，生产结果见[发布结项](PR68_PRODUCTION_RELEASE_CLOSEOUT_20261229.md)。

## 基线与输入

- [main](https://github.com/zlwison-maker/RaceNext/commit/bfa7b2a433a12c06dbf5829fdcce434e63728ff1) 对应 PR #67，最近一次[已验收生产 SHA](PR66_PRODUCTION_RELEASE_CLOSEOUT_20261221.md) 为 `c8fb822451ec7997907d4ff27d7ec4f8b66cbd7c`。本轮通过公网核查内容，未登录服务器重新读 SHA。
- 12 月 25 日 17:16 起读取[生产列表](https://racenext.run/api/races) 和全部详情，12 月 29 日 10:24 复核仍为 33 场 95 组。Canonical 与线上列表均无同届赛事。开发分支 `codex/huanglong-2027-20261225`，接入提交 `bd87d35e49b03853a185e41844da832bdc97894b`。最终 Head、Draft PR 地址与 CI 运行结果以该分支 [PR](https://github.com/zlwison-maker/RaceNext/pulls?q=head%3Acodex%2Fhuanglong-2027-20261225) 正文及 [Checks](https://github.com/zlwison-maker/RaceNext/actions?query=branch%3Acodex%2Fhuanglong-2027-20261225) 为准。
- ZIP SHA-256 `8064a3e5cfae56eb27d8bee378d5f7cadaf392c04cc21c121658d5650b80dc84`。[Final](inputs/huanglong-20261225/FINAL_HUANGLONG_2027_20261225.md) 归档时去除末行尾空格。[清单](inputs/huanglong-20261225/manifest.json) 保留五条原始 Action、组合分段、费用、里程及图像哈希。[指南](inputs/huanglong-20261225/RACE_GUIDE_FINAL.md) 为唯一正文。[历史研究](inputs/huanglong-20261225/historical/Research_V1_20261225.md) 仅作背景。
- 改动限黄龙的 Canonical、Registry、指南、住宿、媒体和分享源映射、当届详情展示、相应测试及证据。沿用现有枚举和合同。未改已有赛事、客户端、工作流、Pending 或 State，未操作其他 PR。Auto Apply OFF。

## 事实与报名

Edition `huanglong-extreme-endurance-race-2027`。四川阿坝松潘，6 月 24 日领物、25–27 日比赛。起终点和时限以 12 月 25 日取得的[公告](inputs/huanglong-20261225/evidence/E01a_official_announcement.webp)、[单日图](inputs/huanglong-20261225/evidence/E01d_official_single_day.webp)和[赛程](inputs/huanglong-20261225/evidence/E01e_official_schedule.webp)为准。表中距离按标称 / 实际列示，实际距离仅归档。

| 单日组 | km | 爬升 / 下降 m | 起点 | 日期与各枪窗口 | 时限 |
|---|---|---|---|---|---|
| 古韵松潘 | 15 / 14.1 | 647 / 647 | 松州古城北门 | 6/26 09:00–13:00 | 4 h |
| 茶路砺行 | 30 / 30.2 | 1439 / 1439 | 松州古城北门 | 6/26 07:30–16:30、08:00–17:00 | 每枪 9 h |
| 瑶池黄龙 | 50 / 49.2 | 2582 / 2920 | 黄龙景区游客中心 | 6/27 07:00–22:00、07:30–22:30 | 每枪 15 h |

各段终点均为松州古城北门。双枪组使用 startTimes，startAt 留空。沿用 HK100 组合处理方式，[黄龙三径 T3](inputs/huanglong-20261225/evidence/E01b_official_T3.webp) 首日 6/25 海映松州 22K 二道海游客中心 09:00–15:30。随后与[黄龙双境 T2](inputs/huanglong-20261225/evidence/E01c_official_T2.webp)同跑 30K、50K 第二枪。按官方图纠正最酷“双径”和多日赛 30K 第一枪异文。T2 末段为 D2，保留原图 D3 笔误。五项均入指南，无独立 22K、80K 或 102K，无合并关门。CP、换装、GPX、策略、最终 ITRA、资格、装备、配额和波次分配继续待证。

17:17 复核[最酷当届报名页](https://reg.zuicool.com/22668)和[赛事页](https://zuicool.com/event/94385)。北京时间 12 月 25 日 10:00 开报，15K、30K、50K、T3、T2 均列一键报名。默认 registrationUrl 为前者。实际里程、下降、海拔、费用来自最酷。仅登记两条合作平台在线源，覆盖预期 PARTIAL。五张官方图逐字节归档，按字段绑定离线证据。

Canonical 保存本次观察 registration_open，绑定平台和渠道范围。全渠道截止留空。最酷 12 月 31 日 23:59:59 截止仅在证据层。按 PR #66，单一开始时间和平台观察不足以持续证明全赛事开放，当前及渠道到期后均返回 unknown。正式版 1.0.1 隐藏该标签，未增加入口按钮。发布前重新核实五项和入口，不能以单渠道截止判整场关闭。未提交报名、核实余位或支付。

## 住宿独立核验

12 月 25 日按 V1.2 定向重查，前三家主要用于古城片区，第四家需自行安排交通。仅普通酒店详情，无赛事套餐承诺。

| 顺序与证据 | 核验结果 | 结论 |
|---|---|---|
| 1 [太阳河国际大酒店](https://hotels.ctrip.com/hotels/5381426.html) | 顺城北街 1 号，北门旁，有近期入住及正面评价，亦有清洁、设施差评。仅引用 [2026 年套餐选项](https://www.thepaper.cn/newsDetail_forward_32786592)，不承诺品质及本届权益 | 公开 |
| 2 [雲熙客栈](https://hotels.ctrip.com/hotels/107201136.html) | 真武街 37 号，北门一侧，24 小时前台、无早餐，保留赛晨餐食提示 | 公开 |
| 3 [古城一号院](https://hotels.ctrip.com/hotels/121946831.html) | 北街文庙后巷 43 号，有当期经营记录，古城伴赛。OTA 限 18–70 岁办理入住，家庭预订注意办理人资格 | 公开 |
| 4 [朵兰达 V](https://hotels.ctrip.com/hotels/131766174.html) | 金坑坝 284 号，洗衣房、24 小时前台，城区往返，保留赛晨和夜间交通安排提示 | 公开 |
| 5 [云漫·山奢](https://hotels.ctrip.com/hotels/134442840.html) | 大湾村 26 号，住客日常接送经历无法证明 6/27 清晨可到单日 50K 摆渡上车点。06:00–06:30 坐满发车，确切上车点、替代交通及行李安排未证实 | HOLD，仅归档 |

五条原始 Path 与 Final 逐字符匹配。AppID 为 wx0e6ed4f51db9d078。朵兰达保留 12/25–26 及 biz 在前，其余 12/27–28。公开四卡顺序、文案、模拟跳转一致，未验证真机落地、房量或下单。

## 12 月 29 日确认的分日展示

[服务端调整](https://github.com/zlwison-maker/RaceNext/commit/31ffc1840889e4a66b662a04599fa495d8c4edae) 仅在当届详情中追加五个分日展示项。原始交付包的三个单日 Category 及五个报名选项仍然成立。单日组标签使用空格和 K，原始名称、默认组和各枪均保留。

| 横滑顺序 | 1.0.1 标签 | 发枪及关门 | 时限 |
|---|---|---|---|
| 1–3 | 古韵松潘 15K、茶路砺行 30K、瑶池黄龙 50K | 见单日组表 | 保留各枪 |
| 4 | 黄龙双境 T2·D1 30K | 6/26 08:00–17:00 | 9 h |
| 5 | 黄龙双境 T2·D2 50K | 6/27 07:30–22:30 | 15 h |
| 6 | 黄龙三径 T3·D1 22K | 6/25 09:00–15:30 | 6.5 h |
| 7 | 黄龙三径 T3·D2 30K | 6/26 08:00–17:00 | 9 h |
| 8 | 黄龙三径 T3·D3 50K | 6/27 07:30–22:30 | 15 h |

- 30K、50K 复用经过公开校验的单日路线及第二枪。T3 首日海映松州独有，二道海游客中心至松州古城北门，爬升 923 m，下降 1279 m。该段按 E01b、E01e 和 E02 的已审快照映射，由测试核对输入。若规程修订须重新核验。
- [投影逻辑](../../lib/huanglong2027Display.ts) 只生成稳定的展示键，不给赛段独立报名入口、主组标记、CP 或策略。缺失受审共享赛道或第二枪时不派生；缺失对应组合证据时隐藏该组合。未修改小程序、事实数据、审核记录或监测规则。
- **数量口径**。生产 33 场 95 个公开组别。开发库 34 场，Canonical 共 102 条，原有广州 100 的 55K 与港马三组共 4 条待审未公开。公开 98 个独立组别，加上黄龙五个分日项，详情数组总长为 103。不可按数组长度统计独立组别，审核和维护只匹配 Canonical ID。
- 真机重点为横滑到第八项、逐项切换、核对单日双枪与多日第二枪、22K 单独一天及返回单日组。标签和赛段仍在原有“组别”栏中，需横向滑动，未新增二级导航。

## 图片预览

[指定原图](../../public/races/huanglong-extreme-endurance-race/2027/original.webp) 1080×1440 原字节保留。上半幅仅延展边缘纹理、等比缩小，未重绘标识、拉伸或引入下方组别文字。模拟检查 670×377 首页双行文本遮罩，日期和标题完整。清晰度、实际裁切和图权仍需 Human 验收。

| Cover · 1152×648 · 145230 B | Hero · 1320×660 · 175300 B | Share · 750×600 · 112419 B |
|---|---|---|
| ![Cover](../../public/races/huanglong-extreme-endurance-race/2027/cover-display-20261225.jpg) | ![Hero](../../public/races/huanglong-extreme-endurance-race/2027/hero-display-20261225.jpg) | ![Share](../../public/races/huanglong-extreme-endurance-race/2027/share-cover-5x4.jpg) |
| y 0–889，补至 2112×1188 | y 0–767，补至 1536×768 | [独立源](../../public/races/huanglong-extreme-endurance-race/2027/share-source-20261225.jpg) y 0–863，1080×864 |

## 验收与真机

[本地回归证据](inputs/huanglong-20261225/local-api-evidence.json)。12 月 29 日 10:28，北京时间。

- PASS 定向 7/7、全量 550/550（含 CP、报名、分享）、Web 及小程序 TypeScript、Lint、默认 Build、34 张分享图重生成一致性、Git diff --check。初跑的缺图、排序及纯平台监测预期已随新资产、显式清单补齐，未改旧测试时钟或放宽校验。
- PASS Schema、Registry、Fact Gate、Pending 只读校验。canonicalReleaseCli 生成 35 个端点。verifyPublicRelease 通过注入本地 HTTP 请求核对 35/35，无内部字段泄漏。未执行生产发布。
- PASS 1.0.1 请求和 ViewModel 回放，34 场、98 个公开独立组别、103 个展示项。原 33 场列表项和全部详情业务对象与公网一致，外层 dataUpdatedAt 随数据批次更新。与 main 对照六个固定时钟，覆盖开报前后、渠道截止、跨年及赛期，原 33 场动态结果一致。91 个去重展示图片路径和黄龙原图、分享源均 HTTP 200 且和本地字节匹配。模拟跳转 4/4。
- 临时目录 `/private/tmp/racenext-huanglong.lcAdAg/RaceNext-Huanglong-device-QA`，取自 [1.0.1](https://github.com/zlwison-maker/RaceNext/commit/baa79c57550bd25eb9f8f2ddf407091c7b15aea1)，仅临时开发地址及工具配置不同。启动文件在同级 `start-huanglong-qa.command`，12 月 29 日地址 `http://192.168.50.122:4268/api/races`。若 IP 变化，停旧进程后再启动并重新编译。临时目录可能被系统清理。
- 同一 Wi-Fi 下先用手机浏览器验证列表，再导入目录，清缓存、编译、预览扫码。仅在本地调试跳过域名校验，必要时开启小程序调试。首页当日过滤后 20 场，黄龙在末尾。检查八项、各枪、指南 T2/T3、四家携程跳转、图片及转发预览。报名入口在 API 核对，旧版详情无单独报名按钮。
- 发布后已按 PR #62 完成 Data PR 基线同步。[生产回归、回滚点及连续性验收](PR68_PRODUCTION_RELEASE_CLOSEOUT_20261229.md)已归档。
