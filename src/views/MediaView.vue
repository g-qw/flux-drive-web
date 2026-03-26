<template>
  <div class="media-layout">
    <NavBar />

    <div class="main-wrapper">
      <header class="media-header">
        <div class="header-content">
          <div class="title-section">
            <h1>我的媒体库</h1>
            <p class="subtitle">{{ currentCategoryName }} 资源管理</p>
          </div>
          
          <div class="category-pills">
            <button 
              v-for="tab in categories" 
              :key="tab.id"
              class="pill-item"
              :class="{ active: currentType === tab.id }"
              @click="changeCategory(tab.id)"
            >
              <svg-icon :icon-class="tab.icon" />
              <span>{{ tab.name }}</span>
            </button>
          </div>
        </div>
      </header>

      <main class="content-canvas">
        <transition name="page-fade" mode="out-in">
          <div :key="currentType" class="view-container">
            <component 
              :is="currentView" 
              @refresh="fetchFiles"
            />
          </div>
        </transition>
      </main>
    </div>

    <div v-if="loading" class="modern-loader">
      <div class="shimmer-loader"></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import NavBar from '@/components/NavBar.vue';
import ImageGallery from '@/components/ImageGallery.vue';
import VideoGallery from '@/components/VideoGallery.vue';
import AudioGallery  from '@/components/AudioGallery.vue';
import DocumentGallery from '@/components/DocumentGallery.vue';
import { useMediaStore } from '@/store/media'

const mediaStore = useMediaStore();
const { currentType, currentCategoryName} = storeToRefs(mediaStore);

// 计算当前应显示的组件
const categories = [
  { id: 'image', name: '相册', icon: 'image', component: ImageGallery },
  { id: 'video', name: '视频', icon: 'video', component: VideoGallery },
  { id: 'audio', name: '音乐', icon: 'music', component: AudioGallery },
  { id: 'document', name: '文档', icon: 'document', component: DocumentGallery },
];

const currentView = computed(() => {
    return categories.find(c => c.id === currentType.value)?.component;
});

// 处理分类切换
const changeCategory = (id) => {
    if (id === currentType.value) {
        return;
  }

  currentType.value = id;
};
</script>

<style scoped>
/* 基础布局与背景增强 */
.media-layout {
  display: flex;
  min-height: 100vh;
  background-color: #f8fafc;
  /* 增强的渐变背景，加入更柔和的色彩 */
  background-image: 
    radial-gradient(at 0% 0%, rgba(99, 102, 241, 0.08) 0px, transparent 55%),
    radial-gradient(at 100% 100%, rgba(168, 85, 247, 0.08) 0px, transparent 55%),
    linear-gradient(to bottom, transparent, #f1f5f9);
  position: relative;
}

/* 装饰性背景纹理 - 可选 */
.media-layout::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image: radial-gradient(#e2e8f0 0.8px, transparent 0.8px);
  background-size: 24px 24px;
  opacity: 0.3;
  pointer-events: none;
}

.main-wrapper {
  flex: 1;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  z-index: 1;
}

/* 头部样式：增加对比度与间距 */
.media-header {
  padding-top: 1rem;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center; /* 改为居中对齐 */
  max-width: 1400px;
  margin: 0 auto;
}

.title-section h1 {
  font-size: 2.5rem; /* 更大胆的字号 */
  font-weight: 800;
  color: #0f172a;
  margin: 0;
  letter-spacing: -1px;
  background: linear-gradient(135deg, #1e293b 0%, #475569 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.subtitle {
  color: #64748b;
  margin-top: 8px;
  font-size: 1rem;
  font-weight: 500;
}

/* 分类胶囊：极致毛玻璃与悬浮感 */
.category-pills {
  display: flex;
  gap: 8px;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(20px) saturate(180%);
  padding: 8px;
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 1);
  box-shadow: 4px 4px 16px -4px rgba(0, 0, 0, 0.3);
}

.pill-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 24px;
  border-radius: 18px;
  border: none;
  background: transparent;
  cursor: pointer;
  color: #64748b;
  font-weight: 600;
  font-size: 0.95rem;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 激活态：靛蓝色深度优化 */
.pill-item.active {
  background: #6366f1;
  color: #ffffff;
  box-shadow: 0 10px 20px -5px rgba(99, 102, 241, 0.4);
  transform: translateY(-1px);
}

.pill-item:hover:not(.active) {
  background: rgba(99, 102, 241, 0.2);
  color: #4f46e5;
  transform: translateY(-1px);
}

.pill-item:active {
  transform: scale(0.95);
}

.content-canvas {
  margin: 0 auto;
}

/* 页面切换动画：向下滑入更高级 */
.page-fade-enter-from {
  opacity: 0;
  transform: translateY(20px);
}
.page-fade-enter-active {
  transition: all 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.page-fade-leave-to {
  opacity: 0;
  transform: scale(0.98);
}
.page-fade-leave-active {
  transition: all 0.3s ease-in;
}

/* 现代加载器：环形渐变 */
.modern-loader {
  position: fixed;
  inset: 0 0 0 80px;
  background: rgba(248, 250, 252, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.shimmer-loader {
  width: 48px;
  height: 48px;
  border: 4px solid #e2e8f0;
  border-left-color: #6366f1;
  border-radius: 50%;
  animation: spin 0.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 响应式适配 */
@media (max-width: 1024px) {
  .header-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 32px;
  }
  
  .category-pills {
    overflow-x: auto;
    padding: 6px;
    -ms-overflow-style: none; /* IE/Edge */
    scrollbar-width: none; /* Firefox */
  }
  
  .category-pills::-webkit-scrollbar {
    display: none; /* Chrome/Safari */
  }
}

@media (max-width: 640px) {
  .main-wrapper { padding-left: 0; } /* 移动端导航通常在底部或隐藏 */
  .media-header { padding: 40px 20px 20px 20px; }
  .content-canvas { padding: 0 20px 40px 20px; }
  .title-section h1 { font-size: 1.8rem; }
}
</style>