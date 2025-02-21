const app = getApp();
const fetch = app.fetch;

Page({
  data: {
    user: {},
    avatarUrl: {}        // 头像地址
  },

  goUser() {
    wx.showModal({
      title: '确认保存',
      content: '是否要保存当前信息？',
      success: (res) => {
        if (res.confirm) {
          wx.setStorageSync('userData', this.data.user);
          const id = this.data.user.id;
          const userName = this.data.user.username;
          const password = this.data.user.password;
          const name = this.data.user.name;
          const avatar = this.data.user.avatar;
          const sex = this.data.user.sex;
          const phone = this.data.user.phone;
          fetch('/user/update', { id, userName, password, name, avatar, role: 'USER', sex, phone }, 'PUT').then(response => {
            wx.hideLoading();
            if (response.code === "200") {
              wx.showToast({
                title: '保存成功',
                icon: 'success'
              });
              setTimeout(() => {
                wx.switchTab({
                  url: '/pages/user/user'
                });
              }, 1000);
            } else {
              wx.showToast({
                title: response.msg,
                icon: 'error'
              });
            }
          });
        }
      }
    });    
  },

  onLoad() {
    this.getUserDataFromStorage();
  },

  onShow() {
    this.getUserDataFromStorage();
  },

  getUserDataFromStorage() {
    const userData = wx.getStorageSync('userData');
    if (userData) {
      this.setData({
        user: userData
      });
    }
  },

  choseImg(e) {
    const { avatarUrl } = e.detail;
    // console.log('原始 e.detail:', e.detail); 
    // console.log('临时头像地址:', avatarUrl);

    // 上传临时文件到服务器
    wx.uploadFile({
      url: 'https://localhost:9090/files/upload', // 服务器上传接口地址
      filePath: avatarUrl,
      name: 'file',
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data && data.data) { 
            // 假设服务器返回的图片地址在 data 字段中
            const serverAvatarUrl = data.data;
            // console.log('上传成功，服务器返回的头像地址:', serverAvatarUrl);
            this.setData({
              'user.avatar': serverAvatarUrl
            });
          } else {
            console.error('上传失败，服务器返回信息:', res.data);
            wx.showToast({
              title: '上传头像失败',
              icon: 'error'
            });
          }
        } catch (error) {
          console.error('解析服务器返回数据出错:', error);
          wx.showToast({
            title: '上传头像失败',
            icon: 'error'
          });
        }
      },
      fail: (err) => {
        console.error('上传图片失败:', err);
        wx.showToast({
          title: '上传头像失败',
          icon: 'error'
        });
      }
    });
  },

  nameInput(e) {
    this.setData({
      'user.name': e.detail.value
    });
  },

  sexInput(e) {
    this.setData({
      'user.sex': e.detail.value
    });
  },

  phoneInput(e) {
    this.setData({
      'user.phone': e.detail.value
    });
  },

  passwordInput(e) {
    this.setData({
      'user.password': e.detail.value
    });
  },

  // 选择性别
  selectSex() {
    wx.showActionSheet({
      itemList: ['男', '女', '保密'],
      success: (res) => {
        const selectedSex = ['男', '女', '保密'][res.tapIndex];
        this.setData({
          'user.sex': selectedSex
        });
      },
      fail: (err) => {
        console.log(err);
      }
    });
  }
});