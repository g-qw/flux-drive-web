<template>
  <div class="file-explorer-container">
    <div class="explorer-toolbar">
      <div class="toolbar-left">
        <PathBreadcrumb />
      </div>

      <div class="toolbar-right">
        <button class="btn-icon btn-download-tasks" @click="showDownloadTasks = !showDownloadTasks" :class="{ active: showDownloadTasks }">
            <svg-icon icon-class="download-task" size="1.25rem" />
            <span v-if="downloadTasks.length" class="task-badge">{{ downloadTasks.length }}</span>
        </button>

        <div v-if="pendingAction" class="action-status">
        <div class="status-info">
            <div class="status-icon-pulse">
            <svg-icon :icon-class="pendingAction" size="1.1rem" />
            </div>
            <span class="status-text">
            正在<span class="highlight">{{ actionLabel }}</span> 
            {{ selectedItemsCount }} 项内容
            </span>
        </div>

        <div class="action-buttons">
            <button class="btn-cancel" @click="cancelAction">取消</button>
            <button 
            class="btn-confirm" 
            @click="executeMoveOrCopy" 
            :disabled="!dirStore.currentDirId"
            >
            确认存入此处
            </button>
        </div>
        </div>
      </div>
    </div>

    <div class="browser-main">
      <div class="browser-header">
        <div class="col-select">
          <input type="checkbox" @change="toggleSelectAll" :checked="isAllSelected" />
        </div>
        <div class="col-name">名称</div>
        <div class="col-type">类型</div> 
        <div class="col-date">修改日期</div>
        <div class="col-size">大小</div>
        <div class="col-actions"></div>
      </div>

      <div class="browser-body" v-loading="dirStore.loading" @contextmenu.prevent="handleContextMenu">
        <div 
          v-for="folder in dirStore.directories" 
          :key="folder.id" 
          class="browser-row folder-row"
          :class="{
            selected: selectedDirs.includes(folder.id),
            editing: editingItemId === folder.id
          }"
          @dblclick="dirStore.enterDirectory(folder.id)"
          @mousedown="handleRowMouseDown($event, folder, 'dir')"
        >
          <div class="col-select">
            <input type="checkbox" v-model="selectedDirs" :value="folder.id" />
          </div>
          <div class="col-name">
            <svg-icon icon-class="folder" size="1.25rem" />
            <input 
              v-if="editingItemId === folder.id"
              class="name-edit-input compact-input" 
              v-model="editingName" 
              @blur="confirmRename('dir', folder)"
              @keyup.enter="(e) => e.target.blur()"
              @click.stop
              v-focus
            />
            <span v-else class="name-text text-ellipsis" :title="folder.name">{{ folder.name }}</span>
          </div>
          <div class="col-type">文件夹</div>
          <div class="col-date">{{ formatDate(folder.updatedAt) }}</div>
          <div class="col-size">{{ formatBytes(folder.size) }}</div>
          <div class="col-actions">
            <button class="btn-icon btn-edit" @click.stop="enterRenameMode(folder)">
              <svg-icon icon-class="edit" size="1.25rem"/>
            </button>
            <button class="btn-icon btn-delete" @click.stop="handleDeleteDir(folder)">
              <svg-icon icon-class="delete" size="1rem"/>
            </button>
          </div>
        </div>

        <div 
          v-for="file in dirStore.files" 
          :key="file.id" 
          class="browser-row file-row"
          :class="{ selected: selectedFiles.includes(file.id) }"
          @dblclick="enterRenameMode(file)"
          @mousedown="handleRowMouseDown($event, file, 'file')"
        >
          <div class="col-select">
            <input type="checkbox" v-model="selectedFiles" :value="file.id" />
          </div>
          <div class="col-name">
            <svg-icon :icon-class="getFileIcon(file.name)" size="1.25rem" />
            <input 
              v-if="editingItemId === file.id"
              class="name-edit-input" 
              v-model="editingName" 
              @blur="confirmRename('file', file)"
              @keyup.enter="$event.target.blur()"
              @click.stop
              v-focus
            />
            <span v-else class="name-text text-ellipsis" :title="file.name">{{ file.name }}</span>
          </div>
          <div class="col-type">{{ getFileTypeName(file.name) }}</div>
          <div class="col-date">{{ formatDate(file.updatedAt) }}</div>
          <div class="col-size">{{ formatBytes(file.size) }}</div>
          <div class="col-actions">
            <button class="btn-icon btn-download" @click="handleDownload(file)">
              <svg-icon icon-class="download" size="1.5rem" />
            </button>
            <button class="btn-icon btn-delete" @click="handleDeleteFile(file)">
              <svg-icon icon-class="delete" size="1rem" />
            </button>
          </div>
        </div>

        <div v-if="isEmpty" class="empty-state">
          <svg-icon icon-class="empty" size="2.5rem"/>
          <p>暂无内容</p>
        </div>
      </div>
    </div>

    <!-- 右键菜单 -->
    <Transition name="menu-fade">
      <div 
        v-if="menuVisible" 
        class="context-menu" 
        :style="{ top: menuPos.y + 'px', left: menuPos.x + 'px' }"
        @click.stop
      >
        <div class="menu-item" @click="handleCreateDir">
          <svg-icon icon-class="mkdir" size="1rem"/> 新建文件夹
        </div>
        
        <div class="menu-divider"></div>

        <div class="menu-item" :class="{ disabled: !hasSelection }" @click="hasSelection && onCopy()">
          <svg-icon icon-class="copy" size="1rem" /> 复制 <span class="shortcut">Ctrl+C</span>
        </div>
        <div class="menu-item" :class="{ disabled: !hasSelection }" @click="hasSelection && onCut()">
          <svg-icon icon-class="move" size="1rem" /> 剪切 <span class="shortcut">Ctrl+X</span>
        </div>
        <div class="menu-item" :class="{ disabled: !pendingAction }" @click="pendingAction && executeMoveOrCopy()">
          <svg-icon icon-class="paste" size="1rem" /> 粘贴 <span class="shortcut">Ctrl+V</span>
        </div>

        <div class="menu-divider"></div>

        <div class="menu-item" :class="{ disabled: !hasSelection }" @click="hasSelection && handleBatchDownload()">
          <svg-icon icon-class="download" size="1rem" /> 下载
        </div>

        <div class="menu-item" :class="{ disabled: !hasSelection }" @click="hasSelection && handleZipDownload()">
          <svg-icon icon-class="zip-download" size="1rem" /> ZIP下载
        </div>

        <div class="menu-item danger" :class="{ disabled: !hasSelection }" @click="hasSelection && handleBatchDelete()">
          <svg-icon icon-class="thin-delete" size="1rem" /> 删除 <span class="shortcut">Del</span>
        </div>
      </div>
    </Transition>

    <!-- 下载任务窗口 -->
    <Transition name="slide-fade">
        <div v-if="showDownloadTasks" class="download-tasks-panel">
            <div class="panel-header">
                <span>下载任务</span>
                <button @click="showDownloadTasks = false" class="close-btn">
                    <svg-icon icon-class="close" size="0.8rem" />
                </button>
            </div>
            <div class="panel-body">
                <div 
                v-for="task in downloadTasks" 
                :key="task.id" 
                class="task-item"
                :class="['status-' + task.status]"
                >
                    <div class="task-icon-wrapper">
                        <svg-icon :icon-class="task.icon" size="1rem" class="task-icon" />
                    </div>
                    <div class="task-info">
                        <div class="task-header">
                            <span class="task-name text-ellipsis">{{ task.name }}</span>
                            <span class="task-percent">{{ Math.round(task.progress) }}%</span>
                        </div>
                        <div class="task-progress-bar">
                            <div class="progress-fill" :style="{ width: task.progress + '%' }"></div>
                        </div>
                    </div>
                    <div class="task-actions">
                        <span v-if="task.status === 'error'" class="status-badge error">失败</span>
                        <span v-if="task.status === 'success'" class="status-badge success">完成</span>
                        <button v-if="task.status === 'downloading' || task.status === 'pending'" @click="cancelDownload(task)" class="action-btn cancel" title="取消">
                            <svg-icon icon-class="close" size="0.8rem" />
                        </button>
                    </div>
                </div>
                <div v-if="downloadTasks.length === 0" class="empty-tasks">暂无下载任务</div>
            </div>
        </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue';
import { useDirectoryStore } from '@/store/directory';
import { fileIconMap, fileTypeMap } from '@/store/fileTypeMap';
import { useSettingStore } from '@/store/setting'
import { fileApi, directoryApi, storageApi } from '@/api/api';
import PathBreadcrumb from '@/components/PathBreadcrumb.vue';
import { useConfirm } from '@/utils/confirm';
import Toast from '@/utils/toast';

const dirStore = useDirectoryStore();
const settingStore = useSettingStore();
const { confirm } = useConfirm();

// 右键菜单状态
const menuVisible = ref(false);
const menuPos = ref({ x: 0, y: 0 });

// 选择状态
const selectedFiles = ref([]);
const selectedDirs = ref([]);
const pendingAction = ref(null); 

// 重命名数据
const editingItemId = ref(null);    // 当前正在编辑的 ID
const editingName = ref('');        // 输入框绑定的临时名称
const originalName = ref('');       // 缓存的原始名称，用于变更检查


// 下载任务管理
const downloadTasks = ref([]);               // 所有下载任务
const showDownloadTasks = ref(false);         // 是否显示任务窗口
const maxConcurrentDownloads = 3;             // 最大并发下载数
let activeDownloads = 0;                      // 当前活跃下载数（用于控制并发）
const downloadQueue = [];                      // 等待队列
const downloadThreshold = 100 * 1024 * 1024;  // 下载阈值，大于该阈值则分块上传

const hasSelection = computed(() => selectedFiles.value.length > 0 || selectedDirs.value.length > 0);
const selectedItemsCount = computed(() => selectedFiles.value.length + selectedDirs.value.length);
const actionLabel = computed(() => pendingAction.value === 'move' ? '移动' : '复制');
const isEmpty = computed(() => !dirStore.loading && !dirStore.files.length && !dirStore.directories.length);

// 挂载全局点击监听和快捷键监听
onMounted(() => {
  window.addEventListener('click', closeMenu);
  window.addEventListener('keydown', handleGlobalKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('click', closeMenu);
  window.removeEventListener('keydown', handleGlobalKeyDown);
});

// ==================== 右键菜单操作 ====================
// 右键菜单
const handleContextMenu = (e) => {
  menuVisible.value = true;
  
  // 菜单位置计算
  let x = e.clientX;
  let y = e.clientY;
  
  nextTick(() => {
    const menuWidth = 180;
    const menuHeight = 240; // 包含分割线的预估高度
    if (x + menuWidth > window.innerWidth) x -= menuWidth;
    if (y + menuHeight > window.innerHeight) y -= menuHeight;
    menuPos.value = { x, y };
  });
};

/**
 * 处理行的鼠标按下事件 (左键/右键)
 */
const handleRowMouseDown = (e, item, type) => {
  if (!item || !item.id) return;

  // 如果正在重命名，点击行不触发选中切换
  if (editingItemId.value) return;

  const isRightClick = e.button === 2;
  const isLeftClick = e.button === 0;

  const isSelected = type === 'dir' 
    ? selectedDirs.value.includes(item.id) 
    : selectedFiles.value.includes(item.id);

  if (isLeftClick) {
      // 点击复选框时跳过
      if (e.target.type === 'checkbox') return;

    // 左键切换选中
    if (type === 'dir') {
      if (isSelected) {
        selectedDirs.value = selectedDirs.value.filter(id => id !== item.id);
      } else {
        selectedDirs.value.push(item.id);
      }
    } else {
      if (isSelected) {
        selectedFiles.value = selectedFiles.value.filter(id => id !== item.id);
      } else {
        selectedFiles.value.push(item.id);
      }
    }
  } else if (isRightClick) {
    if (!isSelected) {
      if (type === 'dir') {
        selectedDirs.value.push(item.id);
      } else {
        selectedFiles.value.push(item.id);
      }
    }
  }
};

const closeMenu = () => {
    menuVisible.value = false;
};

// 快捷键封装
const onCopy = () => { startPendingAction('copy'); closeMenu(); };
const onCut = () => { startPendingAction('move'); closeMenu(); };

// 全局快捷键监听逻辑
const handleGlobalKeyDown = (e) => {
  // 如果正在重命名（输入框获得焦点），不触发快捷键
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

  const isCtrl = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();

  if (isCtrl && key === 'c') {
    if (hasSelection.value) {
      e.preventDefault();
      onCopy();
      Toast.success('已复制到剪贴板');
    }
  } else if (isCtrl && key === 'x') {
    if (hasSelection.value) {
      e.preventDefault();
      onCut();
      Toast.success('已剪切');
    }
  } else if (isCtrl && key === 'v') {
    if (pendingAction.value) {
      e.preventDefault();
      executeMoveOrCopy();
    }
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    // 注意：有些系统 Backspace 也作为删除，这里按需使用
    if (hasSelection.value) {
      e.preventDefault();
      handleBatchDelete();
    }
  }
};

// ==================== 重命名操作 ====================

const vFocus = {
    mounted: (el) => {
        el.focus();

        // 延迟确保 DOM 更新完成
        requestAnimationFrame(() => {
            const value = el.value;
            const lastDotIndex = value.lastIndexOf('.');
            
            if (lastDotIndex > 0) {
                // 选中文件名部分（不含扩展名）
                el.setSelectionRange(0, lastDotIndex);
            } else {
                // 没有扩展名，全选
                el.select();
            }
        });
    }
};

/**
 * 进入编辑模式
 * @param {Object} item - 文件夹或文件对象
 */
const enterRenameMode = (item) => {
    editingItemId.value = item.id;
    editingName.value = item.name;
    originalName.value = item.name;
};

/**
 * 确认重命名
 * @param {string} type - 'dir' 或 'file'
 * @param {Object} item - 原始对象
 */
const confirmRename = async (type, item) => {
    const newName = editingName.value.trim();

    // 检查是否为空或未发生变化
    if (!newName || newName === originalName.value) {
        editingItemId.value = null;
        return;
    }

    // 重命名操作
    try {
        if (type === 'dir') {
            await directoryApi.renameDirectory(item.id, newName);
            dirStore.refreshDirectory(item.id);
        } else {
            await fileApi.renameFile(item.id, newName);
            dirStore.refreshFile(item.id);
        }
    } finally {
        editingItemId.value = null;
    }
};

// 全选/反选逻辑
const isAllSelected = computed(() => {
  const totalItems = dirStore.files.length + dirStore.directories.length;
  return totalItems > 0 && selectedItemsCount.value === totalItems;
});

const toggleSelectAll = (e) => {
  if (e.target.checked) {
    selectedFiles.value = dirStore.files.map(f => f.id);
    selectedDirs.value = dirStore.directories.map(d => d.id);
  } else {
    selectedFiles.value = [];
    selectedDirs.value = [];
  }
};

// ==================== 新建目录 ====================

/**
 * 生成不重复的目录名称
 * @param {String} baseName 基础名称，如 "新建文件夹"
 * @returns {String} 唯一名称
 */
const generateUniqueName = (baseName) => {
    const now = new Date();
  
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timestamp = `${year}${month}${day}_${hours}:${minutes}:${seconds}`;
    
    return `${baseName}_${timestamp}`;
};

const handleCreateDir = async () => {
    const uniqueName = generateUniqueName("新建文件夹");
    const directory = await dirStore.createAndAddDirectory(dirStore.currentDirId, uniqueName);
    enterRenameMode(directory);
};

// --- 批量移动/复制逻辑 ---
const startPendingAction = (type) => {
  pendingAction.value = type;
};

const cancelAction = () => {
  pendingAction.value = null;
  selectedFiles.value = [];
  selectedDirs.value = [];
};

const executeMoveOrCopy = async () => {
  const targetId = dirStore.currentDirId;
  try {
    if (pendingAction.value === 'move') {
        if (selectedFiles.value.length) await fileApi.moveFiles(selectedFiles.value, targetId);
        if (selectedDirs.value.length) await directoryApi.moveDirectories(selectedDirs.value, targetId);
    } else {
        if (selectedFiles.value.length) await fileApi.copyFiles(selectedFiles.value, targetId);
        if(selectedDirs.value.length) Toast.warning('暂不支持复制目录');    
    }
    await dirStore.refreshCurrent();
    cancelAction();
  } catch (e) { console.error("操作失败", e); }
};

// ==================== 删除操作 ====================
const handleDeleteFile = async (file) => {
    await confirm({
        title: '删除文件夹',
        message: `确定删除文件 "${file.name}"？`,
        type: 'warning'
    });

    dirStore.deleteFiles([file.id]);

    Toast.success(`删除文件 "${file.name}" 成功`);
};

const handleDeleteDir = async (dir) => {
    await confirm({
        title: '删除文件夹',
        message: `确定删除目录 "${dir.name}" 及其所有内容吗？`,
        type: 'warning'
    });

    dirStore.deleteDirectories([dir.id]);

    Toast.success(`删除目录 "${dir.name}" 成功`);
};

const handleBatchDelete = async () => {
    await confirm({
        title: '批量删除',
        message: `确定要删除选中的 ${selectedItemsCount.value} 项内容吗？`,
        type: 'warning'
    });

    if (selectedFiles.value.length) await dirStore.deleteFiles(selectedFiles.value);
    if (selectedDirs.value.length) await dirStore.deleteDirectories(selectedDirs.value);
    selectedFiles.value = [];
    selectedDirs.value = [];
};


// ==================== 下载操作 ====================
const handleDownload = async (file) => {
    // 检查是否已有相同文件的任务
    if (downloadTasks.value.some(t => t.id === file.id && t.status !== 'completed')) {
        Toast.warning(`文件 "${file.name}" 已在下载队列中`);
        return;
    }

    const task = {
        id: file.id,
        name: file.name,
        size: file.size,
        icon: getFileIcon(file.name),
        progress: 0,
        status: 'pending',
        downloadedBytes: 0,
        abortController: new AbortController(),
    };
    downloadTasks.value.push(task);

    // 如果并发未满，立即执行；否则加入队列
    if (activeDownloads < maxConcurrentDownloads) {
        activeDownloads++;
        await startDownloadTask(task, file);
    } else {
        downloadQueue.push({ task, file });
    }
};

const startDownloadTask = async (task, file) => {
    task.status = 'downloading';
    try {
        if (task.isZip) {
            // 接入 ZIP 下载执行器
            await executeZipDownload(task);
        } else {
                if (file.size < downloadThreshold) { // 100MB
                    await normalDownload(task, file);
                } else {
                    await chunkedDownload(task, file);
                }
        }

        task.status = 'success';
        task.progress = 100;
    } catch (error) {
        task.status = 'error';
        console.error('下载失败', error);
        Toast.error(`下载 ${file.name} 失败`);
    } finally {
        activeDownloads--;
    
        // 从队列中取出下一个任务
        if (downloadQueue.length > 0 && activeDownloads < maxConcurrentDownloads) {
            const next = downloadQueue.shift();
            activeDownloads++;
            startDownloadTask(next.task, next.file);
        }
    }
};

// 普通下载
const normalDownload = async (task, file) => {
    const response = await storageApi.downloadFile(file.id, task);
        
    const data = response.data || response;
    const headers = response.headers || {};

    // 创建 Blob
    const contentType = headers['content-type'] || 'application/octet-stream';
    const blob = new Blob([data], { type: contentType });

    // 获取文件名
    let fileName = file.name;

    // 执行下载弹出
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = url;
    link.setAttribute('download', fileName);
    
    document.body.appendChild(link);
    link.click();

    // 清理
    setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }, 100);
};

const chunkedDownload = async (task, file) => {
    const chunkSize = settingStore.downloadChunkSize;
    const concurrency = settingStore.downloadConcurrency || 4; // 并发数

    const totalSize = file.size;
    const totalChunks = Math.ceil(totalSize / chunkSize);
    
    // 预先创建一个等长的数组，用于按索引存放 ArrayBuffer，保证最后合并顺序正确
    const chunks = new Array(totalChunks); 
    let completedChunks = 0;

    // 准备所有分块的任务索引
    const chunkIndices = Array.from({ length: totalChunks }, (_, i) => i);

    const downloadChunk = async (index) => {
        // 检查任务是否已被取消
        if (task.abortController.signal.aborted) return;

        const start = index * chunkSize;
        const end = Math.min(start + chunkSize - 1, totalSize - 1);

        try {
            const response = await storageApi.downloadPart(file.id, start, end, {
                signal: task.abortController.signal,
                responseType: 'arraybuffer' // 确保获取的是原始数据
            });

            // 将下载的数据放入对应索引位置（实现乱序下载，顺序存放）
            chunks[index] = response.data;
            
            // 更新进度
            completedChunks++;
            task.downloadedBytes += response.data.byteLength;
            task.progress = Math.floor((completedChunks / totalChunks) * 100);
            
            console.log(`分块 ${index + 1}/${totalChunks} 下载完成`);
        } catch (error) {
            if (error.name === 'AbortError') {
                console.log('下载已取消');
            } else {
                throw error; // 抛出错误由外层 catch 捕获
            }
        }
    };

    // 并发控制执行器
    const runPool = async () => {
        const workers = [];
        // 只要队列里还有索引，且没被取消，就继续开启新任务
        while (chunkIndices.length > 0 && !task.abortController.signal.aborted) {
            if (workers.length < concurrency) {
                const index = chunkIndices.shift();
                const worker = downloadChunk(index).then(() => {
                    // 任务完成后从执行池中移除自己
                    workers.splice(workers.indexOf(worker), 1);
                });
                workers.push(worker);
            } else {
                await Promise.race(workers);
            }
        }
        // 等待最后一批任务全部完成
        await Promise.all(workers);
    };

    try {
        await runPool();

        if (task.abortController.signal.aborted) {
            throw new Error('Download aborted');
        }

        // 合并 Blob
        const mergedBlob = new Blob(chunks, { type: file.contentType || 'application/octet-stream' });
        const url = window.URL.createObjectURL(mergedBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        return true;
    } catch (error) {
        console.error('并发下载失败:', error);
        throw error; // 抛回给 startDownloadTask 处理状态
    }
};

// 批量下载
const handleBatchDownload = async () => {
    const fileIds = selectedFiles.value;
    for (const id of fileIds) {
        const file = dirStore.files.find(f => f.id === id);
        if (file) await handleDownload(file);
    }
    closeMenu();
};

// ZIP 打包下载
const handleZipDownload = async () => {
    const fileIds = selectedFiles.value;
    const totalSize = selectedFiles.value.reduce((acc, file) => {return acc + (file.size || 0) }, 0);
    if (!fileIds || fileIds.length === 0) {
        Toast.warning("请先选择要下载的文件");
        return;
    }

    // 创建任务对象
    const taskName = `archive_${new Date().getTime()}.zip`;
    const task = {
        id: 'zip_' + Date.now(), // 生成一个临时 ID
        name: taskName,
        size: totalSize,
        icon: getFileIcon('zip'),
        progress: 0,
        status: 'pending',
        downloadedBytes: 0,
        abortController: new AbortController(),
        isZip: true, // 标记为 ZIP 任务
        fileIds: [...fileIds] // 存储需要打包的 ID 列表
    };
    downloadTasks.value.push(task);

    if (activeDownloads < maxConcurrentDownloads) {
        activeDownloads++;
        await startDownloadTask(task, { name: taskName, isZip: true });
    } else {
        downloadQueue.push({ task, file: { name: taskName, isZip: true } });
    }

    closeMenu();
    selectedFiles.value = [];
};

const executeZipDownload = async (task) => {
    const response = await storageApi.downloadFilesAsZip(task.fileIds, {
        signal: task.abortController.signal,
        onDownloadProgress: (progressEvent) => {
            if (progressEvent.total) {
                task.size = progressEvent.total;
                task.downloadedBytes = progressEvent.loaded;
                task.progress = Math.floor((progressEvent.loaded / progressEvent.total) * 100);
            }
        }
    });

    const data = response.data || response;
    const blob = new Blob([data], { type: 'application/zip' });

    let fileName = task.name || `archive_${new Date().getTime()}.zip`; 
    const headers = response.headers;
    const contentDisposition = headers?.['content-disposition'] || headers?.['Content-Disposition'];

    console.log(headers);

    if (contentDisposition) {
        // 优先匹配 filename* (RFC 6266)，它能完美处理中文和特殊字符
        const starMatch = contentDisposition.match(/filename\*=utf-8''([^;'\n]*)/i);
        if (starMatch && starMatch[1]) {
            fileName = decodeURIComponent(starMatch[1]);
        } else {
            // 兜底匹配普通的 filename
            const regMatch = contentDisposition.match(/filename="?([^;'"\n]*)"?/i);
            if (regMatch && regMatch[1]) {
                fileName = decodeURIComponent(regMatch[1]);
            }
        }
        
        // 同步更新任务列表中的名称
        task.name = fileName; 
    }

    // 触发下载弹出
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }, 100);

    Toast.success(`打包下载 "${fileName}" 成功`);
};

// 取消下载
const cancelDownload = (task) => {
  if (task.abortController) {
    task.abortController.abort();
  }
  // 从队列中移除该任务（如果是等待状态）
  const queueIndex = downloadQueue.findIndex(item => item.task.id === task.id);
  if (queueIndex > -1) downloadQueue.splice(queueIndex, 1);
  // 从任务列表中移除或标记
  const taskIndex = downloadTasks.value.findIndex(t => t.id === task.id);
  if (taskIndex > -1) downloadTasks.value.splice(taskIndex, 1);
};

// ==================== 辅助函数 ====================
const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
};

const getFileIcon = (name) => {
    const parts = name.split('.');
    if (parts.length < 2 || (parts.length === 2 && parts[0] === '')) return 'other';
    const ext = '.' + parts.pop().toLowerCase();
    return fileIconMap.get(ext) || 'other';
};

const getFileTypeName = (name) => {
    const parts = name.split('.');
    if (parts.length < 2 || (parts.length === 2 && parts[0] === '')) return 'other';
    const ext = '.' + parts.pop().toLowerCase();
    return fileTypeMap.get(ext) || 'other';
};

/**
 * 格式化日期：处理后端返回的毫秒级时间戳
 * @param {number|string} timestamp - 毫秒级时间戳
 * @returns {string} 格式化后的日期字符串，格式：yyyy-MM-dd HH:mm:ss
 */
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
</script>

<style scoped>
/* --- 容器布局 --- */
.file-explorer-container {
    /* 品牌色 - 采用更鲜活的蓝色 */
    --p-50: #eff6ff;
    --p-100: #dbeafe;
    --p-200: #bfdbfe;
    --p-300: #93c5fd;
    --p-400: #60a5fa;
    --p-500: #3b82f6;
    --p-600: #2563eb;
    --p-700: #1d4ed8;
  
    /* 中性色 - 增加冷色调偏移，显得更高级 */
    --slate-50: #f8fafc;
    --slate-100: #f1f5f9;
    --slate-200: #e2e8f0;
    --slate-300: #cbd5e1; 
    --slate-400: #94a3b8;
    --slate-500: #64748b;
    --slate-600: #475569;
    --slate-900: #0f172a;

    background: #ffffff;
    border-radius: 1rem;
    display: flex;
    flex-direction: column;
    max-height: 100%;
    box-shadow: 0 0px 8px -2px rgb(0, 0, 0, 0.3);
    color: var(--slate-900);
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
    border: 1px solid var(--slate-200);
}

.explorer-toolbar {
  height: 64px;
  padding: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--slate-100);
  z-index: 20;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-download-tasks {
    position: relative;
    margin-right: 1rem;
    width: 2.5rem;
    height: 2.5rem;
}

.btn-download-tasks:hover {
    background-color: #fff;
    color: var(--p-500);
    transform: translateY(-2px);
}

.task-badge {
    position: absolute;
    bottom: 0.25rem;
    right: 0.25rem;
    font-weight: bold;
    font-size: 0.7rem;
    color: rgb(0, 128, 0);
}

/* 操作状态条 (剪切/复制模式) */
.action-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid var(--p-200);
  padding: 6px 8px 6px 20px;
  border-radius: 12px;
  box-shadow: 
    0 4px 6px -1px rgba(0, 0, 0, 0.05), 
    0 10px 15px -3px rgba(59, 130, 246, 0.1);
  animation: actionSlideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes actionSlideIn {
  from { transform: translateY(-12px) scale(0.95); opacity: 0; }
  to { transform: translateY(0) scale(1); opacity: 1; }
}

.status-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-icon-pulse {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: var(--p-100);
  color: var(--p-600);
  border-radius: 8px;
  animation: pulseOpacity 2s infinite ease-in-out;
}

@keyframes pulseOpacity {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(0.95); }
}

.status-text {
  font-size: 0.9rem;
  color: var(--slate-600);
  font-weight: 400;
}

.status-text .highlight {
  color: var(--p-600);
  font-weight: 600;
  margin: 0 2px;
}

/* 右侧按钮组 */
.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 取消按钮：文字链感 */
.btn-cancel {
  background: transparent;
  border: none;
  color: var(--slate-500);
  font-size: 0.85rem;
  font-weight: 500;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s;
}

.btn-cancel:hover {
  background: var(--slate-100);
  color: var(--slate-900);
}

/* 确认按钮：主动作感 */
.btn-confirm {
  background: var(--p-500);
  color: white;
  border: none;
  padding: 8px 18px;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);
}

.btn-confirm:hover:not(:disabled) {
  background: var(--p-600);
  box-shadow: 0 4px 16psx rgba(37, 99, 235, 0.3);
  transform: translateY(-1px);
}

.btn-confirm:active:not(:disabled) {
  transform: translateY(0);
}

.btn-confirm:disabled {
  background: var(--slate-200);
  color: var(--slate-400);
  cursor: not-allowed;
  box-shadow: none;
}

/* 目录浏览区域 */
.browser-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden; 
  min-height: 0; 
}

.browser-header, .browser-row {
  display: grid;
  grid-template-columns: 40px 5fr 1.25fr 1fr 0.5fr 0.5fr;
  padding: 0 24px;
  align-items: center;
}

.browser-header {
  position: sticky;
  top: 0;
  height: 48px;
  background: var(--slate-50);
  border-bottom: 1px solid var(--slate-100);
  font-size: 12px;
  font-weight: 600;
  color: var(--slate-400);
  letter-spacing: 0.05em;
  z-index: 10;
  flex-shrink: 0;
}

.browser-body {
  flex: 1;
  overflow-y: auto;
  overflow-x: auto;
  padding-bottom: 8px;
}

.browser-body::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

.browser-body::-webkit-scrollbar-track {
  background: transparent;
  border-radius: 4px;
}

.browser-body::-webkit-scrollbar-thumb {
  background-color: var(--p-200); 
  border-radius: 4px;
  border: 1px solid transparent; 
  background-clip: content-box;
}

.browser-row {
  height: 3.5rem;
  transition: all 0.2s;
  cursor: pointer;
}

.browser-row.editing {
  background: var(--p-50);
}

.browser-row:hover {
  background: var(--slate-50);
}

.browser-row.selected {
    background: var(--p-100);
}

input[type="checkbox"] {
  width: 0.8rem;
  height: 0.8rem;
  border-radius: 6px;
  accent-color: var(--p-500);
  cursor: pointer;
  border: 2px solid var(--slate-200);
}

.col-name, .col-type, .col-date, .col-size {
  font-size: 0.8rem;
  color: var(--slate-600);
}

.col-name {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.name-text, .name-edit-input {
  font-size: 0.9rem;
  color: var(--slate-500);
}

.name-text {
  padding-right: 1rem;
}

.text-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.name-edit-input {
    border: 1px solid rgba(44, 107, 189, 0.3);
    background: #fff;
    width: 90%;
    padding: 4px 8px;
    outline: none;
    z-index: 5;
    transition: all 0.2s;
    animation: editAppear 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.name-edit-input.compact-input {
  max-width: 20rem;
}

.name-edit-input:focus {
  animation: softPulse 2.5s infinite ease-in-out;
}

@keyframes editAppear {
  from { opacity: 0; transform: scale(0.98); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes softPulse {
  0%, 100% {
    box-shadow: 
      0 0 0 1px rgba(59, 130, 246, 0.3),
      0 0 2px 2px rgba(59, 130, 246, 0.1);
  }
  50% {
    box-shadow: 
      0 0 0 1px rgba(59, 130, 246, 0.6),
      0 0 12px 8px rgba(59, 130, 246, 0.25);
  }
}

/* --- 操作按钮组 --- */
.col-actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.browser-row:hover .col-actions {
  opacity: 1;
}

.btn-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--slate-600);
    background: transparent;
    border: none;
    cursor: pointer;
    transition: all 0.2s;
}

.btn-edit:hover {
    color: rgb(51, 131, 223);
}

.btn-download:hover {
    color: rgb(64, 145, 64);
}

.btn-delete:hover {
    color: rgb(224, 112, 112);
}

/* --- 空状态与复选框 --- */
.empty-state {
    margin-top: 100px;
    text-align: center;
    color: var(--slate-500);
    filter: grayscale(1);
}

.empty-state p {
    color: var(--slate-500);
    font-size: 1rem;
}

/* --- 右键菜单样式 --- */
.context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 180px;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(16px) saturate(180%);;
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  box-shadow: 
    0 10px 15px -3px rgba(0, 0, 0, 0.1),
    0 4px 6px -2px rgba(0, 0, 0, 0.05),
    0 0 0 1px rgba(0, 0, 0, 0.02);
  padding: 6px;
  animation: menuFadeIn 0.2s cubic-bezier(0, 0, 0.2, 1);
}

@keyframes menuShow {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

.menu-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    font-size: 0.8rem;
    color: var(--slate-700);
    cursor: pointer;
    border-radius: 8px;
    transition: all 0.15s;
}

/* 禁用状态 */
.menu-item.disabled {
  opacity: 0.5;
  pointer-events: none;
  cursor: not-allowed;
  filter: grayscale(1);
}

.menu-item:hover:not(.disabled) {
  background: var(--p-50);
  color: var(--p-600);
}

.menu-item.danger:hover:not(.disabled) {
  background: #fff1f2;
  color: #e11d48;
}

.menu-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
  margin: 4px 8px;
}

.shortcut {
  margin-left: auto;
  font-size: 0.9rem;
  color: var(--slate-600);
  font-family: monospace;
}

/* 确保容器能触发键盘事件 */
.file-explorer-container:focus {
    outline: none;
}

/* 菜单淡入动画 */
.menu-fade-enter-active,
.menu-fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.menu-fade-enter-from,
.menu-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}

/** 下载 */
.download-tasks-panel {
  position: absolute;
  top: 70px;
  right: 24px;
  width: 30rem;
  max-height: 480px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 16px;
  box-shadow: 8px 8px 32px -8px rgba(0, 0, 0, 0.3);
  z-index: 100;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.panel-header {
    padding: 0.5rem 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--slate-200)
}

.panel-header span {
    font-size: 0.9rem;
    font-weight: bold;
    color: var(--slate-600);
}

.close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.05);   
    color: #64748b;
    line-height: 1;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
}

.close-btn:hover {
  background-color: #fee2e2; 
  color: #ef4444;
  transform: rotate(90deg);
}

.close-btn:active {
  transform: scale(0.9) rotate(90deg);
}

.panel-body {
  flex: 1;
  overflow-y: auto;
  max-height: 350px;
}

.panel-body::-webkit-scrollbar {
  width: 4px;
}

.panel-body::-webkit-scrollbar-track {
  background: transparent;
}

.panel-body::-webkit-scrollbar-thumb {
  background: var(--slate-300);
  border-radius: 10px;
  transition: background 0.3s;
}

.panel-body:hover::-webkit-scrollbar-thumb {
  background: var(--slate-400);
}

.task-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem;
  padding-right: 0;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  background: transparent;
}

.task-icon-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
}

.task-icon {
  flex-shrink: 0;
  color: var(--slate-500);
}

.task-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.task-name {
  font-size: 0.9rem;
  font-weight: 500;
  color: #334155;
}

.task-percent {
  font-size: 0.75rem;
  font-family: monospace;
  font-weight: 600;
  color: #64748b;
}

/* 进度条基础 */
.task-progress-bar {
  height: 6px;
  background: #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
  position: relative;
}

.progress-fill {
  height: 100%;
  background-color: var(--slate-300);
  border-radius: 8px;
  transition: width 0.3s ease, background-color 0.3s ease;
  position: relative;
}

/* --- 状态样式差异化 --- */

/* 下载中：蓝色 + 动画 */
.status-downloading .progress-fill {
  background: linear-gradient(90deg, #3b82f6, #60a5fa);
}
.status-downloading .progress-fill::after {
  content: "";
  position: absolute;
  top: 0; left: 0; bottom: 0; right: 0;
  background-image: linear-gradient(
    -45deg, 
    rgba(255,255,255,0.2) 25%, 
    transparent 25%, 
    transparent 50%, 
    rgba(255,255,255,0.2) 50%, 
    rgba(255,255,255,0.2) 75%, 
    transparent 75%, 
    transparent
  );
  background-size: 20px 20px;
  animation: move-stripes 2s linear infinite;
}

/*  成功：绿色 */
.status-success .progress-fill {
  background: #10b981 !important;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.2);
}
.status-success .task-icon-wrapper {
  background: #ecfdf5;
  color: #10b981;
}

/* 失败：红色 */
.status-error .progress-fill {
  background: #ef4444 !important;
}
.status-error .task-name {
  color: #ef4444;
}
.status-error .task-icon-wrapper {
  background: #fef2f2;
  color: #ef4444;
}

.status-pending .progress-fill {
  background: var(--slate-200);
}

/* 状态标签 */
.status-badge {
  font-size: 0.7rem;
  padding: 2px 8px;
  border-radius: 20px;
  font-weight: 600;
  white-space: nowrap;
}


.status-badge.success {
  background: #d1fae5;
  color: #065f46;
  border: 1px solid #10b981;
}

.status-badge.error {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #ef4444;
}

/* 取消按钮优化 */
.action-btn.cancel {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: #f1f5f9;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.action-btn.cancel:hover {
  background: #ffedeb;
  color: #ef4444;
}

/* 条纹动画 */
@keyframes move-stripes {
  from { background-position: 0 0; }
  to { background-position: 40px 0; }
}

/* 滑动动画 */
.slide-fade-enter-active, .slide-fade-leave-active {
  transition: all 0.2s ease;
}
.slide-fade-enter-from, .slide-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.empty-tasks {
    padding: 1rem 0;
    font-size: 0.8rem;
    color: var(--slate-400);
    text-align: center;
}
</style>