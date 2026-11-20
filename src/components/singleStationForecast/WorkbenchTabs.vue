<template>
  <div class="workbench-tabs">
    <div class="tabs-inner">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="tab-btn"
        :class="{ active: value === tab.key }"
        @click="$emit('input', tab.key)"
      >
        <i :class="tab.icon"></i>
        <span>{{ tab.label }}</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WorkbenchTabs',
  props: {
    value: { type: String, default: 'params' },
    tabs: { type: Array, default: () => [] }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.workbench-tabs {
  flex: 0 0 auto;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  padding: 0 16px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }
}

.tabs-inner {
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  width: max-content;
}

.tab-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  height: 44px;
  padding: 0 16px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  white-space: nowrap;
  border-bottom: 2.5px solid transparent;
  transition: color 0.15s ease, background 0.15s ease;

  i {
    font-size: 14px;
  }

  &:hover {
    color: #0284c7;
  }

  &.active {
    color: #0284c7;
    font-weight: 700;
    background: #f0f9ff;
    border-bottom-color: #0284c7;
  }
}
</style>
