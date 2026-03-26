<template>
  <svg
    aria-hidden="true"
    class="svg-icon"
    :class="iconClass"
    :style="svgStyle"
  >
    <use :xlink:href="symbolId"/>
  </svg>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
    prefix: {
        type: String,
        default: 'icon'
    },
    iconClass: {
        type: String,
        required: true
    },
    color: {
        type: String,
        default: ''  // 空字符串表示不强制设置
    },
    size: {
        type: String,
        default: '1em'
    }
});

const symbolId = computed(() => `#${props.prefix}-${props.iconClass}`);

const effectiveSize = computed(() => {
    return props.size !== '1em' ? props.size : 'var(--icon-size, 1em)';
});

const svgStyle = computed(() => {
    const style = {
        width: effectiveSize.value,
        height: effectiveSize.value,
    };
    // 只有传入 color 时才内联设置，否则交给 CSS 类控制
    if (props.color) {
        style.color = props.color;
    }
    return style;
});
</script>

<style scoped>
.svg-icon {
    display: inline-block;
    outline: none;
    width: 1em;
    height: 1em;
    vertical-align: -0.15em;
    fill: currentColor; 
    color: inherit;
    overflow: hidden;
}

/* 预定义颜色类 */
.svg-icon.primary { color: #3b82f6; }
.svg-icon.success { color: #22c55e; }
.svg-icon.warning { color: #f59e0b; }
.svg-icon.danger  { color: #ef4444; }
.svg-icon.info    { color: #6b7280; }
</style>