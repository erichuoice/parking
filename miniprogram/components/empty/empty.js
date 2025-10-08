// components/empty/empty.js
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 是否显示空状态
    show: {
      type: Boolean,
      value: true
    },
    // 空状态类型：default, search, network, error, cart, favorite
    type: {
      type: String,
      value: 'default'
    },
    // 图标名称或图片路径
    icon: {
      type: String,
      value: ''
    },
    // 主标题
    title: {
      type: String,
      value: '暂无数据'
    },
    // 描述文本
    description: {
      type: String,
      value: ''
    },
    // 按钮文本
    buttonText: {
      type: String,
      value: ''
    },
    // 按钮类型：primary, secondary
    buttonType: {
      type: String,
      value: 'primary'
    },
    // 图标大小
    iconSize: {
      type: String,
      value: 'large'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    // 预设的空状态配置
    presets: {
      default: {
        icon: '📄',
        title: '暂无数据',
        description: '当前没有可显示的内容'
      },
      search: {
        icon: '🔍',
        title: '未找到相关内容',
        description: '试试其他关键词或筛选条件'
      },
      network: {
        icon: '📡',
        title: '网络连接失败',
        description: '请检查网络设置后重试'
      },
      error: {
        icon: '⚠️',
        title: '加载失败',
        description: '数据加载出现问题，请稍后重试'
      },
      cart: {
        icon: '🛒',
        title: '购物车为空',
        description: '快去选购心仪的车位吧'
      },
      favorite: {
        icon: '❤️',
        title: '暂无收藏',
        description: '收藏喜欢的车位，方便下次查看'
      },
      purchase: {
        icon: '📋',
        title: '暂无认购记录',
        description: '您还没有认购任何车位'
      },
      parking: {
        icon: '🅿️',
        title: '暂无车位',
        description: '当前没有符合条件的车位'
      }
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    // 获取当前配置
    getCurrentConfig() {
      const preset = this.data.presets[this.properties.type] || this.data.presets.default;
      
      return {
        icon: this.properties.icon || preset.icon,
        title: this.properties.title || preset.title,
        description: this.properties.description || preset.description
      };
    },
    
    // 按钮点击事件
    onButtonTap() {
      this.triggerEvent('buttonTap', {
        type: this.properties.type
      });
    },
    
    // 空状态区域点击事件
    onEmptyTap() {
      this.triggerEvent('emptyTap', {
        type: this.properties.type
      });
    }
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      // 组件实例进入页面节点树时执行
    },
    
    detached() {
      // 组件实例被从页面节点树移除时执行
    }
  },

  /**
   * 数据监听器
   */
  observers: {
    'type, icon, title, description': function(type, icon, title, description) {
      // 当属性变化时，可以在这里处理逻辑
    }
  }
});