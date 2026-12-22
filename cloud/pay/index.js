// 云函数入口文件
const cloud = require('wx-server-sdk')
// 替换为你的云环境ID
cloud.init({ env: 'cloud1-6g59ij4d99d8831e' })

// 云函数入口函数
exports.main = async (event, context) => {
    const wxContext = cloud.getWXContext()
    try {
        // 调用微信支付统一下单接口
        const payment = await cloud.cloudPay.unifiedOrder({
            "body": event.description, // 商品描述
            "outTradeNo": event.out_trade_no, // 商户订单号
            "spbillCreateIp": "127.0.0.1", // 终端IP
            "subMchId": "", // 子商户号（个人无需填写）
            "totalFee": event.total, // 订单金额（单位：分）
            "envId": "cloud1-6g59ij4d99d8831e", // 云环境ID
            "functionName": "payCallback", // 支付回调云函数名
            "nonceStr": event.nonceStr || Math.random().toString(36).substr(2, 15),
            "tradeType": "JSAPI", // 支付类型
            "openid": wxContext.OPENID // 当前用户openid
        })
        return {
            success: true,
            payment: payment,
            outTradeNo: event.out_trade_no
        }
    } catch (err) {
        return {
            success: false,
            errMsg: err.message
        }
    }
}