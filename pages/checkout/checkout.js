const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    orderData: null,
    cartList: [],
    cartNumber: 0,
    totalPrice: 0,
    pickType: 'home',
    selectedDateTime: '',
    timeSelectorRange: [],
    timeSelectorIndex: [0, 0],
    currentOrderId: '',
    currentShortOrderId: '',
    currentOutTradeNo: '',
    userPhone: '',
    userAddress: '',
    storePhone: '',
    storeAddress: '',
    isLoading: false,
    userId: '',
    openId: '',
    cloudInitialized: false,
    isGettingOpenId: false,
    isPaying: false,
    clothesPhotos: ["", ""],
    cloudImgs: '',
    remark: '',
    remarkCount: 0
  },

  onLoad(options) {
    const that = this;
    this.initCloud();
    
    const userPhone = wx.getStorageSync('userPhone') || '';
    const userId = wx.getStorageSync('userId') || '';
    console.log('从storage获取的用户信息：', { userId, userPhone });
    
    that.setData({ userId, userPhone });
    this.getUserOpenId();
    
    try {
      const orderData = wx.getStorageSync('checkoutOrderData');
      if (orderData) {
        that.setData({
          orderData: orderData,
          cartList: orderData.cartList || [],
          cartNumber: orderData.cartNumber || 0,
          totalPrice: orderData.totalPrice || 0
        });
      } else {
        wx.showToast({ title: '订单数据不存在', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 1500);
      }
    } catch (e) {
      console.error('读取订单数据失败：', e);
      wx.showToast({ title: '读取订单失败', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1500);
    }
    
    this.initTimeSelector();
    this.loadBusinessInfo();
  },

  initCloud() {
    if (this.data.cloudInitialized) return true;
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      wx.showModal({ title: '提示', content: '当前微信版本过低，无法使用云开发功能', showCancel: false });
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
    if (this.data.isGettingOpenId) return;
    if (!this.initCloud()) {
      this.useMockOpenId();
      return;
    }
    this.setData({ isGettingOpenId: true });
    wx.showLoading({ title: '获取用户信息...' });
    wx.cloud.callFunction({
      name: 'getOpenId',
      success: res => {
        wx.hideLoading();
        that.setData({ isGettingOpenId: false });
        if (res.result && res.result.openid) {
          that.setData({ openId: res.result.openid });
          console.log('获取openid成功：', res.result.openid);
        } else {
          console.error('获取openid失败：返回数据格式错误', res);
          that.useMockOpenId();
        }
      },
      fail: err => {
        wx.hideLoading();
        that.setData({ isGettingOpenId: false });
        console.error('获取openid失败：', err);
        that.useMockOpenId();
      }
    });
  },

  useMockOpenId() {
    if (app.globalData && app.globalData.isDev) {
      console.warn('开发环境：使用模拟openid');
      this.setData({ openId: 'mock_openid_' + Date.now() });
      wx.showToast({ title: '使用开发模式', icon: 'none' });
    } else {
      wx.showToast({ title: '获取用户信息失败', icon: 'none' });
    }
  },

  loadBusinessInfo() {
    const that = this;
    that.setData({ isLoading: true });
    fetch('/business/getDefaultBusiness', {}, 'GET')
      .then(res => {
        if (res.code === '200' && res.data) {
          that.setData({
            storePhone: res.data.businessPhone || '18922062666',
            storeAddress: res.data.businessAddress || '湛江市霞山区东山村民宏药店三路10号'
          });
        } else {
          that.setData({ storePhone: '18922062666', storeAddress: '湛江市霞山区东山村民宏药店三路10号' });
        }
      })
      .catch(err => {
        console.error('加载商家信息失败：', err);
        wx.showToast({ title: '网络异常，无法获取店铺信息', icon: 'none' });
        that.setData({ storePhone: '18922062666', storeAddress: '湛江市霞山区东山村民宏药店三路10号' });
      })
      .finally(() => that.setData({ isLoading: false }));
  },

  initTimeSelector() {
    var dateList = [];
    var today = new Date();
    for (var i = 0; i < 30; i++) {
      var date = new Date(today);
      date.setDate(today.getDate() + i);
      var dateStr = this.formatDate(date);
      dateList.push({ name: dateStr, value: dateStr });
    }
    var hourList = [];
    var hourEnd = this.data.pickType === 'store' ? 22 : 18;
    for (var i = 9; i <= hourEnd; i++) {
      var hourStr = (i < 10 ? '0' : '') + i;
      hourList.push({ name: hourStr + ':00', value: hourStr });
    }
    var defaultDate = this.formatDate(today);
    var defaultHour = '09';
    var defaultDateTime = defaultDate + ' ' + defaultHour + ':00';
    this.setData({
      timeSelectorRange: [dateList, hourList],
      selectedDateTime: defaultDateTime,
      timeSelectorIndex: [0, 0]
    });
  },

  formatDate(date) {
    var year = date.getFullYear();
    var month = (date.getMonth() + 1 < 10 ? '0' : '') + (date.getMonth() + 1);
    var day = (date.getDate() < 10 ? '0' : '') + date.getDate();
    return year + '-' + month + '-' + day;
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

  selectPickType(e) {
    var type = e.currentTarget.dataset.type;
    this.setData({ pickType: type, clothesPhotos: ["", ""] }, () => this.initTimeSelector());
  },

  inputPhone(e) { this.setData({ userPhone: e.detail.value }); },
  inputAddress(e) { this.setData({ userAddress: e.detail.value }); },

  inputRemark(e) {
    const value = e.detail.value;
    if (value.length > 80) {
      const truncated = value.substring(0, 80);
      this.setData({ 
        remark: truncated,
        remarkCount: Math.ceil(truncated.replace(/[^\x00-\xff]/g, '**').length / 2)
      });
      wx.showToast({ title: '最多只能输入40个字哦', icon: 'none', duration: 2000 });
      return;
    }
    const hanziCount = Math.ceil(value.replace(/[^\x00-\xff]/g, '**').length / 2);
    this.setData({ 
      remark: value,
      remarkCount: hanziCount
    });
  },

  choosePhoto(e) {
    const index = e.currentTarget.dataset.index;
    const that = this;
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success(res) {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        let photos = [...that.data.clothesPhotos];
        photos[index] = tempFilePath;
        that.setData({ clothesPhotos: photos });
      }
    });
  },

  timeChange(e) {
    var value = e.detail.value;
    var dateIndex = value[0];
    var hourIndex = value[1];
    var dateList = this.data.timeSelectorRange[0];
    var hourList = this.data.timeSelectorRange[1];
    var selectedDate = dateList[dateIndex].value;
    var selectedHour = hourList[hourIndex].value;
    var selectedDateTime = selectedDate + ' ' + selectedHour + ':00';
    this.setData({ timeSelectorIndex: [dateIndex, hourIndex], selectedDateTime });
  },

  goBack() { wx.navigateBack(); },

  generateOutTradeNo() {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
    return timestamp + random;
  },

  generateShortOrderId() {
    return Math.floor(1000 + Math.random() * 9000).toString();
  },

  extractServiceType(cartList) {
    if (!cartList || cartList.length === 0) return '';
    const firstItem = cartList[0];
    return firstItem.type || firstItem.serviceType || '衣服修改';
  },

  uploadImageToCloud(tempPath) {
    return new Promise((resolve, reject) => {
      let cloudPath = 'clothes/' + Date.now() + '_' + Math.random().toString(36).substr(2, 9) + '.jpg';
      wx.cloud.uploadFile({
        cloudPath,
        filePath: tempPath,
        success: res => resolve(res.fileID),
        fail: err => reject(err)
      });
    });
  },

  // ========== 重点修改：添加 cartList 字段 ==========
  createOrderToBackend(payData) {
    const that = this;
    const userId = parseInt(this.data.userId);
    if (isNaN(userId) || userId <= 0) return Promise.reject(new Error('用户ID无效'));
    
    var contactPhone = '';
    var contactAddress = '';
    if (this.data.pickType === 'home') {
      contactPhone = this.data.userPhone || '';
      contactAddress = this.data.userAddress || '';
    } else {
      contactPhone = this.data.storePhone || '';
      contactAddress = this.data.storeAddress || '';
    }

    const order = {
      userId: userId,
      longOrderId: this.data.currentOrderId,
      shortOrderId: this.data.currentShortOrderId,
      pickType: payData.pickType,
      pickTypeClass: payData.pickType === '上门取件' ? 'type-home' : 'type-store',
      appointmentTime: this.data.selectedDateTime,
      status: '待支付',
      statusClass: 'status-pending',
      serviceType: this.extractServiceType(this.data.cartList),
      totalPrice: parseFloat(this.data.totalPrice),
      createTime: this.formatDateTime(new Date()),
      updateTime: this.formatDateTime(new Date()),
      contactPhone: contactPhone,
      contactAddress: contactAddress,
      imgs: this.data.cloudImgs || '',
      remark: this.data.remark || '',
      cartList: JSON.stringify(this.data.cartList || [])  // 新增：保存购物车列表JSON
    };
    
    console.log('创建订单参数（含云图片）：', JSON.stringify(order));
    return fetch('/order/create', order, 'POST')
      .then(res => {
        if (res.code === '200') {
          console.log('订单创建成功：', res.data);
          return res.data;
        } else {
          throw new Error(res.msg || '创建订单失败');
        }
      });
  },
  // =============================================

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
      .catch(err => {
        console.error('更新订单状态异常：', err);
        return false;
      });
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

  clearCartAndGoHome() {
    this.setData({ cartList: [], cartNumber: 0, totalPrice: 0 });
    try {
      wx.removeStorageSync('checkoutOrderData');
      wx.removeStorageSync('cartData');
      wx.setStorageSync('needClearCart', true);
    } catch (e) {
      console.error('清除缓存失败：', e);
    }
    setTimeout(() => {
      wx.switchTab({ url: '/pages/index/index', fail: () => wx.reLaunch({ url: '/pages/index/index' }) });
    }, 300);
  },

  createOrderAndPay(payData) {
    const that = this;
    if (this.data.isPaying) {
      wx.showToast({ title: '支付处理中...', icon: 'none' });
      return;
    }
    this.setData({ isPaying: true });
    wx.showLoading({ title: '创建订单中...' });

    const outTradeNo = this.generateOutTradeNo();
    const shortOrderId = this.generateShortOrderId();
    this.setData({
      currentOutTradeNo: outTradeNo,
      currentOrderId: outTradeNo,
      currentShortOrderId: shortOrderId
    });

    const totalFee = Math.round(this.data.totalPrice * 100);
    const description = payData.pickType + '订单';
    
    const userIdFromStorage = wx.getStorageSync('userId') || '';
    if (userIdFromStorage && userIdFromStorage !== this.data.userId) {
      this.setData({ userId: userIdFromStorage });
    }
    const userIdNum = parseInt(this.data.userId || userIdFromStorage);
    if (!this.data.userId && !userIdFromStorage || isNaN(userIdNum) || userIdNum <= 0) {
      wx.hideLoading();
      this.setData({ isPaying: false });
      wx.showModal({
        title: '登录信息失效',
        content: '用户信息缺失，请重新登录',
        confirmText: '去登录',
        success: (res) => { if (res.confirm) wx.redirectTo({ url: '/pages/login/login' }); }
      });
      return;
    }
    if (!this.data.currentOrderId) {
      wx.hideLoading();
      this.setData({ isPaying: false });
      wx.showToast({ title: '订单号生成失败', icon: 'none' });
      this.clearCartAndGoHome();
      return;
    }
    if (totalFee <= 0) {
      wx.hideLoading();
      this.setData({ isPaying: false });
      wx.showToast({ title: '订单金额无效', icon: 'none' });
      this.clearCartAndGoHome();
      return;
    }

    console.log('开始支付流程：', { userId: this.data.userId, outTradeNo, totalFee, description, orderId: this.data.currentOrderId, payData });

    this.createOrderToBackend(payData)
      .then(() => {
        console.log('订单创建成功，开始调用支付云函数');
        return that.callCloudPay(outTradeNo, totalFee, description);
      })
      .then(payResult => {
        wx.hideLoading();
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
            that.updateOrderStatusAfterPay(that.data.currentOrderId);
            that.clearCartAndGoHome();
            that.setData({ isPaying: false });
          },
          fail: function(payError) {
            console.error('微信支付失败：', payError);
            wx.showToast({ title: '支付已取消', icon: 'none' });
            that.clearCartAndGoHome();
            that.setData({ isPaying: false });
          }
        });
      })
      .catch(err => {
        wx.hideLoading();
        that.setData({ isPaying: false });
        console.error('支付流程失败：', err);
        let errorMsg = err.message || '支付失败';
        if (errorMsg.includes('用户ID无效')) {
          wx.showModal({
            title: '支付失败',
            content: '用户信息异常，请重新登录',
            confirmText: '去登录',
            success: (res) => { if (res.confirm) wx.redirectTo({ url: '/pages/login/login' }); else that.clearCartAndGoHome(); }
          });
        } else if (errorMsg.includes('云函数')) {
          wx.showModal({ title: '支付失败', content: errorMsg + '，请稍后重试', showCancel: false, success: () => that.clearCartAndGoHome() });
        } else if (errorMsg.includes('支付参数不完整')) {
          wx.showModal({ title: '支付失败', content: '支付参数异常，请稍后重试', showCancel: false, success: () => that.clearCartAndGoHome() });
        } else {
          wx.showToast({ title: errorMsg, icon: 'none', duration: 2000 });
          setTimeout(() => that.clearCartAndGoHome(), 1500);
        }
      });
  },

  goToPay() {
    const that = this;
    if (this.data.isPaying) {
      wx.showToast({ title: '支付处理中...', icon: 'none' });
      return;
    }
    if (this.data.pickType === 'home') {
      const photos = this.data.clothesPhotos;
      if (!photos[0] || !photos[1]) {
        wx.showToast({ title: '请上传衣服正面+反面照片', icon: 'none', duration: 2500 });
        return;
      }
    }
    const userId = wx.getStorageSync('userId');
    if (!userId) {
      wx.showModal({
        title: '提示', content: '用户信息不存在，请先登录', confirmText: '去登录',
        success: (res) => { if (res.confirm) wx.redirectTo({ url: '/pages/login/login' }); }
      });
      return;
    }
    app.checkAuthBeforeOperation().then(isAuth => {
      if (!isAuth) return;
      if (!this.initCloud()) {
        wx.showModal({ title: '提示', content: '云环境初始化失败，无法使用支付功能', showCancel: false });
        return;
      }
      if (!this.data.openId) {
        wx.showToast({ title: '获取用户信息中，请稍后...', icon: 'none' });
        this.getUserOpenId();
        setTimeout(() => {
          if (!this.data.openId) wx.showToast({ title: '获取用户信息失败，请重试', icon: 'none' });
        }, 1500);
        return;
      }
      if (!this.data.selectedDateTime) {
        wx.showToast({ title: '请选择预约时间', icon: 'none' });
        return;
      }
      if (this.data.pickType === 'home') {
        if (!this.data.userPhone) { wx.showToast({ title: '请填写联系电话', icon: 'none' }); return; }
        if (!this.data.userAddress) { wx.showToast({ title: '请填写上门地址', icon: 'none' }); return; }
        if (!/^1[3-9]\d{9}$/.test(this.data.userPhone)) { wx.showToast({ title: '请填写正确的手机号', icon: 'none' }); return; }
      }

      var pickTypeText = this.data.pickType === 'home' ? '上门取件' : '自行到店';
      if (this.data.pickType === 'home') {
        wx.showLoading({ title: '图片上传中...' });
        let p1 = this.uploadImageToCloud(this.data.clothesPhotos[0]);
        let p2 = this.uploadImageToCloud(this.data.clothesPhotos[1]);
        Promise.all([p1, p2]).then(imgs => {
          this.setData({ cloudImgs: imgs.join(',') });
          wx.hideLoading();
          this.doConfirmPay(pickTypeText);
        }).catch(err => {
          wx.hideLoading();
          wx.showToast({ title: '图片上传失败', icon: 'none' });
          console.error(err);
        });
      } else {
        this.setData({ cloudImgs: '' });
        this.doConfirmPay(pickTypeText);
      }
    });
  },

  doConfirmPay(pickTypeText) {
    var payData = {
      pickType: pickTypeText,
      appointmentTime: this.data.selectedDateTime,
      cartList: this.data.cartList,
      cartNumber: this.data.cartNumber,
      totalPrice: this.data.totalPrice,
      userPhone: this.data.pickType === 'home' ? this.data.userPhone : this.data.storePhone,
      userAddress: this.data.pickType === 'home' ? this.data.userAddress : this.data.storeAddress,
      storePhone: this.data.storePhone,
      storeAddress: this.data.storeAddress,
      addressType: this.data.pickType === 'home' ? 'user' : 'store',
      remark: this.data.remark
    };
    if (this.data.orderData) {
      for (var key in this.data.orderData) {
        if (!payData[key]) payData[key] = this.data.orderData[key];
      }
    }
    var confirmContent = '订单总价：¥' + this.data.totalPrice.toFixed(2) +
                         '\n取件方式：' + pickTypeText +
                         '\n预约时间：' + payData.appointmentTime;
    if (this.data.pickType === 'home') {
      confirmContent += '\n联系电话：' + this.data.userPhone + '\n上门地址：' + this.data.userAddress;
    } else {
      confirmContent += '\n店铺电话：' + this.data.storePhone + '\n店铺地址：' + this.data.storeAddress;
    }
    if (this.data.remark) {
      confirmContent += '\n备注：' + this.data.remark;
    }
    confirmContent += '\n\n点击确认后，无论支付是否成功，订单都会进入待支付状态，请再次确认信息无误？';
    wx.showModal({
      title: '确认支付',
      content: confirmContent,
      confirmText: '确认支付',
      cancelText: '取消',
      success: (res) => { if (res.confirm) this.createOrderAndPay(payData); }
    });
  },

  cancelOrder() {
    const that = this;
    if (!this.data.currentOrderId) { wx.showToast({ title: '订单不存在', icon: 'none' }); return; }
    wx.showModal({
      title: '确认取消',
      content: '是否确认取消该订单？',
      success: function(res) {
        if (res.confirm) {
          wx.showLoading({ title: '取消中...' });
          fetch(`/order/cancel/${that.data.currentOrderId}`, {}, 'PUT')
            .then(res => {
              wx.hideLoading();
              if (res.code === '200') {
                wx.showToast({ title: '订单已取消', icon: 'success' });
                setTimeout(() => wx.navigateBack(), 1500);
              } else {
                wx.showToast({ title: res.msg || '取消失败', icon: 'none' });
              }
            })
            .catch(err => { wx.hideLoading(); console.error('取消失败：', err); wx.showToast({ title: '网络错误', icon: 'none' }); });
        }
      }
    });
  },

  onReady() {},
  onShow() {
    const userId = wx.getStorageSync('userId');
    const userPhone = wx.getStorageSync('userPhone');
    if (userId && userId !== this.data.userId) {
      this.setData({ userId, userPhone: userPhone || this.data.userPhone });
      console.log('onShow中更新userId:', userId);
    }
  }
});