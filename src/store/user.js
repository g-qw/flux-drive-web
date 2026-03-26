import { defineStore } from 'pinia';
import { ref } from 'vue';
import { userApi } from '@/api/api';

export const useUserStore = defineStore('user', () => {
  const userInfo = ref(null);

  // 获取并设置用户信息
  const fetchUserInfo = async () => {
    const resp = await userApi.userInfo();
    userInfo.value = resp.data;
    return resp.data;
  };

  // 清除用户信息
  const clearUserInfo = () => {
    userInfo.value = null;
  };

  return {
    userInfo,
    fetchUserInfo,
    clearUserInfo
  };
});