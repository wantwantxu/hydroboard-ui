<template>
  <div class="left-panel bg-com">
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="tab-btn"
        :class="{ active: active === tab.key }"
        @click="active = tab.key"
      >
        <i :class="tab.icon"></i>
        <span>{{ tab.label }}</span>
      </button>
    </div>
    <div class="tab-body">
      <alert-list
        v-show="active === 'alerts'"
        :list="alerts"
        :active-id="activeAlertId"
        @select="$emit('select-alert', $event)"
      />
      <officer-list
        v-show="active === 'officers'"
        :list="officers"
        @call="$emit('call-officer', $event)"
      />
      <publisher-form
        v-show="active === 'publisher'"
        @publish="$emit('publish', $event)"
      />
    </div>
  </div>
</template>

<script>
import AlertList from './AlertList.vue'
import OfficerList from './OfficerList.vue'
import PublisherForm from './PublisherForm.vue'
import { hasPermission } from '@/utils/permission'

export default {
  name: 'WarnLeftPanel',
  components: { AlertList, OfficerList, PublisherForm },
  props: {
    alerts: { type: Array, default: () => [] },
    officers: { type: Array, default: () => [] },
    activeAlertId: { type: [String, Number], default: '' },
    alertCount: { type: Number, default: 0 }
  },
  data() {
    return {
      active: 'alerts'
    }
  },
  computed: {
    tabs() {
      const items = [
        { key: 'alerts', label: `实时告警 (${this.alertCount || this.alerts.length})`, icon: 'el-icon-warning' },
        { key: 'officers', label: '网格责任人', icon: 'el-icon-user' }
      ]
      if (hasPermission('hydrolink:warn:publish')) {
        items.push({ key: 'publisher', label: '预警一键发布', icon: 'el-icon-s-promotion' })
      }
      return items
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.left-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  border: 1px solid rgba(0, 255, 246, 0.28);
  border-radius: 0;
  overflow: hidden;
  backdrop-filter: blur(12px);
  box-shadow: none;
}

.tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-bottom: 1px solid rgba(0, 255, 246, 0.22);
  background: rgba(0, 20, 36, 0.7);
}

.tab-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  font-weight: 600;
  padding: 10px 6px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  border-bottom: 2px solid transparent;

  i { font-size: 14px; color: rgba(0, 255, 246, 0.7); }

  &:hover { color: #fff; }

  &.active {
    color: #00fff6;
    background: rgba(0, 255, 246, 0.12);
    border-bottom-color: #00fff6;
  }
}

.tab-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 12px;
  overflow: hidden;
}
</style>
