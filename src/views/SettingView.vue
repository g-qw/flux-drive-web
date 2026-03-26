<template>
    <NavBar />

    <div class="setting-container">
        <header class="setting-header">
        <h2>传输设置</h2>
        <p>配置文件的上传与下载并发数及分块大小，以优化网络性能。</p>
        </header>

        <div class="setting-card">
        <section class="setting-section">
            <h3 class="section-title">上传配置</h3>
            
            <div class="setting-item">
            <div class="setting-info">
                <label>上传并发数</label>
                <span>同时上传的文件或分块数量</span>
            </div>
            <div class="setting-control">
                <input type="number" v-model.number="settingStore.uploadConcurrency" min="1" max="10" />
            </div>
            </div>

            <div class="setting-item">
            <div class="setting-info">
                <label>上传分块大小</label>
                <span>大文件上传时的切片大小 (当前: {{ formatSize(settingStore.uploadChunkSize) }})</span>
            </div>
            <div class="setting-control group">
                <input type="number" v-model.number="uploadMB" min="1" />
                <span class="unit">MB</span>
            </div>
            </div>
        </section>

        <hr class="divider" />

        <section class="setting-section">
            <h3 class="section-title">下载配置</h3>
            
            <div class="setting-item">
            <div class="setting-info">
                <label>下载并发数</label>
                <span>多线程下载时的最大连接数</span>
            </div>
            <div class="setting-control">
                <input type="number" v-model.number="settingStore.downloadConcurrency" min="1" max="16" />
            </div>
            </div>

            <div class="setting-item">
            <div class="setting-info">
                <label>下载分块大小</label>
                <span>请求数据时的缓存分块大小 (当前: {{ formatSize(settingStore.downloadChunkSize) }})</span>
            </div>
            <div class="setting-control group">
                <input type="number" v-model.number="downloadMB" min="1" />
                <span class="unit">MB</span>
            </div>
            </div>
        </section>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSettingStore } from '@/store/setting';
import NavBar from '@/components/NavBar.vue';

const settingStore = useSettingStore();

// 字节转换常量
const MB_SIZE = 1024 * 1024;

// 辅助函数：格式化显示
const formatSize = (bytes) => {
  if (bytes >= 1024 * 1024 * 1024) return (bytes / (1024 ** 3)).toFixed(1) + ' GB';
  return (bytes / MB_SIZE).toFixed(1) + ' MB';
};

// 计算属性：将 Store 中的 Bytes 转换为 UI 中的 MB 进行双向绑定
const uploadMB = computed({
  get: () => Math.floor(settingStore.uploadChunkSize / MB_SIZE),
  set: (val) => { settingStore.uploadChunkSize = val * MB_SIZE }
});

const downloadMB = computed({
  get: () => Math.floor(settingStore.downloadChunkSize / MB_SIZE),
  set: (val) => { settingStore.downloadChunkSize = val * MB_SIZE }
});
</script>

<style scoped>
.setting-container {
  max-width: 800px;
  margin: 40px auto;
  padding: 0 20px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #2c3e50;
}

.setting-header {
  margin-bottom: 30px;
}

.setting-header h2 {
  font-size: 1.8rem;
  margin-bottom: 8px;
  color: #1a1a1a;
}

.setting-header p {
  color: #666;
  font-size: 0.95rem;
}

.setting-card {
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 0 16px rgba(0, 0, 0, 0.3);
  border: 1px solid #edf2f7;
  overflow: hidden;
}

.setting-section {
  padding: 24px;
}

.section-title {
  font-size: 1.1rem;
  margin-bottom: 20px;
  color: #4a5568;
  font-weight: 600;
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.setting-item:last-child {
  margin-bottom: 0;
}

.setting-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.setting-info label {
  font-weight: 500;
  color: #2d3748;
}

.setting-info span {
  font-size: 0.85rem;
  color: #a0aec0;
}

.setting-control input {
  padding: 8px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  width: 80px;
  outline: none;
  transition: all 0.2s;
  text-align: center;
}

.setting-control input:focus {
  border-color: #4299e1;
  box-shadow: 0 0 0 3px rgba(66, 153, 225, 0.15);
}

.setting-control.group {
  display: flex;
  align-items: center;
  background: #f7fafc;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.setting-control.group input {
  border: none;
  background: transparent;
  width: 60px;
}

.unit {
  padding-right: 12px;
  font-size: 0.85rem;
  color: #718096;
  font-weight: 600;
}

.divider {
  border: 0;
  border-top: 1px solid #edf2f7;
  margin: 0;
}

/* 响应式调整 */
@media (max-width: 600px) {
  .setting-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .setting-control {
    width: 100%;
  }
  .setting-control input {
    width: 100%;
  }
}
</style>