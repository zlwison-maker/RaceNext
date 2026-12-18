# 公开赛事报名审计 · 2026-12-18

[实施与验证](REGISTRATION_DISPLAY_HANDOFF_20261218.md) · [生产列表](https://racenext.run/api/races) · [对应图谱](../../data/canonical/race-graph-v1.json) · [PR64 八场复验](inputs/eight-races-20261215/verification.json)

北京时间 16:57 起读取线上列表及全部详情，33 场均为 HTTP 200。当前状态取线上与 main 的一致值，开始、截止取对应 Edition 的正式值。日期缺小时表示原始日精度，表中时间均为东八区。18:03 再取生产基线，右列按 18:05 固定时钟展示本地 API 结果与正式版 1.0.1 的既有行为。普通报名及允许新申请的预报名可显示报名中，不承诺余位。unknown 在该版本不显示文案。历史 10 场只查展示与既有事实，不重新认证完赛。

“已核对”只说明引用所指阶段，未发现重开不等于证明没有重开。每行列出本轮最高优先事项，渠道关停、报满、缴费或补录均不单独证明赛事级状态。原始字段证据可在同 ID 的 edition.governance.sources 与 fieldSources 追溯。来源编号是本次定向读取的页面，保留了失败或需要脚本的入口以便复核。未登录、未尝试交易。

| 赛事 | Edition ID | 当前状态 | 报名开始 | 报名截止 | 最新官方核验结果 | 建议修复 | Evidence | 处理状态 | 本地 registrationStatus → 1.0.1 详情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026凯乐石贡嘎100冰川极限挑战赛 | `kailas-gongga-100-2026` | registration_closed | 2026-06-30 10:00 | 2026-07-20 10:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 kailas-gongga-100-official | 历史 | registration_closed → 报名已结束 |
| 2026北京马拉松 | `beijing-marathon-2026` | registration_closed | 2026-09-17 10:00 | 2026-09-22 18:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 beijing-marathon-official-home | 历史 | registration_closed → 报名已结束 |
| 2026西安马拉松 | `xian-marathon-2026` | registration_closed | 2026-08-04 11:00 | 2026-08-20 17:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 xian-sports-bureau-2026-announcement | 历史 | registration_closed → 报名已结束 |
| 2026成都马拉松 | `chengdu-marathon-2026` | registration_closed | 2026-06-10 10:00 | 2026-06-24 18:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 chengdu-marathon-2026-rules | 历史 | registration_closed → 报名已结束 |
| 2026柴古唐斯括苍越野赛 | `tsaigu-kuocang-2026` | registration_closed | 2026-06-20 10:00 | 2026-06-26 10:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 tsaigu-2026-rules | 历史 | registration_closed → 报名已结束 |
| 2026宁海越野挑战赛 | `ninghai-ultra-trail-2026` | registration_closed | — | — | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 ninghai100-official-gallery | 历史 | registration_closed → 报名已结束 |
| 2026南京银行南京马拉松 | `nanjing-marathon-2026` | registration_closed | 2026-07-28 10:00 | 2026-08-28 17:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 nanjing-marathon-official-2026 | 历史 | registration_closed → 报名已结束 |
| 2026瑞丰银行绍兴马拉松 | `shaoxing-marathon-2026` | registration_closed | 2026-08-26 10:00 | 2026-09-06 17:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 shaoxing-marathon-official-2026 | 历史 | registration_closed → 报名已结束 |
| 2026上海马拉松 | `shanghai-marathon-2026` | registration_closed | 2026-04-29 15:00 | 2026-05-29 12:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 shanghai-marathon-official-notice-2026 | 历史 | registration_closed → 报名已结束 |
| 2026深圳马拉松 | `shenzhen-marathon-2026` | unknown | 2026-09-20 14:00 | 2026-09-28 17:00 | 赛期已过，首页按原规则过滤，详情没有开放误报。 | 保留事实，仅查展示 | 图谱 shenzhen-marathon-official-2026 | 历史 | unknown → 隐藏 |
| 2026广州马拉松 | `guangzhou-marathon-2026` | registration_closed | 2026-09-02 10:00 | 2026-09-11 18:00 | 广州市体育局确认 9/11 18 时截止，未见当届新一轮开放证据。 | 保留 | [来源9-0](https://tyj.gz.gov.cn/bmzc/xwbd/content/post_10989208.html) | 已核对 | registration_closed → 报名已结束 |
| 2026 FUGA深圳100跑山赛 | `shenzhen-100-2026` | registration_closed | 2026-08-18 15:00 | — | 当届官网历史记录明确关闭，本次官网未取得有效新正文。 | 保留已审关闭，重开待核 | [来源10-0](https://www.letoursports.com/event?id=887684&mid=75256) | 未确认 | registration_closed → 报名已结束 |
| 2026左海·福州马拉松 | `fuzhou-marathon-2026` | unknown | 2026-09-10 20:00 | 2026-09-19 17:00 | 预报名时间现为媒体转载。组委会 FAQ 的首轮缴费结束不确定二次抽签。 | 保留未知，不从缴费反推 | [FAQ 存证](https://mp.weixin.qq.com/s/tRgo2hrix5uYW1d3QMe_GQ) · [福州新闻网](https://m.fznews.com.cn/fzyw/20261009/u5g3FP26F4.shtml) | 特殊 | unknown → 隐藏 |
| 2026横琴人寿保险横琴马拉松 | `hengqin-marathon-2026` | unknown | 2026-08-18 10:00 | 2026-09-12 22:00 | 官方已在 9/21 开放中签查询及缴费。后续机会不由预报名截止推断。 | 候补时限不明，保留未知 | [来源17-0](https://www.hengqinmarathon.com/race-255.html) [来源17-1](https://www.hengqinmarathon.com/news_detail-285.html) | 特殊 | unknown → 隐藏 |
| 2027厦门马拉松 | `xiamen-marathon-2027` | registration_open | 2026-09-23 10:00 | 2026-10-14 18:00 | 官网报名须知第三节确认 9/23 10:00 至 10/14 18:00，之后抽签、缴费及候补分开。 | 纠正旧开放展示，实际最新阶段待审 | [厦马组委会](https://www.xmim.org/information/detail/2100792807301664769) | 需修复 | registration_closed → 报名已结束 |
| 2027重庆马拉松 | `chongqing-marathon-2027` | registration_closed | 2026-09-02 | 2026-09-13 | 规程列 9/2–13 预报名，后续特定资格申请不算统开。 | 保留关闭，入口另审 | [来源11-1](https://www.cqmarathon.com/News/Detail/1CB916B2816F6C28) | 已有候选 | registration_closed → 报名已结束 |
| 2027凯乐石FUGA广州100越野赛 | `guangzhou-100-2027` | registration_open | 2026-10-13 | 2026-11-13 | 当届规程第五节列明 11/13 预报名结束、11/20 公布抽签结果。 | 纠正旧开放展示，不推断补录 | [来源12-0](https://moganshan.saihuitong.com/article?id=71446&mid=57201) | 需修复 | registration_closed → 报名已结束 |
| 渣打香港馬拉松2027 | `standard-chartered-hong-kong-marathon-2027` | registration_closed | — | — | 官网公众抽签、多轮结果与缴款分列，普通窗口已过。 | 保留普通报名结束 | [来源19-1](https://www.hkmarathon.com/zh-hant/important-dates) | 已核对 | registration_closed → 报名已结束 |
| 2027香港HK100越野赛 | `hk100-2027` | registration_closed | — | — | 官网抽签结果在 8 月，慈善名额与普通入口分开。未证全局重开。 | 保留普通报名结束 | [来源3-1](https://hk100ultra.com/zh-hant/entry/) | 特殊 | registration_closed → 报名已结束 |
| 2027眉山仁寿半程马拉松暨跑遍四川（眉山站） | `meishan-renshou-half-marathon-2027` | registration_open | 2026-11-18 | 2026-12-20 | 博捷体育当届页列 11/18 14:00 至 12/20 22:00，预报名与中签缴费分开。 | 截止精度已批准未入库，开始精度另列待审 | [来源23-0](https://www.sichuanbojiesports.com/races/2027-mei-mountain-ren-shou-half-marathon) | 已有批准 | registration_open → 报名中 |
| 2027海澜之家无锡马拉松 | `wuxi-marathon-2027` | registration_open | 2026-12-08 10:00 | 2026-12-31 17:00 | 官网报名须知明确 12/31 17:00 关闭预报名。次年缴费是另一阶段。 | 普通申请开放，缴费另计 | [来源25-2](https://wuxi.marathon.org.cn/page/KeAJ9w3DgOygDqnE1o28.html) [来源25-3](https://wuxi.marathon.org.cn/page/n6MVGlkDo9er0wvZWQB3.html) | 已核对 | registration_open → 报名中 |
| 2027安踏冠军腾冲高黎贡超级山径赛 | `tengchong-gaoligong-ultra-2027` | registration_open | 2026-12-12 18:00 | 2027-01-03 18:00 | 当届预报名公告至次年 1/3 18:00，抽签和补录另行处理。 | 普通申请开放，条件补录另核 | [来源29-1](https://zuicool.com/news/archives/324405) [来源29-2](https://zuicool.com/news/archives/324399) | 特殊 | registration_open → 报名中 |
| “丰扬杯”2027温岭黄金海岸跑山赛 | `wenling-golden-coast-trail-2027` | upcoming | 2026-12-17 10:00 | — | 当届官方公告开报点已过。最酷三组报满，尚无整场截止确认。 | 撤下未开始，不宣称可报或已关 | [来源28-0](https://zuicool.com/event/79498) [开报公告转载](https://zuicool.com/news/archives/324894) | 窗口冲突 | unknown → 隐藏 |
| 2027可隆东海云顶跑山赛 | `donghai-yunding-trail-race-2027` | registration_open | 2026-12-15 10:00 | 2026-12-29 18:00 | 当届公告转载列 12/15 10:00 至 12/29 18:00，先到先得，可能提前结束。 | 窗口内可申请，报满另核 | [来源32-1](https://zuicool.com/news/archives/324675) [来源32-0](https://zuicool.com/event/71104) | 已有候选 | registration_open → 报名中 |
| 2027中国银行武汉马拉松 | `wuhan-marathon-2027` | registration_open | 2026-12-14 14:00 | 2026-12-25 14:00 | 武汉市政府确认开报与抽签规则。已审当届报名页列 12/25 14:00 截止，官网为动态页。 | 当前可申请，入口候选另审 | [市政府](https://3g.wuhan.gov.cn/sy/whyw/202612/t20261214_2893727.shtml) [来源31-1](https://zuicool.com/event/79117) | 已有候选 | registration_open → 报名中 |
| 2027熊猫蜀道山超级越野赛 | `panda-shudao-shan-2027` | registration_open | — | — | 赛会通当届卡片显示报名已截止，微步为动态页，未证明全渠道结束。 | 撤下旧开放，核赛事级结论 | [来源18-0](https://tsaigu.saihuitong.com/event?id=741200&mid=58097) [来源18-2](https://sport.luojiweiye.com/web/weibu/#/pages/event/gameDetailGuide?id=7664) | 未确认 | unknown → 隐藏 |
| 2027 黄山徽州古城百公里越野赛 | `huangshan-huizhou-ancient-city-trail-2027` | registration_open | — | — | 最酷页有报满组别，渠道时间 11/30 与次年 3/1 属不同观测，缺统一截止。 | 两条都不升为全局 | [来源22-0](https://reg.zuicool.com/38938) | 已有候选 | unknown → 隐藏 |
| 2027 Outopia 莫干山云间花径越野跑 | `outopia-mogan-cloud-flower-trail-2027` | registration_open | 2026-11-19 | — | 主办方赛会通与最酷均见已截止，规程另列空缺补录。1/31 渠道截止待审。 | 撤下旧开放，核补录与渠道 | [来源21-0](https://cdsxhw.saihuitong.com/event?id=910563&mid=86546) [来源21-1](https://reg.zuicool.com/54221) | 已有候选 | unknown → 隐藏 |
| 2027 The North Face 100 峨眉山越野挑战赛 | `tnf100-emeishan-trail-2027` | registration_open | 2026-12-11 10:00 | 2026-12-18 | PR64 核过当届规程第五节 12/11–18。最酷已截止，16:30 仅渠道。12/20 补资料，12/25 抽签结果。 | 当天未知，次日起普通申请结束，补资料不算新申请 | [来源26-1](https://zuicool.com/news/archives/324260) [来源26-0](https://zuicool.com/event/35028) | 已有候选 | unknown → 隐藏 |
| 2027 Outopia 抱福脚跑山赛 | `outopia-baofujiao-trail-2027` | unknown | 2026-12-09 10:00 | — | 20K 先到先得。平台已截止，不证明整场结束。修改资料截止不作报名截止。 | 沿用未知时隐藏 | [来源27-1](https://zuicool.com/news/archives/323918) [来源27-0](https://zuicool.com/event/27784) | 特殊 | unknown → 隐藏 |
| 2027 莫干山越野赛 by UTMB® | `ultra-trail-mogan-by-utmb-2027` | registration_open | — | — | 官方国内渠道曾为 APPLYING。存证日程有预报、抽签、补录，当前动态页未返回有效状态。 | 不把国内通道推为全局 | [来源20-0](https://lungkingos.lungking.com/s/evps2696) | 特殊 | unknown → 隐藏 |
| 2027威海100超级越野赛 | `weihai-100-2027` | registration_open | 2026-12-14 14:14 | 2027-03-20 00:00 | 分组分批 12/14–17 开始，渠道 3/19 23:59:59 与图谱 3/20 00:00 不合并。 | 不推整场在售，核各组与渠道 | [来源30-1](https://zuicool.com/news/archives/324509) [来源30-0](https://zuicool.com/event/89565) | 已有候选 | unknown → 隐藏 |
| 2027安踏冠军大连100越野赛 | `dalian-100-2027` | registration_open | 2026-11-22 | — | 三个组别赛会通均显示已截止，未取得当届统一截止时刻。 | 不按报满推全局，复核截止 | [来源24-2](https://dl100k.saihuitong.com/event?id=910774&mid=81873) [来源24-0](https://dl100k.saihuitong.com/event?id=911064&mid=81873) [来源24-1](https://dl100k.saihuitong.com/event?id=911066&mid=81873) | 未确认 | unknown → 隐藏 |

## 受控事实处理

本轮只变更展示。下列材料是供人工复核的线索，不构成新增 Pending 或 Apply。新事实需保留当届原文、采集时间、阶段和字段绑定，再经现有人工审核与受控发布。官方发布新一轮名额、延期或提前关闭时重新核实适用范围。

- 厦门官网 Registration Notice 第 III 节直接确认两端时刻。其他转载出现 17 时版本，以官网 18 时为准。历史 First5 缺两项字段绑定，解析仅接受本届、官网来源 ID 及已复核的原值组合。广州 100 规程第五节确认预报名截止。两者的旧 open 已不支持继续展示。本次 API 映射为 registration_closed，仅指普通申请已结束。补录或重开须另查，事实入库仍待人工审核。
- 仁寿主办方页的预报名开始可补到 2026-11-18 14:00，截止可补到 2026-12-20 22:00。前者待审核，后者复用已有 approved。PR #63 的合作来源类型与历史 rawData 绑定问题仍需解决。Outopia 云间花径的 11/19 10:00 同样不重复审批或 Apply。
- 温岭、抱福脚、熊猫、云间花径、大连的渠道状态均未直接转成整场 closed。莫干山 by UTMB 的国内多阶段表见图谱 registrationPhases。福州的首轮缴费与后续不确定性见 fuzhou-marathon-payment-faq-2026。未把部分组别当作整届。
- 旧记录中仅来源抓取成功不算核实。高黎贡、武汉、峨眉山、东海云顶仅复用 PR64 已审赛事日程及上表交叉证据，合作平台仍保留原来源类型。温岭同时要求原始主办方公告匹配。

### Data PR 对照

[PR #46](https://github.com/zlwison-maker/RaceNext/pull/46) 在 `0d5bee890897959b7f70efa9cbadd5fe5c524a81` 有报名相关记录 37 条，其中 rejected 22，approved 2，pending 13，applied 0。registrationStatus 本身 0 条。下表仅列未完成项，所有状态保持原样。

| Edition | 字段 | Change ID | 审核 |
| --- | --- | --- | --- |
| chongqing-marathon-2027 | registrationUrl | chg-ca138a69c8a80a19c7963c50 | pending |
| outopia-mogan-cloud-flower-trail-2027 | registrationOpenDate | chg-db00690c6bf562f730ceb8d0 | approved |
| outopia-mogan-cloud-flower-trail-2027 | registrationCloseDate | chg-9fb18ab7f9c2e99c9cae36ed | pending |
| huangshan-huizhou-ancient-city-trail-2027 | registrationCloseDate | chg-b30929e7fbff0539477771dc | pending |
| meishan-renshou-half-marathon-2027 | registrationCloseDate | chg-eb8175b208960166a9c0d707 | approved |
| huangshan-huizhou-ancient-city-trail-2027 | registrationCloseDate | chg-64cb354c50d26c4c569d6f9f | pending |
| tnf100-emeishan-trail-2027 | registrationUrl | chg-92f0a5d71dae9ef697edf2ce | pending |
| tnf100-emeishan-trail-2027 | registrationCloseDate | chg-7ae4da5d8cd5628dcbccfa82 | pending |
| tengchong-gaoligong-ultra-2027 | registrationUrl | chg-42f69273be362a49cac51896 | pending |
| weihai-100-2027 | registrationUrl | chg-db92263b991c9bc9897324cd | pending |
| weihai-100-2027 | registrationCloseDate | chg-0252d56e05cbcc464234b438 | pending |
| wuhan-marathon-2027 | registrationUrl | chg-b0fc1fcb32bc33a333018fce | pending |
| donghai-yunding-trail-race-2027 | registrationUrl | chg-30b8fdb256f7afac0d965d67 | pending |
| wuhan-marathon-2027 | registrationUrl | chg-4f916b25b92f1eda62390727 | pending |
| donghai-yunding-trail-race-2027 | registrationUrl | chg-d818043e5587e5cbfbf1cd2b | pending |

### 关键页面摘要校验

以下为此次直接下载的公开响应正文 SHA-256，可用于区分后续页面版本。动态内容变化会改变哈希。未将合作渠道哈希当作主办方证据。

| 来源 | SHA-256 |
| --- | --- |
| [来源12-0](https://moganshan.saihuitong.com/article?id=71446&mid=57201) | `1aee6077c6967748ec3eb3101a0546333c0e8c13f3b3cb3cb210d90615c532fd` |
| [来源21-0](https://cdsxhw.saihuitong.com/event?id=910563&mid=86546) | `71007622d0f6e3360c4540346a991184542b99270514c7613237b28cdd6cdeac` |
| [来源23-0](https://www.sichuanbojiesports.com/races/2027-mei-mountain-ren-shou-half-marathon) | `c51f9eb5eada747a234855647712cbfdcf6c66059581af473947b6b93142af72` |
| [来源24-2](https://dl100k.saihuitong.com/event?id=910774&mid=81873) | `180f0e4f567eaa819e4dd0f93cfd40f1c892def0850961408a43a49d5ba6ebc1` |
| [来源25-2](https://wuxi.marathon.org.cn/page/KeAJ9w3DgOygDqnE1o28.html) | `b00bddbf221ba04c85db128cba579ee59d15259218e593a48a3f22a5620d3a70` |
| [来源26-0](https://zuicool.com/event/35028) | `53cdee0b837f10b42694dd7ab7d3f063bf4941707a5db7911d256cce42b8a98b` |
| [来源28-0](https://zuicool.com/event/79498) | `7f949df41a59b5db4b3a805f610e1055a395d0b504d7aeb266f6124a4467afb7` |
| [来源29-1](https://zuicool.com/news/archives/324405) | `2a9fdd046fd6689e8acef8446271a433c50fb2c4bbcacd832344bba3cda15de1` |
| [来源30-1](https://zuicool.com/news/archives/324509) | `229c684e8200b8b3c0aabf69b7b7ca9eafc9c5caf5729756902af8dd4c5d8b0c` |
| [来源31-1](https://zuicool.com/event/79117) | `afa51782f4d81c2fb0254738c064a2839c27b047f78c306635c9e8a8963de159` |
| [来源32-1](https://zuicool.com/news/archives/324675) | `8615a4edcf91058f4a783d1dbf9564938591bafaa76d2dc4d9f15041d84ab5a9` |
