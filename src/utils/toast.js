/**
 * Toast Notification System - 纯原生弹窗通知系统
 * 特性：无依赖、非侵入式、队列管理、自动消失、现代设计
 */


// 配置项
const CONFIG = {
    duration: 5000,        // 默认显示时长(ms)
    maxVisible: 5,         // 同时显示的最大数量
    gap: 10,               // 弹窗间距(px)
    position: 'top-right', // 位置: top-right, top-left, bottom-right, bottom-left, top-center, bottom-center
    animationDuration: 300 // 动画时长(ms)
};

// 样式模板
const STYLES = `
    .toast-container {
        position: fixed;
        z-index: 999999;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        gap: ${CONFIG.gap}px;
        padding: 20px;
        max-width: 100%;
        box-sizing: border-box;
    }

    .toast-container.top-right { top: 0; right: 0; }
    .toast-container.top-left { top: 0; left: 0; }
    .toast-container.bottom-right { bottom: 0; right: 0; flex-direction: column-reverse; }
    .toast-container.bottom-left { bottom: 0; left: 0; flex-direction: column-reverse; }
    .toast-container.top-center { top: 0; left: 50%; transform: translateX(-50%); }
    .toast-container.bottom-center { bottom: 0; left: 50%; transform: translateX(-50%); flex-direction: column-reverse; }

    .toast-notification {
        pointer-events: auto;
        min-width: 280px;
        max-width: 400px;
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 10px 40px -10px rgba(0,0,0,0.2), 0 4px 12px rgba(0,0,0,0.1);
        display: flex;
        align-items: flex-start;
        gap: 12px;
        position: relative;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        transform: translateX(100%);
        opacity: 0;
        transition: all ${CONFIG.animationDuration}ms cubic-bezier(0.68, -0.55, 0.265, 1.55);
    }

    .toast-container.top-left .toast-notification,
    .toast-container.bottom-left .toast-notification {
        transform: translateX(-100%);
    }

    .toast-container.top-center .toast-notification,
    .toast-container.bottom-center .toast-notification {
        transform: translateY(-20px) scale(0.9);
    }

    .toast-notification.show {
        transform: translateX(0) translateY(0) scale(1);
        opacity: 1;
    }

    .toast-notification.hide {
        transform: translateX(100%);
        opacity: 0;
    }

    .toast-container.top-left .toast-notification.hide,
    .toast-container.bottom-left .toast-notification.hide {
        transform: translateX(-100%);
    }

    .toast-container.top-center .toast-notification.hide,
    .toast-container.bottom-center .toast-notification.hide {
        transform: translateY(-20px) scale(0.9);
        opacity: 0;
    }

    /* 成功 - 清新绿色 */
    .toast-success {
        background: linear-gradient(135deg, rgba(236, 253, 245, 0.95) 0%, rgba(209, 250, 229, 0.95) 100%);
        border-left: 4px solid #10b981;
        color: #065f46;
    }

    .toast-success .toast-indicator {
        color: #10b981;
        font-weight: 700;
        font-size: 13px;
        letter-spacing: 0.5px;
    }

    /* 错误 - 警示红色 */
    .toast-error {
        background: linear-gradient(135deg, rgba(254, 242, 242, 0.95) 0%, rgba(254, 226, 226, 0.95) 100%);
        border-left: 4px solid #ef4444;
        color: #991b1b;
    }

    .toast-error .toast-indicator {
        color: #ef4444;
        font-weight: 700;
        font-size: 13px;
        letter-spacing: 0.5px;
    }

    /* 警告 - 温暖橙色 */
    .toast-warning {
        background: linear-gradient(135deg, rgba(255, 251, 235, 0.95) 0%, rgba(254, 243, 199, 0.95) 100%);
        border-left: 4px solid #f59e0b;
        color: #92400e;
    }

    .toast-warning .toast-indicator {
        color: #f59e0b;
        font-weight: 700;
        font-size: 13px;
        letter-spacing: 0.5px;
    }

    /* 信息 - 冷静蓝色 */
    .toast-info {
        background: linear-gradient(135deg, rgba(239, 246, 255, 0.95) 0%, rgba(219, 234, 254, 0.95) 100%);
        border-left: 4px solid #3b82f6;
        color: #1e40af;
    }

    .toast-info .toast-indicator {
        color: #3b82f6;
        font-weight: 700;
        font-size: 13px;
        letter-spacing: 0.5px;
    }

    .toast-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .toast-title {
        font-weight: 600;
        font-size: 14px;
        margin: 0;
    }

    .toast-message {
        margin: 0;
        opacity: 0.9;
        word-wrap: break-word;
    }

    .toast-close {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 24px;
        height: 24px;
        border: none;
        background: transparent;
        color: currentColor;
        cursor: pointer;
        opacity: 0.4;
        transition: opacity 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        line-height: 1;
        padding: 0;
        border-radius: 4px;
    }

    .toast-close:hover {
        opacity: 0.8;
        background: rgba(0,0,0,0.05);
    }

    .toast-progress {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        background: currentColor;
        opacity: 0.3;
        transform-origin: left;
        animation: toast-progress linear forwards;
    }

    @keyframes toast-progress {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
    }

    /* 移动端适配 */
    @media (max-width: 480px) {
        .toast-container {
            padding: 10px;
            width: 100%;
        }
        .toast-notification {
            min-width: auto;
            max-width: 100%;
            width: 100%;
        }
    }

    /* 深色模式支持 */
    @media (prefers-color-scheme: dark) {
        .toast-success {
            background: linear-gradient(135deg, rgba(6, 78, 59, 0.95) 0%, rgba(5, 150, 105, 0.2) 100%);
            color: #6ee7b7;
        }
        .toast-error {
            background: linear-gradient(135deg, rgba(127, 29, 29, 0.95) 0%, rgba(220, 38, 38, 0.2) 100%);
            color: #fca5a5;
        }
        .toast-warning {
            background: linear-gradient(135deg, rgba(120, 53, 15, 0.95) 0%, rgba(245, 158, 11, 0.2) 100%);
            color: #fcd34d;
        }
        .toast-info {
            background: linear-gradient(135deg, rgba(30, 58, 138, 0.95) 0%, rgba(59, 130, 246, 0.2) 100%);
            color: #93c5fd;
        }
    }
`;

// 类型配置
const TYPES = {
    success: { class: 'toast-success', indicator: 'SUCCESS', title: '成功' },
    error:   { class: 'toast-error',   indicator: 'ERROR',   title: '错误' },
    warning: { class: 'toast-warning', indicator: 'WARNING', title: '警告' },
    info:    { class: 'toast-info',    indicator: 'INFO',    title: '提示' }
};

// 队列管理
const queue = [];
let container = null;
let styleInjected = false;

// 注入样式
function injectStyles() {
    if (styleInjected) return;
    const style = document.createElement('style');
    style.textContent = STYLES;
    document.head.appendChild(style);
    styleInjected = true;
}

// 获取/创建容器
function getContainer() {
    if (!container) {
        container = document.createElement('div');
        container.className = `toast-container ${CONFIG.position}`;
        document.body.appendChild(container);
    }
    return container;
}

// 创建弹窗元素
function createToast(type, message, options) {
    const typeConfig = TYPES[type] || TYPES.info;
    const duration = options.duration || CONFIG.duration;
    
    const toast = document.createElement('div');
    toast.className = `toast-notification ${typeConfig.class}`;
    
    const indicator = options.indicator || typeConfig.indicator;
    const title = options.title || typeConfig.title;
    
    toast.innerHTML = `
        <div class="toast-indicator">[${indicator}]</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${escapeHtml(message)}</div>
        </div>
        <button class="toast-close" aria-label="关闭">×</button>
        <div class="toast-progress" style="animation-duration: ${duration}ms"></div>
    `;

    // 关闭按钮事件
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', function() {
        dismiss(toast);
    });

    // 鼠标悬停暂停（可选）
    if (options.pauseOnHover !== false) {
        let remainingTime = duration;
        let startTime = Date.now();
        let timerId = null;

        const pauseTimer = function() {
            remainingTime -= Date.now() - startTime;
            clearTimeout(timerId);
        };

        const resumeTimer = function() {
            startTime = Date.now();
            timerId = setTimeout(function() {
                dismiss(toast);
            }, remainingTime);
        };

        toast.addEventListener('mouseenter', pauseTimer);
        toast.addEventListener('mouseleave', resumeTimer);
        
        // 保存timerId以便清理
        toast._timerId = setTimeout(function() {
            dismiss(toast);
        }, duration);
    } else {
        toast._timerId = setTimeout(function() {
            dismiss(toast);
        }, duration);
    }

    return toast;
}

// HTML转义防止XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 显示弹窗
function show(type, message, options) {
    options = options || {};
    injectStyles();
    
    return new Promise(function(resolve) {
        const task = {
            type: type,
            message: message,
            options: options,
            resolve: resolve
        };

        // 如果当前显示数量未达上限，直接显示
        const currentToasts = getContainer().querySelectorAll('.toast-notification');
        if (currentToasts.length < CONFIG.maxVisible) {
            render(task);
        } else {
            queue.push(task);
        }
    });
}

// 渲染弹窗
function render(task) {
    const toast = createToast(task.type, task.message, task.options);
    
    getContainer().appendChild(toast);

    // 触发动画
    requestAnimationFrame(function() {
        toast.classList.add('show');
    });

    // 清理函数
    toast._cleanup = function() {
        clearTimeout(toast._timerId);
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
        // 检查队列
        processQueue();
        task.resolve();
    };
}

// 关闭弹窗
function dismiss(toast) {
    if (toast._isDismissing) return;
    toast._isDismissing = true;
    
    toast.classList.remove('show');
    toast.classList.add('hide');
    
    setTimeout(function() {
        toast._cleanup();
    }, CONFIG.animationDuration);
}

// 处理队列
function processQueue() {
    if (queue.length === 0) return;
    const currentToasts = getContainer().querySelectorAll('.toast-notification');
    if (currentToasts.length < CONFIG.maxVisible) {
        const next = queue.shift();
        render(next);
    }
}

// 配置方法
function configure(options) {
    Object.assign(CONFIG, options);
    // 如果位置改变，更新容器
    if (options.position && container) {
        container.className = 'toast-container ' + options.position;
    }
}

// 清空所有
function clear() {
    if (!container) return;
    const toasts = container.querySelectorAll('.toast-notification');
    for (let i = 0; i < toasts.length; i++) {
        dismiss(toasts[i]);
    }
    queue.length = 0;
}

// 暴露的API
const Toast = {
    success: function(msg, opts) { return show('success', msg, opts); },
    error: function(msg, opts) { return show('error', msg, opts); },
    warning: function(msg, opts) { return show('warning', msg, opts); },
    info: function(msg, opts) { return show('info', msg, opts); },
    config: configure,
    clear: clear
};

export default Toast;

export { Toast };