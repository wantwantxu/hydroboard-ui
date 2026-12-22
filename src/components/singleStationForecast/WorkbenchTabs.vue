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
  border-bottom: 1px solid #d5e2ee;
  padding: 0 12px;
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
  gap: 2px;
  width: max-content;
}

.tab-btn {
  appearance: none;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  height: 36px;
  padding: 0 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  white-space: nowrap;
  transition: color 0.15s ease, background 0.15s ease;

  i {
    font-size: 13px;
  }

  &:hover {
    color: #0284c7;
  }

  &.active {
    color: #0284c7;
    font-weight: 700;
    border-bottom-color: #0284c7;
  }
}
</style>
