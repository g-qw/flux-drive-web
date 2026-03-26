<template>
  <nav class="navbar-wrapper" :class="{ 'is-expanded': isExpanded }">
    <div class="floating-dock">
      <div class="nav-links-group">
        <div 
          class="active-pill" 
          :style="{ transform: `translateY(${activeIndex * 56}px)` }"
        ></div>

        <div 
          v-for="(item, index) in navItems" 
          :key="item.id"
          class="nav-button"
          :class="{ active: navStore.currentTab === item.id }"
          @mouseenter="hoverIndex = index"
          @mouseleave="hoverIndex = null"
          @click="selectTab(item.id, index)"
        >
          <div class="icon-container">
            <svg-icon 
            :icon-class="item.icon"
            size="1.2rem" />
          </div>
          <span class="nav-label">{{ item.label }}</span>
        </div>
      </div>

      <div class="user-section" ref="userContainerRef">
        <div class="avatar-wrapper" :class="{ 'menu-open': showUserMenu }" @click="showUserMenu = !showUserMenu">
          <img :src="avatarUrl" alt="avatar" />
          <div class="online-indicator"></div>
        </div>

        <transition name="pop-in">
          <div v-if="showUserMenu" class="user-popover">
            <div class="user-card-header">
              <span class="u-name">{{ userStore.userInfo?.username || '未登录' }}</span>
              <span class="u-email">{{ userStore.userInfo?.email || 'guest@example.com' }}</span>
            </div>
            
            <div class="storage-widget">
              <div class="widget-info">
                <span>存储空间</span>
                <span :class="{ 'text-danger': usagePercentage > 80 }">{{ usagePercentage }}%</span>
              </div>
              <div class="progress-track">
                <div class="progress-thumb" :style="{ width: usagePercentage + '%', background: storageStatusColor }"></div>
              </div>
            </div>

            <div class="action-list">
              <div class="action-item" @click="handleProfile">
                <svg-icon icon-class="user" /> <span>账号设置</span>
              </div>
              <div class="action-item logout" @click="handleLogout">
                <svg-icon icon-class="logout" /> <span>退出系统</span>
              </div>
            </div>
          </div>
        </transition>
      </div>
    </div>

    <div class="nav-trigger-handle" @click="isExpanded = !isExpanded">
      <div class="handle-line"></div>
      <div class="handle-icon-box">
        <svg-icon 
          icon-class="arrow-double-right" 
          size="0.8rem"
          :class="{ 'rotated': isExpanded }" 
          class="toggle-arrow"
        />
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { tokenManager } from '@/api/token'
import { useUserStore } from '@/store/user';
import { useNavStore } from '@/store/nav';

const userStore = useUserStore();
const navStore = useNavStore();
const route = useRoute();
const router = useRouter();

// 配置项
const navItems = [
  { id: 'main', label: '主页', icon: 'home' },
  { id: 'media', label: '媒体', icon: 'media' },
  { id: 'trash', label: '回收站', icon: 'trash' },
  { id: 'setting', label: '设置', icon: 'setting' },
];

// UI 响应式状态
const activeIndex = computed(() => {
  return navItems.findIndex(item => item.id === navStore.currentTab);
});

// 页面跳转
const selectTab = (id) => {
    if (navStore.currentTab === id) {
    return;
    }

    navStore.setCurrentTab(id);
    router.push(`/${id}`);
};

// 路由守卫：确保 Pinia 状态永远跟随 URL
watch(
  () => route.path,
  (newPath) => {
    const pathKey = newPath.split('/')[1] || 'home';
    if (navItems.some(item => item.id === pathKey)) {
      navStore.setCurrentTab(pathKey);
    }
  },
  { immediate: true }
);

const hoverIndex = ref(null);
const showUserMenu = ref(false);
const userContainerRef = ref(null);
const isExpanded = ref(false);

onMounted(async () => {
    if (!userStore.userInfo) await userStore.fetchUserInfo();
    window.addEventListener('click', handleOutsideClick);
});

onUnmounted(() => window.removeEventListener('click', handleOutsideClick));

const handleOutsideClick = (e) => {
  if (userContainerRef.value && !userContainerRef.value.contains(e.target)) {
    showUserMenu.value = false;
  }
};

const handleProfile = () => { showUserMenu.value = false; router.push('/profile'); };
const handleLogout = () => { tokenManager.clearToken(); router.push('/auth/login'); };

const avatarUrl = computed(() => {
  return userStore.userInfo?.avatar;
});

const usagePercentage = computed(() => {
    const used = userStore.userInfo?.usedCapacity || 0;
    const total = userStore.userInfo?.storageCapacity || 1;
    return Math.min(Math.round((used / total) * 100), 100);
});

const storageStatusColor = computed(() => {
  if (usagePercentage.value > 90) return '#ef4444';
  if (usagePercentage.value > 75) return '#f59e0b';
  return 'linear-gradient(135deg, #6366f1, #a855f7)';
});
</script>

<style scoped>
.navbar-wrapper {
  position: fixed;
  left: 0;
  top: 50%;
  transform: translateY(-50%) translateX(calc(-100% + 24px));
  display: flex;
  align-items: center; 
  z-index: 9999;
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.navbar-wrapper.is-expanded {
  transform: translateY(-50%) translateX(20px);
}

/* 导航主体 */
.floating-dock {
  background: rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-radius: 16px;
  padding: 12px;
  box-shadow: -2px -2px 16px -2px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 40px;
  z-index: 1;
}

.main-content-area {
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 40px;
}

/* 内部触发手柄 */
.nav-trigger-handle {
  width: 24px;
  background: rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.3s;
  border-left: 1px solid rgba(255, 255, 255, 0.05);
  z-index: 0;
}

.toggle-arrow {
  color: #6366f1;
  transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.toggle-arrow.rotated {
  transform: rotate(180deg);
}

.nav-links-group {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.active-pill {
  position: absolute;
  left: 0;
  width: 48px;
  height: 48px;
  background: #6366f1;
  border-radius: 14px;
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 8px 20px -4px rgba(99, 102, 241, 0.5);
  z-index: 0;
}

.nav-button {
  position: relative;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  cursor: pointer;
  color: #94a3b8;
  z-index: 1;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.icon-container {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s;
}

.nav-button:hover {
  color: #6366f1;
}

.nav-button.active {
  color: #fff;
}


/* 悬浮气泡标签 */
.nav-label {
  position: absolute;
  left: 64px;
  background: #1e293b;
  color: #fff;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 0.8rem;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(-10px) scale(0.95);
  pointer-events: none;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 8px 16px -4px rgba(0, 0, 0, 0.3);
  z-index: 99;
}

.nav-button:hover .nav-label {
  opacity: 1;
  transform: translateX(0) scale(1);
}

/* 用户头像与弹出层 */
.user-section {
  position: relative;
  padding-bottom: 4px;
}

.avatar-wrapper {
  position: relative;
  width: 64px;
  height: 64px;
  cursor: pointer;
}

.avatar-wrapper img {
  width: 100%;
  height: 100%;
  border-radius: 14px;
  object-fit: cover;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.avatar-wrapper:hover img {
  box-shadow: 0 0 16px rgb(99, 102, 241, 0.8);
  transform: translateY(-2px);
}

.online-indicator {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 12px;
  height: 12px;
  background: #10b981;
  border: 2.5px solid #fff;
  border-radius: 50%;
}

.user-popover {
  position: absolute;
  top: -150%;
  left: 70px;
  width: 260px;
  background: #ffffff;
  border-radius: 20px;
  padding: 20px;
  box-shadow: 0 8px 32px -8px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.user-card-header {
  margin-bottom: 20px;
}

.u-name {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  color: #1e293b;
}

.u-email {
  font-size: 0.8rem;
  color: #94a3b8;
}

.storage-widget {
  background: #f8fafc;
  padding: 14px;
  border-radius: 16px;
  margin-bottom: 20px;
}

.widget-info {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  margin-bottom: 10px;
  font-weight: 600;
  color: #475569;
}

.progress-track {
  height: 8px;
  background: #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
}

.progress-thumb {
  height: 100%;
  border-radius: 10px;
  transition: width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  color: #475569;
  transition: all 0.2s;
}

.action-item:hover {
  background: #f1f5f9;
  color: #6366f1;
}

.action-item.logout:hover {
  color: #ef4444;
  background: #fff1f2;
}

/* 动画效果 */
.pop-in-enter-active { animation: pop-in 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes pop-in {
  from { opacity: 0; transform: scale(0.9) translateX(-20px); }
  to { opacity: 1; transform: scale(1) translateX(0); }
}


.text-danger {
  color: #ef4444;
}
</style>