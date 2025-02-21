const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    user: wx.getStorageSync('userData'),
    addressList: []         // 存储地址列表
  },
  
  // 将点击到的收货地址的ID传至Storage
  selectAddress(e) {
    const addressId = e.currentTarget.dataset.id;
    wx.setStorageSync('orders', {
      addressId: addressId
    });
    wx.navigateBack();
  },
  // 添加地址
  add() {
    wx.navigateTo({
      url: '/pages/inside/addAddress/addAddress',
    });
  },
  // 删除地址
  delete(e) {
    const addressId = e.currentTarget.dataset.id;
    if (addressId) {
      fetch(`/address/delete/${addressId}`, {}, 'DELETE')
      .then(response => {
          if (response.code === "200") {
            wx.hideLoading();
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            });
            this.setData({
              addressList: response.data || []
            });
            this.Load();
          } else {
            wx.showToast({
              title: response.msg,
              icon: 'error'
            });
          }
        });
    }
  },
  // 修改地址
  update(e) {
    const addressId = e.currentTarget.dataset.id;
    console.log('传入的要修改的地址ID：', addressId);
    wx.navigateTo({
      url: '/pages/inside/addAddress/addAddress?addressId=' + addressId,
    });
  },
  // 查询地址
  Load() {
    const userId = this.data.user && this.data.user.id;
    if (userId) {
      fetch('/address/selectAll', { userId }, 'GET').then(response => {
        wx.hideLoading();
        console.log(response); // 打印返回数据
        if (response.code === "200") {
          this.setData({
            addressList: response.data || []
          });
          // console.log('地址列表数据：', this.data.addressList);
        } else {
          wx.showToast({
            title: response.msg,
            icon: 'error'
          });
        }
      });
    }
  },
  onShow() {
    this.Load();
  },
})