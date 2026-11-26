# V26.1 / V27 管理体验更新（2026-11-26）

## 已完成的代码

- 原生 Shopify 商品和购物车不变，只拦截购物车 Check out。
- V26 结账页允许 Contact / Delivery 输入；支持美国浏览器自动填充，输入五位 ZIP 后尝试仅使用 ZIP 查询公开目录，自动建议 City/State（**不等同街道地址验证**）。另有 Calculate Shipping 明确按钮；无需为了刷新报价重复切换州。
- 运费/优惠码报价只使用 Shopify Storefront Cart API 的返回数据；失败时显示错误原因。没有有效 Shopify quote 或最终 Whop Plan 不匹配时，不能假定可以扣款。
- 使用 Whop 当前官方 Variants API：`GET https://api.whop.com/api/v1/variants/{plan_...}`，核实 Whop `account.id`、`product.id`、`billing_type=one_time`、USD 币种和报价金额，按各个 Shopify 店铺绑定的 Whop 账户选择 Plan。没有创建 Shopify 订单与自动收货地址关联。
- `/dashboard` 精简模式可快速看 Shopify/Whop 关联、基本连接状态及账户设置；`/manager` 专业调试模式保留原始 JSON 和全部 V25/V26 诊断工具。登录成功后自动隐藏授权表单，退出时恢复。当前会话沿用原有浏览器 sessionStorage 管理授权。
- 可按店铺/Whop 账户逐字段更新 Secrets：不回显旧密钥，不覆盖无关店铺，后端严格验证受限的字段；最终写入 Cloudflare Secrets，不额外使用数据库。

## 重要：密钥管理需要独立 Cloudflare 管理权限

默认是**只读模式**。若确实要从本 Worker 管理密钥，还必须先在 Cloudflare Worker 的 Secrets 添加：

- `CLOUDFLARE_ACCOUNT_ID`：该账户的 32 位十六进制 ID。
- `CLOUDFLARE_MANAGEMENT_TOKEN`：专用最小权限 API 令牌，仅允许写本 Worker 的 Secrets，不使用个人全权限 Global API Key。不要发到聊天、放进 GitHub、浏览器源代码或现有 `SHOPIFY_STORES` 里。

保存操作必须登录既有 `ADMIN_TOKEN`，输入账户 ID 两次确认。旧密钥值始终不返回网页；请确保 Cloudflare 已限制 Worker 管理入口的访问，例如 Cloudflare Access，避免把只有一个 ADMIN_TOKEN 的后台作为公共服务。

Cloudflare 文档：<https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/secrets/methods/update/>

Cloudflare Secrets 更新可能创建 Worker 新版本，必须随后验证已部署的运行版本、`/health`、API 连接以及该账户绑定。绝不要在用户无确认下自动旋转 Whop/Shopify 密钥。

## Whop 收款与税费安全

Whop 官方嵌入会产生真实收费，**绝非模拟 Pay now**。按 `SHOPIFY_STORES.store_01.whop_embed_test_enabled=true` 和 `whop_embed_test_plan_id=plan_...` 在单店铺测试时，必须保证：
- 相应 Whop Profile 的密钥可用，Plan 属于该账户与产品；
- Shopify 提供选定运费和折扣后的非 estimated 报价，USD 与 Whop 一次性 Plan 价格一致；
- Whop 可能独立计算税费，不能因为基础 Plan 价格相同就推断最终总额一致。

当前依然没有支付成功 → Shopify 订单自动关联、持久幂等去重、真实发货地址确认。请勿在此版本进行真实客户生产收款。

## 睡醒后需要完成的几步

1. GitHub Actions `Deploy Cloudflare Worker` 检查新版本已部署成功，`/health` 返回 `configuration_valid: true`。
2. 登录 `/dashboard` 检查账号，切换 `/manager` 确认原来的 JSON 调试工具和登录/退出功能完整。
3. Shopify V26 购物车选择单一测试商品、填写地址和 ZIP、点击 Calculate Shipping、选择实际运输方式、用或不用优惠码核对右侧金额。
4. 若希望启用“网页内密钥保存”，在 Cloudflare 设置上述两个新 Secrets；不要贴给助理。当前不配置也完全不影响已有 API 和 Checkout。

数据来源：<https://shopify.dev/docs/api/storefront/latest/mutations/cartSelectedDeliveryOptionsUpdate>、
<https://docs.whop.com/api-reference/variants/variant>、
<https://docs.zippopotam.us/docs/getting-started/>。
