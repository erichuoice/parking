<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useWebSocketStore } from '@/stores/websocket'

const authStore = useAuthStore()
const wsStore = useWebSocketStore()

onMounted(() => {
  // 初始化认证状态
  authStore.initAuth()
  
  // 如果已登录，连接WebSocket
  if (authStore.isAuthenticated) {
    wsStore.connect()
  }
})
</script>

<style lang="scss">
@import "@/styles/variables.scss";
#app {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

// 滚动条样式
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

// Element Plus 样式覆盖
.el-loading-mask {
  background-color: rgba(255, 255, 255, 0.8);
}

.el-message {
  min-width: 300px;
}

.el-notification {
  min-width: 330px;
}

// 响应式布局
@media (max-width: 768px) {
  .el-aside {
    width: 200px !important;
  }
  
  .el-main {
    padding: 10px;
  }
}
</style>