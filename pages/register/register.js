Page({
  data: {
    form: {
      username: '',
      password: ''
    }
  },

  // 输入框内容变化时的处理
  onUsernameInput(event) {
    this.setData({
      'form.username': event.detail.value
    });
  },

  onPasswordInput(event) {
    this.setData({
      'form.password': event.detail.value
    });
  },

  // 用户名失去焦点时校验
  onUsernameBlur() {
    const { username } = this.data.form;

    // 账号必填验证
    if (!username) {
      wx.showToast({
        title: '用户名不能为空',
        icon: 'none'
      });
      return; // 终止后续操作
    }
    // 长度校验
    if (username.length < 3 || username.length > 15) {
      wx.showToast({
        title: '用户名长度必须在3到15个字符之间',
        icon: 'none'
      });
      return;
    }
  },

  // 密码失去焦点时校验
  onPasswordBlur() {
    const { password } = this.data.form;

    // 密码必填校验
    if (!password) {
      wx.showToast({
        title: '密码不能为空',
        icon: 'none'
      });
      return; // 终止后续操作
    }
  },

  // 登录函数
  register() {
    const { username, password } = this.data.form;
    // 检查是否存在验证错误
    if (!username || username.length < 3 || username.length > 15) {
      return; // 如果用户名无效，不进行登录
    }
    if (!password) {
      return; // 如果密码无效，不进行登录
    }

    const token = wx.getStorageSync('token') || '';
    if (token) {
      console.log('请求其他数据');
      this.requestOtherData(token);
    } else {
      this.headerLogin();
    }
  },

  // 微信登录并调用后端接口
  headerLogin() {
    wx.login({
      success: res => {
        const code = res.code; // 获取用户登录凭证
        console.log('wx.login success:', res);

        // 发起请求到后端登录接口
        this.requestLogin(code);
      },
      fail: err => {
        console.error('wx.login失败:', err);
        wx.showToast({
          title: '微信登录失败',
          icon: 'none'
        });
      }
    });
  },

  // 发起登录请求
  requestLogin(code) {
    wx.request({
      url: 'https://localhost:9090/register', // 后端登录接口地址
      method: 'POST',
      header: {
        'Content-Type': 'application/json' // 设置请求的 header
      },
      data: {
        username: this.data.form.username,
        password: this.data.form.password,
        role: "USER" // 添加角色信息
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.code === '200') {
          console.log('注册成功', res.data.data);
          wx.showToast({
            title: '注册成功',
            icon: 'success'
          })
          // 延时器
          setTimeout(() => {
            // 跳转到登录页面
            wx.navigateTo({
              url: '/pages/login/login',
            });
          }, 500);
        } else {
          console.error('注册失败', res.data.msg || res);
          wx.showToast({
            title: (res.data.msg || '未知错误'),
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('请求失败', err);
        wx.showToast({
          title: '请求失败，请重试',
          icon: 'none'
        });
      }
    });
  },

  // 请求其他数据的函数
  requestOtherData(token) {
    console.log('请求其他数据，需要 token:', token);
    // 例如：wx.request(...)

  }
});