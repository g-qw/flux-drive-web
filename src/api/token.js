const TOKEN_KEY = 'jwt_token';

export const tokenManager = {
    _token: null,

    // 存储 Token
    setToken(token) {
        // 缓存至内存中
        this._token = token;
        
        // 持久化存储（页面刷新后恢复）
        localStorage.setItem(TOKEN_KEY, token);
    },

    // 获取 Token
    getToken() {
        // 内存缓存
        if (this._token) return this._token;
        
        // 从 localStorage 恢复
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) {
            this._token = token;
        }
        
        return token;
    },

    clearToken() {
        // 清空内存缓存
        this._token = null;
        
        // 移除持久化存储
        localStorage.removeItem(TOKEN_KEY);
    }
}