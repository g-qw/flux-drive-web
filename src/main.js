import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from '@/App.vue'
import router from '@/router/router'
import SvgIcon from '@/components/SvgIcon.vue'
import 'virtual:svg-icons-register'; // 引入插件注册svg图标

const app = createApp(App);
app.component('SvgIcon', SvgIcon)
    .use(router)
    .use(new createPinia())
    .mount('#app');