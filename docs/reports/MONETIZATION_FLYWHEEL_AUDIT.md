# 博物馆产品线 · 赚钱飞轮盘点与矫正决定

> 日期：2026-11-18 · 触发：Owner 强调"赚钱的飞轮也是产品矫正的一部分，不要弄丢"
> 方法：前端仓 `MuseumCheck` + 后端仓 `letmetry_web_service` 全量只读盘点，交叉验证 `IDENTITY_AND_LOGIN_STAGE1_DESIGN.md`
> 结论一句话：**收钱的管道全齐了，缺的是把散点连成闭环 + 把权益可靠地归属到用户。**

---

## 1. 为什么做这次盘点

产品线文档 `ai/agents/Agent101.md` 原来只定义了一条**纯体验飞轮**：

```
博物馆查询 → 生成打卡任务 → 现场打卡上传照片 → 成就海报
```

这条飞轮到"成就海报"就结束，**没有任何赚钱环节**。同时 `wiki/FAQ.md` / README 对外宣称"完全免费、无付费、无注册、无广告"。但代码和后端里其实早已有大量变现资产——它们散落各处、没被写进任何产品定义。这次盘点的目标就是把它们找全，避免矫正时重复造轮子或漏掉已有能力。

## 2. 已有资产盘点（确保没漏）

### 2.1 内容资产（可变现的"货"）
| 资产 | 证据 |
|---|---|
| 7000+ 馆名录 | `letmetry_web_service/data/full_museum_registry.json`（2.7MB） |
| 博物馆库 + 关键词去重表 | `scripts/create_museum_tables.sql:4-42` |
| 镇馆之宝表（含版权元数据 rights_type/license） | `create_museum_tables.sql:46-64` |
| 28 张镇馆之宝图片（约 10MB） | `letmetry_web_service/public/treasures/`，`/treasures` 静态服务 |
| UGC 照片库（源码注明为 future paid skill 积累） | `photoContributionApi.js:4-6`、`museum_photos` 表 |
| MCP Server（对外供 Agent 消费数据） | `js/museum-mcp-server.js`、`package.json:16` |

### 2.2 免费拉新层
- 本站 + 微信/抖音/快手三大小程序（`README.md:24`）
- 免费 Skill：`museum-level-free`、`museum-treasures-free`、`show-me-the-pretty-free`（带主站外链钩子）
- 小红书半自动分享 `js/share-to-xiaohongshu.js`、快手达人分销自动发布 `devops/scripts/publish-kuaishou-task.js`
- 二维码资产 `assets/qrcodes/`、二维码管理 `docs/QRCODE_MANAGEMENT.md`
- affiliate 渠道路由（`index.html:202-249` 代码在，当前被注释禁用以降低延迟）+ 管理后台 `js/admin.js`

### 2.3 付费变现管道（真实在跑）
| 通道 | 证据 | 状态 |
|---|---|---|
| 微信支付 v3 + SkillHub X402 402 付费墙 | `skillhubPay.js:9-20,161-314`；`app.js:2069-2128` 通用 `/skillhub/pay` | 完整闭环，已上线 |
| 4 个付费 Skill | `app.js:2160` museum-level、`2286` museum-treasures、`2552` show-me-the-pretty、`2777` museum-checkin | 已上线，测试价 |
| `skillhub_pay_orders` 订单表 | `scripts/skillhub_pay_schema.sql:1-23` | 已上线，完全匿名 |
| 支付宝积分充值（¥1/¥5/¥10） | `alipayPayment.js` + `payment-schema.sql` + `POST /payment/order/:orderNo/claim` | 已上线 |
| 快手小程序支付 | `payModule.js:71-198`、`app.js:3527+` | 已上线但**默认 mock** |
| 实体周边收单留资（¥49/¥89） | `quguona_order.js:17-21` | 代码中，人工跟进 |

### 2.4 数据反哺看板
- `/api/revenue/summary`（`app.js:3716`）聚合快手订单 + skillhub 订单的真实收入
- `api_stats`（`monitorUtil.js:337`）按 skill 计调用次数 = pay-per-call 事实源
- `/api/track`（`app.js:3476`）UTM/channel/referrer 归因
- UGC 贡献返积分（`pet-reward-manager.js:35-70`、`points-manager.js`）

## 3. 赚钱飞轮（矫正决定）

不另起炉灶，**用已有资产拼成闭环**。钱从"付费 Skill 变现"环进入。

```
① 内容资产  →  ② 免费体验拉新  →  ③ 付费 Skill 变现  →  ④ 归属与履约  →  ⑤ 数据反哺  →  回到 ①
   馆数据/图库     站/小程序/免费Skill     4 Skill + 微信X402       订单挂账号/退款      收入计次看板
   MCP/UGC         小红书/快手分销         支付宝/快手支付         微信登录           补内容/统一口径
```

- ①→②：内容资产支撑体验飞轮，免费层是钩子不是终点。
- ②→③：家庭用户与 Agent 开发者被免费层引入，转化为付费 Skill 调用。
- ③→④：**收钱已通，但权益挂不住**——这是当前漏水点。
- ④→⑤：钱与调用归属到用户后，收入/计次看板才能反哺内容与渠道决策。
- ⑤→①：用数据补内容、修口径，飞轮闭环。

## 4. 四个断点（按优先级排期）

| 优先级 | 断点 | 证据 | 修复方向 |
|---|---|---|---|
| P0 | 订单匿名、权益换设备即丢、无退款 API | `skillhub_pay_orders` 无 user 列；`authApi.js` 已有 users+JWT 但未接支付链 | 订单挂 `account_id`，参考支付宝 claim 流程；补退款端点 |
| P1 | 付费 Skill 全是 1 分测试价，且可自报价 | `*_PRICE_FEN=1`；`skillhubPay.js:41-51` 允许调用方自报 `amountFen` | 启用可信价格目录，关闭自报价 |
| P1 | 对外口径"完全免费无广告"与付费现实冲突 | `wiki/FAQ.md:11`、README:84 vs 付费 Skill + 快手激励广告 | 改为"基础免费、进阶能力按次付费" |
| P2 | 快手支付默认 mock、订单存本地 JSON | `payModule.js:16,10-11` | 关 mock，订单迁 MySQL |

## 5. 产品矫正的排期原则

按飞轮最弱的环节排序，而不是按体验/内容/域名这些表面事项排。**归属与履约（P0）是飞轮漏水的洞，不补上，前面拉多少新、收多少钱都会漏掉。** 体验飞轮继续运转，但不再单独占用矫正优先级。

## 6. 注意：文档与现状的已知冲突

- `docs/PROJECT_CHARTER.md:29`、`AGENTS.md:5` 写"忽略小程序相关流程"，但仓内存在快手小程序支付代码、达人发布脚本、README 三大小程序的渠道定位——矫正时需澄清这条约束是否仍有效。
- `IDENTITY_AND_LOGIN_STAGE1_DESIGN.md`（9/20 稿）称"后端无用户体系、无 JWT"，但该断言已过时：`authApi.js`（9/29）已实现手机号注册 + JWT + users 表。反之，设计稿规划的三张 `identity_*` 表在代码中并不存在。不要误把纸面当已实现。
