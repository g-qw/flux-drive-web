import { defineStore } from 'pinia';

export const useNavStore = defineStore('nav', {
    state: () => ({
        currentTab: 'home',
    }),
    actions: {
        setCurrentTab(tabId) {
            this.currentTab = tabId;
        }
    }
});