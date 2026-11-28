
/**
 * 文件路径：client/src/router/index.js
 *
 * 作用：
 * 1. 创建 Vue Router 路由实例
 * 2. 配置项目页面访问路径
 * 3. 当前先接入已经完成的基础聊天页面
 */

// 从 Vue Router 导入路由创建方法
import { createRouter, createWebHistory } from 'vue-router';

// 导入第一章已经创建的聊天页面
import ChatView from '../views/ChatView.vue';

/**
 * 定义路由配置
 *
 * path：浏览器访问路径
 * component：访问该路径时显示的 Vue 页面
 */
const routes = [
    {
        path: '/',
        component: ChatView,
    },
];

// 创建路由实例
const router = createRouter({
    // 使用 HTML5 History 模式
    history: createWebHistory(),

    // 注册路由规则
    routes,
});

// 导出路由实例，供 main.js 使用
export default router;
