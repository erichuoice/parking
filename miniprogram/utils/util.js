// utils/util.js

/**
 * 格式化时间
 * @param {Date} date 日期对象
 * @param {string} format 格式字符串
 * @returns {string} 格式化后的时间字符串
 */
function formatTime(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return ''
  
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()
  
  const formatObj = {
    YYYY: year,
    MM: month.toString().padStart(2, '0'),
    DD: day.toString().padStart(2, '0'),
    HH: hour.toString().padStart(2, '0'),
    mm: minute.toString().padStart(2, '0'),
    ss: second.toString().padStart(2, '0')
  }
  
  return format.replace(/YYYY|MM|DD|HH|mm|ss/g, (match) => formatObj[match])
}

/**
 * 获取相对时间
 * @param {Date} date 日期对象
 * @returns {string} 相对时间字符串
 */
function getRelativeTime(date) {
  if (!date) return ''
  
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (seconds < 60) {
    return '刚刚'
  } else if (minutes < 60) {
    return `${minutes}分钟前`
  } else if (hours < 24) {
    return `${hours}小时前`
  } else if (days < 7) {
    return `${days}天前`
  } else {
    return formatTime(date, 'MM-DD HH:mm')
  }
}

/**
 * 倒计时格式化
 * @param {number} seconds 剩余秒数
 * @returns {object} 格式化后的时间对象
 */
function formatCountdown(seconds) {
  if (seconds <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  
  const days = Math.floor(seconds / (24 * 60 * 60))
  const hours = Math.floor((seconds % (24 * 60 * 60)) / (60 * 60))
  const minutes = Math.floor((seconds % (60 * 60)) / 60)
  const secs = seconds % 60
  
  return {
    days: days,
    hours: hours,
    minutes: minutes,
    seconds: secs
  }
}

/**
 * 防抖函数
 * @param {Function} func 要防抖的函数
 * @param {number} delay 延迟时间
 * @returns {Function} 防抖后的函数
 */
function debounce(func, delay = 300) {
  let timer = null
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      func.apply(this, args)
    }, delay)
  }
}

/**
 * 节流函数
 * @param {Function} func 要节流的函数
 * @param {number} delay 延迟时间
 * @returns {Function} 节流后的函数
 */
function throttle(func, delay = 300) {
  let timer = null
  return function(...args) {
    if (!timer) {
      timer = setTimeout(() => {
        func.apply(this, args)
        timer = null
      }, delay)
    }
  }
}

/**
 * 深拷贝
 * @param {any} obj 要拷贝的对象
 * @returns {any} 拷贝后的对象
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime())
  }
  
  if (obj instanceof Array) {
    return obj.map(item => deepClone(item))
  }
  
  if (typeof obj === 'object') {
    const cloned = {}
    for (let key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key])
      }
    }
    return cloned
  }
}

/**
 * 生成随机字符串
 * @param {number} length 字符串长度
 * @returns {string} 随机字符串
 */
function generateRandomString(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 验证手机号
 * @param {string} phone 手机号
 * @returns {boolean} 是否有效
 */
function validatePhone(phone) {
  const phoneRegex = /^1[3-9]\d{9}$/
  return phoneRegex.test(phone)
}

/**
 * 验证身份证号
 * @param {string} idCard 身份证号
 * @returns {boolean} 是否有效
 */
function validateIdCard(idCard) {
  const idCardRegex = /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/
  return idCardRegex.test(idCard)
}

/**
 * 脱敏处理
 * @param {string} str 原字符串
 * @param {number} start 开始位置
 * @param {number} end 结束位置
 * @param {string} mask 掩码字符
 * @returns {string} 脱敏后的字符串
 */
function maskString(str, start = 3, end = 4, mask = '*') {
  if (!str || str.length <= start + end) {
    return str
  }
  
  const prefix = str.substring(0, start)
  const suffix = str.substring(str.length - end)
  const middle = mask.repeat(str.length - start - end)
  
  return prefix + middle + suffix
}

/**
 * 手机号脱敏
 * @param {string} phone 手机号
 * @returns {string} 脱敏后的手机号
 */
function maskPhone(phone) {
  return maskString(phone, 3, 4)
}

/**
 * 身份证号脱敏
 * @param {string} idCard 身份证号
 * @returns {string} 脱敏后的身份证号
 */
function maskIdCard(idCard) {
  return maskString(idCard, 6, 4)
}

/**
 * 获取车位状态文本
 * @param {string} status 车位状态
 * @returns {string} 状态文本
 */
function getParkingStatusText(status) {
  const statusMap = {
    'available': '可售',
    'purchasing': '认购中',
    'sold': '已售',
    'unavailable': '不可售'
  }
  return statusMap[status] || '未知'
}

/**
 * 获取车位状态颜色
 * @param {string} status 车位状态
 * @returns {string} 状态颜色
 */
function getParkingStatusColor(status) {
  const colorMap = {
    'available': '#52C41A',
    'purchasing': '#eb2f96',
    'sold': '#F5222D',
    'unavailable': '#8C8C8C'
  }
  return colorMap[status] || '#8C8C8C'
}

/**
 * 获取楼层显示名称
 * @param {number} floor 楼层数字
 * @returns {string} 楼层名称
 */
function getFloorName(floor) {
  const floorMap = {
    '-1': '负一层',
    '-2': '负二层',
    '-3': '负三层'
  }
  return floorMap[floor.toString()] || `${floor}层`
}

/**
 * 格式化价格
 * @param {number} price 价格
 * @returns {string} 格式化后的价格
 */
function formatPrice(price) {
  if (!price && price !== 0) return '面议'
  
  if (price >= 10000) {
    return `${(price / 10000).toFixed(1)}万`
  }
  
  return price.toLocaleString()
}

/**
 * 计算两个时间的差值（秒）
 * @param {Date} startTime 开始时间
 * @param {Date} endTime 结束时间
 * @returns {number} 时间差（秒）
 */
function getTimeDiff(startTime, endTime) {
  if (!startTime || !endTime) return 0
  return Math.floor((endTime.getTime() - startTime.getTime()) / 1000)
}

/**
 * 检查是否在指定时间范围内
 * @param {Date} current 当前时间
 * @param {Date} start 开始时间
 * @param {Date} end 结束时间
 * @returns {boolean} 是否在范围内
 */
function isInTimeRange(current, start, end) {
  if (!current || !start || !end) return false
  return current >= start && current <= end
}

/**
 * 获取URL参数
 * @param {string} name 参数名
 * @returns {string} 参数值
 */
function getUrlParam(name) {
  const pages = getCurrentPages()
  if (pages.length === 0) return ''
  
  const currentPage = pages[pages.length - 1]
  return currentPage.options[name] || ''
}

/**
 * 设置页面标题
 * @param {string} title 标题
 */
function setPageTitle(title) {
  wx.setNavigationBarTitle({
    title: title
  })
}

/**
 * 复制到剪贴板
 * @param {string} text 要复制的文本
 * @returns {Promise} Promise对象
 */
function copyToClipboard(text) {
  return new Promise((resolve, reject) => {
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
        resolve()
      },
      fail: reject
    })
  })
}

/**
 * 拨打电话
 * @param {string} phoneNumber 电话号码
 */
function makePhoneCall(phoneNumber) {
  wx.makePhoneCall({
    phoneNumber: phoneNumber,
    fail: (err) => {
      console.error('拨打电话失败:', err)
      wx.showToast({
        title: '拨打失败',
        icon: 'none'
      })
    }
  })
}

/**
 * 预览图片
 * @param {string} current 当前图片URL
 * @param {Array} urls 图片URL数组
 */
function previewImage(current, urls = []) {
  wx.previewImage({
    current: current,
    urls: urls.length > 0 ? urls : [current]
  })
}

/**
 * 保存图片到相册
 * @param {string} filePath 图片路径
 * @returns {Promise} Promise对象
 */
function saveImageToPhotosAlbum(filePath) {
  return new Promise((resolve, reject) => {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        })
        resolve()
      },
      fail: (err) => {
        if (err.errMsg.includes('auth deny')) {
          wx.showModal({
            title: '提示',
            content: '需要您授权保存相册',
            showCancel: false
          })
        }
        reject(err)
      }
    })
  })
}

/**
 * 获取系统信息
 * @returns {Promise} Promise对象
 */
function getSystemInfo() {
  return new Promise((resolve, reject) => {
    wx.getSystemInfo({
      success: resolve,
      fail: reject
    })
  })
}

/**
 * 震动反馈
 * @param {string} type 震动类型 'light' | 'medium' | 'heavy'
 */
function vibrateShort(type = 'light') {
  if (wx.vibrateShort) {
    wx.vibrateShort({
      type: type
    })
  }
}

module.exports = {
  formatTime,
  getRelativeTime,
  formatCountdown,
  debounce,
  throttle,
  deepClone,
  generateRandomString,
  validatePhone,
  validateIdCard,
  maskString,
  maskPhone,
  maskIdCard,
  getParkingStatusText,
  getParkingStatusColor,
  getFloorName,
  formatPrice,
  getTimeDiff,
  isInTimeRange,
  getUrlParam,
  setPageTitle,
  copyToClipboard,
  makePhoneCall,
  previewImage,
  saveImageToPhotosAlbum,
  getSystemInfo,
  vibrateShort
}