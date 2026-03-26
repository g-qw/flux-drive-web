<template>
<div class="gallery-wrapper">
    <div v-if="loading && videos.length === 0" class="video-grid">
        <div v-for="i in 8" :key="i" class="skeleton-card"></div>
    </div>

    <div class="video-grid">
        <div 
            v-for="video in videos" 
            :key="video.id" 
            class="video-card"
            @mouseenter="activeId = video.id"
            @mouseleave="activeId = null"
            @click="openPlayer(video)"
            >
            <div class="cover-container">
                <video 
                    :src="video.originalUrl + '#t=1'"
                    class="base-video"
                    muted 
                    playsinline
                    preload="metadata"
                    @loadedmetadata="e => loadVideoMetadata(e, video.id)">
                </video>
                
                <transition name="fade">
                    <div v-if="activeId === video.id" class="preview-overlay">
                        <img :src="video.displayUrl" class="gif-preview" />
                    </div>
                </transition>

                <div class="video-badge duration">{{ videoDurations[video.id] ? formatTime(videoDurations[video.id]) : '00:00' }}</div>
                <div class="play-overlay">
                    <div class="play-btn">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                    </div>
                </div>
            </div>
            <div class="video-meta">
                <h4 class="title">{{ video.name }}</h4>
            </div>
        </div>
    </div>

    
    <div ref="loadMoreRef" class="load-more-container">
        <div v-if="mediaStore.loading && mediaStore.resolveVideos.length > 0" class="infinite-loader">
            <div class="loader-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
            <span class="loading-text">正在加载更多内容....</span>
        </div>
    
        <div v-else-if="!mediaStore.hasMore && mediaStore.resolvedVideos.length > 0" class="end-of-gallery">
            <div class="end-line"></div>
            <div class="end-content">
                <svg-icon icon-class="end" size="1.25rem"/>
                <span>已经到底啦，没有更多图片了</span>
            </div>
            <div class="end-line"></div>
        </div>

        <div v-if="!mediaStore.loading && mediaStore.resolvedVideos.length === 0" class="empty-state-modern">
            <div class="empty-icon-wrapper">
                <svg-icon icon-class="empty" size="4rem"/>
            </div>
            <h3>空空如也</h3>
            <p>暂时没有找到视频资源</p>
        </div>
    </div>

    <transition name="player-fade">
        <div v-if="selectedVideo" class="player-modal" @click.self="closePlayer">
            <button class="close-modal" @click="closePlayer">&times;</button>
            
            <div class="player-container" @mousemove="showControlsTemporary">
            <video
                ref="videoRef"
                :src="selectedVideo.originalUrl"
                class="main-player"
                @timeupdate="handleTimeUpdate"
                @loadedmetadata="onMetadataLoaded"
                @waiting="isBuffering = true"
                @playing="isBuffering = false"
                @click="togglePlay"
            ></video>

            <div v-if="isBuffering" class="player-loader">
                <div class="spinner-large"></div>
            </div>

            <div class="custom-controls" :class="{ 'controls-hidden': !controlsVisible }">
                <div class="progress-container" @click="seek">
                <div class="progress-bg"></div>
                <div class="progress-bar" :style="{ width: progress + '%' }">
                    <div class="progress-dot"></div>
                </div>
                </div>

                <div class="control-bottom">
                <div class="left-controls">
                    <button @click="togglePlay" class="ctrl-btn">
                    <svg v-if="!isPlaying" viewBox="0 0 24 24" fill="white" width="24"><path d="M8 5v14l11-7z"/></svg>
                    <svg v-else viewBox="0 0 24 24" fill="white" width="24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                    </button>
                    <span class="time-display">{{ formatTime(currentTime) }} / {{ formatTime(duration) }}</span>
                </div>

                <div class="right-controls">
                    <select v-model="playbackRate" @change="changeRate" class="rate-select">
                        <option value="0.5">0.5x</option>
                        <option value="1.0">1.0x</option>
                        <option value="1.5">1.5x</option>
                        <option value="2.0">2.0x</option>
                    </select>
                    <div class="volume-box">
                        <svg viewBox="0 0 24 24" fill="white" width="20"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>
                        <input type="range" v-model="volume" min="0" max="1" step="0.1" @input="updateVolume">
                    </div>
                    <button @click="toggleFullscreen" class="ctrl-btn">
                    <svg viewBox="0 0 24 24" fill="white" width="20"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
                    </button>
                </div>
                </div>
            </div>
            </div>
        </div>
    </transition>
</div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { useMediaStore } from '@/store/media';
import { storeToRefs } from 'pinia';

const mediaStore = useMediaStore();
const { resolvedVideos: videos, loading } = storeToRefs(mediaStore);
const activeId = ref(null);
const videoDurations = ref({}); // 用于存储列表视频的时长映射表
const loadMoreRef = ref(null);
let observer = null; // 存放观察器实例

// 处理每个视频的元数据加载
const loadVideoMetadata = (e, videoId) => {
    const duration = e.target.duration;
    if (duration && duration !== Infinity) {
        videoDurations.value[videoId] = duration;
    }
};

const initObserver = () => {
    observer = new IntersectionObserver((entries) => {
        const target = entries[0];
        if (target.isIntersecting && !mediaStore.loading && mediaStore.hasMore) {
            handleAutoLoad();
        }
    }, {
        rootMargin: '100px', // 提前 200px 触发加载，提升用户体验
        threshold: 0.1 // 元素至少 10% 可见时触发
    });

    if (loadMoreRef.value) {
        observer.observe(loadMoreRef.value);
    }
};

let isCalling = false;
const handleAutoLoad = async () => {
    // 再次确认状态，双重保险防止并发请求
    if (isCalling || mediaStore.loading || !mediaStore.hasMore) return;
    
    isCalling = true;
    try {
        await mediaStore.loadVideos();
    } finally {
        // 延迟释放锁，给 DOM 渲染留出时间，防止连续触发
        setTimeout(() => {
            isCalling = false;
        }, 500); 
    }
};

onMounted(async () => {
    await mediaStore.initVideos();

    await nextTick();

    initObserver();
});

onUnmounted(() => {
    window.removeEventListener('keydown', handleEsc);

    if (observer) {
        observer.disconnect();
    }
});

// 播放器相关状态
const selectedVideo = ref(null);
const videoRef = ref(null);
const isPlaying = ref(false);
const isBuffering = ref(false);
const currentTime = ref(0);
const duration = ref(0);
const progress = ref(0);
const volume = ref(0.8);
const playbackRate = ref("1.0");
const controlsVisible = ref(true);
let timer = null;

const openPlayer = (video) => {
    selectedVideo.value = video;
    document.body.style.overflow = 'hidden'; // 禁止背景滚动
    window.addEventListener('keydown', handleEsc);
};

const closePlayer = () => {
    selectedVideo.value = null;
    isPlaying.value = false;
    document.body.style.overflow = '';
    window.removeEventListener('keydown', handleEsc);
};

const handleEsc = (e) => {
    if (e.key === 'Escape') closePlayer();
    if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
    }
};

const togglePlay = () => {
    if (videoRef.value.paused) {
        videoRef.value.play();
        isPlaying.value = true;
    } else {
        videoRef.value.pause();
        isPlaying.value = false;
    }
};

const onMetadataLoaded = () => {
    duration.value = videoRef.value.duration;
};

const handleTimeUpdate = () => {
    currentTime.value = videoRef.value.currentTime;
    progress.value = (currentTime.value / duration.value) * 100;
};

const seek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    videoRef.value.currentTime = pos * duration.value;
};

const updateVolume = () => {
    videoRef.value.volume = volume.value;
};

const changeRate = () => {
    videoRef.value.playbackRate = parseFloat(playbackRate.value);
};

const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
        videoRef.value.parentElement.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
};

const showControlsTemporary = () => {
    controlsVisible.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
        if (isPlaying.value) controlsVisible.value = false;
    }, 3000);
};

const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
};
</script>

<style scoped>
:root {
  --card-radius: 16px;
  --accent-color: #6366f1;
}

.gallery-wrapper {
  padding: 20px;
  background: #f8fafc;
}

/* 网格布局 */
.video-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
}

/* 卡片容器 */
.video-card {
  background: white;
  border-radius: var(--card-radius);
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1);
  cursor: pointer;
  border: 1px solid rgba(0,0,0,0.05);
}

.video-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 12px 24px -8px rgba(0, 0, 0, 0.15);
}

/* 封面容器 */
.cover-container {
  position: relative;
  aspect-ratio: 16/9;
  background: #e2e8f0;
  overflow: hidden;
}

.base-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.gif-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  background: #000;
}

/* 角标设计 */
.video-badge {
  position: absolute;
  z-index: 3;
  padding: 2px 6px;
  background: rgba(0,0,0,0.7);
  color: white;
  font-size: 11px;
  font-weight: 600;
  border-radius: 4px;
  backdrop-filter: blur(4px);
}
.duration { bottom: 8px; right: 8px; }
.quality { top: 8px; left: 8px; background: var(--accent-color); }

/* 播放按钮层 */
.play-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 4;
  opacity: 0;
  transition: 0.3s;
}
.video-card:hover .play-overlay { opacity: 1; }

.play-btn {
  width: 48px;
  height: 48px;
  background: white;
  color: var(--accent-color);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  transform: scale(0.8);
  transition: 0.3s;
}
.video-card:hover .play-btn { transform: scale(1); }

/* 元数据区 */
.video-meta {
  padding: 12px;
}

.title {
  margin: 0 0 6px 0;
  font-size: 15px;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 动画 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* 骨架屏动画 */
@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}
.skeleton-card {
  aspect-ratio: 16/10;
  background: #e2e8f0;
  border-radius: var(--card-radius);
  animation: pulse 1.5s infinite;
}

.load-more-container {
  min-height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}

.infinite-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.loader-dots {
  display: flex;
  gap: 6px;
}

.loader-dots span {
  width: 10px;
  height: 10px;
  background-color: #6366f1;
  border-radius: 50%;
  animation: dot-pulse 1.5s infinite ease-in-out;
}

.loader-dots span:nth-child(2) { animation-delay: 0.2s; }
.loader-dots span:nth-child(3) { animation-delay: 0.4s; }

@keyframes dot-pulse {
  0%, 100% { transform: scale(0.5); opacity: 0.3; }
  50% { transform: scale(1.1); opacity: 1; }
}

.loader-text {
  font-size: 0.8rem;
  color: #6366f1;
  font-weight: 500;
  letter-spacing: 1px;
}

/* 底部“到底了”样式 */
.end-of-gallery {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 5rem;
  padding-bottom: 1rem;
  gap: 20px;
  width: 80%;
  margin: 0 auto;
}

.end-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, transparent, #e2e8f0, transparent);
}

.end-content {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #a5b1c0;
  font-size: 0.9rem;
  white-space: nowrap;
}

/* 空状态样式 */
.empty-state-modern {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 100px 20px;
  text-align: center;
}

.empty-icon-wrapper {
  margin-bottom: 20px;
  opacity: 0.5;
  filter: grayscale(1);
}

.empty-state-modern h3 {
  color: #334155;
  margin: 0 0 8px 0;
  font-size: 1.2rem;
}

.empty-state-modern p {
  color: #94a3b8;
  font-size: 0.9rem;
}

/* ========== 视频播放器 ========== */

.player-modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.95);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
}

.close-modal {
  position: absolute;
  top: 20px;
  right: 30px;
  background: none;
  border: none;
  color: white;
  font-size: 40px;
  cursor: pointer;
  z-index: 1001;
  opacity: 0.6;
  transition: 0.3s;
}
.close-modal:hover { opacity: 1; }

.player-container {
  position: relative;
  width: 90%;
  max-width: 1100px;
  aspect-ratio: 16/9;
  background: black;
  box-shadow: 0 20px 50px rgba(0,0,0,0.5);
  border-radius: 8px;
  overflow: hidden;
}

.main-player {
  width: 100%;
  height: 100%;
  cursor: pointer;
}

/* 控制条样式 */
.custom-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: linear-gradient(transparent, rgba(0,0,0,0.8));
  padding: 20px;
  padding-top: 40px;
  transition: opacity 0.4s, transform 0.4s;
}

.controls-hidden {
  opacity: 0;
  transform: translateY(10px);
  pointer-events: none;
}

/* 进度条 */
.progress-container {
  height: 4px;
  background: rgba(255,255,255,0.2);
  cursor: pointer;
  position: relative;
  margin-bottom: 15px;
  transition: 0.2s;
}
.progress-container:hover { height: 6px; }

.progress-bar {
  height: 100%;
  background: #6366f1;
  position: relative;
}

.progress-dot {
  position: absolute;
  right: -6px;
  top: 50%;
  transform: translateY(-50%);
  width: 12px;
  height: 12px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(0,0,0,0.3);
  opacity: 0;
  transition: 0.2s;
}
.progress-container:hover .progress-dot { opacity: 1; }

.control-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.left-controls, .right-controls {
  display: flex;
  align-items: center;
  gap: 15px;
}

.ctrl-btn {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  padding: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}
.ctrl-btn:hover { background: rgba(255,255,255,0.1); }

.time-display {
  color: white;
  font-size: 13px;
  font-family: monospace;
}

.volume-box {
  display: flex;
  align-items: center;
  gap: 8px;
}

.volume-box input[type="range"] {
  width: 60px;
  accent-color: #6366f1;
}

.rate-select {
    background: transparent;
    color: white;
    border: 1px solid rgba(255,255,255,0.3);
    border-radius: 4px;
    font-size: 12px;
    padding: 2px 5px;
    outline: none;
}

.rate-select option {
    background-color: rgba(0, 0, 0, 0.9);
    color: white;
    padding: 10px;
}

/* 缓冲动画 */
.player-loader {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.2);
}

.spinner-large {
  width: 50px;
  height: 50px;
  border: 3px solid rgba(255,255,255,0.3);
  border-top-color: #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 动画 */
.player-fade-enter-active, .player-fade-leave-active { transition: all 0.4s ease; }
.player-fade-enter-from, .player-fade-leave-to { opacity: 0; transform: scale(1.05); }
</style>