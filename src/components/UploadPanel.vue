<template>
  <div class="modern-upload-wrapper" ref="uploadCardRef">
    <div 
      class="upload-card" 
      :class="{ 
        'is-dragover': isDragOver, 
        'is-disabled': isDisabled,
        'has-files': fileList.length > 0 
      }"
      @dragover.prevent="onDragOver"
      @dragleave.prevent="onDragLeave"
      @drop.prevent="onDrop"
    >
      <form class="upload-form" @submit.prevent="handleUpload">
        <transition name="fade-slide" mode="out-in">
          <div v-if="uploadStatus === 'uploading'" key="select" class="drop-zone-content">
            <div class="icon-box">
              <svg-icon icon-class="upload" size="1.5em" />
            </div>
            <div class="text-group">
              <p class="main-label">点击或拖拽文件至此处</p>
              <p class="sub-label">支持多文件上传，单个文件上限 5GB</p>
            </div>
            <input 
              type="file" 
              id="upload-input" 
              multiple 
              @change="onFileChange"
              :disabled="isDisabled"
            />
          </div>

          <div v-else-if="uploadStatus === 'ready'" key="ready" class="drop-zone-content">
            <div class="icon-box success">
              <svg-icon icon-class="submit" size="1.5em" />
            </div>
            <div class="text-group">
              <p class="main-label">已选择 {{ fileList.length }} 个项目</p>
              <p class="sub-label">文件已准备就绪，点击下方按钮开始上传</p>
            </div>
            <button type="submit" class="submit-trigger-btn" :disabled="isDisabled">
              <span>确认上传</span>
            </button>
          </div>
        </transition>
      </form>
    </div>
  </div>

  <transition name="list-expand">
      <div class="file-list-container" v-show="fileList.length > 0">
        <div class="list-header">
          <span class="count-tag">待处理队列 ({{ fileList.length }})</span>
          <button class="reset-action" @click="resetUpload" type="button">
            <svg-icon icon-class="reset" size="1.1em" />
            <span>重新选择</span>
          </button>
        </div>

        <div class="files-scroll-area">
          <div v-for="file in fileList" :key="file.id" class="file-item-row">
            <svg-icon :icon-class=getFileIcon(file.name) size="1.25rem" />
            <div class="file-main-info">
              <div class="info-row">
                <span class="name" :title="file.name">{{ file.name }}</span>
                <span class="size">{{ formatBytes(file.size) }}</span>
              </div>
              <div class="progress-section">
                <div class="bar-bg">
                  <div class="bar-fill" :style="{ width: file.progress + '%' }"></div>
                </div>
                <span class="num">{{ file.progress }}%</span>
              </div>
            </div>
            <button class="delete-btn" @click="removeFile(file.id)" v-if="file.progress === 0">
              <svg-icon icon-class="file-delete" size="1.2em" />
            </button>
          </div>
        </div>
      </div>
    </transition>
</template>

<script setup>
import { ref, nextTick } from 'vue';
import { storeToRefs } from 'pinia';
import { storageApi } from '@/api/api';
import { Toast } from '@/utils/toast';
import { fileIconMap } from '@/store/fileTypeMap';
import { useSettingStore } from '@/store/setting'


const props = defineProps({
  directoryId: { 
    type: String, 
    required: true,
    validator: (value) => typeof value === 'string'
  }
});

const settingStore = useSettingStore();

// 上传配置
const { uploadConcurrency, uploadChunkSize } = storeToRefs(settingStore);
const LARGE_FILE_THRESHOLD = 100 * 1024 * 1024; // 100MB 阈值

const uploadCardRef = ref(null);
const isDragOver = ref(false);
const isDisabled = ref(false);
const uploadStatus = ref('uploading');
const fileList = ref([]);

const onDragOver = () => { if (!isDisabled.value) isDragOver.value = true; };
const onDragLeave = () => { isDragOver.value = false; };

const onDrop = (e) => {
    isDragOver.value = false;
    if (isDisabled.value) return;
    const files = e.dataTransfer.files;
    if (files.length > 0) processFiles(files);
};

const onFileChange = (e) => {
    const files = e.target.files;
    if (files.length > 0) processFiles(files);
};

const processFiles = (files) => {
    const newFiles = Array.from(files)
        .map(file => ({
            id: Math.random().toString(36).substr(2, 9),
            name: file.name,
            size: file.size,
            progress: 0,
            raw: file
        }));
    fileList.value = [...fileList.value, ...newFiles];
    uploadStatus.value = 'ready';

    nextTick(() => {
        scrollToUpload();
    });
};

const scrollToUpload = () => {
    // 寻找最近的滚动容器
    const element = document.querySelector('.upload-wrapper');
    if (element) {
        element.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' // 滚动到上传区域顶部对齐
        });
    }
};
const removeFile = (id) => {
    fileList.value = fileList.value.filter(f => f.id !== id);
    if (fileList.value.length === 0) resetUpload();
};

const resetUpload = () => {
    fileList.value = [];
    uploadStatus.value = 'uploading';
    isDisabled.value = false;
};

const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const getFileIcon = (name) => {
    const parts = name.split('.');
    if (parts.length < 2 || (parts.length === 2 && parts[0] === '')) return 'other';
    const ext = '.' + parts.pop().toLowerCase();
    return fileIconMap.get(ext) || 'other';
};

const handleUpload = async () => {
    if (fileList.value.length === 0) return;
    isDisabled.value = true;

    // 分流：大文件走分块，小文件走批量
    const largeFiles = fileList.value.filter(f => f.size > LARGE_FILE_THRESHOLD);
    const smallFiles = fileList.value.filter(f => f.size <= LARGE_FILE_THRESHOLD);

    // 准备异步任务队列
    const tasks = [];

    // 处理大文件分块上传
    largeFiles.forEach(fileItem => {
        tasks.push(performMultipartUpload(fileItem).catch(err => {
            fileItem.progress = 0; // 失败重置进度
            console.error(`${fileItem.name} 上传失败:`, err);
            Toast.error(`${fileItem.name} 分块上传失败`);
        }));
    });

    // 处理小文件批量上传
    if (smallFiles.length > 0) {
        tasks.push(performBatchUpload(smallFiles));
    }

    await Promise.allSettled(tasks);
    Toast.success("上传处理完成");
};

/**
 * 批量上传（100MB以下）
 * @param {Array} smallFileItems - 小文件对象数组
 */
const performBatchUpload = async (smallFileItems) => {
    const rawFiles = smallFileItems.map(item => item.raw);
    
    // 一次性提交所有小文件
    const res = await storageApi.uploadFiles(
        props.directoryId, 
        rawFiles, 
        (percent) => {
            // 整体上传进度映射到每个小文件上
            smallFileItems.forEach(item => { item.progress = percent; });
        }
    );

    // 处理后端返回的明细结果
    if (Array.isArray(res.data)) {
        res.data.forEach(result => {
            const targetFile = smallFileItems.find(f => f.name === result.filename);
            if (targetFile) {
                if (result.success) {
                    targetFile.progress = 100;
                } else {
                    targetFile.progress = 0; // 上传失败进度清零
                    Toast.error(`${result.filename} 上传失败: ${result.errorMsg}`);
                }
            }
        });
    }
};

/**
 * 分块上传逻辑 (100MB以上)
 */
const performMultipartUpload = async (fileItem) => {
    const file = fileItem.raw;
    const totalChunks = Math.ceil(file.size / uploadChunkSize);

    // 初始化上传任务
    const resp = await storageApi.initMultipartUpload(
        props.directoryId,
        file.name,
        file.size,
        file.type || 'application/octet-stream'
    );
    const uploadId = resp.data;

    // 准备分片索引队列 [0, 1, 2, ..., totalChunks - 1]
    const queue = Array.from({ length: totalChunks }, (_, i) => i);
    let completedCount = 0;

    // 定义并发执行器 (Worker)
    const uploadWorker = async () => {
        while (queue.length > 0) {
            // 获取当前要处理的分片索引
            const i = queue.shift();
            if (i === undefined) break;

            const start = i * uploadChunkSize;
            const end = Math.min(file.size, start + uploadChunkSize);
            const chunk = file.slice(start, end);

            try {
                // 调用接口上传分片。注意：后端 partNumber 通常从 1 开始
                await storageApi.uploadPart(uploadId, i + 1, chunk);

                // 更新进度条 (按已完成的块数计算)
                completedCount++;
                fileItem.progress = Math.round((completedCount / totalChunks) * 100);
            } catch (err) {
                // 如果某个分片失败，将其重新推入队列尝试重试
                queue.push(i); 
                console.error(` "${fileItem.name}" 的分片 ${i + 1} 上传失败:`, err);
                throw err; // 抛出错误以中断整个上传任务
            }
        }
    };

    // 根据并发度启动多个 Worker
    // 这会同时开启 CONCURRENCY 个“管道”去消耗队列
    const workers = Array.from({ length: uploadConcurrency }, uploadWorker);

    try {
        // 等待所有管道执行完毕
        await Promise.all(workers);

        // 合并并完成上传
        await storageApi.multipartUploadComplete(uploadId);
        fileItem.progress = 100;
    } catch (err) {
        console.error(`分块上传 "${fileItem.name}" 过程中发生错误:`, err);
    }
};
</script>

<style scoped>
:where(.modern-upload-wrapper, .file-list-container) {
    --p-color: #3e71df;
    --p-light: #eff6ff;
    --bg-main: #ffffff;
    --bg-hover: #f1f5f9;
    --border-strong: #94a3b8;
    --border-item: #cfddee;
    --text-title: #0f172a;
    --text-body: #475569;
    --progress-bg: #e1e8f0;
    --progress-fill: rgb(0, 160, 0);
}

.modern-upload-wrapper {
    max-width: 500px;
    margin: 1.2rem auto;
    font-family: 'Inter', -apple-system, system-ui, sans-serif;
}

/* 核心上传卡片 */
.upload-card {
    position: relative;
    background: var(--bg-main);
    border: 2px dotted var(--border-strong);
    border-radius: 1rem;
    transition: all 0.25s ease-in-out;
    overflow: hidden;
}

.upload-card:hover {
    border-color: var(--p-color);
    background-color: var(--bg-hover);
    border-style: dashed;
    transform: translateY(-2px);
}

.upload-card.is-dragover {
    border-color: var(--p-color);
    background-color: var(--p-light);
    border-style: solid;
    transform: scale(1.02);
}

.drop-zone-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 1rem 1rem;
    gap: 1.2rem;
    min-height: 150px;
}

#upload-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    z-index: 10;
}

.icon-box {
    width: 48px;
    height: 48px;
    background: var(--bg-hover);
    color: var(--p-color);
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s;
}

.upload-card:hover .icon-box {
    background: white;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
}

.icon-box.success {
    background: #dcfce7;
    color: #16a34a;
}

.text-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
}

.main-label {
    font-size: 1rem;
    font-weight: 500;
    color: var(--text-title);
    margin: 0;
}

.sub-label {
    font-size: 0.8rem;
    color: var(--text-body);
    margin: 0;
}

.submit-trigger-btn {
    position: relative;
    z-index: 20; /* 确保在 input 之上 */
    background: var(--p-color);
    color: white;
    border: none;
    padding: 0.5rem 2rem;
    border-radius: 0.5rem;
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
}

.submit-trigger-btn:hover {
    background: #325ed4;
    transform: scale(1.05);
}

.file-list-container {
    margin-top: 1.5rem;
    background: #ffffff;
    border: 1px solid var(--border-item);
    border-radius: 18px;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
    overflow-y: auto;
}

.list-header {
    padding: 1.1rem 1.5rem;
    background: #f8fafc;
    border-bottom: 1px solid var(--border-item);
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.count-tag {
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--text-title);
    letter-spacing: 0.5px;
}

.reset-action {
    background: white;
    border: 1px solid var(--border-strong);
    color: var(--text-body);
    padding: 6px 14px;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    transition: all 0.2s;
}

.reset-action:hover {
    background: #fee2e2;
    border-color: #f87171;
    color: #dc2626;
}

.file-item-row {
    display: flex;
    align-items: center;
    padding: 1.2rem 1.5rem;
    gap: 1.2rem;
    border-bottom: 1px solid #f1f5f9;
}

.file-item-row:last-child { border-bottom: none; }

.file-main-info { flex: 1; min-width: 0; }

.info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.info-row .name {
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--text-title);
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-right: 15px;
}

.info-row .size { 
    font-size: 0.8rem; 
    color: var(--text-body); 
    font-weight: 500; 
    min-width: 50px;
    text-align: left;
}

/* 进度条强化 */
.progress-section {
    display: flex;
    align-items: center;
    gap: 12px;
}

.bar-bg {
    flex: 1;
    height: 8px;
    background: var(--progress-bg);
    border-radius: 10px;
    overflow: hidden;
}

.bar-fill {
    height: 100%;
    background: var(--progress-fill);
    border-radius: 10px;
    transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.progress-section .num {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-title);
    min-width: 50px;
    text-align: left;
}

.delete-btn {
    background: none;
    border: none;
    color: #94a3b8;
    cursor: pointer;
    padding: 8px;
    border-radius: 50%;
    transition: all 0.2s;
}

.delete-btn:hover { 
    color: #ef4444; 
    background: #fee2e2;
    transform: rotate(90deg);
}

/* 动画效果 */
.fade-slide-enter-active, .fade-slide-leave-active { transition: all 0.3s ease; }
.fade-slide-enter-from { opacity: 0; transform: translateY(15px); }
.fade-slide-leave-to { opacity: 0; transform: translateY(-15px); }

.list-expand-enter-active { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes slideUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
}
</style>