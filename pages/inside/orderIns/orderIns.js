const app = getApp();
const fetch = app.fetch;

// 日期格式化函数
function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

Page({
  data: {
    user: wx.getStorageSync('userData'),
    orderId: 0,            // 订单 ID
    orderList: [],         // 订单商品
    orders: {},            // 订单基础
  },

  // 接收并存储 orderId 的方法
  receiveOrderId(orderId) {
    this.setData({
      orderId: orderId,
    });
  },

  // 订单基础信息获取
  getOrder() {
    const id = this.data.orderId;
    fetch(`/orders/selectById/${id}`, {}, 'GET').then(response => {
      wx.hideLoading();
      // 格式化日期
      let ordersData = response.data;
      if (ordersData.time) {
        ordersData.time = formatDate(ordersData.time);
      }
      if (ordersData.payTime) {
        ordersData.payTime = formatDate(ordersData.payTime);
      }
      this.setData({
        orders: ordersData,
      })
      console.log(this.data.orders); 
    })
  },

  // 订单商品获取
  getOrderItem() {
    const orderId = this.data.orderId;
    fetch('/ordersItem/selectAll', { orderId }, 'GET').then(response => {
      wx.hideLoading();
      this.setData({
        orderList: response.data,
      });
    })
  },

  onLoad() {
    const orderIdFromStorage = wx.getStorageSync('orderId'); // 从本地存储获取 orderId
    if (orderIdFromStorage) {
      this.setData({
        orderId: orderIdFromStorage
      });
    }
    this.getOrder();
    this.getOrderItem();
  }
})