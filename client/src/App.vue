<script setup>
// 导入 Vue Router 的页面出口组件
import { RouterView } from 'vue-router';
</script>

<template>
  <!-- 根据当前访问路径显示对应页面 -->
  <RouterView />
</template>

<style>
/* 全局基础样式 */
* {
  box-sizing: border-box;
}

html,
body,
#app {
  width: 100%;
  min-height: 100%;
  margin: 0;
}

/* 统一设置页面字体 */
body {
  font-family:
    Arial,
    "Microsoft YaHei",
    sans-serif;
}
</style>
