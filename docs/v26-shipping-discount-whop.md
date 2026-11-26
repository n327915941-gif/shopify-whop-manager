# V26 Shopify 购物车：优惠码、运输方式、Whop 测试嵌入

## 已实现

1. 店铺仍使用原生 Add to cart 与 Dwell 购物车抽屉；点击 **Check out** 进入签名 App Proxy 的 V26 页面。
2. V26 接受 Email、姓名、收货地址、美国州、ZIP、电话；不在 Worker 数据库保存表单信息。
3. 用户修改州 / ZIP 或点击 **Apply** 后，浏览器向当前签名的 Shopify App Proxy 页面发送 JSON POST，Worker 以绑定的 Shopify 店铺身份在 Storefront Cart API 创建新的临时购物车，查询 **优惠码是否 applicable**、`deliveryGroups.deliveryOptions` 及 Shopify 购物车总额。
4. 用户选择运费选项时通过 `cartSelectedDeliveryOptionsUpdate` 重新询价，右侧 Shipping/Total 同步更新。显示的是 Shopify 返回的报价；如总额仍是 estimated，不视为可扣款。
5. Storefront Cart API 支持 tokenless 购物车读写，默认不需要额外 Token。也支持在对应店铺配置中可选放置 `storefront_access_token`。
6. Whop 嵌入组件只在**同一店铺**已配置显式测试开关、配送和折扣报价已完成且不是 estimated、并且该店铺关联的 Whop 账户拥有的 `plan_` 一次性计划价格与 Shopify 报价相等时才返回。Plan 使用官方 `GET /api/v1/plans/{id}` 验证其 `company.id` / `product.id` / `initial_price`，嵌入时加载 Whop 官方 `loader.js`，银行卡始终由 Whop 自行处理。

## 多店铺配置（必须在 Cloudflare 的既有 Secrets 中编辑，不要在 GitHub 提交真实密钥）

现有结构保持不变：

```json
{
  "store_01": {
    "domain": "example-1.myshopify.com",
    "client_id": "YOUR_EXISTING_CLIENT_ID",
    "client_secret": "YOUR_EXISTING_CLIENT_SECRET",
    "whop_profile": "whop_01",
    "enabled": true,
    "whop_embed_test_enabled": true,
    "whop_embed_test_plan_id": "plan_MATCHING_ACTUAL_QUOTE"
  },
  "store_02": {
    "domain": "example-2.myshopify.com",
    "client_id": "YOUR_EXISTING_CLIENT_ID",
    "client_secret": "YOUR_EXISTING_CLIENT_SECRET",
    "whop_profile": "whop_02",
    "enabled": true,
    "whop_embed_test_enabled": false
  }
}
```

上面仅是示意片段，不是可直接覆盖 Secrets 的完整配置。测试开关默认关闭，不用新建数据库。`whop_embed_test_plan_id` 可在店铺层覆盖绑定 Whop 账户层的 `embed_test_plan_id`，计划最终必须属于对应的 Whop 账户和产品。

## 注意

- Whop test embed **可能真实扣款**；它不是模拟银行卡表单；完成支付后当前 V26 不会自动创建 Shopify 订单，也不会自动将收货地址写入 Shopify 订单。
- Shopify CartCost 是报价，可能受市场、运输、折扣、税影响；Whop 可能另外计税。当前版本不保证两套平台最终税费一致。请先小额测试与人工比对 Whop 实际账单。
- 如果 Shopify Storefront API 未返回运输方式、折扣无效、报价为 estimated，或 Whop Plan 价格与报价不相等，付款不会加载。
- 地址字段仅用于向 Shopify 请求运输报价；Whop 的 Billing address 与 Shopify Shipping address 不应自动视作同一地址。
- 苹果支付需要在 Whop Dashboard 中验证当前 Shopify 店铺付款域名；官方组件决定是否展示快捷支付方式。
- 无持久会话 / 全局幂等锁 / 自动订单同步。正式商用前必须继续完成支付关联和订单创建流程。

## 官方依据

- Shopify Storefront API tokenless Cart: https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api
- Shopify Cart discount: https://shopify.dev/docs/api/storefront/latest/mutations/cartDiscountCodesUpdate
- Shopify delivery groups: https://shopify.dev/docs/api/storefront/latest/objects/CartDeliveryGroup
- Whop plan API: https://docs.whop.com/api-reference/plans/retrieve-plan
- Whop official embed: https://docs.whop.com/third-party-integrations/embedded-checkouts/framer-checkout
