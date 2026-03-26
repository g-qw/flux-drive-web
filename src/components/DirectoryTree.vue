<template>
  <div class="directory-tree-container">
    <div v-if="dirStore.loading && !treeData.length" class="loading-overlay">
        <div class="dot-loader">
            <span></span>
            <span></span>
            <span></span>
        </div>
    </div>
    
    <ul class="tree-root">
      <tree-item 
        v-for="node in treeData" 
        :key="node.id" 
        :node="node" 
      />
    </ul>
  </div>
</template>

<script setup>
import { storeToRefs } from 'pinia'
import { useDirectoryStore } from '@/store/directory'
import TreeItem from '@/components/TreeItem.vue';

const dirStore = useDirectoryStore();
const { treeData } = storeToRefs(dirStore);
</script>

<style scoped>
.directory-tree-container {
    --primary-gradient: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
    --glass-bg: rgba(255, 255, 255, 0.4);
    --glass-blur: blur(12px);

    position: relative;
    min-height: 50vh;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 8px;
    overflow: hidden;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
}

.dot-loader {
  display: flex;
  gap: 6px;
}

.dot-loader span {
  width: 8px;
  height: 8px;
  background: var(--primary-gradient);
  border-radius: 50%;
  display: inline-block;
  animation: dot-pulse 1.4s infinite ease-in-out both;
}

.dot-loader span:nth-child(1) { animation-delay: -0.32s; }
.dot-loader span:nth-child(2) { animation-delay: -0.16s; }

@keyframes dot-pulse {
  0%, 80%, 100% { 
    transform: scale(0);
    opacity: 0.3;
  } 
  40% { 
    transform: scale(1.0);
    opacity: 1;
  }
}

.tree-root {
  list-style: none;
  padding: 0;
  margin: 0;
}
</style>