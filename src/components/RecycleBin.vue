<template>
  <div class="recycle-bin-container">
    <div class="header">
      <div class="header-top">
        <div>回收站</div>
        <button 
          v-if="selectedIds.size > 0" 
          class="btn-batch-recover" 
          @click="handleBatchRecover"
          :disabled="isBatchRecovering"
        >
          <svg-icon icon-class="recover" size="0.9rem" />
          批量恢复 ({{ selectedIds.size }})
        </button>
      </div>
      <p class="subtitle">存放被删除的文件和目录，您可以随时恢复它们。</p>
    </div>

    <div class="list-wrapper">
      <div class="list-header">
        <div class="col-check">
          <input 
            type="checkbox" 
            :checked="isAllSelected" 
            :indeterminate="isIndeterminate"
            @change="toggleSelectAll"
          />
        </div>
        <div class="col-name">名称</div>
        <div class="col-path">原位置</div>
        <div class="col-type">类型</div>
        <div class="col-date">删除时间</div>
        <div class="col-action">操作</div>
      </div>

      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <span>加载中...</span>
      </div>

      <div v-else-if="recycleList.length === 0" class="empty-state">
        <svg-icon icon-class="empty" size="2.5rem"/>
        <p>回收站为空</p>
      </div>

      <transition-group v-else name="list" tag="div" class="list-body">
        <div 
            v-for="item in recycleList" 
            :key="item.id" 
            class="list-item"
            :class="{ 'is-selected': selectedIds.has(item.id) }"
        >
            <div class="col-check">
                <input 
                  type="checkbox" 
                  :checked="selectedIds.has(item.id)" 
                  @change="toggleSelectItem(item.id)"
                />
            </div>

            <div class="col-name">
                <svg-icon v-if="item.type === 'directory'" icon-class="folder" size="1.25rem" class="folder-icon" />
                <svg-icon v-else  icon-class="file" size="1.25rem" class="file-icon" />
                <span class="item-name" :title="item.name">{{ item.name }}</span>
            </div>

            <div class="col-path">
                <span 
                    v-if="item.path" 
                    class="path-text" 
                    :title="item.path"
                >
                    {{ item.path }}
                </span>
                <span v-else class="path-loading">获取中...</span>
            </div>
            
            <div class="col-type">
                <span :class="['type-badge', item.type]">{{ item.type === 'directory' ? '目录' : '文件' }}</span>
            </div>
            <div class="col-date">
                <div class="date-text">{{ formatDate(item.deletedAt) }}</div>
            </div>
            <div class="col-action">
                <button class="btn-recover" @click="handleRecover(item)" :disabled="item.recovering">
                    <svg-icon icon-class="recover" size="0.8rem" />
                    {{ item.recovering ? '恢复中...' : '恢复' }}
                </button>
            </div>
        </div>
      </transition-group>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { fileApi, directoryApi } from '@/api/api.js'; 
import { Toast } from '@/utils/toast'

const loading = ref(false);
const isBatchRecovering = ref(false); // 批量恢复状态
const deletedDirectories = ref([]);
const deletedFiles = ref([]);
const selectedIds = ref(new Set()); // 存储选中的 ID

// 计算属性：合并列表
const recycleList = computed(() => {
    return [...deletedDirectories.value, ...deletedFiles.value];
});

// 全选状态计算
const isAllSelected = computed(() => {
    return recycleList.value.length > 0 && selectedIds.value.size === recycleList.value.length;
});

const isIndeterminate = computed(() => {
    return selectedIds.value.size > 0 && selectedIds.value.size < recycleList.value.length;
});

// 选择逻辑
const toggleSelectItem = (id) => {
    if (selectedIds.value.has(id)) {
        selectedIds.value.delete(id);
    } else {
        selectedIds.value.add(id);
    }
};

const toggleSelectAll = () => {
    if (isAllSelected.value) {
        selectedIds.value.clear();
    } else {
        recycleList.value.forEach(item => selectedIds.value.add(item.id));
    }
};

// 格式化时间
const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(Number(timestamp));
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

// 获取数据
const fetchDeletedItems = async () => {
    loading.value = true;
    selectedIds.value.clear(); // 刷新时清除选择
    try {
        const pageable = { page: 0, size: 50 };
        const [dirRes, fileRes] = await Promise.all([
            directoryApi.queryDeletedDirectories(pageable),
            fileApi.queryDeletedFiles(pageable)
        ]);

        deletedDirectories.value = dirRes.data.rows.map(item => ({
            ...item,
            type: 'directory',
            recovering: false
        }));

        deletedFiles.value = fileRes.data.rows.map(item => ({
            ...item,
            type: 'file',
            recovering: false
        }));

        recycleList.value.forEach(item => fillPathForItem(item));
    } catch (error) {
        console.error('获取回收站数据失败:', error);
    } finally {
        loading.value = false;
    }
};

const fillPathForItem = async (item) => {
    try {
        const targetId = item.type === 'directory' ? item.id : item.directoryId;
        const res = await directoryApi.getDirectoryPath(targetId);
        item.path = res.data;
    } catch (error) {
        console.error(`获取文件 ${item.id} 的路径失败：`, error);
        item.path = '未知路径';
    }
};

// 批量恢复逻辑
const handleBatchRecover = async () => {
    if (isBatchRecovering.value) return;
    isBatchRecovering.value = true;

    const selectedItems = recycleList.value.filter(item => selectedIds.value.has(item.id));

    // 分离目录和文件
    const dirIds = selectedItems.filter(i => i.type === 'directory').map(i => i.id);
    const files = selectedItems.filter(i => i.type === 'file');

    try {
        // 恢复目录
        if (dirIds.length > 0) {
            await directoryApi.recoverDirectories(dirIds);
            deletedDirectories.value = deletedDirectories.value.filter(d => !dirIds.includes(d.id));
        }

        // 恢复文件 (按 directoryId 分组，因为 API 通常需要父目录 ID)
        if (files.length > 0) {
            const groupByDir = files.reduce((acc, file) => {
                if (!acc[file.directoryId]) acc[file.directoryId] = [];
                acc[file.directoryId].push(file.id);
                return acc;
            }, {});

            await Promise.all(
                Object.keys(groupByDir).map(dirId => 
                    fileApi.recoverFiles(groupByDir[dirId], dirId)
                )
            );
            deletedFiles.value = deletedFiles.value.filter(f => !selectedIds.value.has(f.id));
        }

        selectedIds.value.clear();
    } finally {
        isBatchRecovering.value = false;
    }
};

// 单个恢复操作
const handleRecover = async (item) => {
    if (item.recovering) return;
    item.recovering = true;
    try {
        if (item.type === 'directory') {
            await directoryApi.recoverDirectories([item.id]);
            deletedDirectories.value = deletedDirectories.value.filter(d => d.id !== item.id);
        } else {
            await fileApi.recoverFiles([item.id], item.directoryId);
            deletedFiles.value = deletedFiles.value.filter(f => f.id !== item.id);
        }
        selectedIds.value.delete(item.id);
    } catch (error) {
        console.log(error);
        Toast.error(`恢复 "${item.name}" 失败`);
        item.recovering = false;
    }
};

onMounted(() => {
    fetchDeletedItems();
});
</script>

<style scoped>
.recycle-bin-container {
  max-width: 90vw;
  margin: 0 auto;
  padding: 24px;
  background-color: #f8fafc;
  min-height: 100vh;
  font-family: Arial, Helvetica, sans-serif;
}

.header {
  margin-bottom: 24px;
}

.header div {
  font-size: 1.5rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
  color: #313541;
}

.header-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.btn-batch-recover {
    background-color: #059669;
    color: #fff;
    border: none;
    padding: 8px 16px;
    border-radius: 0.5rem;
    font-size: 0.8rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    transition: all 0.2s;
    box-shadow: 0 2px 8px rgba(5, 150, 105, 0.2);
}

.btn-batch-recover:hover {
    background-color: #047857;
}

.btn-batch-recover:disabled {
    background-color: #9ca3af;
    cursor: not-allowed;
}

.subtitle {
  font-size: 14px;
  color: #64748b;
  margin: 0;
}

.list-wrapper {
  border: 1px solid #ccc;
  box-shadow: 4px 4px 16px rgba(0, 0, 0, 0.15);
  overflow: hidden;
}

.list-header, .list-item {
    display: grid;
    grid-template-columns: 0.25fr 3fr 3fr 1fr 1fr 0.5fr;
    align-items: center;
    padding: 1rem 1.5rem;
    border-bottom: 1px solid #cdd5e0;
}

.list-header {
  background-color: #fafcff;
  font-weight: 600;
  font-size: 13px;
  color: #475569;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.list-item {
  font-size: 0.75rem;
  color: #334155;
  transition: background-color 0.2s ease;
}

.list-item.is-selected {
    background-color: #e5effd;
}

.list-item:last-child {
  border-bottom: none;
}

.col-check {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 0.5rem;
}

.col-check input[type="checkbox"] {
    width: 16px;
    height: 16px;
    cursor: pointer;
}

.col-name {
  display: flex;
  align-items: center;
  overflow: hidden;
}

.item-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-left: 0.5rem;
  padding-right: 1rem;
  font-weight: 500;
}

.col-path {
  overflow: hidden;
  display: flex;
  align-items: center;
  padding-right: 1rem;
}

.path-text {
    display: block;
    width: 100%;
    white-space: nowrap; 
    overflow: hidden; 
    text-overflow: ellipsis;
    font-size: 0.8rem;
    color: #64748b;
    cursor: pointer;
}

.path-loading {
  color: #cbd5e1;
  font-style: italic;
}

.folder-icon {
    color: #f59e0b; /* 橙黄色 */
    flex-shrink: 0;
}

.file-icon {
    color: #3b82f6; /* 蓝色 */
    flex-shrink: 0;
}

.type-badge {
    display: inline-block;
    padding: 0.25rem;
    border-radius: 0.25rem;
    box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.15);
    text-align: center;
}

.type-badge.directory {
    background-color: #fffbed;
    color: #d97706;
}

.type-badge.file {
    background-color: #e0edff;
    color: #2563eb;
}

.date-text {
    font-size: 0.8rem;
    color: #64748b;
}

/* 操作按钮 */
.col-action {
  display: flex;
  justify-content: flex-start;
}

/* 容器定位（可选，确保间距） */
.col-action {
    display: flex;
    align-items: center;
}

/* 恢复按钮基础样式 */
.btn-recover {
    border: 1px solid #f0f0f0;
    padding: 0.25rem 0.5rem;
    color: #4c555e;
    font-size: 0.8rem;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0px 0px 16px -2px rgba(0, 0, 0, 0.3);
    outline: none;
}

.btn-recover:hover:not(:disabled) {
    color: green;
}

.btn-recover:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 2px 4px rgba(67, 160, 71, 0.2);
    filter: brightness(0.9);
}

.btn-recover:disabled {
    background: #e0e0e0;
    color: #9e9e9e;
    cursor: not-allowed;
    box-shadow: none;
    opacity: 0.8;
}

@keyframes rotate {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

/* 加载与空状态 */
.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px 0;
  color: #64748b;
  box-shadow: 4px 4px 16px rgba(0, 0. 0, 0.3);
}

.empty-icon {
  width: 48px;
  height: 48px;
  color: #cbd5e1;
  margin-bottom: 12px;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 3px solid #e2e8f0;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 12px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Vue 过渡动画 */
.list-move,
.list-enter-active,
.list-leave-active {
  transition: all 0.4s ease;
}

.list-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.list-leave-to {
  opacity: 0;
  transform: translateX(40px); /* 退出时向右滑动消失 */
}

.list-leave-active {
  position: absolute; /* 确保离开的元素不占据空间，让其他元素平滑移动 */
  width: 100%;
}
</style>