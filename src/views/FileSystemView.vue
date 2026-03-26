<template>
  <div class="file-system-container">
    <Navbar />

    <aside class="sidebar" :style="{ width: sidebarWidth + 'px' }">
      <div class="sidebar-content">
        <DirectoryTree />
      </div>
    </aside>

    <div 
      class="resizer" 
      :class="{ 'is-resizing': isResizing }"
      @mousedown="startResizing"
    ></div>

    <main class="main-content">
      <section class="content-body">
        <FileExplorer />

        <div class="upload-wrapper" v-if="store.currentDirId">
          <div class="upload-toggle-header" @click="isUploadVisible = !isUploadVisible">
            <div class="toggle-info">
              <svg-icon 
                icon-class="expand" 
                class="arrow-icon"
                :class="{ 'rotated': isUploadVisible }" 
              />
              <span>{{ isUploadVisible ? '收起上传面板' : '展开上传面板' }}</span>
            </div>
          </div>
          
          <transition name="expand">
            <div v-show="isUploadVisible" class="upload-content-area">
              <UploadPanel :directory-id="store.currentDirId" />
            </div>
          </transition>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Navbar from '@/components/NavBar.vue';
import DirectoryTree from '@/components/DirectoryTree.vue';
import FileExplorer from '@/components/FileExplorer.vue';
import UploadPanel from '@/components/UploadPanel.vue';
import { useDirectoryStore } from '@/store/directory';

const store = useDirectoryStore();
const isUploadVisible = ref(false);

onMounted(() => {
    store.initFileSystem();
});

// --- 拖动逻辑 ---
const sidebarWidth = ref(260); // 初始宽度
const isResizing = ref(false);

// 鼠标移动处理：计算并设置新宽度
const handleMouseMove = (e) => {
  if (!isResizing.value) return;
  
  // 限制拖动范围：最小 150px，最大不超过屏幕宽度的 40%
  const newWidth = e.clientX;
  if (newWidth > 150 && newWidth < window.innerWidth * 0.5) {
    sidebarWidth.value = newWidth;
  }
};

// 停止拖动：移除全局监听并恢复样式
const stopResizing = () => {
  isResizing.value = false;
  document.body.style.cursor = 'default';
  document.body.style.userSelect = 'auto';
  
  window.removeEventListener('mousemove', handleMouseMove);
  window.removeEventListener('mouseup', stopResizing);
};

// 开始拖动：挂载全局监听以确保拖动流畅
const startResizing = () => {
  isResizing.value = true;
  // 改变鼠标指针并禁止文本选中，防止拖动干扰
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';

  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', stopResizing);
};

// 组件卸载时清理监听器
onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove);
  window.removeEventListener('mouseup', stopResizing);
});

</script>

<style scoped>
.file-system-container {
  display: flex;
  width: 100%;
  min-height: 100%;
  min-height: 100vh;
  background-color: #f4f7f9;
  overflow: hidden;
  color: #2c3e50;
  align-items: stretch; 
}

.sidebar {
  min-width: 15vw;
  background-color: #ffffff;
  border: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding-top: 1.5rem;
}

.sidebar-content::-webkit-scrollbar {
  display: none;
}

.resizer {
    position: relative;
    cursor: ew-resize;
    width: 4px;
    cursor: col-resize;
    z-index: 10;
}

.resizer::before {
  content: "";
  position: absolute;
  left: -50%;
  top: 0;
  width: 1px;
  height: 100%;
  background-color: #437cd8;
  opacity: 0;
  transform: scaleY(0);
  transform-origin: center;
  transition: 
    transform 0.4s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.3s ease,
    box-shadow 0.3s ease,
    background-color 0.3s ease;
}

.resizer:hover::before {
  opacity: 1;
  transform: scaleY(1);
}

.resizer.is-resizing::before {
  opacity: 1;
  transform: scaleY(1);
  box-shadow: 0 0 16px 4px rgb(77, 133, 223, 0.3);
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background-color: #f8fafc;
  overflow-y: auto;
}

.content-body {
  width: 100%;
  display: flex;
  flex-direction: column;
  padding: 1rem;
  gap: 20px;
  flex: 1;  /* 占满主内容区剩余高度，内容溢出时由父级滚动 */
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
}

:deep(.file-explorer-container) {
  flex: 1;
  min-height: 0;
  min-width: 0;
}

.upload-wrapper {
  flex-shrink: 0;
  width: 100%;
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  overflow: hidden;
  box-shadow: 4px 4px 16px -4px rgba(0, 0, 0, 0.2);
}

.upload-toggle-header {
  padding: 8px 0;
  cursor: pointer;
  display: flex;
  justify-content: center; 
  align-items: center;
  background-color: #ffffff;
  transition: background-color 0.2s;
  user-select: none;
  border-bottom: 1px solid #f1f5f9;
}

.toggle-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  font-size: 0.8rem;
  color: #64748b;
  transition: color 0.2s;
}

.upload-toggle-header:hover .toggle-info {
  color: #437cd8;
}

.arrow-icon {
  transform: rotate(0deg); 
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.arrow-icon.rotated {
  transform: rotate(180deg);
}

.upload-section {
  flex-shrink: 0;
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 2rem 1rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
}

/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 3px;
}
</style>