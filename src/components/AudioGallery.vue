<template>
  <div class="music-container">
    <div class="bg-glow"></div>
    <div class="bg-glow bg-glow-secondary"></div>

    <div class="music-card">
      <div class="card-header">
        <h3 class="title">播放列表</h3>
        <span class="count">{{ mediaStore.resolvedAudios?.length || 0 }} 首歌曲</span>
      </div>

      <div class="scroll-wrapper">
        <ul class="audio-list">
          <li 
            v-for="(audio, index) in mediaStore.resolvedAudios" 
            :key="audio.id"
            class="audio-item"
            :class="{ active: currentIndex === index }"
            @click="handlePlay(index)"
            :style="{ '--delay': index * 0.05 + 's' }"
          >
            <div class="item-content">
              <div class="index-box">
                <span v-if="currentIndex !== index" class="index-num">{{ index + 1 }}</span>
                <div v-else class="playing-icon" :class="{ paused: !isPlaying }">
                  <span></span><span></span><span></span>
                </div>
              </div>

              <div class="audio-info">
                <span class="audio-name">{{ audio.name }}</span>
                <div class="audio-meta">
                  <span class="audio-duration">{{ formatDuration(audioDurations[audio.id]) }}</span>
                </div>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <div class="player-bar" v-if="currentAudio">
        <div class="current-info">
          <div class="info-text">
            <span class="playing-tag" v-if="isPlaying">NOW PLAYING</span>
            <span class="current-name">{{ currentAudio.name }}</span>
          </div>
          <div class="current-time-display">
            {{ formatDuration(currentTime) }} / {{ formatDuration(duration) }}
          </div>
        </div>

        <div class="progress-wrapper" @click="seekAudio">
          <div class="progress-bg"></div>
          <div class="progress-current" :style="{ width: progressPercent + '%' }"></div>
        </div>
        
        <div class="player-controls">
          <div class="time-info">
            {{ formatDuration(currentTime) }}
          </div>

          <div class="control-buttons">
            <button class="btn-icon" @click.stop="playPrev" :disabled="currentIndex === 0">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
            </button>
            <button class="btn-icon btn-play" @click.stop="togglePlay">
              <svg v-if="!isPlaying" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              <svg v-else viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
            </button>
            <button class="btn-icon" @click.stop="playNext" :disabled="currentIndex === mediaStore.resolvedAudios.length - 1">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
            </button>
          </div>

          <div class="time-info">
            {{ formatDuration(duration) }}
          </div>
        </div>
      </div>
    </div>

    <audio 
      ref="audioRef" 
      @timeupdate="onTimeUpdate" 
      @loadedmetadata="onLoadedMetadata"
      @ended="playNext"
    ></audio>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useMediaStore } from '@/store/media'; // 请确保路径正确

const mediaStore = useMediaStore();
const audioDurations = ref({});
const currentIndex = ref(null);

// 播放器状态
const audioRef = ref(null);
const isPlaying = ref(false);
const currentTime = ref(0);
const duration = ref(0);

const currentAudio = computed(() => {
  if (currentIndex.value === null || !mediaStore.resolvedAudios) return null;
  return mediaStore.resolvedAudios[currentIndex.value];
});

const progressPercent = computed(() => {
  if (!duration.value) return 0;
  return (currentTime.value / duration.value) * 100;
});

onMounted(async () => {
  await mediaStore.initAudios();
  // 预加载所有音频时长
  for (const audio of mediaStore.resolvedAudios) {
    loadAudioMetadata(audio);
  }
});

// 播放/切歌逻辑
const handlePlay = (index) => {
  if (currentIndex.value === index) {
    togglePlay();
    return;
  }
  
  currentIndex.value = index;
  const audio = mediaStore.resolvedAudios[index];

  console.log(audio);
  
  if (audioRef.value && audio) {
    // 修复 Bug 的核心：先暂停，换源，强制 load，再播放
    audioRef.value.pause();
    audioRef.value.src = audio.url;
    audioRef.value.load(); // 强制重置音频对象状态
    
    audioRef.value.play()
      .then(() => {
        isPlaying.value = true;
      })
      .catch(err => {
        console.error("播放失败，请检查文件格式或链接:", err);
        isPlaying.value = false;
      });
  }
};

const togglePlay = () => {
  if (!audioRef.value || currentIndex.value === null) return;
  if (isPlaying.value) {
    audioRef.value.pause();
    isPlaying.value = false;
  } else {
    audioRef.value.play();
    isPlaying.value = true;
  }
};

const playPrev = () => {
  if (currentIndex.value > 0) handlePlay(currentIndex.value - 1);
};

const playNext = () => {
  if (currentIndex.value < mediaStore.resolvedAudios.length - 1) {
    handlePlay(currentIndex.value + 1);
  } else {
    // 列表播放完毕
    isPlaying.value = false;
  }
};

// 进度与时间管理
const onTimeUpdate = (e) => {
  currentTime.value = e.target.currentTime;
};

const onLoadedMetadata = (e) => {
  duration.value = e.target.duration;
};

const seekAudio = (e) => {
  if (!audioRef.value || !duration.value) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const percent = clickX / rect.width;
  audioRef.value.currentTime = percent * duration.value;
};

// 格式化时间
const formatDuration = (seconds) => {
  if (!seconds || isNaN(seconds)) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// 获取单曲时长用于列表展示
const loadAudioMetadata = async (audio) => {
  const audioElement = new Audio(audio.url);
  try {
    await new Promise((resolve) => {
      audioElement.addEventListener('loadedmetadata', resolve, { once: true });
      setTimeout(resolve, 3000); // 3秒超时防挂死
    });
    audioDurations.value[audio.id] = audioElement.duration;
  } finally {
    audioElement.src = '';
    audioElement.load();
  }
};
</script>

<style scoped>
/* 核心变量定义直接挂载在容器上 */
.music-container {
  --primary-color: #6366f1;
  --primary-hover: #4f46e5;
  --primary-glow: rgba(99, 102, 241, 0.4);
  --secondary-glow: rgba(236, 72, 153, 0.3);
  --text-main: #0f172a;
  --text-muted: #64748b;
  
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 80vh; /* 撑满屏幕高度以便居中 */
  margin-top: 1rem;
  background: #f1f5f9;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

/* 背景双色光效营造现代感 */
.bg-glow {
  position: absolute;
  width: 40vw;
  height: 40vw;
  background: radial-gradient(circle, var(--primary-glow) 0%, transparent 60%);
  top: -10%;
  right: -10%;
  z-index: 0;
  border-radius: 50%;
  filter: blur(60px);
}
.bg-glow-secondary {
  background: radial-gradient(circle, var(--secondary-glow) 0%, transparent 60%);
  bottom: -10%;
  left: -10%;
  top: auto;
  right: auto;
}

/* 音乐卡片主体 */
.music-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1000px;
  max-height: 800px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.card-header {
  padding: 32px 24px 20px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.title {
  margin: 0;
  font-size: 1.75rem;
  color: var(--text-main);
  font-weight: 800;
  letter-spacing: -0.5px;
}

.count {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-weight: 500;
  background: rgba(0,0,0,0.05);
  padding: 4px 10px;
  border-radius: 12px;
}

/* 列表滚动区 */
.scroll-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 0 16px 10px;
}

.scroll-wrapper::-webkit-scrollbar {
  width: 6px;
}
.scroll-wrapper::-webkit-scrollbar-track {
  background: transparent;
}
.scroll-wrapper::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.2);
  border-radius: 10px;
}
.scroll-wrapper::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.4);
}

.audio-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

/* 列表项 */
.audio-item {
  margin-bottom: 8px;
  border-radius: 16px;
  transition: all 0.25s ease;
  cursor: pointer;
  animation: fadeInUp 0.4s ease-out both;
  animation-delay: var(--delay, 0s);
  background: transparent;
}

.item-content {
  display: flex;
  align-items: center;
  padding: 12px 16px;
}

.audio-item:hover {
  background: var(--bg-hover);
}

.audio-item.active {
  background: #ffffff;
  box-shadow: 0 4px 15px rgba(99, 102, 241, 0.1);
  border: 1px solid rgba(99, 102, 241, 0.1);
}

.index-box {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
}

.index-num {
  font-size: 0.9rem;
  color: var(--text-muted);
  font-weight: 600;
}

.audio-info {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-width: 0;
}

.audio-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-main);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.3s;
}

.audio-meta {
  margin-left: 16px;
  flex-shrink: 0;
}

.audio-duration {
  font-size: 0.8rem;
  color: var(--text-muted);
  font-weight: 500;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.audio-item.active .audio-name {
  color: var(--primary-color);
}
.audio-item.active .audio-duration {
  color: var(--primary-color);
}

/* 播放跳动图标 */
.playing-icon {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 14px;
}
.playing-icon span {
  width: 3px;
  background: var(--primary-color);
  border-radius: 2px;
  animation: bounce 0.6s ease-in-out infinite alternate;
}
.playing-icon span:nth-child(2) { animation-delay: 0.2s; }
.playing-icon span:nth-child(3) { animation-delay: 0.4s; }
.playing-icon.paused span {
  animation-play-state: paused;
  height: 4px !important;
}

@keyframes bounce {
  from { height: 4px; }
  to { height: 14px; }
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(15px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ================= 底部播放器 ================= */
.player-bar {
  background: rgba(255, 255, 255, 0.9);
  border-top: 1px solid rgba(255, 255, 255, 0.5);
  padding: 16px 24px 24px;
  border-radius: 0 0 28px 28px;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.03);
  backdrop-filter: blur(10px);
}

.current-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 12px;
  padding: 0 4px;
}

.info-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
}

.playing-tag {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--primary-color);
  letter-spacing: 1px;
}

.current-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.current-time-display {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-family: ui-monospace, monospace;
  font-weight: 600;
  flex-shrink: 0;
}

/* 进度条 */
.progress-wrapper {
  position: relative;
  height: 20px;
  display: flex;
  align-items: center;
  cursor: pointer;
  margin-bottom: 12px;
}
.progress-bg {
  width: 100%;
  height: 4px;
  background: #e2e8f0;
  border-radius: 2px;
}
.progress-current {
  position: absolute;
  left: 0;
  height: 4px;
  background: var(--primary-color);
  border-radius: 2px;
  transition: width 0.1s linear;
}
.progress-current::after {
  content: '';
  position: absolute;
  right: -5px;
  top: -3px;
  width: 10px;
  height: 10px;
  background: #fff;
  border: 2px solid var(--primary-color);
  border-radius: 50%;
  opacity: 0;
  transition: opacity 0.2s;
}
.progress-wrapper:hover .progress-current::after {
  opacity: 1;
}

/* 控制按钮区 */
.player-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.time-info {
  font-size: 0.8rem;
  color: var(--text-muted);
  font-weight: 500;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  width: 45px;
}
.time-info:last-child {
  text-align: right;
}

.control-buttons {
  display: flex;
  align-items: center;
  gap: 16px;
}

.btn-icon {
  background: none;
  border: none;
  color: var(--text-main);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  transition: all 0.2s;
}
.btn-icon svg {
  width: 24px;
  height: 24px;
}
.btn-icon:hover:not(:disabled) {
  background: rgba(0,0,0,0.05);
  color: var(--primary-color);
}
.btn-icon:disabled {
  color: #cbd5e1;
  cursor: not-allowed;
}

.btn-play {
  background: var(--primary-color);
  color: white;
  width: 48px;
  height: 48px;
  box-shadow: 0 4px 12px var(--primary-glow);
}
.btn-play svg {
  width: 28px;
  height: 28px;
}
.btn-play:hover:not(:disabled) {
  background: var(--primary-hover);
  color: white;
  transform: scale(1.05);
}
</style>