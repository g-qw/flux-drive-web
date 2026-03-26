import { defineStore } from 'pinia';
import { fileApi, storageApi } from '@/api/api';

export const useMediaStore = defineStore('media', {
    state: () => ({
        currentType: 'image',
        fileList: [], // 原始文件元数就
        resolvedImages: [], // 已解析的图片数据
        resolvedVideos: [], // 已解析的视频数据
        resolvedAudios: [], // 已解析的音频
        resolvedDocuments: [], //已解析的文档
        loading: false,
        hasMore: true, // 是否还有更多数据
        pagination: {
            page: 0,
            size: 32,
            totalRows: 0,
            totalPages: 0
        }
    }),

    getters: {
        // 根据当前类型获取分类名称
        currentCategoryName: (state) => {
            const names = { image: '相册', video: '视频', audio: '音乐', document: '文档' };
            return names[state.currentType] || '资源管理';
        }
    },

    actions: {
        /**
         * 获取文件元数就
         */
        async fetchFiles() {
            const resp = await fileApi.queryFilesByType(this.currentType, {
                page: this.pagination.page,
                size: this.pagination.size,
                sort: ['createdAt,desc']
            });
        
            const { rows, totalRowCount, totalPageCount } = resp.data;
            
            // 更新分页元数据
            this.pagination.totalRows = totalRowCount;
            this.pagination.totalPages = totalPageCount;

            return rows;
        },

        async loadNextPage() {
            if (this.loading || !this.hasMore) {
                console.log("[]");
                return [];
            }

            this.pagination.page++;

            return await this.fetchFiles();
        },
        
        /**
         * 检查 URL 是否可用 (4xx/5xx 检测)
         */
        async _isUrlValid(url) {
            if (!url || url.startsWith('data:')) return false;
            try {
                const resp = await fetch(url, { method: 'HEAD' });
                return resp.ok;
            } catch {
                return false;
            }
        },
        
        async fastProbe(url) {
            try {
                const response = await fetch(url, {
                    method: 'GET',
                    headers: {
                        'Range': 'bytes=0-0' // 只请求第 1 个字节
                    }
                });
                return response.ok || response.status === 206; // 206 是 Partial Content
            } catch {
                return false;
            }
        },

        async initImages() {
            // 重置所有状态
            this.fileList = [];
            this.resolvedImages = [];
            this.pagination.page = 0;
            this.hasMore = true;

            this.loading = true;
            try {
                const files = await this.fetchFiles();
                if (files.length > 0) {
                    this.fileList.push(...files);
                    await this.resolveImages(files);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
            } finally {
                this.loading = false;
            }
        },

        async loadImages() {
            if (this.loading || !this.hasMore) return [];

            this.loading = true;
            try {
                this.pagination.page++; // 此时请求下一页
                const nextFiles = await this.fetchFiles();
                
                if (nextFiles.length > 0) {
                    this.fileList.push(...nextFiles);
                    await this.resolveImages(nextFiles);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
                return nextFiles;
            } finally {
                this.loading = false;
            }
        },
        
        /**
         * 解析当前文件列表的 URL (封面、原图、占位符)
         */
        async resolveImages(files) {
            if (!files || files.length === 0) return;

            const PLACEHOLDER = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mN8+R8AAnkB9X908Y8AAAAASUVORK5CYII=';
            const fileIds = files.map(f => f.id);
            const fileHashes = files.map(f => f.md5);

            try {
                // 并行获取封面和预览 URL
                const [coversRes, previewsRes] = await Promise.all([
                    storageApi.getMeidaCovers(fileHashes),
                    storageApi.getPreviews(fileIds)
                ]);

                const coverMap = new Map(coversRes.data.map(item => [item.md5, item.url]));
                const previewMap = new Map(previewsRes.data.map(item => [item.fileId, item.url]));

                // 逐个验证并构建最终 URL
                const resolutionPromises = files.map(async (file) => {
                    const rawCover = coverMap.get(file.md5);
                    const rawPreview = previewMap.get(file.id);

                    // 验证封面是否可用
                    const isCoverValid = await this._isUrlValid(rawCover);
                    const isPreviewValid = await this.fastProbe(rawPreview);

                    // 逻辑优先级：
                    // - displayUrl (展示用): 有效封面 > 有效原图 > 占位图
                    // - originalUrl (查看用): 有效原图 > 有效封面 > 占位图
                    return {
                        id: file.id,
                        name: file.name,
                        displayUrl: isCoverValid ? rawCover : (isPreviewValid ? rawPreview : PLACEHOLDER),
                        originalUrl: isPreviewValid ? rawPreview : (isCoverValid ? rawCover : PLACEHOLDER),
                        status: (isCoverValid || isPreviewValid) ? 'success' : 'fallback'
                    };
                });

                const newResolvedBatch = await Promise.all(resolutionPromises);

                // 追加下一页图片数据
                this.resolvedImages.push(...newResolvedBatch);
            } catch (error) {
                console.error('Resolution Error:', error);
            }
        },

        /**
         * 初始化视频数据
         */
        async initVideos() {
            this.currentType = 'video';
            this.fileList = [];
            this.resolvedVideos = [];
            this.pagination.page = 0;
            this.hasMore = true;

            this.loading = true;
            try {
                const files = await this.fetchFiles();
                if (files.length > 0) {
                    this.fileList.push(...files);
                    await this.resolveVideos(files);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
            } finally {
                this.loading = false;
            }
        },

        async loadVideos() {
            if (this.loading || !this.hasMore) return [];

            this.loading = true;
            try {
                this.pagination.page++; // 此时请求下一页
                const nextFiles = await this.fetchFiles();
                
                if (nextFiles.length > 0) {
                    this.fileList.push(...nextFiles);
                    await this.resolveVideos(nextFiles);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
                return nextFiles;
            } finally {
                this.loading = false;
            }
        },

        /**
         * 视频文件的封面 (GIF)
         * @param {Array} files 从 fetchFiles 获取的原始文件数组
         */
        async resolveVideos(files) {
            if (!files || files.length === 0) return;

            const fileIds = files.map(f => f.id);
            const fileHashes = files.map(f => f.md5);

            try {
                // 调用接口获取视频封面（GIF）
                const [coversRes, previewsRes] = await Promise.all([
                    storageApi.getMeidaCovers(fileHashes),
                    storageApi.getPreviews(fileIds)
                ]);

                const coverMap = new Map(coversRes.data.map(item => [item.md5, item.url]));
                const previewMap = new Map(previewsRes.data.map(item => [item.fileId, item.url]));

                // 验证URL
                const resolutionPromises = files.map(async (file) => {
                    const rawCover = coverMap.get(file.md5);
                    const rawPreview = previewMap.get(file.id);

                    const isCoverValid = await this._isUrlValid(rawCover);
                    const isPreviewValid = await this.fastProbe(rawPreview);

                    return {
                        id: file.id,
                        name: file.name,
                        displayUrl: isCoverValid ? rawCover : rawPreview,
                        originalUrl: rawPreview,
                        status: (isPreviewValid) ? 'success' : 'fallback'
                    };
                });

                const newResolvedBatch = await Promise.all(resolutionPromises);

                // 追加下一页视频数据
                this.resolvedVideos.push(...newResolvedBatch);
            } catch (error) {
                console.error('Video Resolution Error:', error);
            }
        },
        
        /* ==================== 音频处理 ==================== */
        async initAudios() {
            this.currentType = 'audio';
            this.fileList = [];
            this.resolvedAudios = [];
            this.pagination.page = 0;
            this.hasMore = true;

            this.loading = true;
            try {
                const files = await this.fetchFiles();
                if (files.length > 0) {
                    this.fileList.push(...files);
                    await this.resolveAudios(files);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
            } finally {
                this.loading = false;
            }
        },

        async loadAudios() {
            if (this.loading || !this.hasMore) return [];

            this.loading = true;
            try {
                this.pagination.page++; // 此时请求下一页
                const nextFiles = await this.fetchFiles();
                
                if (nextFiles.length > 0) {
                    this.fileList.push(...nextFiles);
                    await this.resolveAudios(nextFiles);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
                return nextFiles;
            } finally {
                this.loading = false;
            }
        },

        async resolveAudios(files) {
            if (!files || files.length === 0) return;

            const fileIds = files.map(f => f.id);

            try {
                const previewsRes = await storageApi.getPreviews(fileIds);
                const previewMap = new Map(previewsRes.data.map(item => [item.fileId, item.url]));

                // 校验 url 是否有效
                const resolutionPromises = files.map(async (file) => {
                    const rawPreview = previewMap.get(file.id);
                    const isPreviewValid = await this.fastProbe(rawPreview);

                    return {
                        id: file.id,
                        name: file.name,
                        url: rawPreview,
                        status: (isPreviewValid) ? 'success' : 'fallback'
                    };
                });

                const newResolvedBatch = await Promise.all(resolutionPromises);

                // 追加下一页音频数据
                this.resolvedAudios.push(...newResolvedBatch);
            } catch (error) {
                console.error('Audio Resolution Error:', error);
            }
        },


        /* ==================== 文档处理 ==================== */
        async initDocuments() {
            this.currentType = 'document';
            this.fileList = [];
            this.resolvedAudios = [];
            this.pagination.page = 0;
            this.hasMore = true;

            this.loading = true;
            try {
                const files = await this.fetchFiles();
                if (files.length > 0) {
                    this.fileList.push(...files);
                    await this.resolveDocuments(files);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
            } finally {
                this.loading = false;
            }
        },

        async loadDocuments() {
            if (this.loading || !this.hasMore) return [];

            this.loading = true;
            try {
                this.pagination.page++; // 此时请求下一页
                const nextFiles = await this.fetchFiles();
                
                if (nextFiles.length > 0) {
                    this.fileList.push(...nextFiles);
                    await this.resolveDocuments(nextFiles);
                }

                this.hasMore = this.pagination.page < this.pagination.totalPages - 1;
                return nextFiles;
            } finally {
                this.loading = false;
            }
        },

        async resolveDocuments(files) {
            if (!files || files.length === 0) return;

            const fileIds = files.map(f => f.id);

            try {
                const previewsRes = await storageApi.getPreviews(fileIds);
                const previewMap = new Map(previewsRes.data.map(item => [item.fileId, item.url]));

                // 校验 url 是否有效
                const resolutionPromises = files.map(async (file) => {
                    const rawPreview = previewMap.get(file.id);
                    const isPreviewValid = await this.fastProbe(rawPreview);

                    return {
                        id: file.id,
                        name: file.name,
                        url: rawPreview,
                        size: file.size,
                        mimeType: file.mimeType,
                        status: (isPreviewValid) ? 'success' : 'fallback'
                    };
                });

                const newResolvedBatch = await Promise.all(resolutionPromises);

                // 追加下一页音频数据
                this.resolvedDocuments.push(...newResolvedBatch);
            } catch (error) {
                console.error('Audio Resolution Error:', error);
            }
        }
    }
});