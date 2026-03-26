<template>
  <form @submit.prevent="handleReset" class="auth-form">
    <div class="form-group">
      <label>邮箱</label>
      <div class="input-with-btn">
        <input 
          v-model="form.email" 
          type="email" 
          placeholder="请输入注册邮箱" 
          required 
        />
        <button 
          type="button" 
          @click="sendCode" 
          :disabled="cooldown > 0" 
          class="btn-send"
        >
          {{ cooldown > 0 ? `${cooldown}s` : '获取验证码' }}
        </button>
      </div>
    </div>

    <div class="form-group">
      <label>验证码</label>
      <input 
        v-model="form.code" 
        type="text" 
        placeholder="请输入邮件验证码" 
        required 
      />
    </div>
    
    <div class="form-group">
      <label>新密码</label>
      <input 
        v-model="form.newPassword" 
        type="password" 
        placeholder="请输入 6 位以上新密码" 
        required 
      />
    </div>

    <div class="form-group">
      <label>确认密码</label>
      <input 
        v-model="form.confirmPassword" 
        type="password" 
        placeholder="请再次输入新密码" 
        required 
      />
      <span v-if="passwordsMismatched" class="error-text">
        两次输入的密码不一致
      </span>
    </div>

    <button type="submit" :disabled="loading || passwordsMismatched" class="btn-primary">
      {{ loading ? '提交中...' : '重置密码' }}
    </button>

    <p class="switch-auth">
      想起密码了？<router-link to="/auth/login">返回登录</router-link>
    </p>
  </form>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { userApi } from '@/api/api';
import { useRouter } from 'vue-router';
import Toast from '@/utils/toast';

const router = useRouter();
const loading = ref(false);
const cooldown = ref(0);

const form = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: '' // 新增字段
});

// 计算属性：判断两次密码是否不一致
const passwordsMismatched = computed(() => {
  return form.confirmPassword && form.newPassword !== form.confirmPassword;
});

// 发送验证码
const sendCode = async () => {
    if (!form.email) return Toast.warning('请填写邮箱地址');

    await userApi.sendEmailCode(form.email);
    Toast.info('验证码已发送至您的邮箱，请及时查收');
    
    cooldown.value = 60;
    const timer = setInterval(() => {
        cooldown.value--;
        if (cooldown.value <= 0) clearInterval(timer);
    }, 1000);
};

// 提交重置密码
const handleReset = async () => {
    // 前端二次确认拦截
    if (form.newPassword !== form.confirmPassword) {
        Toast.error('两次输入的密码不一致');
        return;
    }

    if (form.newPassword.length < 6) {
        Toast.error('密码长度至少需要 6 位');
        return;
    }

    loading.value = true;
    try {
        await userApi.userResetPwd(form.email, form.newPassword, form.code);
        Toast.success('密码重置成功，请重新登录');
        router.push('/auth/login');
    } finally {
        loading.value = false;
    }
};
</script>

<style scoped>
/* 可以在原有样式基础上增加简单的错误提示样式 */
.error-text {
  color: #ef4444;
  font-size: 12px;
  margin-top: 4px;
  display: block;
}

/* 禁用状态下的按钮样式（可选） */
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>