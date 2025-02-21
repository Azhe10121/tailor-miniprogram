const app = getApp();
const fetch = app.fetch;

Page({
    data: {
        textareaText: '', // 用于存储textarea中的内容
        showRemarkArea: false // 新增一个变量，用于控制备注区域是否显示
    },
    // 监听textarea内容变化，实时更新data中的数据
    onTextareaInput(event) {
        this.setData({
            textareaText: event.detail.value
        });
    },
    // 页面显示时，从Storage获取备注内容并判断是否显示备注区域以及设置textarea内容
    onShow() {
        const text = wx.getStorageSync('xm-order');
        if (text) {
            this.setData({
                textareaText: text,
                showRemarkArea: true // 如果有备注内容，显示备注区域
            });
        } else {
            this.setData({
                showRemarkArea: false // 如果没有备注内容，隐藏备注区域
            });
        }
    },
    // 点击完成按钮时执行的函数，将内容保存到Storage的xm-order中
    saveToStorage() {
        const text = this.data.textareaText;
        if (text) {
            wx.setStorageSync('xm-order', text);
            wx.showToast({
                title: '备注成功',
                icon: 'success'
            }, 1000);
            wx.navigateBack();
        } else {
            wx.showToast({
                title: '请输入内容',
                icon: 'error'
            });
        }
    }
})