# Shopify × Whop Manager

当前运行项目（唯一维护主分支：`main`）。本仓库为源码备份，不包含 Cloudflare Secrets、真实支付数据、店铺客户资料或构建缓存。

## 当前部署

| 服务 | 配置 | 入口 |
| --- | --- | --- |
| 核心 Worker | `wrangler.toml` / `worker.js` | whop-to-shopify |
| 官方信用卡组件 Worker | `payment-element-ui/wrangler.toml` | whop-payment-element-preview |
| Shopify App Proxy / Theme extension | `shopify.app.toml` / `extensions/storefront-extension/` | /a/checkouts |
| 付款回执 Queue | WHOP_ORDER_QUEUE | whop-to-shopify-orders |

第二个 Worker 虽然名称包含 preview，却是当前 Sandbox 和 Production 的共享官方组件服务，不能删除。旧 V26 独立布局 Worker 已退役。历史代码保存在 Git 提交 bf6d05fa6db3a6d2c7f81fc808f454fce6864656 及历史分支中，未改写历史。

## 目录和运行方式

- `worker.js`、`admin-v27.js`、`v26-client.js`：当前主程序、管理界面、结账前端。
- `checkout-*.js`、`sandbox-*.js`、`shopify-*.js`、`whop-*.js`：共用报价、账单、支付验证、订单及安全模块；名称中的 v26/v27/sandbox 不代表可删除。
- `payment-element-ui/`：Whop 官方托管信用卡字段与构建配置。
- `extensions/`：已经发布的 Shopify 主题扩展，结账跳转保持原样。
- `tests/`、`scripts/`：回归测试及维护脚本。
- `docs/`：历史设计与诊断参考；以本 README 和当前源码为准。

Node.js 22.12+。在根目录执行 `npm install`、`npm run check`。卡片组件在 `payment-element-ui/` 中执行 `npm install` 和 `npm run build`。已有 GitHub Actions 分别负责主 Worker、卡片 Worker 与 Shopify 扩展部署。

## 恢复说明

保留现有 Cloudflare Secrets、Queue、限流绑定及 Shopify App Proxy。源码 ZIP 不包含这些服务器侧配置。不要覆盖现有密钥、切换跳转或重新发布旧扩展。正式扣款开关保持关闭，实际付款与正式建单尚待授权及现场验收。不要将模拟结果当作真实交易。

## 版本维护

旧版独立预览、静态布局专用测试已从 main 清除。旧分支仅在完全合并到 main 且没有开放 PR 引用、未受保护时允许清理；独有代码和开放 PR 保留。历史可从上述提交恢复。
