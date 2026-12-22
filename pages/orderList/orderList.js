const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    orderList: [],
    userId: '',
    isRefreshing: false
  },

  goToOrderDetail(e) {
    const order = e.currentTarget.dataset.order;
    if (!order || !order.longOrderId) {
      wx.showToast({ title: '订单数据异常', icon: 'none' });
      return;
    }
    // 查看订单详情仍然需要登录（保留原有逻辑）
    const phone = wx.getStorageSync('userPhone');
    if (!phone) {
      app.showLoginTipModal();
      return;
    }
    const longOrderId = String(order.longOrderId);
    wx.navigateTo({ url: `/pages/orderDetail/orderDetail?longOrderId=${longOrderId}` });
  },

  goToDetailByFooter(e) {
    e.stopPropagation();
    const longOrderId = e.currentTarget.dataset.longorderid;
    if (!longOrderId) {
      wx.showToast({ title: '订单号不存在', icon: 'none' });
      return;
    }
    // 查看订单详情仍然需要登录（保留原有逻辑）
    const phone = wx.getStorageSync('userPhone');
    if (!phone) {
      app.showLoginTipModal();
      return;
    }
    wx.navigateTo({ url: `/pages/orderDetail/orderDetail?longOrderId=${longOrderId}` });
  },

  stopPropagation(e) { if (e) e.stopPropagation(); },

  // ✅ 核心修改：去掉登录判断，直接跳首页
  goToCreateOrder() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  getStatusClass(status) {
    const statusMap = {
      '待处理': 'status-pending',
      '处理中': 'status-processing',
      '已完成': 'status-completed',
      '已取消': 'status-cancelled',
      '已支付': 'status-paid',
      '支付失败': 'status-failed'
    };
    return statusMap[status] || 'status-pending';
  },

  getOrderList(showLoading = true) {
    const userId = wx.getStorageSync('userId');
    // 未登录不加载订单，但不跳转
    if (!userId) {
      this.setData({ orderList: [] });
      return;
    }

    if (this.data.isRefreshing) return;
    if (showLoading) wx.showLoading({ title: '加载中...' });
    this.setData({ isRefreshing: true });

    fetch(`/order/selectByUserId/${userId}`, {}, 'GET')
      .then(res => {
        if (showLoading) wx.hideLoading();
        this.setData({ isRefreshing: false });
        if (res && res.code === "200") {
          const rawOrderList = res.data || [];
          const orderList = rawOrderList.map((item, index) => ({
            key: item.longOrderId || `order_${index}_${Date.now()}`,
            orderId: item.orderId || item.longOrderId,
            userId: item.userId,
            longOrderId: item.longOrderId || '',
            shortOrderId: item.shortOrderId || '',
            status: item.status || '待处理',
            statusClass: this.getStatusClass(item.status),
            pickType: item.pickType || '',
            pickTypeClass: item.pickType === '上门取件' ? 'pick-type-home' : 'pick-type-store',
            serviceType: item.serviceType || '',
            totalPrice: item.totalPrice || 0,
            appointmentTime: item.appointmentTime || '',
            createTime: item.createTime || '',
            time: item.appointmentTime || '',
            amount: item.totalPrice || 0
          }));
          this.setData({ orderList });
        }
      })
      .catch(() => {
        if (showLoading) wx.hideLoading();
        this.setData({ isRefreshing: false });
      });
  },

  refreshOrderList() { this.getOrderList(true); },

  onLoad(options) {
    this.setData({
      userId: wx.getStorageSync('userId') || ''
    });
    this.getOrderList(false);
  },

  onShow() {
    this.setData({
      userId: wx.getStorageSync('userId') || ''
    });
    this.getOrderList(false);
  }
});