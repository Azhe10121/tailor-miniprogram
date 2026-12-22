App({
  fetch: require('./utils/request.js'),

  checkPhoneExist: function (phone) {
    return this.fetch(`/user/selectByPhone/${phone}`, {}, 'GET')
      .then(response => ({
        exist: response.code === "200" && response.data,
        userId: response.data?.userId || null
      }))
      .catch(() => ({ exist: false }));
  },

  addUserPhone: function (phone) {
    return this.fetch('/user/add', { userPhone: phone }, 'POST')
      .then(response => ({
        success: response.code === "200",
        userId: response.data?.userId || null
      }))
      .catch(() => ({ success: false }));
  },

  generateUserToken: function (phone) {
    return this.fetch('/user/generateToken', { userPhone: phone }, 'POST')
      .then(response => {
        if (response.code === "200" && response.data.token) {
          wx.setStorageSync('userToken', response.data.token);
          return { success: true, token: response.data.token };
        }
        return { success: false };
      });
  },

  verifyToken: function () {
    const token = wx.getStorageSync('userToken');
    if (!token) return Promise.resolve({ valid: false });
    return this.fetch('/user/verifyToken', { token }, 'POST')
      .then(res => ({ valid: res.code === "200" && res.data }))
      .catch(() => ({ valid: false }));
  },

  // 添加这个方法
  checkAuthBeforeOperation() {
    return new Promise((resolve) => {
      const phone = wx.getStorageSync('userPhone');
      const token = wx.getStorageSync('userToken');
      const userId = wx.getStorageSync('userId');
      
      // 检查是否有基本的登录信息
      if (!phone || !token || !userId) {
        wx.showModal({
          title: '请先登录',
          content: '您还未登录，请先登录后再进行支付操作',
          confirmText: '去登录',
          success: (res) => {
            if (res.confirm) {
              wx.navigateTo({ 
                url: '/pages/login/login' 
              });
            }
            resolve(false);
          }
        });
        return;
      }
      
      // 验证 token 是否有效
      this.verifyToken().then(result => {
        if (!result.valid) {
          // Token 无效或过期，清除存储并提示重新登录
          wx.removeStorageSync('userToken');
          wx.removeStorageSync('userId');
          
          wx.showModal({
            title: '登录已过期',
            content: '您的登录信息已过期，请重新登录',
            confirmText: '重新登录',
            success: (res) => {
              if (res.confirm) {
                wx.navigateTo({ 
                  url: '/pages/login/login' 
                });
              }
              resolve(false);
            }
          });
          return;
        }
        
        // 验证通过
        resolve(true);
      });
    });
  },

  switchTabToPage: function (targetPage) {
    wx.switchTab({
      url: '/' + targetPage.replace(/^\//, ''),
      fail: () => wx.showToast({ title: '跳转失败，请手动点击首页', icon: 'none' })
    });
  },

  onLaunch: function () {
    if (wx.cloud) {
      wx.cloud.init({ env: 'cloud1-6g59ij4d99d8831e', traceUser: true });
    }
    this.globalData = {
      realHomePage: "pages/index/index",
      tabBarPages: ["pages/index/index", "pages/orderList/orderList"]
    };
  
    // ============== 新增：小程序启动时清空购物车 ==============
    try {
      console.log("小程序启动 → 自动清空购物车");
      wx.removeStorageSync('cartData');
      wx.removeStorageSync('checkoutOrderData');
      wx.removeStorageSync('needClearCart');
    } catch (e) {
      console.error("启动时清空购物车失败", e);
    }
    // ==========================================================
  },

  // 通用未登录提示（可选前往登录）
  showLoginTipModal() {
    wx.showModal({
      title: '未登录提示',
      content: '您还未登录，是否前往登录？',
      confirmText: '前往登录',
      cancelText: '稍后再说',
      success: (res) => {
        if (res.confirm) {
          wx.reLaunch({ url: '/pages/login/login' });
        }
      }
    });
  },

  // 支付/结算专用拦截（自动跳转）
  checkLoginBeforePay() {
    const phone = wx.getStorageSync('userPhone');
    const token = wx.getStorageSync('userToken');
    if (!phone || !token) {
      wx.showToast({
        title: '需要登录，正在跳转',
        icon: 'none',
        duration: 2000
      });
      setTimeout(() => {
        wx.navigateTo({ url: '/pages/login/login' });
      }, 2000);
      return false;
    }
    return true;
  },

  handlePhoneNumber: function (phone) {
    return this.checkPhoneExist(phone).then(res => {
      if (res.exist) {
        wx.setStorageSync('userPhone', phone);
        return this.generateUserToken(phone).then(tokenRes => {
          if (tokenRes.success) {
            wx.showToast({ title: '登录成功', icon: 'success' });
            setTimeout(() => this.switchTabToPage(this.globalData.realHomePage), 1500);
            return { success: true };
          }
          return { success: false };
        });
      } else {
        return this.addUserPhone(phone).then(addRes => {
          if (addRes.success) {
            wx.setStorageSync('userPhone', phone);
            return this.generateUserToken(phone).then(tokenRes => {
              if (tokenRes.success) {
                wx.showToast({ title: '注册并登录成功', icon: 'success' });
                setTimeout(() => this.switchTabToPage(this.globalData.realHomePage), 1500);
                return { success: true };
              }
              return { success: false };
            });
          }
          return { success: false };
        });
      }
    });
  }
});