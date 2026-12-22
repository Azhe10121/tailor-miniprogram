const app = getApp();
const fetch = app.fetch;

Page({
  data: { 
    orderInfo: {},
    loading: false,
    isPaying: false,
    cloudInitialized: false,
    openId: '',
    displayPhone: '',
    displayAddress: '',
    imgList: []
  },

  getStatusClass(status) {
    const map = {
      '待处理': 'status-pending',
      '处理中': 'status-processing',
      '已完成': 'status-completed',
      '已取消': 'status-cancelled',
      '已支付': 'status-paid',
      '支付失败': 'status-failed'
    };
    return map[status] || 'status-pending';
  },

  getPickTypeClass(pickType) {
    if (pickType === '上门取件') return 'pick-type-home';
    if (pickType === '自行到店') return 'pick-type-store';
    return '';
  },

  onLoad(options) {
    console.log('订单详情页加载，参数：', options);
    this.setData({ orderInfo: {}, loading: true });
    this.initCloud();
    this.getUserOpenId();
    if (options.longOrderId) {
      this.getOrderDetailByLongId(options.longOrderId);
    } else if (options.order) {
      try {
        const order = JSON.parse(options.order);
        order.statusClass = this.getStatusClass(order.status);
        order.pickTypeClass = this.getPickTypeClass(order.pickType);
        this.setData({ orderInfo: order || {} });
      } catch (e) {
        wx.showToast({ title: '订单数据异常', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 1500);
      }
    } else {
      wx.showToast({ title: '缺少订单参数', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
    }
  },

  initCloud() {
    if (this.data.cloudInitialized) return true;
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      return false;
    }
    try {
      wx.cloud.init({ env: 'cloud1-6g59ij4d99d8831e', traceUser: true });
      this.setData({ cloudInitialized: true });
      console.log('云开发初始化成功');
      return true;
    } catch (err) {
      console.error('云开发初始化失败：', err);
      return false;
    }
  },

  getUserOpenId() {
    const that = this;
    if (!this.initCloud()) return;
    wx.cloud.callFunction({
      name: 'getOpenId',
      success: res => {
        if (res.result && res.result.openid) {
          that.setData({ openId: res.result.openid });
          console.log('获取openid成功：', res.result.openid);
        }
      },
      fail: err => console.error('获取openid失败：', err)
    });
  },

  generateOutTradeNo() {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    return timestamp + random;
  },

  formatDateTime(date) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  },

  callCloudPay(outTradeNo, totalFee, description) {
    const that = this;
    return new Promise((resolve, reject) => {
      if (!that.data.openId) {
        reject(new Error('未获取到用户openid'));
        return;
      }
      wx.cloud.callFunction({
        name: 'wxpayFunctions',
        data: {
          type: 'wxpay_order',
          outTradeNo: outTradeNo,
          totalFee: totalFee,
          description: description,
          openid: that.data.openId
        },
        success: res => {
          console.log('wxpayFunctions 返回：', res);
          const result = res.result;
          if (result && result.code === 'SUCCESS' && result.data) {
            const payment = result.data;
            if (payment.timeStamp && (payment.package || payment.packageVal) && payment.paySign) {
              resolve({ success: true, payment, outTradeNo });
            } else {
              reject(new Error('支付参数不完整'));
            }
          } else {
            reject(new Error(result?.msg || '下单失败'));
          }
        },
        fail: err => {
          console.error('调用 wxpayFunctions 失败：', err);
          reject(new Error('云函数调用失败'));
        }
      });
    });
  },

  updateOrderStatusAfterPay(longOrderId) {
    return fetch(`/order/pay?longOrderId=${longOrderId}&status=已支付`, {}, 'PUT')
      .then(res => {
        if (res.code === '200') {
          console.log('订单状态更新成功');
          return true;
        } else {
          console.error('订单状态更新失败：', res.msg);
          return false;
        }
      })
      .catch(err => { console.error('更新订单状态异常：', err); return false; });
  },

  executePayment(longOrderId, totalPrice, pickType) {
    const that = this;
    if (this.data.isPaying) {
      wx.showToast({ title: '支付处理中...', icon: 'none' });
      return;
    }
    this.setData({ isPaying: true });

    const outTradeNo = longOrderId;
    const totalFee = Math.round(totalPrice * 100);
    const description = pickType + '订单支付';
    console.log('开始支付流程：', { longOrderId, outTradeNo, totalFee, description });
    
    this.callCloudPay(outTradeNo, totalFee, description)
      .then(payResult => {
        console.log('支付云函数调用成功，准备调起微信支付：', payResult);
        wx.requestPayment({
          timeStamp: payResult.payment.timeStamp,
          nonceStr: payResult.payment.nonceStr,
          package: payResult.payment.package || payResult.payment.packageVal,
          signType: 'RSA',
          paySign: payResult.payment.paySign,
          success: function(payRes) {
            console.log('微信支付成功：', payRes);
            wx.showToast({ title: '支付成功', icon: 'success' });
            that.updateOrderStatusAfterPay(longOrderId)
              .then(() => {
                that.setData({
                  'orderInfo.status': '已支付',
                  'orderInfo.statusClass': that.getStatusClass('已支付'),
                  isPaying: false
                });
                setTimeout(() => { that.notifyPrevPageRefresh(); wx.navigateBack(); }, 1500);
              })
              .catch(() => that.setData({ isPaying: false }));
          },
          fail: function(payError) {
            console.error('微信支付失败：', payError);
            wx.showToast({ title: '支付已取消', icon: 'none' });
            that.setData({ isPaying: false });
          }
        });
      })
      .catch(err => {
        wx.hideLoading();
        that.setData({ isPaying: false });
        console.error('支付流程失败：', err);
        let errorMsg = err.message || '支付失败';
        if (errorMsg.includes('云函数')) {
          wx.showModal({ title: '支付失败', content: errorMsg + '，请稍后重试', showCancel: false });
        } else if (errorMsg.includes('支付参数不完整')) {
          wx.showModal({ title: '支付失败', content: '支付参数异常，请稍后重试', showCancel: false });
        } else {
          wx.showToast({ title: errorMsg, icon: 'none', duration: 2000 });
        }
      });
  },

  goToPay() {
    const { longOrderId, totalPrice, pickType, status } = this.data.orderInfo;
    if (status !== '待支付') {
      wx.showToast({ title: `当前状态(${status})无法支付`, icon: 'none' });
      return;
    }
    if (!totalPrice || totalPrice <= 0) { wx.showToast({ title: '订单金额无效', icon: 'none' }); return; }
    if (!longOrderId) { wx.showToast({ title: '订单号不存在', icon: 'none' }); return; }
    if (!this.initCloud()) {
      wx.showModal({ title: '提示', content: '云环境初始化失败，无法使用支付功能', showCancel: false });
      return;
    }
    if (!this.data.openId) {
      wx.showToast({ title: '获取用户信息中，请稍后...', icon: 'none' });
      this.getUserOpenId();
      setTimeout(() => {
        if (!this.data.openId) wx.showToast({ title: '获取用户信息失败，请重试', icon: 'none' });
        else this.showPayConfirm(longOrderId, totalPrice, pickType);
      }, 1500);
      return;
    }
    this.showPayConfirm(longOrderId, totalPrice, pickType);
  },
  
  showPayConfirm(longOrderId, totalPrice, pickType) {
    wx.showModal({
      title: '确认支付',
      content: `订单金额：¥${totalPrice.toFixed(2)}\n取件方式：${pickType}\n是否确认支付？`,
      confirmText: '确认支付',
      cancelText: '取消',
      success: (res) => { if (res.confirm) this.executePayment(longOrderId, totalPrice, pickType); }
    });
  },

  notifyPrevPageRefresh() {
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage && prevPage.refreshOrderList) prevPage.refreshOrderList();
    else if (prevPage && prevPage.getOrderList) prevPage.getOrderList();
  },

  cancelOrder() {
    const { longOrderId, status } = this.data.orderInfo;
    if (status !== '待处理' && status !== '待支付') {
      wx.showToast({ title: `当前状态(${status})无法取消订单`, icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认取消',
      content: '是否确定取消该订单？取消后订单状态将变为"已取消"。',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '取消订单中...' });
          fetch(`/order/cancel/${longOrderId}`, {}, 'PUT')
            .then(result => {
              wx.hideLoading();
              console.log('取消订单接口返回：', result);
              if (result && result.code === "200") {
                wx.showToast({ title: '订单已取消', icon: 'success' });
                this.setData({ 'orderInfo.status': '已取消', 'orderInfo.statusClass': this.getStatusClass('已取消') });
                setTimeout(() => { this.notifyPrevPageRefresh(); wx.navigateBack(); }, 1500);
              } else {
                this.updateOrderStatusByGeneral(longOrderId, '已取消');
              }
            })
            .catch(err => { wx.hideLoading(); console.error('取消订单请求异常：', err); this.updateOrderStatusByGeneral(longOrderId, '已取消'); });
        }
      }
    });
  },

  updateOrderStatusByGeneral(longOrderId, status) {
    wx.showLoading({ title: '更新订单状态...' });
    fetch(`/order/updateOrderStatus?longOrderId=${longOrderId}&status=${status}`, {}, 'PUT')
      .then(result => {
        wx.hideLoading();
        console.log('通用状态更新接口返回：', result);
        if (result && result.code === "200") {
          wx.showToast({ title: `订单已${status}`, icon: 'success' });
          this.setData({ 'orderInfo.status': status, 'orderInfo.statusClass': this.getStatusClass(status) });
          setTimeout(() => { this.notifyPrevPageRefresh(); wx.navigateBack(); }, 1500);
        } else {
          wx.showToast({ title: result?.msg || `订单${status}失败，请重试`, icon: 'none' });
        }
      })
      .catch(err => { wx.hideLoading(); console.error('更新订单状态失败：', err); wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' }); });
  },

  confirmReceipt() {
    const { longOrderId, status } = this.data.orderInfo;
    if (status !== '已支付' && status !== '处理中') {
      wx.showToast({ title: '当前状态无法确认收货', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认收货',
      content: '是否确认已收到修改好的衣物？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          fetch(`/order/confirm/${longOrderId}`, {}, 'PUT')
            .then(result => {
              wx.hideLoading();
              if (result && result.code === "200") {
                wx.showToast({ title: '确认成功', icon: 'success' });
                this.setData({ 'orderInfo.status': '已完成', 'orderInfo.statusClass': this.getStatusClass('已完成') });
                setTimeout(() => { this.notifyPrevPageRefresh(); wx.navigateBack(); }, 1500);
              } else {
                wx.showToast({ title: result?.msg || '确认失败', icon: 'none' });
              }
            })
            .catch(err => { wx.hideLoading(); console.error('确认收货失败：', err); wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' }); });
        }
      }
    });
  },

  contactService() {
    wx.showModal({ title: '联系客服', content: '客服电话：18922062666', showCancel: false, confirmText: '知道了' });
  },

  goBack() { wx.navigateBack(); },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    wx.previewImage({ current: src, urls: [src] });
  },

  getOrderDetailByLongId(longOrderId) {
    const that = this;
    wx.showLoading({ title: '加载详情中...' });
    fetch(`/order/selectByLongId/${longOrderId}`, {}, 'GET')
      .then(res => {
        wx.hideLoading();
        console.log('订单详情接口返回：', res);
        if (res && res.code === "200") {
          const orderData = res.data;
          if (orderData && orderData.longOrderId) {
            let displayPhone = '';
            let displayAddress = '';
            if (orderData.pickType === '上门取件') {
              displayPhone = orderData.contactPhone || '暂无';
              displayAddress = orderData.contactAddress || '暂无';
            } else {
              displayPhone = orderData.contactPhone || orderData.storePhone || '暂无';
              displayAddress = orderData.contactAddress || orderData.storeAddress || '暂无';
            }
            let imgList = [];
            if (orderData.imgs) imgList = orderData.imgs.split(',').map(i => i.trim());
            const orderInfo = {
              orderId: orderData.orderId,
              longOrderId: orderData.longOrderId,
              shortOrderId: orderData.shortOrderId,
              status: orderData.status || '待处理',
              statusClass: this.getStatusClass(orderData.status),
              pickType: orderData.pickType || '',
              pickTypeClass: this.getPickTypeClass(orderData.pickType),
              serviceType: orderData.serviceType || '',
              totalPrice: orderData.totalPrice || 0,
              appointmentTime: orderData.appointmentTime || '',
              createTime: orderData.createTime || '',
              updateTime: orderData.updateTime || '',
              time: orderData.appointmentTime || orderData.createTime || '',
              amount: orderData.totalPrice || 0,
              userPhone: displayPhone,
              userAddress: displayAddress,
              storePhone: orderData.contactPhone || '18922062666',
              storeAddress: orderData.contactAddress || '湛江市霞山区东山村民宏药店三路10号',
              contactPhone: orderData.contactPhone || '',
              contactAddress: orderData.contactAddress || '',
              imgs: orderData.imgs || '',
              remark: orderData.remark || ''
            };
            this.setData({ orderInfo, displayPhone, displayAddress, imgList });
          } else {
            wx.showToast({ title: '订单不存在', icon: 'none' });
            setTimeout(() => wx.navigateBack(), 1500);
          }
        } else {
          wx.showToast({ title: res?.msg || '获取订单详情失败', icon: 'none' });
          setTimeout(() => wx.navigateBack(), 1500);
        }
      })
      .catch(err => {
        wx.hideLoading();
        console.error('获取订单详情失败：', err);
        wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 1500);
      });
  }
});