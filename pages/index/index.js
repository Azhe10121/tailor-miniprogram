const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    selectedType: '', showCart: false, cartNumber: 0,
    serviceList: { clothes: [], pants: [] }, cartList: [], totalPrice: 0, loading: false
  },

  selectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ selectedType: type });
    if (this.data.serviceList[type].length === 0) this.fetchServiceItemsByType(type);
  },

  fetchServiceItemsByType(type) {
    this.setData({ loading: true });
    fetch(`/serviceItem/selectByType/${type}`)
      .then(res => {
        if (res.code === '200') {
          const serviceList = this.data.serviceList;
          serviceList[type] = res.data;
          this.setData({ serviceList, loading: false });
        } else {
          wx.showToast({ title: res.msg || '获取数据失败', icon: 'none' });
          this.setData({ loading: false });
        }
      })
      .catch(() => {
        wx.showToast({ title: '网络错误，请重试', icon: 'none' });
        this.setData({ loading: false });
      });
  },

  fetchAllServiceItems() {
    this.setData({ loading: true });
    return fetch('/serviceItem/selectAll')
      .then(res => {
        if (res.code === '200') {
          const serviceList = { clothes: [], pants: [] };
          res.data.forEach(item => {
            if (item.type === 'clothes') serviceList.clothes.push(item);
            else if (item.type === 'pants') serviceList.pants.push(item);
          });
          this.setData({ serviceList, loading: false });
          return Promise.resolve(true);
        } else {
          wx.showToast({ title: res.msg || '获取数据失败', icon: 'none' });
          this.setData({ loading: false });
          return Promise.resolve(false);
        }
      })
      .catch(() => {
        wx.showToast({ title: '网络错误，请重试', icon: 'none' });
        this.setData({ loading: false });
        return Promise.resolve(false);
      });
  },

  addToCart(e) {
    const item = e.currentTarget.dataset.item;
    const cartList = [...this.data.cartList];
    const existIndex = cartList.findIndex(cartItem => cartItem.id === item.id);
    if (existIndex > -1) cartList[existIndex].count = (cartList[existIndex].count || 1) + 1;
    else cartList.push({ ...item, count: 1 });
    const cartNumber = cartList.reduce((total, item) => total + (item.count || 1), 0);
    const totalPrice = this.calcTotalPrice(cartList);
    this.setData({ cartList, cartNumber, totalPrice });
    wx.showToast({ title: '加入购物车成功', icon: 'success' });
  },

  minusNum(e) {
    const id = e.currentTarget.dataset.id;
    const cartList = [...this.data.cartList];
    const index = cartList.findIndex(item => item.id === id);
    if (index > -1) {
      if (cartList[index].count > 1) cartList[index].count -= 1;
      else cartList.splice(index, 1);
      const cartNumber = cartList.reduce((total, item) => total + (item.count || 1), 0);
      const totalPrice = this.calcTotalPrice(cartList);
      this.setData({ cartList, cartNumber, totalPrice });
      if (cartList.length === 0) this.setData({ showCart: false });
    }
  },

  addNum(e) {
    const id = e.currentTarget.dataset.id;
    const cartList = [...this.data.cartList];
    const index = cartList.findIndex(item => item.id === id);
    if (index > -1) {
      cartList[index].count = (cartList[index].count || 1) + 1;
      const cartNumber = cartList.reduce((total, item) => total + (item.count || 1), 0);
      const totalPrice = this.calcTotalPrice(cartList);
      this.setData({ cartList, cartNumber, totalPrice });
    }
  },

  calcTotalPrice(cartList) {
    return cartList.reduce((total, item) => total + (item.price * (item.count || 1)), 0);
  },

  showCart() {
    if (this.data.cartList.length === 0) {
      wx.showToast({ title: '购物车为空', icon: 'none' });
      return;
    }
    this.setData({ showCart: true });
  },

  hideCart() { this.setData({ showCart: false }); },
  
  deleteCart() {
    wx.showModal({ title: '确认清空', content: '是否确定清空购物车？', success: (res) => {
      if (res.confirm) this.clearCartData();
    }});
  },

  // 清空购物车数据（不弹提示）
  clearCartData() {
    console.log('手动清空购物车数据');
    this.setData({ cartList: [], cartNumber: 0, totalPrice: 0, showCart: false });
    wx.removeStorageSync('checkoutOrderData');
    wx.removeStorageSync('cartData');
    // 可选：验证清除结果
    const verifyCart = wx.getStorageSync('cartData');
    console.log('清除后验证 cartData:', verifyCart);
  },

  // 去结算 —— 有商品时弹窗询问登录
  goCheckout() {
    // 空购物车提示
    if (this.data.cartList.length === 0) {
      wx.showToast({ title: '购物车为空', icon: 'none' });
      return;
    }

    // 在跳转结算前，清除可能残留的清空标记
    try {
      wx.removeStorageSync('needClearCart');
    } catch(e) {}
    
    // 保存订单数据到存储
    const orderData = {
      cartList: this.data.cartList,
      totalPrice: this.data.totalPrice,
      cartNumber: this.data.cartNumber,
      createTime: new Date().getTime()
    };
    
    try {
      wx.setStorageSync('checkoutOrderData', orderData);
      console.log('已保存订单数据到存储:', orderData);
    } catch (e) {
      console.error('保存订单数据失败：', e);
    }

    // 已登录直接走结算
    const phone = wx.getStorageSync('userPhone');
    const token = wx.getStorageSync('userToken');
    if (phone && token) {
      wx.navigateTo({ url: '/pages/checkout/checkout' });
      return;
    }

    // 未登录 → 弹窗
    wx.showModal({
      title: '结算提醒',
      content: '结算需要登录账号，是否前往登录？',
      confirmText: '前往登录',
      cancelText: '稍后再说',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({ url: '/pages/login/login' });
        }
      }
    });
  },

  handleImageError(e) { console.error('图片加载失败：', e); },

  onLoad(options) {
    // 初始化时清除清空标记，避免残留
    try {
      wx.removeStorageSync('needClearCart');
    } catch(e) {}
    
    this.fetchAllServiceItems();
    this.loadCartFromStorage();
  },

  // 从存储加载购物车数据
  loadCartFromStorage() {
    try {
      const savedCart = wx.getStorageSync('cartData');
      if (savedCart) {
        this.setData({
          cartList: savedCart.cartList || [],
          cartNumber: savedCart.cartNumber || 0,
          totalPrice: savedCart.totalPrice || 0
        });
      }
    } catch (e) {
      console.error('加载购物车失败：', e);
    }
  },

  onHide() { this.saveCartToStorage(); },
  onUnload() { this.saveCartToStorage(); },
  
  saveCartToStorage() {
    try {
      wx.setStorageSync('cartData', {
        cartList: this.data.cartList, 
        cartNumber: this.data.cartNumber, 
        totalPrice: this.data.totalPrice
      });
    } catch (e) {
      console.error('保存购物车失败：', e);
    }
  },

  // ========== 刷新页面数据的方法 ==========
  refreshPageData() {
    // console.log('开始刷新页面数据...');
    this.setData({ loading: true });
    
    // 重新获取服务项目列表
    return this.fetchAllServiceItems().then(() => {
      // 重新获取当前选中类型的服务项目（如果需要）
      if (this.data.selectedType) {
        return this.fetchServiceItemsByType(this.data.selectedType);
      }
    }).then(() => {
      // console.log('页面数据刷新完成');
      this.setData({ loading: false });
    }).catch(err => {
      console.error('刷新页面数据失败：', err);
      this.setData({ loading: false });
    });
  },

  // ========== onShow 中监听清空标记并刷新 ==========
  onShow() {
    // console.log('首页 onShow 触发');
    
    // 检查是否需要清空购物车（从支付页面返回时）
    try {
      const needClearCart = wx.getStorageSync('needClearCart');
      // console.log('needClearCart 标记值:', needClearCart);
      
      if (needClearCart === true) {
        // console.log('检测到清空购物车标记，执行清空并刷新页面');
        
        // 1. 强制清空页面数据
        this.setData({ 
          cartList: [], 
          cartNumber: 0, 
          totalPrice: 0, 
          showCart: false 
        });
        
        // 2. 清除所有相关的存储
        wx.removeStorageSync('checkoutOrderData');
        wx.removeStorageSync('cartData');
        
        // 3. 移除标记，防止重复清空
        wx.removeStorageSync('needClearCart');
        
        // 4. 再次确认存储已被清除
        const checkCartData = wx.getStorageSync('cartData');
        // console.log('清除后 cartData:', checkCartData);
        
        // 5. 刷新页面数据（重新获取服务列表）
        this.refreshPageData().then(() => {
          // 刷新完成后再次确保购物车为空
          this.setData({ 
            cartList: [], 
            cartNumber: 0, 
            totalPrice: 0 
          });
        });
        
        // console.log('购物车已清空，页面已刷新');
        return; // 清空后直接返回，不再执行下面的正常加载逻辑
      }
      
      // 正常加载购物车数据（仅当没有清空标记时）
      const savedCart = wx.getStorageSync('cartData');
      // console.log('正常加载购物车数据:', savedCart);
      
      if (savedCart && savedCart.cartList && savedCart.cartList.length > 0) {
        this.setData({
          cartList: savedCart.cartList,
          cartNumber: savedCart.cartNumber || 0,
          totalPrice: savedCart.totalPrice || 0
        });
      } else {
        // 确保购物车为空时界面也显示为空
        this.setData({
          cartList: [],
          cartNumber: 0,
          totalPrice: 0
        });
      }
    } catch (e) {
      console.error('读取购物车数据失败：', e);
      // 出错时也清空标记，避免卡死
      try {
        wx.removeStorageSync('needClearCart');
      } catch (err) {}
    }
  },

  onPullDownRefresh() {
    // 下拉刷新时也刷新数据
    Promise.all([
      this.fetchAllServiceItems(),
      this.data.selectedType ? this.fetchServiceItemsByType(this.data.selectedType) : Promise.resolve()
    ]).finally(() => {
      wx.stopPullDownRefresh();
    });
  }
});