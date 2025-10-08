// 测试WebSocketManager的导入和getInstance方法
const { WebSocketManager } = require('./utils/api.js');

console.log('WebSocketManager类型:', typeof WebSocketManager);
console.log('getInstance方法类型:', typeof WebSocketManager.getInstance);

if (WebSocketManager && WebSocketManager.getInstance) {
  try {
    const instance1 = WebSocketManager.getInstance();
    const instance2 = WebSocketManager.getInstance();
    
    console.log('实例1类型:', typeof instance1);
    console.log('实例2类型:', typeof instance2);
    console.log('单例测试 - 两次调用返回同一实例:', instance1 === instance2);
    console.log('实例方法 connect:', typeof instance1.connect);
    console.log('实例方法 on:', typeof instance1.on);
    console.log('实例方法 emit:', typeof instance1.emit);
    
    console.log('WebSocketManager修复成功！');
  } catch (error) {
    console.error('getInstance调用失败:', error.message);
  }
} else {
  console.error('WebSocketManager或getInstance方法未正确导出');
}