import { defineStore } from "pinia";

export const useSettingStore = defineStore('setting',  {
    state: () => ({
        uploadConcurrency: 4,
        uploadChunkSize: 5 * 1024 * 1024,
        downloadConcurrency: 8,
        downloadChunkSize: 5 * 1024 * 1024,
    }),
});