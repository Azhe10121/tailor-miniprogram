const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    user: wx.getStorageSync('userData'),
    cartList: [], // 购物车列表数据
    cartNumber: 0, // 购物车商品数量
    actualPrice: 0, // 购物车总价
    discount: 0, // 折扣金额
    addressId: '', // addressId 的变量
    showAddressInfo: false, // 是否显示地址信息
    addressInfo: {}, // 地址信息
    orderComment: '', // 备注
    showOrderComment: false, // 是否显示备注
    price: 0, // 商品原价总和
    orderId: 0, // 地址 ID
  },

  // 获取指定 addressId 对应的地址信息
  addressInfo(addressId) {
    const userId = this.data.user.id;
    fetch(`/address/selectById/${addressId}`, {
      userId
    }, 'GET').then(response => {
      if (response.code === "200") {
        this.setData({
          addressInfo: response.data,
          showAddressInfo: true
        });
      } else {
        wx.showToast({
          title: response.msg,
          icon: 'error'
        });
      }
    }, () => {
      console.log('地址信息请求失败');
    });
  },

  // 查看购物车
  Load() {
    const userId = this.data.user.id; // 判断 user 是否存在且有 id 属性
    fetch('/cart/selectAll', {
      userId
    }, 'GET').then(response => {
      console.log(response); // 在控制台返回结果
      const totalPrice = response.data.reduce((acc, item) => acc + (item.goods.actualPrice || 0) * item.num, 0);
      const originalPriceSum = response.data.reduce((acc, item) => acc + (item.goods.price || 0) * item.num, 0); // 计算原价总和
      const discount = originalPriceSum - totalPrice; // 计算折扣金额
      this.setData({
        cartList: response.data || [],
        cartNumber: response.data.length,
        actualPrice: totalPrice,
        price: originalPriceSum,
        discount: discount,
      });
    }, () => {
      console.log('购物车信息请求失败');
    });
  },

  onShow() {
    const addressId = wx.getStorageSync('orders') && wx.getStorageSync('orders').addressId;
    const orderCommentFromStorage = wx.getStorageSync('xm-order'); // 从 Storage 获取备注内容
    this.setData({
      addressId: addressId,
      orderComment: orderCommentFromStorage, // 将获取到的备注内容存入 orderComment
      showOrderComment: orderCommentFromStorage ? true : false // 根据备注内容是否存在来设置是否显示备注
    });
    if (addressId) {
      this.addressInfo(addressId); // 调用函数获取对应地址信息
    } else {
      this.setData({
        showAddressInfo: false
      });
    }
    this.Load();
  },

  // 处理从备注页面返回时更新备注显示
  onLoad() {
    // 页面加载时触发获取并存储 openId 的操作
    this.getAndStoreOpenId();
    const orderCommentFromStorage = wx.getStorageSync('xm-order');
    this.setData({
      orderComment: orderCommentFromStorage,
      showOrderComment: orderCommentFromStorage ? true : false
    });
  },
  // 调用支付
  toPay() {
    const userId = this.data.user.id;
    const {
      cartList,
      addressInfo,
      orderComment
    } = this.data;
    let name = '';
    // 拼接购物车中商品的名称和数量
    if (cartList.length === 1) {
      name = `${cartList[0].goods.name}`;
    } else if (cartList.length > 1) {
      name = `${cartList[0].goods.name} 等${cartList.length}件商品`;
    }
    let cover = '';
    if (cartList.length > 0) {
      cover = cartList[0].goods.img;
    }
    const currentTime = new Date();
    const formattedTime = currentTime.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(/\//g, '-');
    const amount = cartList.reduce((acc, item) => acc + (item.goods.actualPrice || 0) * item.num, 0);
    const discount = cartList.reduce((acc, item) => acc + ((item.goods.price || 0) - (item.goods.actualPrice || 0)) * item.num, 0);
    const actual = cartList.reduce((acc, item) => acc + (item.goods.actualPrice || 0) * item.num, 0);
    // 检查实际支付金额是否大于 0
    if (actual <= 0) {
      wx.showToast({
        title: '请勿单选赠品',
        icon: 'error'
      });
      return;
    }
    const user = addressInfo.user;
    const phone = addressInfo.phone;
    const address = addressInfo.address;
    const comment = orderComment;
    fetch('/orders/add', {
      user,
      phone,
      address,
      userId,
      comment,
      amount,
      discount,
      actual,
      cover,
      name,
      time: formattedTime,
      payTime: formattedTime,
      status: '待支付',
      businessId: 4
    }, 'POST').then(response => {
      wx.hideLoading();
      console.log(response);
      if (response.code === "200") {
        // 存储 orderId 并在存储完成后调用 payFirst
        this.setData({
          orderId: response.data,
        }, () => {
          wx.setStorageSync('orderId', response.data);
          this.payFirst();
          this.addGoods(this.data.orderId);
          // 调用清空购物车函数
          const app = getApp();
          const businessId = 4;
          app.deleteCart(userId, businessId).then(result => {
            if (result.success) {
              console.log('购物车已清空');
            }
          });
        });
      } else {
        wx.showToast({
          title: response.msg,
          icon: 'error'
        });
      }
    }, () => {
      console.log('订单提交请求失败');
    });
  },

  // 命名订单
  payFirst() {
    const orderId = wx.getStorageSync('orderId');
    if (orderId) {
      fetch(`/orders/selectAll?id=${orderId}`, {}, 'GET').then(response => {
        wx.hideLoading();
        // console.log(response); // 打印返回数据
        if (response.code === '200' && response.data.length > 0) {
          const orderNo = response.data[0].orderNo;
          const name = response.data[0].name; // 获取订单名称
          const actual = response.data[0].actual; // 获取实际金额
          const payTime = response.data[0].payTime; // 获取支付时间（暂定）

          // 将 payTime 转换为 RFC3339 格式
          const rfc3339PayTime = new Date(payTime).toISOString();

          const payData = {
            "description": name,
            "out_trade_no": orderNo,
            "time_expire": rfc3339PayTime,
            "amount": {
              "total": actual * 100,
              "currency": "CNY"
            },
            "payer": {
              "openid": wx.getStorageSync('openId')
            }
          };

          wx.request({
            url: 'https://flower-4g999wxscf809c3b.ap-shanghai.tcbautomation.cn/Automation/Webhook/DirectCallback/100040607381/wxzf_b444d16/trigger_9riguc8ue/7A3j3E1QOg4xnYwZ',
            method: 'POST',
            data: payData,
            header: {
              'Content-Type': 'application/json' // 确保请求头设置正确
            },
            success: (res) => {
              console.log('请求成功，状态码:', res.statusCode);
              console.log('请求成功，响应头:', res.header);
              console.log('请求成功，响应数据:', res.data);
              if (res.statusCode === 200 && res.data.data) {
                this.paySecond(res.data.data);
              } else {
                wx.showToast({
                  title: `请求失败，状态码: ${res.statusCode}，响应数据格式有误`,
                  icon: 'error'
                });
              }
            },
            fail: (err) => {
              console.error('请求失败:', err);
              wx.showToast({
                title: '请求失败，请稍后重试',
                icon: 'error'
              });
            }
          });
          // 这里可以继续处理 payData，比如发送支付请求等
          console.log(payData);
        }
      });
    } else {
      console.error('未获取到有效的 orderId');
    }
  },

  paySecond(data) {
    if (!data || !data.timeStamp || !data.nonceStr || !data.packageVal || !data.signType || !data.paySign) {
      console.error('支付所需参数不完整:', data);
      wx.showToast({
        title: '支付参数错误，请稍后重试',
        icon: 'error'
      });
      return;
    }
    wx.requestPayment({
      "timeStamp": data.timeStamp,
      "nonceStr": data.nonceStr,
      "package": data.packageVal, // 这里使用 packageVal
      "signType": data.signType,
      "paySign": data.paySign,
      "success": (res) => {
        console.log(res);
        this.goOrderIns();
      },
      "fail": (res) => {
        console.log(res);
      },
      "complete": (res) => {
        console.log(res);
      }
    });
  },

  goOrderIns() {
    console.log('前往中..');
    const orderId = this.data.orderId; // 修正 orderId 未定义问题
    fetch(`/orders/update?id=${orderId}`, {}, 'GET').then(response => {
      wx.hideLoading();
      // console.log(response); // 打印返回数据
    }).catch(error => {
      console.error('更新订单状态失败:', error);
    });
    setTimeout(() => {
      wx.redirectTo({ // 使用 redirectTo 替换 navigateTo，防止用户返回当前页面
        url: '/pages/inside/orderIns/orderIns'
      });
    }, 2000);
  },
  // 将当前订单添加至订单列表
  addGoods(orderId) {
    const {
      cartList
    } = this.data;
    for (let i = 0; i < cartList.length; i++) {
      const item = cartList[i];
      const goodsName = item.goods.name;
      const goodsImg = item.goods.img;
      const price = item.goods.price * item.num;
      const num = item.num;
      fetch('/ordersItem/add', {
        orderId,
        goodsName,
        goodsImg,
        price,
        num
      }, 'POST').then(response => {
        wx.hideLoading();
        // console.log('存储成功', response); // 打印返回数据
      }).catch(error => {
        console.error('添加商品到订单列表失败:', error);
      });
    }
  },

  // 封装获取并存储 openId 的函数
  getAndStoreOpenId() {
    wx.login({
      success: (res) => {
        const code = res.code;
        console.log('获取到的 js_code:', code); // 打印 js_code 用于调试
        // 发送 code 到后端服务器获取 openId
        wx.request({
          url: 'https://localhost:9090/openId/getOpenId',
          method: 'POST',
          data: {
            code: code
          },
          success: (res) => {
            console.log('后端返回的数据:', res.data); // 打印后端返回的数据
            if (res.data.openid) {
              wx.setStorage({
                key: 'openId',
                data: res.data.openid,
                success: () => {
                  console.log('openId 存储成功');
                },
                fail: (err) => {
                  console.error('openId 存储失败', err);
                }
              });
              console.log('获取到的 openId:', res.data.openid);
            } else {
              console.error('未获取到 openId', res.data);
            }
          },
          fail: (err) => {
            console.error('请求后端接口获取 openId 失败', err);
          }
        });
      },
      fail: (err) => {
        console.error('登录失败', err);
      }
    });
  }
})