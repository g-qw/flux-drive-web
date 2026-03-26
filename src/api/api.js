import request from './request';

const API_BASE_URL = 'http://127.0.0.1:75' // 后端的网关入口
const API_USER_URL = `${API_BASE_URL}/api/v1/user` // 用户服务
const API_STORAGE_URL = `${API_BASE_URL}/api/v1/storage` // 存储服务
const API_FS_URL = `${API_BASE_URL}/api/v1/fs` // 文件系统服务

export const userApi = {
    // 发送邮箱验证码
    sendEmailCode: (email) => request({
        url: `${API_USER_URL}/verify`,
        method: 'POST',
        data: { email }
    }),

    // 注册
    userRegister: (email, password, code) => request({
        url: `${API_USER_URL}/register`,
        method: 'POST',
        data: { email, password, code }
    }),

    // 登录
    userLogin: (email, password, code) => request({
        url: `${API_USER_URL}/login`,
        method: 'POST',
        data: { email, password, code }
    }),

    // 自动登录
    userAutoLogin: () => request({
        url: `${API_USER_URL}/auto-login`,
        method: 'POST'
    }),

    // 退出登录
    userLogout: () => request({
        url: `${API_USER_URL}/logout`,
        method: 'POST'
    }),

    // 获取用户信息
    userInfo: () => request({
        url: `${API_USER_URL}/user-info`,
        method: 'GET'
    }),

    // 更新密码
    userUpdatePwd: (email, password, newPassword) => request({
        url: `${API_USER_URL}/update-pwd`,
        method: 'POST',
        data: { email, password, newPassword }
    }),

    // 忘记密码时重置密码
    userResetPwd: (email, newPassword, code) => request({
        url: `${API_USER_URL}/reset-pwd`,
        method: 'POST',
        data: { email, code, newPassword }
    }),


    // 更新用户信息
    userUpdateUsername: (username, avatar, bio) => request({
        url: `${API_USER_URL}/update-info`,
        method: 'POST',
        data: {
            username,
            avatar,
            bio
        }
    })
}

/* ==================== 存储服务接口 ==================== */
export const storageApi = {
    /**
     * 普通多文件上传（适配 100MB 以下）
     * 这里的 files 是原始 File 对象数组，fileItem 是组件内的响应式对象用于更新进度
     */
    uploadFiles: (directoryId, files, onProgress) => {
        const formData = new FormData();
        const queryParams = new URLSearchParams();
        queryParams.append('directoryId', directoryId);

        files.forEach(file => {
        formData.append('files', file);
        queryParams.append('fileSizes', file.size);
        });

        return request({
        url: `${API_STORAGE_URL}/upload/files?${queryParams.toString()}`,
        method: 'POST',
        data: formData,
        onUploadProgress: (progressEvent) => {
            if (progressEvent.total && onProgress) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(percentCompleted);
            }
        }
        });
    },

    /**
     * 初始化分块上传
     * @param {Object} request - 初始化请求对象，包含 bucketName, objectName, contentType 等
     */
    initMultipartUpload: (directoryId, filename, size, contentType) => request({
        url: `${API_STORAGE_URL}/upload/multipart/init`,
        method: 'POST',
        data: { directoryId, filename, size, contentType }
    }),

    /**
     * 上传分块
     * @param {String} uploadId - 上传任务ID
     * @param {Number} partNumber - 分块编号，从1开始
     * @param {Blob|File} filePart - 文件分片数据（Blob 或 File 对象）
     */
    uploadPart: (uploadId, partNumber, filePart) => {
        const formData = new FormData();
        formData.append('part', filePart);

        return request({
            url: `${API_STORAGE_URL}/upload/multipart/part?uploadId=${uploadId}&partNumber=${partNumber}`,
            method: 'POST',
            data: formData
        });
    },

    /**
     * 完成分块上传
     * @param {String} uploadId - 上传任务ID
     */
    multipartUploadComplete: (uploadId) => request({
        url: `${API_STORAGE_URL}/upload/multipart/complete?uploadId=${uploadId}`,
        method: 'POST'
    }),

    /**
     * 上传头像
    */
    uploadAvatar: (file) => request({
        url: `${API_STORAGE_URL}/upload/avatar`,
        method: 'POST',
        data: file
    }),

    /**
     * 单文件流式下载
     * @param {String} fileId 文件ID (UUID)
     * @param {Object} task 下载任务对象，用于跟踪进度
     * @returns {Promise} axios 返回的 Promise
     */
    downloadFile(fileId, task) {
        return request({
            url: `${API_STORAGE_URL}/download/${fileId}`,
            method: 'GET',
            responseType: 'blob',
            onDownloadProgress: (progressEvent) => {
                const totalBytes = task.size || progressEvent.total || 0;
                const downloadedBytes = progressEvent.loaded;

                task.downloaded = downloadedBytes;
                task.progress = totalBytes > 0 ? (downloadedBytes / totalBytes) * 100 : 0;
                task.status = 'downloading';
            }
        });
    },

    /**
     * 文件分片下载（支持断点续传）
     * @param {String} fileId 文件ID (UUID)
     * @param {Number} start 分片起始字节位置
     * @param {Number} end 分片结束字节位置（可选，不传则下载到文件末尾）
     * @returns {Promise} axios 返回的 Promise
     */
    downloadPart(fileId, start, end, config = {}) {
        const range = end !== undefined ? `bytes=${start}-${end}` : `bytes=${start}-`;

        return request({
            url: `${API_STORAGE_URL}/download/${fileId}/part`,
            method: 'GET',
            headers: {
                'Range': range
            },
            responseType: 'arraybuffer',
            ...config
        });
    },

    /**
     * 多文件打包ZIP下载
     * @param {Array<String>} fileIds 文件ID列表 (UUID数组)
     * @returns {Promise} axios 返回的 Promise
     */
    downloadFilesAsZip(fileIds) {
        const params = new URLSearchParams();
        fileIds.forEach(id => params.append('fileIds', id));

        return request({
            url: `${API_STORAGE_URL}/download/zip?${params.toString()}`,
            method: 'GET',
            responseType: 'blob'
        });
    },

    /**
     * 获取文件的封面图
     * @param {Array<String>} fileIds 文件ID列表 (UUID数组)
     * @returns {Promise} axios 返回的 Promise
     */
    getMeidaCovers(fileHashes) {
        return request({
            url: `${API_STORAGE_URL}/preview/covers`,
            method: 'POST',
            data: {fileHashes},
        })
    },

    /**
     * 获取文件的预签名 url
     * @param {Array<String>} fileIds 文件ID列表 (UUID数组)
     * @returns {Promise} axios 返回的 Promise
     */
    getPreviews(fileIds) {
        return request({
            url: `${API_STORAGE_URL}/preview/files`,
            method: 'POST',
            data: {fileIds}
        })
    }
}

export const fileApi = {
    // 获取文件
    getFile(fileId) {
        return request({
            url: `${API_FS_URL}/file?fileId=${fileId}`,
            method: 'POST'
        });
    },

    // 分页查询文件
    queryFiles(pageable, specification) {
        // 构建查询参数
        const params = new URLSearchParams();
        
        // 分页参数
        if (pageable?.page !== undefined) params.append('page', pageable.page);
        if (pageable?.size !== undefined) params.append('size', pageable.size);
        if (pageable?.sort) {
            pageable.sort.forEach(s => params.append('sort', s));
        }
        
        // 查询条件参数
        if (specification) {
            Object.entries(specification).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    params.append(key, value);
                }
            });
        }

        return request({
            url: `${API_FS_URL}/file/page?${params.toString()}`,
            method: 'GET'
        });
    },

    // 分页查询软删除的文件
    queryDeletedFiles(pageable) {
        const params = new URLSearchParams();
        if (pageable?.page !== undefined) params.append('page', pageable.page);
        if (pageable?.size !== undefined) params.append('size', pageable.size);
        if (pageable?.sort) {
            pageable.sort.forEach(s => params.append('sort', s));
        }

        return request({
            url: `${API_FS_URL}/file/page-deleted?${params.toString()}`,
            method: 'GET'
        });
    },

    // 按类别分页查询文件
    queryFilesByType(fileType, { page = 0, size = 20, sort = ['createAt, desc'] } = {}) {
        const params = new URLSearchParams();
        params.append('page', page);
        params.append('size', size);
        
        if (Array.isArray(sort)) {
            sort.forEach(s => params.append('sort', s));
        } else {
            params.append('sort', sort);
        }
        
        return request({
            url: `${API_FS_URL}/file/type/${fileType}?${params.toString()}`,
            method: 'GET',
        });
    },

    // 重命名文件
    renameFile(id, name) {
        return request({
            url: `${API_STORAGE_URL}/file`,
            method: 'POST',
            data: { id, name }
        });
    },

    // 批量删除文件（软删除）
    deleteFiles(fileIds) {
        return request({
            url: `${API_FS_URL}/file/delete`,
            method: 'POST',
            data: { fileIds }
        });
    },

    // 批量恢复文件
    recoverFiles(fileIds, targetDirectoryId) {
        return request({
            url: `${API_FS_URL}/file/recover`,
            method: 'POST',
            data: { fileIds, targetDirectoryId }
        });
    },

    // 批量复制文件
    copyFiles(fileIds, targetDirectoryId) {
        return request({
            url: `${API_FS_URL}/file/copy`,
            method: 'POST',
            data: { fileIds, targetDirectoryId }
        });
    },

    // 批量移动文件
    moveFiles(fileIds, targetDirectoryId) {
        return request({
            url: `${API_FS_URL}/file/move`,
            method: 'POST',
            data: { fileIds, targetDirectoryId }
        });
    }
}

export const directoryApi = {
    // 创建目录
    createDirectory(parentId, name) {
        return request({
            url: `${API_FS_URL}/dir/create`,
            method: 'POST',
            data: { parentId, name }
        });
    },

    // 重命名目录
    renameDirectory(id, name) {
        return request({
            url: `${API_FS_URL}/dir/rename`,
            method: 'POST',
            data: { id, name }
        });
    },

    // 更新目录大小
    updateDirectorySize(id) {
        return request({
            url: `${API_FS_URL}/dir/update-size`,
            method: 'POST',
            data: { id }
        });
    },

    // 获取根目录
    getRootDirectory() {
        return request({
            url: `${API_FS_URL}/dir`,
            method: 'GET'
        });
    },

    // 获取目录信息
    getDirectory(directoryId) {
        return request({
            url: `${API_FS_URL}/dir/${directoryId}`,
            method: 'GET'
        });
    },

    // 获取目录内容（子文件、子目录）
    listDirectoryContent(directoryId) {
        return request({
            url: `${API_FS_URL}/dir/${directoryId}/content`,
            method: 'GET'
        });
    },

    // 分页查询目录
    queryDirectories(pageable, specification) {
        const params = new URLSearchParams();
        
        // 分页参数
        if (pageable?.page !== undefined) params.append('page', pageable.page);
        if (pageable?.size !== undefined) params.append('size', pageable.size);
        if (pageable?.sort) {
            pageable.sort.forEach(s => params.append('sort', s));
        }
        
        // 查询条件参数
        if (specification) {
            Object.entries(specification).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    params.append(key, value);
                }
            });
        }

        return request({
            url: `${API_FS_URL}/dir/page?${params.toString()}`,
            method: 'GET'
        });
    },

    // 分页查询软删除的目录
    queryDeletedDirectories(pageable) {
        const params = new URLSearchParams();
        if (pageable?.page !== undefined) params.append('page', pageable.page);
        if (pageable?.size !== undefined) params.append('size', pageable.size);
        if (pageable?.sort) {
            pageable.sort.forEach(s => params.append('sort', s));
        }

        return request({
            url: `${API_FS_URL}/dir/page-deleted?${params.toString()}`,
            method: 'GET'
        });
    },

    // 获取目录层级路径
    parsePath(path) {
        return request({
            url: `${API_FS_URL}/dir/parse-path`,
            method: 'POST',
            data: { path }
        });
    },

    // 获取目录的绝对路径
    getDirectoryPath(directoryId) {
        return request({
            url: `${API_FS_URL}/dir/${directoryId}/path`,
            method: 'GET'
        })
    },

    // 获取目录的面包屑导航数据
    getDirectoryBreadcrumb(directoryId) {
        return request({
            url: `${API_FS_URL}/dir/${directoryId}/breadcrumb`,
            method: 'GET'
        });
    },


    // 获取目录的绝对路径
    getDirectoryAbsolutePath(directoryId) {
        return request({
            url: `${API_FS_URL}/dir/${directoryId}/path`,
            method: 'GET'
        });
    },

    // 加载目录树数据（目录节点）
    getDirectoryNode(directoryId) {
        return request({
            url: `${API_FS_URL}/dir/${directoryId}/node`,
            method: 'GET'
        });
    },

    // 批量删除目录（软删除）
    deleteDirectories(directoryIds) {
        return request({
            url: `${API_FS_URL}/dir/delete`,
            method: 'POST',
            data: { directoryIds }
        });
    },

    // 批量恢复目录
    recoverDirectories(directoryIds) {
        return request({
            url: `${API_FS_URL}/dir/recover`,
            method: 'POST',
            data: { directoryIds }
        });
    },

    // 批量移动目录
    moveDirectories(directoryIds, parentId) {
        return request({
            url: `${API_FS_URL}/dir/move`,
            method: 'POST',
            data: { directoryIds, parentId }
        });
    }
}