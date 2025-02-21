const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    noticeList: [],      // 用于存储公告列表
    notice: '',          // 当前显示的公告内容
    categoryList: [],    // 用于存储商品分类列表
    businessStatus: '',  // 用于存储商家状态
    businessId: '',      // 用于存储businessId
    goodsList: [],       // 用于存储商品列表
    categoryId: [],      // 用于存储分类列表序号
    activeCategoryId: 1, // 设置菜单初始值为 1
    goodsByCategory: {}, // 用于按照类别存储商品
    scrollToViewId: '',  // 初始滚动目标 ID
    rightScrollTop: '',  // 记录右侧滚动高度
    rightTopArray: [],   // 记录右侧条目的顶部值
    user: wx.getStorageSync('userData'),
    cartList: [] ,       // 存储购物车内商品信息
    cartPrice: 0,        // 存储商品总价
    cartNumber: 0,       // 存储购物车内商品数量信息
    showCart: false,     // 购物车界面是否展示
  },

  onLoad() {
    wx.showLoading({
      title: '努力加载中',
      mask: true
    });

    // 触发查看购物车
    this.loadCart();

    // 商家状态请求
    fetch('/business/selectAll?id=1', {}, 'GET').then(data => {
      wx.hideLoading();
      // console.log(response); // 打印返回数据
      if (data.code === "200" && data.data && data.data.length > 0) {
        // 获取data中的status与id（第一个对象）
        this.setData({
          businessStatus: data.data[0].status || '',
          businessId: data.data[0].id || ''
        });
        // // 打印获取内容
        // console.log('Business Status:', this.data.businessStatus);
        // console.log('Business ID:', this.data.businessId);
        if (this.data.businessStatus === '通过' && this.data.businessId) {
          // 商品分类请求
          fetch(`/category/selectAll?businessId=${this.data.businessId}`, {}, 'GET').then(categoryData => {
            wx.hideLoading();
            if (categoryData.code === "200" && categoryData.data) {
              // 按照 categoryId 从大到小排序
              categoryData.data.sort((a, b) => b.id - a.id);  // 这里修改为从大到小排序，原代码逻辑有误
              this.setData({
                categoryList: categoryData.data,
                categoryId: categoryData.data.map(item => item.id)  // 修正categoryId的赋值，原代码赋值有误
              });
              // // 打印商品分类列表
              // console.log('Sorted Category List:', this.data.categoryList);
              // console.log('Category ID:', this.data.categoryId);
            }
          }, () => {
            wx.hideLoading();
            console.log('商品类别请求失败'); // 打印请求失败信息
          });
          // 商品请求
          fetch(`/goods/selectAll?categoryId=${this.data.categoryId}`, {}, 'GET').then(goodsData => {
            wx.hideLoading();
            if (goodsData.code === "200" && goodsData.data) {
              // 排序商品数据
              goodsData.data.sort((a, b) => a.categoryId - b.categoryId);
              const goodsByCategory = {};
              goodsData.data.forEach(item => {
                if (!goodsByCategory[item.categoryId]) {
                  goodsByCategory[item.categoryId] = [];
                }
                goodsByCategory[item.categoryId].push(item);
              });
              this.setData({
                goodsByCategory,  // 存储按分类的商品
                // goodsList: goodsData.data // 也可以选择直接不设定这个，依据具体需求
              })
            }
          }, () => {
            wx.hideLoading();
            console.log('商品请求失败'); // 打印请求失败信息
          });
        }
      }
    }, () => {
      wx.hideLoading();
      console.log('商家状态请求失败'); // 打印请求失败信息
    });

    // 公告请求
    fetch('/notice/selectAll', {}, 'GET').then(response => {
      wx.hideLoading();
      if (response.code === "200" && response.data && response.data.length) {
        this.setData({
          noticeList: response.data,  // 保存公告列表
          notice: response.data[0].content  // 初始化当前公告
        });
        let i = 0;
        setInterval(() => {
          i = (i + 1) % response.data.length; // 循环
          this.setData({
            notice: response.data[i].content  // 更新当前公告内容
          });
        }, 4000); // 每4秒切换一次公告
      }
    }, () => {
      wx.hideLoading();
      console.log('请求失败'); // 打印请求失败信息
    });
  },
  // 购物车请求
  addCart(e) {
    // 从点击事件对象中获取商品 id
    const goodsId = e.currentTarget.dataset.goodsid;
    const userId = this.data.user && this.data.user.id;  // 先判断 user 是否存在且有 id 属性
    if (userId) {
      // 检查购物车中是否已存在该商品
      const cartItem = this.data.cartList.find(item => item.goods.id === goodsId);
      if (cartItem) {
        // 商品已存在，更新数量
        fetch('/cart/update', { id: cartItem.id, goodsId, num: cartItem.num + 1, businessId: 4, userId }, 'PUT').then(response => {
          wx.hideLoading();
          if (response.code === "200") {
            this.loadCart();
          } else {
            wx.showToast({
              title: response.msg,
              icon: 'error'
            });
          }
        });
      } else {
        // 商品不存在，添加新商品
        fetch('/cart/add', { goodsId, num: 1, businessId: 4, userId }, 'POST').then(response => {
          wx.hideLoading();
          if (response.code === "200") {
            wx.showToast({
              title: '选购成功',
              icon: 'success'
            });
            this.loadCart();
          } else {
            wx.showToast({
              title: response.msg,
              icon: 'error'
            });
          }
        });
      }
    }
  },
  // 查看购物车
  loadCart() {
    const userId = this.data.user.id;  // 先判断user是否存在且有id属性
    fetch('/cart/selectAll', { userId }, 'GET').then(response => {
    const totalPrice = response.data.reduce((acc, item) => acc + (item.goods.actualPrice || 0) * item.num, 0);
      this.setData({
        cartList: response.data || [],
        cartNumber: response.data.length,
        cartPrice: totalPrice
      });
      this.checkAndCloseCartIfEmpty();
    }, () => {
      console.log('购物车信息请求失败');
    });
  },

  // 购物车商品的增减
  updateCart(e) {
    const cartId = e.currentTarget.dataset.id;  // 获取购物车中商品记录的id
    const operation = e.currentTarget.dataset.operation;  // 获取操作类型，假设传递的值为 'add' 表示增加，'dec' 表示减少
    const goodsId = this.data.cartList.find(item => item.id === cartId).goodsId;  // 根据购物车商品记录id获取对应的商品id
    const num = this.data.cartList.find(item => item.id === cartId).num;  // 获取当前商品数量
    const userId = this.data.user && this.data.user.id;
    let newNum;
    if (operation === 'add') {
        newNum = num + 1
    } else if (operation === 'dec' && num > 1) {
        newNum = num - 1
    } else if(operation === 'dec' && num === 1) {
      const that = this;
      // 商品数量为1，再减就为0了，调用后端接口删除该商品记录
      if (userId) {
        fetch('/cart/delete/' + cartId, {}, 'DELETE').then(response => {
          wx.hideLoading();
          if (response.code === "200") {
            wx.showToast({
              title: '商品已移出购物车',
              icon: 'success'
            });
            that.loadCart();  // 删除成功后重新加载购物车，更新界面显示
          } else {
            wx.showToast({
              title: response.msg,
              icon: 'error'
            });
          }
        });
      }
    }
    if (userId && newNum >= 0) {  // 确保newNum非负（避免不合理的数量情况）
      fetch('/cart/update', { id: cartId, goodsId, num: newNum, businessId: 4, userId }, 'PUT').then(response => {
        wx.hideLoading();
        if (response.code === "200") {
          console.log('已添加')
          this.loadCart()
        } else {
          wx.showToast({
            title: response.msg,
            icon: 'error'
          })
        }
      });
    }
  },

  checkAndCloseCartIfEmpty() {
    const { cartList } = this.data;
    if (cartList.length === 0) {
      this.setData({
        showCart: false
      });
    }
  },

  // 调用app.js的清空购物车功能
  deleteCart() {
    const userId = this.data.user && this.data.user.id;
    const businessId = this.data.businessId;  // 获取当前对应的 businessId
    if (userId && businessId) {
      const app = getApp();
      app.deleteCart(userId, businessId).then(result => {
        if (result.success) {
          this.setData({
            showCart: false,  // 清空购物车后，关闭购物车列表
            cartList: [],    
            cartNumber: 0,   
            cartPrice: 0     
          });
        }
      });
    }
  },

  onCategoryClick(e) {
    const categoryId = e.currentTarget.dataset.id; // 获取点击的分类 ID
    this.setData({
      activeCategoryId: categoryId,                // 更新选中的分类 ID  
      goodsList: this.data.goodsByCategory[categoryId] || [], // 当前分类商品
      scrollToViewId: `category_${categoryId}` // 更新滚动目标 ID
    });
    // 测试
    // console.log('ID:', this.data.activeCategoryId); 
  },

  // 右侧滚动事件
  onScroll: (e) => {
    const scrollTop = e.detail.scrollTop; // 获取当前滚动位置
    const { categoryList } = this.data; 
    const threshold = 20;                 // 可调整的阈值，用于容忍误差
    // 遍历每个分类，并判断是否在可见区域
    for (let i = 0; i < categoryList.length; i++) {
      const id = `category_${categoryList[i].id}`;
      const query = wx.createSelectorQuery();

      query.select(`#${id}`).boundingClientRect(rect => {
        if (rect) {
          // 判断是否在可见区域内
          if (scrollTop >= rect.top - threshold && scrollTop < rect.bottom + threshold) {
            // 更新左侧菜单选中
            this.setData({
              activeCategoryId: categoryList[i].id,
            });
          }
        }
      }).exec();
    }
  },

  // 展示购物车界面
  showCart() {
    if ( this.data.cartNumber > 0 ) {
      this.setData({
        showCart: !this.data.showCart
      }, () => {
        this.loadCart();
      });
    }
  },

  goChack() {
    // 检查购物车是否为空
    if (this.data.cartList.length > 0) {
      wx.navigateTo({
        url: '/pages/inside/chack/chack',
      });
    } else {
      wx.showToast({
        title: '您还未选择商品哦',
        icon: 'none'
      });
    }
  },

  onShow() {
    this.onLoad();
  }

});