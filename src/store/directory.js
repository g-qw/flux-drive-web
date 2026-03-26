import { defineStore } from 'pinia';
import { directoryApi, fileApi } from '@/api/api';

export const useDirectoryStore = defineStore('fileSystem', {
    state: () => ({
        rootDirectory: null,       // 根目录
        currentDirectory: null,    // 当前所在目录对象
        files: [],                 // 当前目录下的文件列表
        directories: [],           // 当前目录下的目录列表
        breadcrumb: [],            // 当前存储路径至根目录的目录节点列表 (面包屑)
        directoryNodeMap: new Map(),  // 目录树数据, 使用 Map 存储扁平化的节点：id -> NodeObject
        loading: false,
    }),

    getters: {
        // 根目录 ID
        rootId: (state) => state.rootDirectory?.id,

        // 获取当前目录 ID
        currentDirId: (state) => state.currentDirectory?.id,
        
        // 将扁平化的 Map 转换为 UI 组件需要的嵌套树结构
        treeData: (state) => {
            const buildTree = (id) => {
                const node = state.directoryNodeMap.get(id);
                if (!node) return null;

                return {
                    ...node,
                    // 递归构建子节点，并按 name 属性递增排序
                    children: node.childrenIds
                        .map(childId => buildTree(childId))
                        .filter(Boolean)
                        .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }))
                };
            };

            const rootId = state.rootDirectory?.id;
            return rootId ? [buildTree(rootId)] : [];
        }
    },

    actions: {
        /**
         * 初始化：获取根目录并加载其内容
         */
        async initFileSystem() {
            this.loading = true;
            try {
                const resp = await directoryApi.getRootDirectory();
                this.rootDirectory = resp.data;
                
                // 初始化目录树
                this.toggleNode(this.rootDirectory.id, null);
                
                // 初始进入根目录
                await this.enterDirectory(this.rootDirectory.id);
            } catch (error) {
                console.error("Failed to init file system:", error);
            } finally {
                this.loading = false;
            }
        },

        /**
         * 进入指定目录：更新当前目录、列表及面包屑
         * @param {String} directoryId 
         */
        async enterDirectory(directoryId) {
            this.loading = true;
            try {
                // 获取目录详情（用于更新当前目录状态）
                const dirRes = await directoryApi.getDirectory(directoryId);
                this.currentDirectory = dirRes.data;

                // 更新面包屑路径
                this.updateBreadcrumb(this.currentDirectory);

                // 获取目录下的内容（文件和子目录）
                const contentRes = await directoryApi.listDirectoryContent(directoryId);
                this.files = contentRes.data.files || [];
                this.directories = contentRes.data.directories || [];
            } catch (error) {
                console.error("Change directory failed:", error);
            } finally {
                this.loading = false;
            }
            },

        /**
         * 本地计算面包屑路径
         * @param {Object} newDir 新进入的目录对象
         */
        async updateBreadcrumb(newDir) {
            const targetId = newDir.id;
            
            // 场景 A: 如果进入的是“当前目录下”的子目录
            const isChild = (this.currentDirectory && newDir.parentId === this.currentDirectory.id);

            // 场景 B: 如果进入的是“面包屑中已存在”的目录（即回退或跳转）
            const existingIndex = this.breadcrumb.findIndex(node => node.id === targetId);

            if (existingIndex !== -1) {
                // 截断该节点之后的所有路径
                this.breadcrumb = this.breadcrumb.slice(0, existingIndex + 1);
            } else if (isChild) {
                // 直接在现有面包屑后追加
                this.breadcrumb.push(newDir);
            } 
            else {
                // 场景 C: 无法通过本地逻辑推断（如刷新页面、直接跳转、搜索结果进入）
                // 强制从服务器同步最新的完整路径
                const pathRes = await directoryApi.getDirectoryBreadcrumb(newDir.id);
                this.breadcrumb = pathRes.data;
            }
        },

        /**
         * 加载并展开目录树节点
         * @param {String} directoryId 
         * @param {String} parentId 
         */
        async toggleNode(directoryId, parentId = null) {
            // 获取现有节点引用
            let node = this.directoryNodeMap.get(directoryId);

            // 如果节点已展开，则直接折叠（不重复请求）
            if (node && node.isExpanded) {
                node.isExpanded = false;
                return;
            }

            // 加载子节点数据
            try {
                if (node) node.isLoading = true;
                
                const res = await directoryApi.getDirectoryNode(directoryId);
                const { id, name, children } = res.data;

                // 处理子节点 ID 列表
                const childrenIds = children.map(child => child.id);

                // 更新/创建当前节点
                this.directoryNodeMap.set(
                    id,
                    {
                        id,
                        name,
                        parentId: node?.parentId || parentId,
                        childrenIds,
                        isExpanded: true,
                        isLoading: false
                    }
                );

                // 将获取到的子节点也存入 Map（如果不存在）
                children.forEach(child => {
                    if (!this.directoryNodeMap.has(child.id)) {
                        this.directoryNodeMap.set(
                            child.id,
                            {
                                id: child.id,
                                name: child.name,
                                parentId: id,
                                childrenIds: [],
                                isExpanded: false,
                                isLoading: false
                            }
                        );
                    }
                });
            } catch (error) {
                console.error("Load directory node failed:", error);
            } finally {
                if (node) node.isLoading = false;
            }
        },

        /**
         * 场景：在右侧文件列表创建了新文件夹，同步更新左侧树
         */
        addNodeToTree(parentId, newDir) {
            const parent = this.directoryNodeMap.get(parentId);
            if (parent) {
                // 更新父节点的子 ID 列表
                if (!parent.childrenIds.includes(newDir.id)) {
                    parent.childrenIds.push(newDir.id);
                }
                // 插入新节点到 Map
                this.directoryNodeMap.set(
                    newDir.id,
                    {
                        id: newDir.id,
                        name: newDir.name,
                        parentId: parentId,
                        childrenIds: [],
                        isExpanded: false,
                        isLoading: false
                    }
                );
            }  
        },

        /**
         * 创建新目录
         */
        async createAndAddDirectory(parentId, name) {
            const resp = await directoryApi.createDirectory(parentId, name);
            const newDir = resp.data;

            if (newDir) {
                if (this.currentDirId === parentId) {
                    this.directories.push(newDir);    
                }
                
                this.addNodeToTree(parentId, newDir);
            }
        
            return newDir;
        },

        /**
         * 刷新当前页面内容
         */
        async refreshCurrent() {
            if (this.currentDirectory) {
                await this.enterDirectory(this.currentDirectory.id);
            }
        },

        /**
         * 刷新当前目录的内容
         */
        async refreshCurrentContent() {
            const contentRes = await directoryApi.listDirectoryContent(this.currentDirId);
            this.files = contentRes.data.files || [];
            this.directories = contentRes.data.directories || [];
        },

        /**
         * 更新 store 中指定 ID 的文件信息
         * @param {String} fileId 
         */
        async refreshFile(fileId) {
            try {
                this.loading = true;

                const resp = await fileApi.getFile(fileId);
                const updatedFile = resp.data;

                const index = this.files.findIndex(f => f.id === fileId);
                if (index !== -1) {
                    this.files[index] = updatedFile;
                }
            } finally {
                this.loading = false;
            }
        },

        /**
         * 更新 store 中指定 ID 的目录信息
         * @param {String} directoryId 
         */
        async refreshDirectory(directoryId) {    
            try {
                this.loading = true;

                const resp = await directoryApi.getDirectory(directoryId);
                const updatedDir = resp.data;

                // 更新目录列表
                const index = this.directories.findIndex(d => d.id === directoryId);
                if (index !== -1) {
                    this.directories[index] = updatedDir;
                }

                // 更新目录树节点
                const node = this.directoryNodeMap.get(directoryId);
                if (node) {
                    node.name = updatedDir.name;
                }
            } finally {
                this.loading = false;
            }
        },

        async deleteDirectories(directoryIds) {
            try {
                this.loading = true;

                await directoryApi.deleteDirectories(directoryIds);

                // 更新目录列表：过滤掉已删除的目录
                this.directories = this.directories.filter(d => !directoryIds.includes(d.id));

                // 更新目录树
                directoryIds.forEach(id => {
                    const node = this.directoryNodeMap.get(id);
                    if (node && node.parentId) {
                        const parentNode = this.directoryNodeMap.get(node.parentId);
                        if (parentNode) {
                            // 从父节点的子 ID 列表中移除
                            parentNode.childrenIds = parentNode.childrenIds.filter(childId => childId !== id);
                        }
                    }
                    // 从 Map 中彻底移除该节点及其缓存
                    this.directoryNodeMap.delete(id);
                });
            } finally {
                this.loading = false;
            }
        },

        async deleteFiles(fileIds) {
            try {
                this.loading = true;

                await fileApi.deleteFiles(fileIds);

                // 从当前文件列表中移除被删除的文件
                this.files = this.files.filter(f => !fileIds.includes(f.id));
            } finally {
                this.loading = false;
            }
        }


    }
});