<template>
    <main class="home">
        <div class="parallax start modern-landing" ref="parallaxStart">
            <div class="orb orb-1"></div>
            <div class="orb orb-2"></div>

            <nav class="navbar">
                <div class="logo">Cloud<span>Storage</span></div>
                <button class="nav-btn">开发者文档</button>
            </nav>

            <main class="hero-section">
                <div class="content">
                    <h1 class="title">
                        让数据在<br />
                        <span class="gradient-text">云端自由呼吸</span>
                    </h1>
                    <p class="subtitle">
                        安全、极速、无界的存储体验。不仅仅是备份，更是您的第二数字大脑。
                    </p>
                    
                    <div class="action-group">
                        <button class="primary-btn" @click="$router.push({name: 'login'})">
                            立即开启之旅
                            <svg class="icon" viewBox="0 0 24 24"><path d="M13.025 1l-2.847 2.828 6.176 6.176h-16.354v3.992h16.354l-6.176 6.176 2.847 2.828 10.975-11z"/></svg>
                        </button>
                    </div>
                </div>

                <div class="visual-card">
                    <div class="glass-card">
                        <div class="card-item">
                            <div class="dot green"></div>
                            <span>响应式流式传输</span>
                        </div>
                        <div class="card-item">
                            <div class="dot blue"></div>
                            <span>智能分块上传</span>
                        </div>
                        <div class="card-item">
                            <div class="dot purple"></div>
                            <span>零拷贝下载加速</span>
                        </div>
                    </div>
                </div>
            </main>

            <div class="next" @click="scrollToNextParallax(1)">
                <svg-icon icon-class="arrow-down" color="rgba(255, 255, 255, 0.5)" size="1.5em"></svg-icon>
            </div>
        </div>

        <div v-for="(parallax, index) in parallaxes" :key="parallax.classname" :class="['parallax', parallax.classname]" ref="parallaxRefs">
            <div class="content item">
                <div class="title">{{ parallax.title }}</div>
                <div class="intro">{{ parallax.intro }}</div>
            </div>
            <div class="next" @click="scrollToNextParallax(parallax.index)">
                <svg-icon icon-class="arrow-down" color="rgba(255, 255, 255, 0.5)" size="1.5em" v-if="index < parallaxes.length - 1"></svg-icon>
            </div>
        </div>
    </main>

    <footer>
        <div class="footer">
            <div class="follow">
                <div v-for="follow in follows" :key="follow.icon" class="follow-icon">
                    <a :href="follow.href">
                        <svg-icon :icon-class="follow.icon" color="rgba(255, 255, 255, 0.3)" size="1.6em"/>
                    </a>
                </div>
            </div>
            <div class="links">
                <div v-for="item in linkItems" :key="item.title" class="link-item">
                    <h3>{{ item.title }}</h3>
                    <ul>
                        <li v-for="link in item.links" :key="link.text">
                            <a :href="link.href">{{ link.text }}</a>
                        </li>
                    </ul>
                </div>
            </div>
            <div class="top">
                <svg-icon icon-class="top" size="2em" color="rgba(255, 255, 255, 0.5)" @click="scrollToTop"></svg-icon>
            </div>
            <div class="copyright">Copyright © 1998 - 2026 Nebula Cloud Storage. Built for the future.</div>
        </div>  
    </footer>
</template>

<script>
export default {
    data() {
        return {
            brand: '云存储',
            parallaxStart: {
                title1: '记录每一份热爱',
                title2: '让美好永远陪伴',
                intro: '为你电脑/手机中的文件提供云备份、预览、分享等服务，帮你更便捷安全地管理数据。'
            },
            parallaxes: [
                { classname: 'p1', title: '智能管理，简化操作', intro: '复杂的数据管理不再是难题。我们的智能管理系统，通过简化的操作流程，让您轻松管理大量数据，释放您的双手，专注于更重要的事务。', index: 2 },
                { classname: 'p2', title: '高效同步，无缝协作', intro: '工作流程中的每一步都至关重要。我们的高效同步技术，让团队协作变得无缝而流畅，每个成员都能实时访问最新资料，提升工作效率，共创辉煌。', index: 3 },
                { classname: 'p3', title: '全球访问，极速体验', intro: '无论您身在何处，我们的全球访问服务都能提供极速的网络体验。无论距离多远，都能即刻访问所需数据，让远程工作和国际合作变得轻松自如。', index: 4 },
                { classname: 'p4', title: '智能管理，简化操作', intro: '复杂的数据管理不再是难题。我们的智能管理系统，通过简化的操作流程，让您轻松管理大量数据，释放您的双手，专注于更重要的事务。', index: 5 },
                { classname: 'p5', title: '数据加密，隐私保护', intro: '在信息泛滥的时代，隐私保护至关重要。我们的数据加密技术，为您的数据安全筑起坚不可摧的防线，确保您的隐私得到最大程度的尊重和保护。', index: 6 },
                { classname: 'p6', title: '一键预览，效率倍增', intro: '无论您存储的是文档、图片还是视频，我们的文件预览功能都能让您在云端轻松预览，无需下载即可查看文件内容，节省您的宝贵时间和存储空间。', index: -1 }
            ],
            follows:[
                { href: "#weibo", icon: "weibo" },
                { href: "#wechat", icon: "wechat" },
                { href: "#qq", icon: "qq" },
                { href: "#x", icon: "x" },
                { href: "#youtube", icon: "youtube" },
                { href: "#share", icon: "share" }
            ],
            linkItems:[
                { title: "关于我们", links: [{ href: "#society_join", text: "加入我们" }, { href: "#campus_join", text: "校园招聘" }, { href: "#internation_join", text: "国际招聘" }] },
                { title: "联系我们", links: [{ href: "#service", text: "客户服务" }, { href: "#cooperation", text: "合作洽谈" }, { href: "#media", text: "媒体采访" }, { href: "#invest", text: "投资采购" }] },
                { title: "法律信息", links: [{ href: "#service-agreement", text: "服务协议" }, { href: "#privacy-policy", text: "隐私政策" }, { href: "#law-and-disclaimer", text: "法律声明" }] },
                { title: "帮助中心", links: [{ href: "#security", text: "隐私安全" }, { href: "#document", text: "使用文档" }, { href: "#authorization", text: "授权认证" }, { href: "#report", text: "举报投诉" }] }
            ]
        }
    },
    methods: {
        scrollToNextParallax(index) {
            const target = this.$refs.parallaxRefs[index];
            const elementTop = target.offsetTop;
            window.scrollTo({
                top: elementTop,
                behavior: 'smooth'
            });
        },
        scrollToTop() {
            window.scroll({
                top: 0,
                left: 0,
                behavior: 'auto'
            });
        }
    },
    mounted() {
        this.observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.intersectionRatio >= 0.5) {
                    const targetElement = entry.target;
                    const elementTop = targetElement.offsetTop;
                    window.scrollTo({
                        top: elementTop,
                        behavior: 'smooth'
                    });
                }
            });
        }, { root: null, rootMargin: '0px', threshold: 0.5 });

        const parallaxRefs = this.$refs.parallaxRefs;
        parallaxRefs.unshift(this.$refs.parallaxStart)
        parallaxRefs.forEach((el) => {
            this.observer.observe(el);
        });
    },
    beforeUnmount() {
        const parallaxRefs = this.$refs.parallaxRefs;
        parallaxRefs.forEach((el) => {
            if(el) this.observer.unobserve(el);
        });
        this.observer.disconnect();
    },    
}
</script>

<style scoped>
* {
    padding: 0;
    margin: 0;
    box-sizing: border-box;
    font-family: "Helvetica Neue", Helvetica, Arial, "PingFang SC", sans-serif;
}

.modern-landing {
    min-height: 100vh;
    background-color: #0f172a !important; /* 强制覆盖背景 */
    color: #f8fafc;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
}

/* 装饰性背景球 */
.orb {
    position: absolute;
    filter: blur(80px);
    border-radius: 50%;
    z-index: 0;
}
.orb-1 { width: 400px; height: 400px; background: rgba(99, 102, 241, 0.15); top: -100px; right: -50px; }
.orb-2 { width: 300px; height: 300px; background: rgba(168, 85, 247, 0.15); bottom: 100px; left: -50px; }

/* 导航栏 */
.navbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 2rem 10%;
    z-index: 10;
}
.logo { font-size: 1.5rem; font-weight: 800; letter-spacing: -1px; }
.logo span { color: #6366f1; }
.nav-btn { background: none; border: 1px solid rgba(255,255,255,0.2); color: white; padding: 0.5rem 1.2rem; border-radius: 8px; cursor: pointer; transition: 0.3s; }
.nav-btn:hover { background: rgba(255,255,255,0.1); }

/* 主体区域布局优化：将卡片推向右侧 */
.hero-section {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between; /* 关键：推开左右内容 */
    padding: 0 10%;
    gap: 4rem;
    z-index: 1;
}

.content { 
    flex: 1; 
    text-align: left; /* 确保左对齐 */
}

.title { font-size: 4.5rem; line-height: 1.1; margin-bottom: 1.5rem; font-weight: 800; }
.gradient-text {
    background: linear-gradient(90deg, #818cf8, #c084fc);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
}
.subtitle { font-size: 1.25rem; color: #94a3b8; max-width: 500px; margin-bottom: 2.5rem; line-height: 1.6; }

/* 核心按钮 */
.primary-btn {
    display: flex;
    align-items: center;
    gap: 12px;
    background: #6366f1;
    color: white;
    border: none;
    padding: 1.2rem 2.5rem;
    font-size: 1.1rem;
    font-weight: 600;
    border-radius: 12px;
    cursor: pointer;
    transition: transform 0.3s, box-shadow 0.3s;
    box-shadow: 0 10px 25px -5px rgba(99, 102, 241, 0.4);
}
.primary-btn:hover {
    transform: translateY(-3px);
    box-shadow: 0 20px 30px -10px rgba(99, 102, 241, 0.6);
}
.icon { width: 18px; fill: white; }

/* 视觉展示卡片位置微调 */
.visual-card { 
    flex: 1; 
    display: flex; 
    justify-content: flex-end; /* 显式靠右对齐 */
}
.glass-card {
    background: rgba(255, 255, 255, 0.03);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    padding: 2.5rem;
    border-radius: 24px;
    width: 320px;
    transform: rotate(5deg); /* 旋转度数微调 */
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}
.card-item { display: flex; align-items: center; gap: 15px; margin: 1.5rem 0; font-weight: 500; color: #fff; }
.dot { width: 10px; height: 10px; border-radius: 50%; }
.green { background: #10b981; box-shadow: 0 0 10px #10b981; }
.blue { background: #3b82f6; box-shadow: 0 0 10px #3b82f6; }
.purple { background: #a855f7; box-shadow: 0 0 10px #a855f7; }

/* 通用 Parallax 基础样式 */
.home .parallax {
    width: 100%;
    height: 100vh;
    position: relative;
    background-attachment: fixed;
    background-size: cover;
    background-position: center;
}

.home .p1 { background-image: url("@/assets/image/1.jpg"); }
.home .p2 { background-image: url("@/assets/image/2.jpg"); }
.home .p3 { background-image: url("@/assets/image/3.jpg"); }
.home .p4 { background-image: url("@/assets/image/4.jpg"); }
.home .p5 { background-image: url("@/assets/image/5.jpg"); }
.home .p6 { background-image: url("@/assets/image/6.jpg"); }

.home .parallax .next {
    position: absolute;
    bottom: 3vh;
    left: 50%;
    transform: translateX(-50%);
    cursor: pointer;
    z-index: 10;
}

/* 适配原有的 CSS */
.home .parallax .item {
    padding: 40px;
    background-color: rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(10px);
    border-radius: 15px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.home .parallax .content {
    width: 50vw;
    display: flex;
    justify-content: center;
    align-items: center;
    flex-direction: column;
    color: #fff;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
}

.home .parallax .item {
    padding: 40px;
    background-color: rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(10px);
    border-radius: 15px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.home .parallax .item .title {
    font-size: 3vw;
    padding-bottom: 2vh;
}

.home .parallax .item .intro {
    font-size: 1.1vw;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.6);
}

.home .parallax .next {
    position: absolute;
    bottom: 2vh;
    left: 50%;
    transform: translateX(-50%);
    cursor: pointer;
    transition: transform 0.3s ease;
}

.home .parallax .next:hover {
    transform: translate(-50%, 5px);
}

.footer {
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    flex-direction: column;
    background-color: #000;
    padding-top: 5vh;
}

.footer .follow {
    margin: 0 auto;
    width: 60%;
    height: 10vh;
    display: flex;
    justify-content: center;
    align-items: center;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.footer .follow .follow-icon {
    padding: 0 1.5vw;
}

.footer .follow svg:deep(use) {
    transition: all 0.3s ease;
}

.footer .follow svg:hover:deep(use) {
    fill: rgba(255, 255, 255, 1); /* 还原悬停加亮逻辑 */
}

.footer .links {
    padding: 6vh 0;
    display: flex;
    justify-content: space-around;
    width: 80%;
}

.footer .link-item h3 {
    color: rgba(255, 255, 255, 0.9);
    font-size: 1.1rem;
    margin-bottom: 2vh;
}

.footer .link-item ul { list-style: none; }

.footer .link-item li { margin-bottom: 10px; }

.footer .link-item a {
    color: rgba(255, 255, 255, 0.4);
    text-decoration: none;
    font-size: 0.9rem;
    transition: color 0.3s;
}

.footer .link-item a:hover {
    color: #fff;
    text-decoration: underline;
}

.footer .top {
    position: absolute;
    bottom: 5vh;
    right: 2.5vw;
    cursor: pointer;
}

.footer .copyright {
    color: rgba(255, 255, 255, 0.4);
    font-size: 0.8vw;
    padding: 4vh 0;
}
</style>