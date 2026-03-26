<template>
  <div class="profile-container">
    <div class="back-home-btn" @click="$router.push('/main')">
      <svg-icon icon-class="return" size="1.2rem" />
      <span>返回首页</span>
    </div>

    <div class="profile-card">
      <div class="profile-header">
        <div class="avatar-wrapper" @click="triggerAvatarUpload">
          <img :src="previewAvatar || userStore.userInfo?.avatar" alt="Avatar" class="avatar-img" />
          <div class="avatar-overlay">
            <svg-icon icon-class="upload-avatar" size="1.5rem" class="upload-icon" />
            <span>更换头像</span>
          </div>
          <input type="file" ref="avatarInput" class="hidden-input" accept="image/*" @change="handleAvatarChange" />
        </div>
        <h2 class="welcome-text">{{ userStore.userInfo?.username || '用户' }}</h2>
        <div class="account-meta">
          <span>注册于：{{ formatDate(userStore.userInfo?.createdAt) }}</span>
          <span>上次登录: {{ formatDate(userStore.userInfo?.lastLoginAt) }}</span>
        </div>
      </div>

      <div class="profile-form">
        <div class="form-group">
          <label>电子邮箱</label>
          <input type="text" :value="userStore.userInfo?.email" disabled class="disabled-input" />
          <small>邮箱地址不可更改</small>
        </div>

        <div class="form-group">
          <label>用户名称</label>
          <input type="text" v-model="formData.username" placeholder="输入您的昵称" />
        </div>

        <div class="form-group">
          <label>个人简介</label>
          <textarea v-model="formData.bio" placeholder="介绍一下你自己..." rows="3"></textarea>
        </div>

        <div class="storage-stats">
          <div class="stats-label">
            <span>存储空间使用情况</span>
            <span>{{ usagePercentage }}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: usagePercentage + '%' }"></div>
          </div>
        </div>

        <div class="form-actions">
          <button @click="resetForm" class="btn-secondary" :disabled="loading">重置</button>
          <button @click="submitUpdate" class="btn-primary" :disabled="loading || !isModified">
            <span v-if="loading">保存中...</span>
            <span v-else>确认保存</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { useUserStore } from '@/store/user';
import { userApi, storageApi } from '@/api/api';
import { Toast } from '@/utils/toast';

const userStore = useUserStore();
const avatarInput = ref(null);
const loading = ref(false);
const previewAvatar = ref(''); // 本地预览地址

// 表单响应式数据
const formData = reactive({
  username: '',
  bio: '',
  avatar: ''
});

// 初始化数据
onMounted(async () => {
    if (!userStore.userInfo) {
        await userStore.fetchUserInfo();
    }
    syncData();
});

const syncData = () => {
    formData.username = userStore.userInfo?.username || '';
    formData.bio = userStore.userInfo?.bio || '';
    formData.avatar = userStore.userInfo?.avatar || '';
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

// 计算存储百分比
const usagePercentage = computed(() => {
    const used = userStore.userInfo?.usedCapacity || 0;
    const total = userStore.userInfo?.storageCapacity || 1;
    return Math.min(Math.round((used / total) * 100), 100);
});

// 判断是否有修改
const isModified = computed(() => {
    return formData.username !== userStore.userInfo?.username ||
            formData.bio !== userStore.userInfo?.bio ||
            formData.avatar !== userStore.userInfo?.avatar;
});

// 头像上传逻辑
const triggerAvatarUpload = () => avatarInput.value.click();

const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // 本地预览
    previewAvatar.value = URL.createObjectURL(file);

    // 上传头像
    loading.value = true;

    try {
        const avatarData = new FormData();
        avatarData.append('file', file);
        const resp = await storageApi.uploadAvatar(avatarData);
        formData.avatar = resp;
    } finally {
        loading.value = false;
    }

    Toast.success('头像上传成功，点击确认保存生效');
};

// 重置表单
const resetForm = () => {
    syncData();
    previewAvatar.value = '';
};

// 提交修改
const submitUpdate = async () => {
    loading.value = true;

    try {
        // 只提交有值的字段
        await userApi.userUpdateUsername(
            formData.username || undefined,
            formData.avatar || undefined,
            formData.bio || undefined
        );

        // 更新 Store 状态
        await userStore.fetchUserInfo();
        Toast.success('修改个人信息成功！');
    } finally {
        loading.value = false;
    }
};
</script>

<style scoped>
.profile-container {
  min-height: 100vh;
  padding: 40px 20px;
  background: linear-gradient(135deg, #f1f6fd 0%, #b1bfd6 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
}

.back-home-btn {
  position: absolute;
  top: 5vh;
  left: 5vw;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  cursor: pointer;
  user-select: none;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(0, 0, 0, 0.05);
  border-radius: 5px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 
              0 2px 4px -1px rgba(0, 0, 0, 0.06);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.back-home-btn span {
  font-size: 0.95rem;
  font-weight: 500;
  color: #58667c;
  letter-spacing: 0.5px;
}

.back-home-btn:hover {
  background: #ffffff;
  transform: translateX(-4px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

.back-home-btn:hover span {
  color: #3b82f6;
}

.back-home-btn:hover .svg-icon {
  transform: scale(1.1);
  color: #3b82f6;
}

/* 激活点击效果 */
.back-home-btn:active {
  transform: scale(0.95) translateX(-2px);
}

.profile-card {
  width: 100%;
  max-width: 500px;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.profile-header {
  padding: 40px 0;
  background: linear-gradient(to bottom, rgba(52, 152, 219, 0.1), transparent);
  text-align: center;
}

/* 方形头像样式 */
.avatar-wrapper {
  position: relative;
  width: 120px;
  height: 120px;
  margin: 0 auto 15px;
  cursor: pointer;
  border-radius: 20px; /* 方形圆角 */
  overflow: hidden;
  border: 4px solid #fff;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #fff;
  opacity: 0;
  transition: opacity 0.3s ease;
  font-size: 14px;
}

.avatar-wrapper:hover .avatar-overlay {
  opacity: 1;
}

.upload-icon {
  color: #fff;
}

.welcome-text {
  color: #2c3e50;
  margin: 0;
  font-size: 1.5rem;
}

.account-meta {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
}

.profile-form {
  padding: 0 40px 40px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
  color: #34495e;
  font-size: 14px;
}

.form-group input, 
.form-group textarea {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.9);
  transition: all 0.3s ease;
  font-size: 15px;
  box-sizing: border-box;
}

.form-group input:focus, 
.form-group textarea:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
}

.disabled-input {
  background: #f5f7f9 !important;
  color: #909399;
  cursor: not-allowed;
}

.form-group small {
  color: #999;
  font-size: 12px;
  margin-top: 5px;
  display: block;
}

/* 进度条 */
.storage-stats {
  margin: 30px 0;
}

.stats-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
}

.progress-bar {
  height: 8px;
  background: #ebeef5;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #65a1f0;
  transition: width 0.5s ease;
}

/* 按钮 */
.form-actions {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 15px;
  margin-top: 30px;
}

button {
  padding: 12px;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3);
}

.btn-primary:disabled {
  background: #a0cfff;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f4f4f5;
  color: #606266;
}

.btn-secondary:hover:not(:disabled) {
  background: #e9e9eb;
}

.hidden-input {
  display: none;
}
</style>