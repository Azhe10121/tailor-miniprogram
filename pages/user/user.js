const app = getApp();
const fetch = app.fetch;

Page({
    data: {
        user: wx.getStorageSync('userData'),
        userInfo: null,         // 用户信息
        ordersLength: 0,        // 订单数量
    },

    // 订单基础信息获取
    getOrder() {
        const userId = this.data.user? this.data.user.id : null;
        if (userId) {
            fetch('/orders/selectAll', { userId }, 'GET').then(response => {
                if (response.code === "200" && response.data) {
                    const ordersLength = response.data.length;
                    this.setData({
                        ordersLength: ordersLength
                    });
                    wx.setStorageSync('ordersLength', ordersLength);
                }
            });
        }
    },

    onLoad() {
        // 在页面加载时从存储中获取用户数据
        const userData = wx.getStorageSync('userData');
        if (userData) {
            // 将用户数据存储在页面数据中
            this.setData({
                userInfo: userData
            });
            this.getOrder();
        }
    },

    goLogin() {
        const userInfo = this.data.userInfo;
        if (userInfo) {
            wx.showModal({
                title: '确认登出',
                content: '是否要登出当前用户？',
                success: (res) => {
                    if (res.confirm) {
                        this.logout();
                    }
                }
            });
        } else {
            // 用户未登录，跳转到登录页面
            wx.navigateTo({
                url: '/pages/login/login',
            });
        }
    },

    goOrders() {
        wx.navigateTo({
            url: '/pages/inside/orders/orders',
        });
    },

    goMyself() {
        wx.navigateTo({
            url: '/pages/myself/myself',
        });
    },

    goSh() {
        wx.showToast({
            title: '收藏暂未开放',
            icon: 'none'
        })
    },

    goTalk() {
        wx.showToast({
            title: '评价暂未开放',
            icon: 'none'
        })
    },

    onShow() {
        // 页面显示时更新用户信息
        const userData = wx.getStorageSync('userData');
        if (userData) {
            this.setData({
                userInfo: userData
            });
            this.getOrder();
        }
    },

    // 登出用户
    logout() {
        // 清除存储中的所有数据
        wx.clearStorageSync();
        this.setData({
            userInfo: null,
            ordersLength: 0
        });
        wx.showToast({
            title: '已登出',
            icon: 'success'
        });
    }
});