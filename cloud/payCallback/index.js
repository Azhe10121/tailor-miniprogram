// 云函数入口文件
const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-6g59ij4d99d8831e' })
const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
    const { returnCode, resultCode, outTradeNo, totalFee } = event
    // 支付成功处理逻辑
    if (returnCode === 'SUCCESS' && resultCode === 'SUCCESS') {
        // 更新数据库中的订单状态为"已支付"
        await db.collection('orders').where({
            outTradeNo: outTradeNo
        }).update({
            data: {
                status: '已支付',
                payTime: new Date(),
                payStatus: 'success'
            }
        })
        return {
            code: 'SUCCESS',
            message: '支付成功'
        }
    } else {
        // 支付失败处理
        await db.collection('orders').where({
            outTradeNo: outTradeNo
        }).update({
            data: {
                status: '支付失败',
                payStatus: 'fail'
            }
        })
        return {
            code: 'FAIL',
            message: '支付失败'
        }
    }
}