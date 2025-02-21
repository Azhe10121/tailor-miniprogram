const app = getApp()
const fetch = app.fetch

Page({
  goSort: function() {
    wx.switchTab({
      url: '/pages/sort/sort',
    })
  },
  goSortOther: function() {
    wx.showToast({
      title: '暂不支持外送',
      icon: 'none'
    })
  },
})