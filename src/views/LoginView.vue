<template>
  <form @submit.prevent="handleLogin" class="auth-form">
    <div class="form-group">
      <label>邮箱</label>
      <div class="input-with-btn">
        <input v-model="form.email" type="email" placeholder="请输入邮箱地址" required />
        <button 
          type="button" 
          @click="sendCode" 
          :disabled="cooldown > 0" 
          class="btn-send">
          {{ cooldown > 0 ? `${cooldown}s` : '获取验证码' }}
        </button>
      </div>
    </div>

    <div class="form-group">
      <label>验证码</label>
      <input v-model="form.code" type="text" placeholder="6位验证码" required />
    </div>
    
    <div class="form-group">
      <label>密码</label>
      <input v-model="form.password" type="password" placeholder="请输入密码" required />
    </div>

    <div class="form-options">
      <router-link to="/auth/reset">忘记密码？</router-link>
    </div>

    <button type="submit" :disabled="loading" class="btn-primary">
      {{ loading ? '登录中...' : '登录' }}
    </button>

    <p class="switch-auth">
      还没有账号？<router-link to="/auth/signup">立即注册</router-link>
    </p>
  </form>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { userApi } from '@/api/api';
import Toast from '@/utils/toast';
import { tokenManager } from '@/api/token'
import { useUserStore } from '@/store/user';

const router = useRouter();
const userStore = useUserStore();
const loading = ref(false);
const cooldown = ref(0);
const form = reactive({ 
  email: '', 
  password: '', 
  code: '' 
});

// 自动登录
const autoLogin = async () => {
    if (!tokenManager.getToken()) return;

    loading.value = true;
    try {
        const resp = await userApi.userAutoLogin();
        
        tokenManager.setToken(resp.data);
        await userStore.fetchUserInfo();
        
        Toast.success('欢迎回来，已为您自动登录');
        router.push('/main');
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    autoLogin();
});

// 发送验证码
const sendCode = async () => {
    if (!form.email) return Toast.warning('请填写邮箱地址');
    try {
        await userApi.sendEmailCode(form.email);
        Toast.info('验证码已发送至您的邮箱');

        // 开启 60 秒倒计时
        cooldown.value = 60;
        const timer = setInterval(() => {
            cooldown.value--;
            if (cooldown.value <= 0) clearInterval(timer);
        }, 1000);
    } catch (error) {
        console.error(error);
        Toast.error(error.response?.data?.message || '发送失败，请稍后重试');
    }
};

// 处理登录表单
const handleLogin = async () => {
    loading.value = true;
    try {
        const resp = await userApi.userLogin(form.email, form.password, form.code);
        tokenManager.setToken(resp.data);
        await userStore.fetchUserInfo();

        Toast.success('登录成功，欢迎回来！');
        router.push('/main');
    } finally {
        loading.value = false;
    }
};
</script>