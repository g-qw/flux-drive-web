<template>
  <div class="gallery-container" ref="containerRef">
    <div v-if="mediaStore.resolvedImages.length === 0" class="gallery-loading-overlay">
        <div class="modern-spinner"></div>
        <span>正在构建画廊...</span>
    </div>

    <div v-if="mediaStore.resolvedImages.length > 0" class="image-row-grid">
        <div 
            v-for="img in mediaStore.resolvedImages" 
            :key="img.id" 
            class="img-card"
            @click="openViewer(img)"
        >
            <div class="img-inner-wrapper">
                <img 
                    :src="img.displayUrl" 
                    :alt="img.name"
                    loading="lazy"
                    @error="handleImgError"
                />
                <div class="img-overlay">
                    <span class="img-name">{{ img.name }}</span>
                </div>
            </div>
        </div>
    </div>

      <div ref="loadMoreRef" class="load-more-container">
        <div v-if="mediaStore.loading && mediaStore.resolvedImages.length > 0" class="infinite-loader">
            <div class="loader-dots">
                <span></span><span></span><span></span>
            </div>
          <span class="loading-text">正在加载更多内容....</span>
        </div>
        
        <div v-else-if="!mediaStore.hasMore && mediaStore.resolvedImages.length > 0" class="end-of-gallery">
          <div class="end-line"></div>
          <div class="end-content">
            <svg-icon icon-class="end" size="1.25rem"/>
            <span>已经到底啦，没有更多图片了</span>
          </div>
          <div class="end-line"></div>
        </div>
      </div>

      <div v-if="!mediaStore.loading && mediaStore.resolvedImages.length === 0" class="empty-state-modern">
        <div class="empty-icon-wrapper">
          <svg-icon icon-class="empty" size="4rem"/>
        </div>
        <h3>空空如也</h3>
        <p>暂时没有找到图片资源</p>
      </div>

      <Transition name="fade">
        <div v-if="viewer.visible" class="image-viewer-overlay" @click.self="closeViewer">
          <div class="viewer-toolbar">
            <div class="viewer-info">
              <span class="viewer-filename">{{ viewer.activeItem?.name }}</span>
              <span class="viewer-count">{{ viewer.activeIndex + 1 }} / {{ mediaStore.resolvedImages.length }}</span>
            </div>
            <div class="toolbar-actions">
              <button @click="zoomIn" title="放大 (Wheel Up)"><svg-icon icon-class="zoom-in" size="1.2rem"/></button>
              <button @click="resetZoom" title="1:1 复原">1:1</button>
              <button @click="zoomOut" title="缩小 (Wheel Down)"><svg-icon icon-class="zoom-out" size="1.2rem"/></button>
              <button class="close-btn" @click="closeViewer"><svg-icon icon-class="close" size="1.2rem"/></button>
            </div>
          </div>

          <div class="viewer-main-container">
            <button 
              class="nav-btn prev" 
              @click="prevImage" 
              :disabled="viewer.activeIndex === 0"
            >
              <svg-icon icon-class="arrow-left" size="1.5rem"/>
            </button>

            <div class="viewer-content" @wheel.prevent="handleWheel">
              <img 
                :key="viewer.activeItem?.id"
                :src="viewer.activeItem?.originalUrl" 
                :style="{ transform: `scale(${viewer.scale})` }"
                class="viewer-image"
                alt="Preview"
              />
            </div>

            <button 
              class="nav-btn next" 
              @click="nextImage" 
              :disabled="viewer.activeIndex === mediaStore.resolvedImages.length - 1"
            >
              <svg-icon icon-class="arrow-right" size="1.5rem"/>
            </button>
          </div>
        </div>
      </Transition>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, onUnmounted, nextTick} from 'vue';
import { useMediaStore } from '@/store/media';

const mediaStore = useMediaStore();
const loadMoreRef = ref(null);
let observer = null; // 存放观察器实例


watch(() => mediaStore.currentType, () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

const initObserver = () => {
    observer = new IntersectionObserver((entries) => {
        const target = entries[0];
        if (target.isIntersecting && !mediaStore.loading && mediaStore.hasMore) {
            handleAutoLoad();
        }
    }, {
        rootMargin: '100px', // 提前 200px 触发加载，提升用户体验
        threshold: 0.1 // 元素至少 10% 可见时触发
    });

    if (loadMoreRef.value) {
        observer.observe(loadMoreRef.value);
    }
};

let isCalling = false;
const handleAutoLoad = async () => {
    // 再次确认状态，双重保险防止并发请求
    if (isCalling || mediaStore.loading || !mediaStore.hasMore) return;
    
    isCalling = true;
    try {
        await mediaStore.loadImages();
    } finally {
        // 延迟释放锁，给 DOM 渲染留出时间，防止连续触发
        setTimeout(() => {
            isCalling = false;
        }, 500); 
    }
};

onMounted(async () => {
    // 初始化首屏
    mediaStore.initImages();
    window.addEventListener('keydown', handleKeydown);

    await nextTick();

    initObserver();
});

onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown);
    document.body.style.overflow = '';

    if (observer) {
        observer.disconnect();
    }
});

// 图片预览
const viewer = reactive({
    visible: false,
    activeItem: null,
    activeIndex: -1,
    scale: 1,
    minScale: 0.2,
    maxScale: 5,
    step: 0.15
});

// 打开预览
const openViewer = (img) => {
    const index = mediaStore.resolvedImages.findIndex(item => item.id === img.id);
    viewer.activeIndex = index;
    viewer.activeItem = img;
    viewer.scale = 1;
    viewer.visible = true;
    document.body.style.overflow = 'hidden'; // 禁止背景滚动
};

// 关闭预览
const closeViewer = () => {
    viewer.visible = false;
    document.body.style.overflow = '';
};

// 缩放逻辑
const zoomIn = () => {
    if (viewer.scale < viewer.maxScale) viewer.scale += viewer.step;
};

const zoomOut = () => {
    if (viewer.scale > viewer.minScale) viewer.scale -= viewer.step;
};

const resetZoom = () => {
    viewer.scale = 1;
};

// 滚轮缩放
const handleWheel = (e) => {
    if (e.deltaY < 0) {
        zoomIn();
    } else {
        zoomOut();
    }
};

// 切换图片
const prevImage = () => {
    if (viewer.activeIndex > 0) {
        viewer.activeIndex--;
        viewer.activeItem = mediaStore.resolvedImages[viewer.activeIndex];
        resetZoom();
    }
};

// 预览切换下一页
const nextImage = () => {
    if (viewer.activeIndex < mediaStore.resolvedImages.length - 1) {
        viewer.activeIndex++;
        viewer.activeItem = mediaStore.resolvedImages[viewer.activeIndex];
        resetZoom();

        // 预加载触发
        if (viewer.activeIndex > mediaStore.resolvedImages.length - 3) {
            mediaStore.loadNextImagePage();
        }
    }
};

// 键盘支持
const handleKeydown = (e) => {
    if (!viewer.visible) return;
    switch (e.key) {
        case 'Escape': closeViewer(); break;
        case 'ArrowLeft': prevImage(); break;
        case 'ArrowRight': nextImage(); break;
    }
};

const handleImgError = (e) => {
    e.target.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mN8+R8AAnkB9X908Y8AAAAASUVORK5CYII=';
};
</script>

<style scoped>
.gallery-container {
  width: 100%;
  box-sizing: border-box;
  padding: 2vh 0;
}

/* 全局加载遮罩 */
.gallery-loading-overlay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  gap: 15px;
  color: #64748b;
  font-size: 0.9rem;
}

/* 现代旋转器 */
.modern-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #f1f5f9;
  border-top: 3px solid #6366f1;
  border-radius: 50%;
  animation: spin 0.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.image-row-grid {
    min-height: 60vh;
    display: flex;
    flex-wrap: wrap;
    gap: 0;
    width: 100%;
}

.image-row-grid::after {
  content: "";
  flex-grow: 999;
}

.img-card {
  flex-grow: 1; 
  height: 20vh;
  position: relative;
  background: #f8fafc;
  overflow: hidden;
  cursor: pointer;
}

@media (max-width: 900px) { .img-card { height: 200px; } }
@media (max-width: 600px) { .img-card { height: 150px; } }

.img-inner-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
}

.img-card img {
  width: 100%;
  height: 100%;
  object-fit: cover; 
  display: block;
  transition: opacity 0.5s ease-in-out;
  z-index: 2;
}

.img-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.8) 0%, transparent 30%);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 12px;
  
  /* 关键：重置遮罩内的行高，防止受父级 line-height: 0 影响 */
  line-height: 1.5; 
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
  z-index: 2; /* 确保在图片之上 */
}

.img-card:hover .img-overlay {
  opacity: 1;
}

.img-name {
  color: rgba(255, 255, 255, 0.8); 
  font-size: 0.8rem; 
  font-weight: 400;
  margin: 0;
  width: 100%;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
  padding: 0 4px;
}

.load-more-container {
  min-height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.infinite-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.loader-dots {
  display: flex;
  gap: 6px;
}

.loader-dots span {
  width: 10px;
  height: 10px;
  background-color: #6366f1;
  border-radius: 50%;
  animation: dot-pulse 1.5s infinite ease-in-out;
}

.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }

@keyframes dot-pulse {
  0%, 100% { transform: scale(0.5); opacity: 0.3; }
  50% { transform: scale(1.1); opacity: 1; }
}

.loader-text {
  font-size: 0.8rem;
  color: #6366f1;
  font-weight: 500;
  letter-spacing: 1px;
}

/* 底部“到底了”样式 */
.end-of-gallery {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 5rem;
  padding-bottom: 1rem;
  gap: 20px;
  width: 80%;
  margin: 0 auto;
}

.end-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, transparent, #e2e8f0, transparent);
}

.end-content {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #a5b1c0;
  font-size: 0.9rem;
  white-space: nowrap;
}

/* 空状态样式 */
.empty-state-modern {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 100px 20px;
  text-align: center;
}

.empty-icon-wrapper {
  margin-bottom: 20px;
  opacity: 0.5;
  filter: grayscale(1);
}

.empty-state-modern h3 {
  color: #334155;
  margin: 0 0 8px 0;
  font-size: 1.2rem;
}

.empty-state-modern p {
  color: #94a3b8;
  font-size: 0.9rem;
}

/* 预览器 Overlay 样式 */
.image-viewer-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
}

/* 新增导航与信息样式 */
.viewer-info {
  display: flex;
  flex-direction: column;
}

.viewer-count {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.5);
}

.viewer-toolbar {
  height: 60px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 25px;
  color: white;
  background: rgba(255, 255, 255, 0.05);
}

.toolbar-actions {
  display: flex;
  gap: 10px;
}

.toolbar-actions button {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: white;
  padding: 8px 15px;
  border-radius: 8px;
  cursor: pointer;
  transition: 0.2s;
}

.toolbar-actions button:hover {
  background: rgba(255, 255, 255, 0.3);
}

.close-btn:hover {
  background-color: #e05c5c !important;
}

.viewer-main-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  position: relative;
}

.viewer-content {
  flex: 1;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden; /* 缩放由 scale 处理，容器隐藏溢出 */
}

.viewer-image {
  max-width: 85%;
  max-height: 85vh;
  object-fit: contain;
  /* 使用 ease-out 让缩放更轻快 */
  transition: transform 0.15s ease-out; 
  user-select: none;
  -webkit-user-drag: none;
}

.nav-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #ccc;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  z-index: 10;
}

.nav-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.3);
  font-size: 1.25rem;
  color: white;
  transform: scale(1.25);
}

.nav-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 动画 */
.fade-enter-active .viewer-image {
  animation: zoom-in 0.3s ease-out;
}

@keyframes zoom-in {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}
</style>