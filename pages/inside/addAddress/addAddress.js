const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    user: wx.getStorageSync('userData'),
    form: {
      address: '',            // 存储地址信息
      user: '',               // 存储联系人
      phone: '',              // 存储联系方式
    },
    // 新增变量用于存储当前要修改的地址的id
    addressId: '',
  },
  onLoad(options) {
    console.log('Received addressId:', options.addressId);
    const addressId = options.addressId;
    this.setData({
      addressId: addressId
    });
    console.log('接收的地址ID：', addressId);
    const userId = this.data.user && this.data.user.id;
    if (addressId > 0) {
      fetch(`/address/selectById/${addressId}`, { userId }, 'GET').then(response => {
        wx.hideLoading();
        console.log(response); // 打印返回数据
        if (response.code === "200") {
          this.setData({
            'form.address': response.data.address,
            'form.user': response.data.user,
            'form.phone': response.data.phone
          });
        }
      })
    }
  },
  // 保存地址信息的函数（根据addressId判断是添加还是更新地址）
  saveAddress() {
    const userId = this.data.user && this.data.user.id;  // 先判断user是否存在且有id属性
    const addressId = this.data.addressId;
    console.log('userId', userId);
    console.log('addressId', addressId);
    const { address, user, phone } = this.data.form;
    if (!address ||!user ||!phone) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'error'
      });
      return;
    }
    // 根据addressId是否有值来决定调用的接口和请求方式
    const apiUrl = addressId? '/address/update' : '/address/add';
    const method = addressId? 'PUT' : 'POST';
    const requestData = addressId? { id: addressId, address, userId, user, phone } : { address, userId, user, phone };
    fetch(apiUrl, requestData, method).then(response => {
      wx.hideLoading();
      console.log(response); // 打印返回数据
      if (response.code === "200") {
        wx.showToast({
          title: '操作成功',
          icon: 'success'
        })
        wx.navigateBack();
      } else {
        wx.showToast({
          title: response.msg,
          icon: 'error'
        })
      }
    });
  },

  // 地址信息输入框内容变化时的处理
  onAddressInput(event) {
    this.setData({
      'form.address': event.detail.value
    });
  },
  // 地址信息失去焦点时校验
  onAddressBlur() {
    const { address } = this.data.form;
    if (!address) {
      wx.showToast({
        title: '地址信息不能为空',
        icon: 'none'
      });
    }
  },

  // 联系人输入框内容变化时的处理
  onUserInput(event) {
    this.setData({
      'form.user': event.detail.value
    });
  },
  // 联系人失去焦点时校验
  onUserBlur() {
    const { user } = this.data.form;
    if (!user) {
      wx.showToast({
        title: '联系人不能为空',
        icon: 'none'
      });
    }
  },

  // 联系方式输入框内容变化时的处理
  onPhoneInput(event) {
    this.setData({
      'form.phone': event.detail.value
    });
  },
  // 联系方式失去焦点时校验
  onPhoneBlur() {
    const { phone } = this.data.form;
    if (!phone) {
      wx.showToast({
        title: '联系方式不能为空',
        icon: 'none'
      });
    }
  },
  
})