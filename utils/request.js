const config = require('./config.js')
module.exports = function (path, data, method) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: config.baseUrl + path, // 拼接URL
      method: method, // 这里采用通过参数传递的方法
      data: data, // 请求数据
      header: {
        'Content-Type': 'application/json', // 设置请求的 header
        token: wx.getStorageSync('userData')?.token // 携带token
      },
      success: res => {
        // 处理响应数据
        if (res.data.code === "401") {
          // 修改错误消息
          res.data.msg = "请重新登录";
        }
        // 请求成功
        resolve(res.data)
      },
      fail: function () {
        // 请求失败
        reject()
      }
    })
  })
}