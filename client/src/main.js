
/**
 * 文件路径：client/src/main.js
 *
 * 作用：
 * 1. 创建 Vue 应用实例
 * 2. 注册 Vue Router 路由插件
 * 3. 挂载 Vue 应用到 HTML 页面
 */

// 导入 Vue 应用创建方法
import { createApp } from 'vue';

// 导入根组件
import App from './App.vue';

// 导入全局 CSS 样式
import './style.css';

// 导入刚才创建的路由实例
import router from './router/index.js';

// 创建 Vue 应用实例
const app = createApp(App);

// 注册 Vue Router
app.use(router);

// 将 Vue 应用挂载到 index.html 中的 #app 节点
app.mount('#app');
