App({
  fetch: require('./utils/request.js'),

  // 清空购物车组件
  deleteCart: function (userId, businessId) {
    const app = this;
    return app.fetch('/cart/deleteByBusiness/' + businessId + '/' + userId, {}, 'DELETE')
   .then(response => {
        console.log(response);
        if (response.code === "200") {
          return {
            success: true,
            data: response.data
          };
        } else {
          wx.showToast({
            title: response.msg,
            icon: 'error'
          });
          return {
            success: false,
            data: response.data
          };
        }
      });
  },

  // 自运行
  onLaunch: function () {
    const user = wx.getStorageSync('userData');
    const userId = user && user.id;
    const businessId = 4; // 假设这里固定为 4，根据实际情况修改
    if (userId && businessId) {
      this.deleteCart(userId, businessId).then(result => {
        if (result.success) {
          console.log('购物车已在启动时清空');
        }
      });
    }
  }
});