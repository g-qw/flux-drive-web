import axios from 'axios';
import Toast from '@/utils/toast'
import { tokenManager } from './token';

const request = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    withCredentials: true,
    timeout: 300000,
});

// 请求拦截器：自动携带 Token
request.interceptors.request.use(
    (config) => {
        // 自动添加 Token 到请求头
        const token = tokenManager.getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // GET 请求添加时间戳防止缓存
        if (config.method === 'get') {
            config.params = { ...config.params, _t: Date.now() };
        }

        return config;
    }
);

// 响应拦截器：统一错误处理
request.interceptors.response.use(
    // 成功响应处理
    (response) => {
        // 二进制文件下载
        const { responseType } = response.config;
        if (responseType === 'blob' || responseType === 'arraybuffer') {
            return response; 
        }

        const { data } = response;
        
        // 普通 JSON 响应处理
        if (data.code && data.code !== 200) {
            console.error(data);

            if (data.code === 401) {
                Toast.warning(data.msg);
            } else {
                Toast.error(data.msg);
            }

            return Promise.reject(new Error(data.msg));
        } 
        
        return data;
    },
    // HTTP 错误处理
    (error) => {
        Toast.error("网络异常，请稍后重试");
        
        return Promise.reject(error);
    }
);

export default request;