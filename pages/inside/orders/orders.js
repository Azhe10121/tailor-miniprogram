const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    user: wx.getStorageSync('userData'),
    orders: {},            // 订单基础
    ordersId: [],          // 存储订单 id
    goodsByOrder: {},      // 存储商品列表
    isLoggedIn: false      // 用于标记用户是否已登录
  },

  // 将日期字符串转换为 iOS 支持的格式
  convertDate(dateStr) {
    return dateStr.replace(' ', 'T');
  },

  // 订单基础信息获取
  getOrder() {
    const userId = this.data.user.id;
    fetch('/orders/selectAll', { userId }, 'GET').then(response => {
      wx.hideLoading();
      if (response.code === "200" && response.data) {
        let orderIds = [];
        // 对订单数据按支付时间从新到旧排序，先将日期格式转换为 iOS 支持的格式
        response.data.sort((a, b) => {
          const dateA = new Date(this.convertDate(a.payTime));
          const dateB = new Date(this.convertDate(b.payTime));
          return dateB - dateA;
        });
        for (let i = 0; i < response.data.length; i++) {
          orderIds.push(response.data[i].id);
        }
        this.setData({
          orders: response.data,
          ordersId: orderIds,
        });
        console.log('结果', this.data.ordersId);
        console.log('结果', this.data.orders);

        // 调用自动删除三天前订单的函数
        this.deleteOrdersThreeDaysAgo();
      }
    });
  },

  goOrderIns(e) {
    const id = e.currentTarget.dataset.id;
    wx.setStorageSync('orderId', id);
    wx.navigateTo({
      url: '/pages/inside/orderIns/orderIns',
    })
  },

  delOrder(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '是否确定删除该订单？删除后不可恢复！',
      success: (res) => {
        if (res.confirm) {
          // 用户点击了确定按钮
          fetch(`/orders/delete/${id}`, {}, 'DELETE').then(response => {
            wx.showToast({
              title: '删除成功',
              icon: 'none'
            })
            this.getOrder();
          });
        } else if (res.cancel) {
          console.log('用户取消删除操作');
        }
      }
    });
  },

  // onReachBottom() {
  //   wx.showToast({
  //     title: '已经到底啦',
  //     icon: 'none',
  //     duration: 1000
  //   });
  // },

  // 处理登录成功后的回调
  handleLoginSuccess() {
    this.setData({
      isLoggedIn: true,
      user: wx.getStorageSync('userData')
    });
    this.getOrder();
  },

  // 引导用户登录
  guideToLogin() {
    const pages = getCurrentPages();
    const currentPageIndex = pages.length - 1;
    wx.showModal({
      title: '未登录',
      content: '请先登录以查看订单信息',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: `/pages/login/login?redirectUrl=${encodeURIComponent('/pages/inside/orders/orders')}&currentPageIndex=${currentPageIndex}`
          });
        }
      }
    });
  },

  // 自动删除三天前的订单
  deleteOrdersThreeDaysAgo() {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    const ordersToDelete = [];
    const currentOrders = this.data.orders;
    for (let i = 0; i < currentOrders.length; i++) {
      const orderDate = new Date(this.convertDate(currentOrders[i].payTime));
      if (orderDate < threeDaysAgo) {
        ordersToDelete.push(currentOrders[i].id);
      }
    }
    if (ordersToDelete.length > 0) {
      // 调用后端批量删除接口
      fetch('/orders/delete/batch', ordersToDelete, 'DELETE').then(response => {
        if (response.code === "200") {
          // 删除成功，重新获取订单数据
          this.getOrder();
        } else {
          console.error('删除订单失败', response);
        }
      });
    }
  },

  onLoad() {
    const user = wx.getStorageSync('userData');
    if (user) {
      this.setData({
        isLoggedIn: true,
        user
      });
      this.getOrder();
    } else {
      this.guideToLogin();
    }
  },

  // 页面显示时触发，确保每次显示都更新订单数据
  onShow() {
    const user = wx.getStorageSync('userData');
    if (user) {
      this.setData({
        isLoggedIn: true,
        user
      });
      this.getOrder();
    }
  },

  // 点击左上角返回按钮
  onUnload() {
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage.route === 'pages/user/user') {
      prevPage.getOrder();
    }
  }
});