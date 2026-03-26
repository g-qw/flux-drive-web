<template>
  <Transition name="fade">
    <div v-if="visible" class="modal-overlay" @click.self="handleCancel">
      <div class="modal-card">
        <div class="modal-body">
          <div class="icon-wrapper" :class="type">
            <svg-icon :icon-class="type"  size="1.5rem" />
          </div>
          <div class="content">
            <h3 class="title">{{ title }}</h3>
            <p class="message">{{ message }}</p>
          </div>
        </div>
        <div class="modal-footer">
            <button class="btn-cancel" @click="handleCancel">取消</button>
            <button :class="['btn-confirm', `btn-${type}`]" @click="handleConfirm">确定</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref } from 'vue';
import SvgIcon from '@/components/SvgIcon.vue';

const props = defineProps({
    title: { type: String, default: '确认操作' },
    message: { type: String, default: '你确定要执行此操作吗？' },
    type: { type: String, default: 'info' }, // info, warning
    resolve: Function,
    reject: Function
});

const visible = ref(true);

const handleCancel = () => {
  visible.value = false;
  setTimeout(() => props.reject(), 300);
};

const handleConfirm = () => {
  visible.value = false;
  setTimeout(() => props.resolve(), 300);
};
</script>

<style scoped>
.modal-overlay {
    --color-info-start: #10b981;
    --color-info-end: #059669;
    --color-info-shadow: rgba(16, 185, 129, 0.5);

    --color-warning-start: #ff5f6d;
    --color-warning-end: #ff4b2b;
    --color-warning-shadow: rgba(255, 64, 80, 0.5);

    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.4);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
}

.modal-card {
  background: white;
  width: 90%;
  max-width: 400px;
  border-radius: 1rem;
  padding: 24px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  animation: modalUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.modal-body {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.icon-wrapper {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.message {
  font-size: 0.875rem;
  color: #64748b;
  line-height: 1.5;
  margin: 0;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 基础按钮重置 */
.btn-cancel, .btn-confirm {
  padding: 10px 24px;
  border-radius: 0.5rem;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  outline: none;
  user-select: none;
}

/* 活跃状态下的缩放效果 */
.btn-cancel:active, .btn-confirm:active {
  transform: scale(0.96);
}

/* 取消按钮：磨砂玻璃/浅灰色调 */
.btn-cancel {
  background: #f8fafc;
  color: #64748b;
  border-color: #e2e8f0;
}

.btn-cancel:hover {
  background: #f1f5f9;
  color: #1e293b;
  border-color: #cbd5e1;
}

/* 确认按钮：主色调 (Info) */
.btn-info {
  background: linear-gradient(135deg, var(--color-info-start) 0%, var(--color-info-end) 100%);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-info:hover {
  box-shadow: 0px 4px 16px 1px var(--color-info-shadow);
  filter: brightness(1.08);
  transform: translateY(-1px);
}

/* 警示按钮：红色调 (Warning) */
.btn-warning {
  background: linear-gradient(135deg, var(--color-warning-start) 0%, var(--color-warning-end) 100%);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.btn-warning:hover {
  box-shadow: 0 4px 16px 1px var(--color-warning-shadow);
  filter: brightness(1.08);
  transform: translateY(-1px);
}
/* 聚焦状态（辅助功能） */
.btn-confirm:focus-visible {
  box-shadow: 0 0 0 2px #0c0c0c;
}

@keyframes modalUp {
  from { opacity: 0; transform: translateY(20px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>