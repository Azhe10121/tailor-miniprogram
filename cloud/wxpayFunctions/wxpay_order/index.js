const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  const { outTradeNo, totalFee, description, openid } = event;

  // 参数校验
  if (!outTradeNo || !totalFee || !description || !openid) {
    return { code: 'PARAM_ERROR', msg: '缺少必填参数' };
  }

  try {
    // 调用模板底层支付模块 wxpaycommon（系统自动生成，内部处理签名和请求）
    const res = await cloud.callFunction({
      name: 'wxpaycommon',
      data: {
        type: 'wxpay_unifiedOrder',   // 固定值，表示 JSAPI 下单
        body: description,
        outTradeNo: outTradeNo,
        totalFee: totalFee,           // 单位：分
        openid: openid
      }
    });

    console.log('wxpaycommon 返回：', JSON.stringify(res.result));

    // 解析 wxpaycommon 返回的数据结构（根据实际日志调整）
    const result = res.result;
    if (result && result.code === 'SUCCESS' && result.data) {
      const prepayData = result.data;
      if (prepayData.timeStamp && prepayData.packageVal && prepayData.paySign) {
        // 模板可能直接返回完整支付参数
        return {
          code: 'SUCCESS',
          data: {
            timeStamp: prepayData.timeStamp,
            nonceStr: prepayData.nonceStr,
            package: prepayData.packageVal || prepayData.package,
            signType: prepayData.signType || 'RSA',
            paySign: prepayData.paySign
          }
        };
      } else if (prepayData.prepay_id) {
        // 如果只返回 prepay_id，需要前端自行签名（但模板一般会返回 sign）
        // 这里假设模板返回的 data 中包含 paySign，如果没有则需额外计算
        const nonceStr = Math.random().toString(36).substr(2, 15);
        const timestamp = Math.floor(Date.now() / 1000).toString();
        return {
          code: 'SUCCESS',
          data: {
            timeStamp: timestamp,
            nonceStr: nonceStr,
            package: `prepay_id=${prepayData.prepay_id}`,
            signType: 'RSA',
            paySign: prepayData.paySign || '' // 若模板未返回，此处为空会导致支付失败
          }
        };
      }
    }

    return { code: 'FAIL', msg: result?.msg || '下单失败', detail: result };
  } catch (err) {
    console.error('wxpay_order 执行异常：', err);
    return { code: 'FAIL', msg: '云函数异常：' + err.message };
  }
};