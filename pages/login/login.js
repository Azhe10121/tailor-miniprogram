const app = getApp();
const fetch = app.fetch;

Page({
  data: { loading: false },

  handleGetPhoneNumber(e) {
    if (e.detail.errMsg === 'getPhoneNumber:fail user deny') {
      wx.showToast({ title: '您拒绝了手机号授权，无法使用小程序', icon: 'none', duration: 2000 });
      setTimeout(() => { wx.exitMiniProgram(); }, 2000);
      return;
    }
    if (e.detail.errMsg !== 'getPhoneNumber:ok' || !e.detail.code) {
      wx.showToast({ title: '授权失败', icon: 'error' });
      return;
    }
    this.setData({ loading: true });
    app.fetch('/user/decryptPhone', { code: e.detail.code }, 'POST').then(res => {
      if (res.code === "200" && res.data && res.data.phone && res.data.token && res.data.userId) {
        wx.setStorageSync('userPhone', res.data.phone);
        wx.setStorageSync('userToken', res.data.token);
        wx.setStorageSync('userId', res.data.userId);
        app.globalData.userInfo = { userId: res.data.userId, phone: res.data.phone };
        wx.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => {
          // 修正：使用正确的tabBar路径
          wx.switchTab({ url: '/pages/index/index' });
        }, 1500);
      } else throw new Error(res.msg || '登录失败，未获取到用户ID');
    }).catch(err => {
      wx.showToast({ title: err.message || '授权失败，请重试', icon: 'error' });
    }).finally(() => { this.setData({ loading: false }); });
  },

  onLoad(options) {
    const userPhone = wx.getStorageSync('userPhone');
    const userToken = wx.getStorageSync('userToken');
    const userId = wx.getStorageSync('userId');
    if (userPhone && userToken && userId) {
      // 修正：使用正确的tabBar路径
      wx.switchTab({ url: '/pages/index/index' });
    } else if (userPhone && userToken) {
      app.fetch('/user/verifyToken', { token: userToken }, 'POST').then(res => {
        if (res.code === "200" && res.data) {
          app.fetch(`/user/selectByPhone/${userPhone}`, {}, 'GET').then(userRes => {
            if (userRes.code === "200" && userRes.data) {
              wx.setStorageSync('userId', userRes.data.userId);
              app.globalData.userInfo = { userId: userRes.data.userId, phone: userPhone };
              // 修正：使用正确的tabBar路径
              wx.switchTab({ url: '/pages/index/index' });
            } else {
              wx.removeStorageSync('userPhone');
              wx.removeStorageSync('userToken');
              wx.removeStorageSync('userId');
            }
          });
        } else {
          wx.removeStorageSync('userPhone');
          wx.removeStorageSync('userToken');
          wx.removeStorageSync('userId');
        }
      });
    }
  },

  onShow() { this.setData({ loading: false }); }
});