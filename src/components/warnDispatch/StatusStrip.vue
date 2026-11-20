<template>
  <div class="status-strip bg-com">
    <div class="strip-top">
      <div class="counts">
        <span class="badge red"><i class="dot"></i>红色高危: <strong>{{ summary.red }}</strong> 处</span>
        <span class="badge orange"><i class="dot"></i>橙色告警: <strong>{{ summary.orange }}</strong> 处</span>
        <span class="badge yellow"><i class="dot"></i>黄色预警: <strong>{{ summary.yellow }}</strong> 处</span>
        <span class="badge blue"><i class="dot"></i>蓝色提示: <strong>{{ summary.blue }}</strong> 处</span>
      </div>
      <div class="actions">
        <div class="level-group">
          <span class="level-label">应急响应:</span>
          <button
            v-for="lv in levels"
            :key="lv"
            type="button"
            class="level-btn"
            :class="{ active: emergencyLevel === lv, ['is-' + lv]: true }"
            @click="$emit('level-change', lv)"
          >{{ lv }}级{{ lv === 'I' ? '应急' : '' }}</button>
        </div>
        <div class="duty" v-if="summary.dutyOfficer">
          <div>总值班长：<span>{{ summary.dutyOfficer }}</span></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WarnStatusStrip',
  props: {
    summary: {
      type: Object,
      default: () => ({
        red: 0,
        orange: 0,
        yellow: 0,
        blue: 0,
        dutyOfficer: ''
      })
    },
    emergencyLevel: { type: String, default: 'I' }
  },
  data() {
    return {
      levels: ['IV', 'III', 'II', 'I']
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.status-strip {
  padding: 6px 10px;
  box-sizing: border-box;
  border: 1px solid rgba(0, 255, 246, 0.28);
  border-radius: 0;
  backdrop-filter: blur(12px);
}

.strip-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.counts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid transparent;

  strong {
    font-family: Consolas, Monaco, monospace;
    font-size: 13px;
    color: #fff;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }

  &.red {
    color: #fca5a5;
    background: rgba(239, 68, 68, 0.16);
    border-color: rgba(239, 68, 68, 0.4);
    .dot { background: #ef4444; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.6); animation: ping 1.5s infinite; }
  }
  &.orange {
    color: #fdba74;
    background: rgba(249, 115, 22, 0.16);
    border-color: rgba(249, 115, 22, 0.4);
    .dot { background: #f97316; }
  }
  &.yellow {
    color: #fde047;
    background: rgba(234, 179, 8, 0.16);
    border-color: rgba(234, 179, 8, 0.4);
    .dot { background: #eab308; }
  }
  &.blue {
    color: #7dd3fc;
    background: rgba(56, 189, 248, 0.14);
    border-color: rgba(56, 189, 248, 0.35);
    .dot { background: #38bdf8; }
  }
}

@keyframes ping {
  0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.55); }
  70% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
  100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.level-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 6px;
  border-radius: 4px;
  background: rgba(0, 255, 246, 0.06);
  border: 1px solid rgba(0, 255, 246, 0.22);
}

.level-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
  padding: 0 4px;
}

.level-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-weight: 700;
  padding: 4px 8px;
  border-radius: 3px;
  cursor: pointer;

  &:hover { color: #fff; }

  &.active {
    color: #01101e;
    background: #00fff6;
  }

  &.active.is-I {
    color: #fff;
    background: #dc2626;
  }
}

.duty {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
  text-align: right;

  span { color: #00fff6; }
}
</style>
