const config = require('./config.js');

module.exports = function (path, data = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    // 1. 正确获取Token（原代码取错了存储字段）
    const userToken = wx.getStorageSync('userToken') || '';
    
    wx.request({
      url: config.baseUrl + path, // 拼接URL
      method: method, 
      data: data, 
      header: {
        'Content-Type': 'application/json',
        token: userToken // 正确携带Token
      },
      success: (res) => {
        // 统一处理401未授权
        if (res.data?.code === "401") {
          res.data.msg = "请重新登录";
          // 额外：清除失效Token并跳登录页（增强体验）
          wx.removeStorageSync('userPhone');
          wx.removeStorageSync('userToken');
          wx.removeStorageSync('userData');
          wx.redirectTo({ url: '/pages/login/login' });
        }
        resolve(res.data);
      },
      fail: (err) => {
        // 失败时传递错误信息，便于调试
        reject(new Error(`请求失败：${err.errMsg}`));
        // 友好提示
        wx.showToast({
          title: '网络请求失败',
          icon: 'error'
        });
      }
    });
  });
};