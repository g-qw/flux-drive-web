Gemini
<template>
  <nav class="breadcrumb-wrapper">
    <div class="breadcrumb-icon">
      <svg-icon icon-class="path" color="#606266" size="1.1em" />
    </div>

    <div class="breadcrumb-container" ref="scrollContainer">
      <div 
        v-for="(node, index) in breadcrumb" 
        :key="node.id"
        class="breadcrumb-item"
        :class="{ 'is-last': index === breadcrumb.length - 1 }"
      >
        <span v-if="index > 1" class="separator">/</span>

        <div 
          class="dir-node" 
          @click="handleNavigate(node, index)"
          :title="node.name"
        >
          <span class="node-name">{{ node.name || '/' }}</span>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue';
import { storeToRefs } from 'pinia';
import { useDirectoryStore } from '@/store/directory';

const dirStore = useDirectoryStore();
const { breadcrumb } = storeToRefs(dirStore);
const scrollContainer = ref(null);

// 处理跳转逻辑
const handleNavigate = async (node, index) => {
  // 如果点击的是当前目录，则不触发跳转（或改为刷新）
  if (index === breadcrumb.value.length - 1) {
    await dirStore.refreshCurrent();
    return;
  }
  await dirStore.enterDirectory(node.id);
};

// 自动滚动到最右侧 (当路径变长时)
watch(() => breadcrumb.value.length, () => {
  nextTick(() => {
    if (scrollContainer.value) {
      scrollContainer.value.scrollTo({
        left: scrollContainer.value.scrollWidth,
        behavior: 'smooth'
      });
    }
  });
});
</script>

<style scoped>
.breadcrumb-wrapper {
  display: flex;
  align-items: center;
  padding: 8px 24px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #eef0f2;
  overflow: hidden;
}

.breadcrumb-icon {
  display: flex;
  align-items: center;
  margin-right: 12px;
  flex-shrink: 0;
}

.breadcrumb-container {
  display: flex;
  align-items: center;
  overflow-x: auto;
  white-space: nowrap;
  /* 隐藏滚动条但保留功能 */
  scrollbar-width: none; 
  -ms-overflow-style: none;
}

.breadcrumb-container::-webkit-scrollbar {
  display: none;
}

.breadcrumb-item {
  display: flex;
  align-items: center;
  animation: slide-in 0.3s ease-out;
}

.dir-node {
  position: relative;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  color: #64748b;
  font-size: 14px;
  font-weight: 400;
}

.dir-node:hover {
  background-color: #edf2f7;
  color: #007aff;
}

/* 最后一个节点的特殊样式 */
.breadcrumb-item.is-last .dir-node {
  color: #0f172a;
  cursor: default;
}

.breadcrumb-item.is-last .dir-node:hover {
  background-color: transparent;
  color: #007aff;
}

.separator {
  margin: 0 4px;
  color: #c0c4cc;
  font-size: 14px;
  user-select: none;
}

/* 动画效果 */
@keyframes slide-in {
  from {
    opacity: 0;
    transform: translateX(-10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

/* 装饰性下划线效果 */
.dir-node::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 0;
  height: 1px;
  background-color: #007aff;
  transition: all 0.3s ease;
  transform: translateX(-50%);
}

.dir-node:not(.is-last):hover::after {
  width: 70%;
}
</style>