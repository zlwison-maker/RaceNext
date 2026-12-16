# RaceNext PR #64 Release Closeout

2026-12-16，生产服务端从 25 场、62 组更新至 **33 场、95 组**。新增 8 场、33 组和 37 家公开酒店。发布前集中真机 QA 已通过，Human 已批准八场原图及 Cover、Hero、Share 衍生图公开使用。**微信正式版 1.0.1 线上真机 Smoke QA 待确认。**

[PR #64](https://github.com/zlwison-maker/RaceNext/pull/64) · [生产赛事列表](https://racenext.run/api/races) · [公网验收证据](inputs/eight-races-20261215/production-evidence.json) · [自动维护连续性](PR64_MONITORING_CONTINUITY_20261216.md) · [接入阶段记录](EIGHT_RACES_INTEGRATION_20261215.md)

## 版本与生产健康

| 项目 | 核验结果 |
| --- | --- |
| 业务审核版本 | `4595a13ca82e71dbbadc7054b7feac0ff0990b32`。此后仅把发布脚本读取旧 Canonical 的 Git 输出缓冲调至 32 MiB，保留原有断言 |
| 最终 Head | `fe4962d67055a310dde5b944ae6de1054c3a7597`。[CI 通过](https://github.com/zlwison-maker/RaceNext/actions/runs/49714415888)，本地 532/532，Web 和小程序类型、Lint、Build、Fact Gate 均通过 |
| 合并与实际部署 | [`b6f49755f223f322869df2bd88e8efabb4d3cbac`](https://github.com/zlwison-maker/RaceNext/commit/b6f49755f223f322869df2bd88e8efabb4d3cbac)。合并提交与最终 Head 的 Git 树相同。腾讯云终端回执中的部署 SHA 与合并提交一致 |
| 部署路径 | [自动部署跳过](https://github.com/zlwison-maker/RaceNext/actions/runs/49731509568)，服务器未能直接读取远端。Human 经腾讯云控制台上传并启动经 SHA-256 校验的离线增量包，以 ubuntu 在独立目录构建，旁路验证通过后切换 |
| 服务与日志 | 切换前后各验证 34 个 API 端点、104 个图片文件。PM2 racenext online，Nginx active。切换期间 PM2 错误日志增量为 0 字节。校验进程输出 Node 模块类型提示，未中断运行 |
| 回滚版本 | `339f6f6a9d11c7b222632c6f3af6800939d0dc8d`，保留目录 `/home/ubuntu/RaceNext-before-pr64-339f6f6-20261216`。线上未执行回滚 |

## 公网验收

北京时间 14:33 至 14:35，从公网分别用发布校验参数和无参数的客户端地址读取列表及 33 个详情。两轮各 34/34 个响应为 HTTP 200，解析后与部署提交的发布清单完全一致。未发现内部 Evidence、Governance、Pending、原始观察或字段来源等信息。原有 25 场列表项及详情与发布前快照一致，比较时只忽略全局 `dataUpdatedAt`。

| 新增赛事 | 组数 | 公开酒店 | 生产确认事项 | 12 月 16 日报名复核 |
| --- | ---: | ---: | --- | --- |
| 无锡马拉松 | 2 | 5 | 全马与半马各自保留分枪时间 | 官网预报名 |
| TNF100 峨眉山 | 8 | 4 | 双周两批，102K 个人与四人接力独立。两个 102K 发枪时间待补证 | 报名开放，规程截止日为 12 月 18 日 |
| Outopia 抱福脚 | 1 | 5 | 20K，07:00 发枪，限时 6 小时 | 渠道已截止，全渠道未确认，保留 unknown 和空入口 |
| 温岭黄金海岸 | 3 | 4 | 60K、40K、25K，保留全部 9 个分批出发时间 | 12 月 17 日 10:00 开放，复核时尚未开启 |
| 腾冲高黎贡 | 6 | 5 | 前五组砚湖公园至和顺古镇双虹桥，15K 起终点均在双虹桥，实际里程冲突仍待核 | 预报名开放 |
| 威海 100 | 8 | 5 | 起终点均为至海港湾。35K 日夜独立，鲲·168K 测试属性保留于指南 | 分批开放，168K 为 12 月 17 日 12:12 |
| 武汉马拉松 | 2 | 5 | 全马 07:30、07:40，半马 08:00，分别使用各自终点 | 官网预报名 |
| 可隆东海云顶 | 3 | 4 | 40K、30K 双人、15K | 已开放，额满即止 |

温岭 60K 与 25K 于 3 月 20 日出发，分别为 05:00、05:30 和 06:30、07:00、07:30、08:00。40K 于 3 月 21 日 06:00、06:30、07:00 出发。按 60K、40K、25K 顺序，爬升和下降各为 3330、1683、1026 米，限时分别为 15、10、6 小时。威海八组共 72 条 CoursePoint，3 处标记换装。六场越野 Race Strategy 仍未公开。八份 Race Guide 与批准稿一致。报名阶段为核验时快照，默认入口逐场见公网证据。

## 图片与住宿

- 104 个去重图片 URL 均返回 HTTP 200，逐字节匹配正式提交。原有 64 个与发布前哈希一致。新增 40 个包含 24 张展示和分享派生图、8 份原图和 8 份独立分享图源。
- [原始清单](inputs/eight-races-20261215/manifest.json) 与交付包一致。[接入测试](../../tests/contentBatch20261215.test.ts) 逐字符比对 39 条携程 Action，AppID、Path、临时日期、参数大小写及顺序均保留。公网 37 张酒店卡片的顺序、标题、理由与跳转参数匹配复审结果。2 条有 Action 的未公开酒店未出现在公网。
- 天下峨眉酒店缺少 Action 且营业情况待核。温岭琳朵艺术空间·海景美宿有卫生与台阶风险。宁海双林 3 号农家乐经营连续性证据不足。三家继续 HOLD。[复审记录](inputs/eight-races-20261215/verification.json)

## 数据维护与线上真机

[Data PR #46](https://github.com/zlwison-maker/RaceNext/pull/46) 保持开放，已完成 main 向原分支的基线同步。[正式监测 #80](https://github.com/zlwison-maker/RaceNext/actions/runs/49731857177) 通过，新增 9 条待审，自动写入 Canonical 0 条。原 57 条记录完整保留，监测后共 66 条，Source State 共 138 条。Auto Apply OFF。来源检查仍有 47 次失败，质量验收独立跟进。

仅服务端发布。小程序未上传、未改版本、未提审。使用 [1.0.1 归档源码](MINIPROGRAM_RELEASE_1_0_1_HANDOFF.md) 回放无参数公网响应，33 个详情、95 组及 37 次酒店模拟跳转通过。12 月 16 日按赛期筛选后首页为 23 场，包含八场新增赛事。PR #64 的 Hero 失败回退及抱福脚展示修正均未在客户端发版。

Human 请使用微信线上正式版确认八场首屏图片、报名入口和状态，检查温岭分枪、高黎贡起终点及威海日夜组别和换装点，再抽查携程真实落地和好友、朋友圈分享。完成前保持线上真机验收待确认。
