<template>
  <form @submit.prevent="handleRegister" class="auth-form">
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
      <label>设置密码</label>
      <input v-model="form.password" type="password" placeholder="至少6位字符" required />
    </div>

    <button type="submit" :disabled="loading" class="btn-primary">
      {{ loading ? '注册中...' : '立即注册' }}
    </button>

    <p class="switch-auth">
      已有账号？<router-link to="/auth/login">返回登录</router-link>
    </p>
  </form>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { userApi } from '@/api/api';
import { useRouter } from 'vue-router';
import Toast from '@/utils/toast';

const router = useRouter();
const loading = ref(false);
const cooldown = ref(0);
const form = reactive({ email: '', password: '', code: '' });

const sendCode = async () => {
  if (!form.email) return Toast.warning('请填写邮箱地址');
    try {
		await userApi.sendEmailCode(form.email);
		
		cooldown.value = 60;
		const timer = setInterval(() => {
			cooldown.value--;
			if (cooldown.value <= 0) clearInterval(timer);
		}, 1000);

		Toast.info('验证码已发送至您的邮箱，请查收');
    } catch (error) {
		console.error(error);
		Toast.error('验证码发送失败，请稍后重试');
    }
};

const handleRegister = async () => {
    loading.value = true;
    try {
        await userApi.userRegister(form.email, form.password, form.code);
        Toast.success('注册成功！正在前往登录页');
        router.push('/auth/login');
    } finally {
        loading.value = false;
    }
};
</script>