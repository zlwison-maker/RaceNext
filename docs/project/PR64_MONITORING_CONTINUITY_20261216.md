# PR #64 数据自动维护连续性验收

2026-12-16，八场赛事接入合并后，原 [Data PR #46](https://github.com/zlwison-maker/RaceNext/pull/46) 继续保持开放。同步和随后一次正式监测均未改写 Canonical，Auto Apply 保持 OFF。

| 核验节点 | Git 提交 | 结果 |
| --- | --- | --- |
| [PR #64](https://github.com/zlwison-maker/RaceNext/pull/64) 合入 main | `b6f49755f223f322869df2bd88e8efabb4d3cbac` | 发布版本与审核后仅调整发布脚本缓冲的 Head 代码树相同 |
| #46 同步前 | `df41a39e138ae254eb1323af261bd221439cd0ac` | 57 条唯一记录，11 applied、39 rejected、2 approved、5 pending。115 条 Source State |
| #46 同步后 | `31943d4a64706e8254157e22cd024b73071c6bb7` | 在原自动维护分支普通合入 main，两个历史文件逐字节不变 |
| 正式监测写回 | `4951d76e83ff8393174fb15a83732646abd93fa2` | 66 条唯一记录，11 applied、39 rejected、2 approved、14 pending。138 条 Source State |

## 基线与历史

在独立工作区预演并检查远端 main、Data PR Head 和运行队列。同步提交的第一父提交是原 #46 Head，第二父提交是 main。既有 prepare 隔离验证通过后普通推送，无强推。真实工作流随后输出 `CONTINUITY_MODE=continue` 和 `MONITORING_PREPARED`，使用上述 main 与同步后的 #46。

下列校验值为同步节点的 SHA-256。监测写回后，Canonical、Registry 仍与 main 完全一致。#46 相对 main 的差异始终仅含 Pending 和 State。

| 文件 | SHA-256 |
| --- | --- |
| `data/pending/race-update-pending.json` | `8de0841143bab146c21e8f069dbe563c0d4b9bb38e8f6548dfd12b7c4ecc7272` |
| `data/sources/official-source-ingestion-state.json` | `beba50fdfbbd1e325cf4d022c8ac83eb3f7a0cd8720e8c4a4fc1f5f51f713e5c` |
| `data/canonical/race-graph-v1.json` | `3afd8b7d73af30d81c90b1288c84a11dd7b15a10e012317ec933ead9527cdf7c` |
| `data/sources/race-source-registry.json` | `c6676470f9eaf6cc467f60de8750f69095d062fa09390bb42ee6955db27ccc2f` |

## 实际监测

[Race Data Update #80](https://github.com/zlwison-maker/RaceNext/actions/runs/49731857177) 从 main 手动触发一次，结果为 success。[执行日志](https://github.com/zlwison-maker/RaceNext/actions/runs/49731857177/job/153199598751)记录了来源发现、正式事实监测、数据差异限制、敏感信息扫描、报告上传、自动化测试、类型检查和原 Data PR 写回。脱敏报告为 `race-update-report-49731857177`，Artifact ID 为 `16968658295`。

- 来源发现遍历 33 届，新增来源 0，待复核 77，失败 4，未覆盖 20。事实监测检查 92 个来源，失败 47 个，工作流健康指标为 2/23。两个阶段使用不同统计口径。
- 新增 9 条待审，去重 6 条，自动写入 Canonical 0 条。按 Change ID 比较，原 57 条记录逐条完全一致，包含 Evidence 与审核记录。原 115 个来源 ID 均保留，69 条状态更新，新增 23 条。
- 本次通过的是基线连续性和一次主线工作流执行。来源失败、覆盖与事实质量仍需单独复核。尚未据此认定下一次自然调度成功。未代审新增候选。
