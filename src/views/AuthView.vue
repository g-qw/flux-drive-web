<template>
  <div class="auth-container">
    <div class="auth-card">
      <div class="auth-header">
        <h1 class="logo">Cloud<span>Storage</span></h1>
        <p class="subtitle">{{ isLogin ? '欢迎回来' : '开启云端存储之旅' }}</p>
      </div>
      
      <router-view v-slot="{ Component }">
        <transition name="fade-slide" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const isLogin = computed(() => route.name === 'login');
</script>

<style scoped>
.auth-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #e0f2fe 0%, #f0f9ff 50%, #ffffff 100%);
  padding: 20px;
}
.auth-card {
  background: white;
  width: 100%;
  max-width: 400px;
  border-radius: 16px;
  box-shadow: 0 8px 16px rgba(0,0,0,0.15);
  padding: 40px;
}
.auth-header { text-align: center; margin-bottom: 30px; }
.logo { font-size: 28px; font-weight: 800; color: #333; }
.logo span { color: #667eea; }
.subtitle { color: #666; font-size: 14px; margin-top: 8px; }

/* 动画 */
.fade-slide-enter-active, .fade-slide-leave-active { transition: all 0.3s ease; }
.fade-slide-enter-from { opacity: 0; transform: translateX(20px); }
.fade-slide-leave-to { opacity: 0; transform: translateX(-20px); }
</style>