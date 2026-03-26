<template>
  <div class="doc-gallery">
    <header class="gallery-header">
      <h3>我的文档</h3>
      <span class="count">{{ mediaStore.resolvedDocuments.length }} 个文件</span>
    </header>

    <div class="doc-list">
      <div 
        v-for="doc in mediaStore.resolvedDocuments" 
        :key="doc.id" 
        class="doc-card"
        @click="handleDocClick(doc)"
      >
        <div class="doc-icon-wrapper">
          <svg-icon :icon-class="getFileIcon(doc.name)" />
        </div>

        <div class="doc-content">
          <div class="doc-name" :title="doc.name">{{ doc.name }}</div>
          <div class="doc-meta">
            <span class="doc-size">{{ formatBytes(doc.size) || '未知大小' }}</span>
            <span class="dot">·</span>
            <span class="doc-date">{{ doc.updatedAt }}</span>
          </div>
        </div>
      </div>

      <div ref="loadMoreRef" class="load-more-container">
        <div v-if="mediaStore.loading && mediaStore.resolvedDocuments.length > 0" class="infinite-loader">
            <div class="loader-dots">
                <span></span><span></span><span></span>
            </div>
          <span class="loading-text">正在加载更多内容....</span>
        </div>
        
        <div v-else-if="!mediaStore.hasMore && mediaStore.resolvedDocuments.length > 0" class="end-of-gallery">
          <div class="end-line"></div>
          <div class="end-content">
            <svg-icon icon-class="end" size="1.25rem"/>
            <span>已经到底啦，没有更多文档了</span>
          </div>
          <div class="end-line"></div>
        </div>
      </div>

      <div v-if="!mediaStore.loading && mediaStore.resolvedDocuments.length === 0" class="empty-state-modern">
        <div class="empty-icon-wrapper">
          <svg-icon icon-class="empty" size="4rem"/>
        </div>
        <h3>空空如也</h3>
        <p>暂时没有找到文档资源</p>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showPreview" class="preview-overlay" @click.self="closePreview">
          <div class="preview-modal">
            <div class="preview-header">
              <h4 class="preview-title" :title="previewTitle">{{ previewTitle }}</h4>
              <button class="close-btn" @click="closePreview" title="关闭">×</button>
            </div>
            <div class="preview-body">
              <div v-if="isPreviewLoading" class="preview-loading">
                <div class="loader-dots">
                  <span></span><span></span><span></span>
                </div>
                <span class="loading-text">正在读取文件...</span>
              </div>
              <pre v-else class="preview-text"><code>{{ previewContent }}</code></pre>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick} from 'vue';
import { useMediaStore } from '@/store/media';
import { fileIconMap } from '@/store/fileTypeMap';

const mediaStore = useMediaStore();
const loadMoreRef = ref(null);
let observer = null; // 存放观察器实例

// 预览功能相关的状态
const showPreview = ref(false);
const previewTitle = ref('');
const previewContent = ref('');
const isPreviewLoading = ref(false);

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
        await mediaStore.loadDocuments();
    } finally {
        // 延迟释放锁，给 DOM 渲染留出时间，防止连续触发
        setTimeout(() => {
            isCalling = false;
        }, 500); 
    }
};

/**
 * 允许前端直接预览的文本类 MIME 类型白名单
 */
const textMimeTypes = new Set([
    // --- 基础与文档 ---
    'text/plain',
    'text/html',
    'text/css',
    'text/csv',
    'text/markdown',
    'application/rtf',

    // --- 结构化数据与配置 ---
    'application/json',
    'application/ld+json',
    'application/manifest+json', // Web App Manifest
    'application/xml',
    'text/xml',
    'application/xhtml+xml',
    'image/svg+xml',             // SVG 也是文本（XML）
    'text/yaml',                 // 常用
    'application/x-yaml',        // 常用
    'text/x-toml',               // TOML
    'text/x-properties',         // .properties (Java/Spring)
    'text/x-ini',                // .ini 配置

    // --- 编程语言 (常用/通用) ---
    'application/javascript',
    'text/javascript',
    'application/typescript',
    'text/x-typescript',
    'application/x-sh',          // Shell
    'text/x-shellscript',
    'application/x-python',      // Python
    'text/x-python',
    'text/x-php',
    'application/x-httpd-php',
    'text/x-c',                  // C
    'text/x-csrc',
    'text/x-c++',                // C++
    'text/x-c++src',
    'text/x-java-source',        // Java
    'text/x-go',                 // Go
    'text/x-rust',               // Rust
    'text/x-ruby',               // Ruby
    'text/x-swift',              // Swift
    'text/x-kotlin',             // Kotlin
    'text/x-dart',               // Dart
    'application/sql',           // SQL
    'text/x-sql',
    'text/x-lua',                // Lua
    'text/x-perl',               // Perl
    'text/x-sass',               // Sass/SCSS
    'text/x-scss',
    'text/x-less'                // Less
]);

const isText = (mimeType) => {
    if (textMimeTypes.has(mimeType)) {
        return true;
    }

    return false;
};

// 点击文档卡片
const handleDocClick = async (doc) => {
    if (!doc.url) return;

    console.log(isText(doc.mimeType));
    if (isText(doc.mimeType)) {
        // 打开预览弹窗
        previewTitle.value = doc.name;
        previewContent.value = '';
        showPreview.value = true;
        isPreviewLoading.value = true;
        
        try {
            const response = await fetch(doc.url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            previewContent.value = await response.text();
        } catch (error) {
            console.error('获取文件内容失败:', error);
            previewContent.value = '加载失败，请检查网络或资源是否允许跨域访问。';
        } finally {
            isPreviewLoading.value = false;
        }
    } else  {
        // 如果不是文本类型，默认在新标签页打开（或下载）
        window.open(doc.url, '_blank');
    }
};

const closePreview = () => {
    showPreview.value = false;
    previewContent.value = '';
};

const getFileIcon = (name) => {
    const parts = name.split('.');
    if (parts.length < 2 || (parts.length === 2 && parts[0] === '')) return 'other';
    const ext = '.' + parts.pop().toLowerCase();
    return fileIconMap.get(ext) || 'other';
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][i];
};

onMounted(async () => {
    // 仅在初始时加载
    if (mediaStore.resolvedDocuments.length === 0) {
        await mediaStore.initDocuments();
    }

    
    await nextTick();

    initObserver();
});
</script>

<style scoped>
/* 容器样式 */
.doc-gallery {
    max-width: 80vw;
    margin: 1rem auto;
    margin-bottom: 2rem;
    padding: 1rem 2rem;
    background: #edf3fa; /* 浅灰蓝色背景，更现代 */
    box-shadow: 0 0 16px rgba(0, 0, 0, 0.3);
    min-height: 80vh;
}

.gallery-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding: 0 4px;
}

.gallery-header h3 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.gallery-header .count {
  font-size: 0.875rem;
  color: #64748b;
}

/* 列表与卡片 */
.doc-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.doc-card {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
}

.doc-card:hover {
  border-color: #3b82f6;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05);
  transform: translateY(-2px);
}

/* 图标设计 */
.doc-icon-wrapper {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  margin-right: 16px;
  flex-shrink: 0;
  background: #f1f5f9;
  color: #475569;
}

/* 内容区 */
.doc-content {
  flex: 1;
  min-width: 0; /* 保证省略号生效 */
}

.doc-name {
  font-weight: 600;
  font-size: 0.95rem;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.doc-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  color: #94a3b8;
  margin-top: 2px;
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

.loading-text {
  color: #fff;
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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 文档预览 */
.preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(15, 23, 42, 0.7); /* 深色半透明背景 */
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.preview-modal {
  width: 80vw;
  max-width: 1200px;
  height: 85vh;
  background: #ffffff;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  animation: modal-pop 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modal-pop {
  0% { transform: scale(0.95); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.preview-title {
  margin: 0;
  font-size: 1.1rem;
  color: #1e293b;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 80%;
}

.close-btn {
  background: transparent;
  border: none;
  font-size: 1.8rem;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  transition: color 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: #ef4444;
}

.preview-body {
  flex: 1;
  background: #1e1e1e; /* 代码/文本预览使用深色背景更护眼 */
  overflow: hidden; /* 防止外层滚动 */
  display: flex;
  flex-direction: column;
}

.preview-loading {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 16px;
}

.preview-text {
  margin: 0;
  padding: 24px;
  font-family: 'Fira Code', 'Courier New', Courier, monospace;
  font-size: 0.95rem;
  line-height: 1.6;
  color: #d4d4d4;
  overflow-y: auto;
  white-space: pre-wrap; /* 允许文本自动换行 */
  word-break: break-all;
  height: 100%;
}

/* 自定义滚动条 */
.preview-text::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
.preview-text::-webkit-scrollbar-track {
  background: #1e1e1e;
}
.preview-text::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 4px;
}
.preview-text::-webkit-scrollbar-thumb:hover {
  background: #64748b;
}

</style>