<template>
  <li class="tree-node">
    <div 
      class="node-row" 
      :class="{ 'is-active': isCurrentDir }"
      @click="handleNodeClick"
    >
      <span 
        class="chevron-wrapper" 
        :class="{ 'is-expanded': node.isExpanded, 'is-leaf': !hasChildren }"
        @click.stop="toggleExpand"
      >
        <template v-if="!node.isLoading">
          <svg-icon icon-class="arrow-right" size="0.8rem" />
        </template>
        <template v-else>
          <div class="loading-spinner"></div>
        </template>
      </span>

      <span class="icon-box">
        <svg-icon icon-class="folder" size="1.1rem" />
      </span>
      
      <span class="node-label" :title="node.name">{{ node.name }}</span>
    </div>

    <transition name="expand">
      <ul v-if="node.isExpanded && node.children?.length" class="sub-tree">
        <tree-item 
          v-for="child in node.children" 
          :key="child.id" 
          :node="child" 
        />
      </ul>
    </transition>
  </li>
</template>

<script setup>
import { computed } from 'vue';
import { useDirectoryStore } from '@/store/directory';

const props = defineProps({ node: { type: Object, required: true } });
const dirStore = useDirectoryStore();

const isCurrentDir = computed(() => dirStore.currentDirId === props.node.id);
const hasChildren = computed(() => props.node.children?.length > 0 || props.node.childrenIds?.length > 0);

const toggleExpand = () => dirStore.toggleNode(props.node.id);

const handleNodeClick = async () => {
    if (!props.node.isExpanded) dirStore.toggleNode(props.node.id);
    dirStore.enterDirectory(props.node.id);
};
</script>

<style scoped>
.tree-node {
  --p-primary: #3b82f6;
  --p-bg-hover: #e0ebff;
  --p-text-main: #64748b; 
  --p-text-muted: #94a3b8;
  --p-line: #e2e8f0;
  
  list-style: none;
  user-select: none;
}

.node-row {
  position: relative;
  display: flex;
  align-items: center;
  padding: 8px 12px;
  margin: 2px 8px;
  cursor: pointer;
  color: var(--p-text-main);
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  gap: 8px;
}

/* 悬停状态：平滑的背景切换 */
.node-row:hover {
  background: var(--p-bg-hover);
}

/* 激活状态：移除侧边粗线条，改用背景色+文字加粗 */
.node-row.is-active {
  color: var(--p-primary);
  font-weight: 600;
}

.chevron-wrapper {
  width: 1.25rem;
  height: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.25s ease;
  color: var(--p-text-muted);
}

.chevron-wrapper:hover {
  color: var(--p-text-main);
  background: rgba(0, 0, 0, 0.04);
  border-radius: 4px;
}

.chevron-wrapper.is-expanded {
  transform: rotate(90deg);
}

.chevron-wrapper.is-leaf {
  visibility: hidden;
}

.icon-box {
  display: flex;
  align-items: center;
  color: var(--p-primary);
  opacity: 0.85;
}

.node-label {
  font-size: 0.9rem;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.sub-tree {
  margin-left: 21px;
  padding-left: 0;
  border-left: 1px solid var(--p-line);
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.25s ease-out;
  overflow: hidden;
  max-height: 500px;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
  transform: translateX(-5px);
}

/* 加载动画微调 */
.loading-spinner {
  width: 10px;
  height: 10px;
  border: 1.5px solid var(--p-text-muted);
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>