# 改衣服务平台 · 用户端微信小程序

改衣/裁缝服务预约平台的用户侧微信小程序，从 0 到 1 独立开发，配合后端与云函数完成浏览服务项、下单结算、订单查看、微信登录与支付回调。

## 技术栈

- 微信小程序原生框架（WXML / WXSS / JavaScript）
- 微信云开发云函数（Node.js）
- 微信小程序登录解密、微信支付下单 / 查询 / 退款回调

## 页面结构

```
pages
├── index/         # 首页（服务项浏览）
├── orderList/    # 订单列表
├── orderDetail/  # 订单详情
├── checkout/     # 结算下单
└── login/        # 微信登录
utils
├── request.js    # 网络请求封装
└── config.js     # 后端接口地址配置
cloud             # 云函数
├── getOpenId/            # 微信登录与 openid 获取
├── pay/                   # 微信支付发起
├── payCallback/           # 支付回调
├── wxpayFunctions/        # 支付下单 / 订单查询 / 退款 / 退款查询
├── wxpaycommon/           # 支付公共工具
├── lowcode-automation/    # 低代码自动化逻辑
└── lowcode-datasource/    # 低代码数据源
```

## 本地运行

1. 打开微信开发者工具，导入本目录；
2. 在 `utils/config.js` 中填写后端接口地址；
3. 云函数右键上传并部署，即可在模拟器中预览。

## 关联项目

- 商家端 Web 前端（Vue 3 + Vite + Element Plus）
- 后端服务（Spring Boot + MyBatis + MySQL）
