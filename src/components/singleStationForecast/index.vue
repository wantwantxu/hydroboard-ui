<template>
  <aside class="model-sidebar">
    <div class="block-model" :class="{ collapsed: modelCollapsed }">
      <div class="block-head">
        <span>预报模型</span>
        <button
          type="button"
          class="icon-btn"
          :title="modelCollapsed ? '展开模型列表' : '收起模型列表'"
          @click="modelCollapsed = !modelCollapsed"
        >
          <i :class="modelCollapsed ? 'el-icon-arrow-down' : 'el-icon-arrow-up'"></i>
        </button>
      </div>

      <button
        v-if="modelCollapsed"
        type="button"
        class="current-model"
        title="展开模型列表"
        @click="modelCollapsed = false"
      >
        <div class="model-icon">
          <i :class="active.icon"></i>
        </div>
        <div class="current-text">
          <div class="name">{{ displayTitle(active.title) }}</div>
        </div>
      </button>

      <nav v-else class="model-nav">
        <button
          v-for="model in models"
          :key="model.key"
          type="button"
          class="model-btn"
          :class="{ active: model.isPa ? paActive : (value === model.key && !paActive) }"
          @click="model.isPa ? $emit('select-pa') : $emit('input', model.key)"
        >
          <div class="model-icon">
            <i :class="model.icon"></i>
          </div>
          <div class="name">{{ displayTitle(model.title) }}</div>
        </button>
      </nav>
    </div>
  </aside>
</template>

<script>
import { HYDRO_MODEL_LIST, HYDRO_MODELS } from '@/mock/data/hydroTwin'

export default {
  name: 'SingleStationForecastSidebar',
  props: {
    value: { type: String, default: 'xaj' },
    paActive: { type: Boolean, default: false }
  },
  data() {
    return {
      modelCollapsed: false
    }
  },
  computed: {
    models() {
      return [
        ...HYDRO_MODEL_LIST,
        { key: 'pa', title: 'PA计算', icon: 'el-icon-data-analysis', isPa: true }
      ]
    },
    active() {
      if (this.paActive) return { title: 'PA计算', icon: 'el-icon-data-analysis' }
      return HYDRO_MODELS[this.value] || HYDRO_MODELS.xaj
    }
  },
  methods: {
    displayTitle(title) {
      return String(title || '').replace(/\s*[（(][^）)]*[）)]\s*/g, '').trim()
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.model-sidebar {
  --hydro-950: #041224;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--hydro-950);
  color: #cbd5e1;
  overflow: hidden;
}

.block-model {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;

  &.collapsed {
    flex: 0 0 auto;
  }
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #94a3b8;
}

.icon-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: #94a3b8;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  &:hover {
    color: #e2e8f0;
    background: rgba(148, 163, 184, 0.12);
  }
}

.model-nav {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 2px 0 8px;
}

.model-btn,
.current-model {
  appearance: none;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.model-btn {
  border-left: 3px solid transparent;
  padding: 8px 12px;

  &:hover { background: rgba(14, 165, 233, 0.08); }

  &.active {
    background: linear-gradient(90deg, rgba(14, 165, 233, 0.28) 0%, rgba(14, 165, 233, 0.04) 100%);
    border-left-color: #38bdf8;
    .name { color: #fff; }
  }
}

.current-model {
  margin: 0 10px 10px;
  padding: 10px;
  border-radius: 8px;
  background: linear-gradient(90deg, rgba(14, 165, 233, 0.22) 0%, rgba(14, 165, 233, 0.06) 100%);
  border: 1px solid rgba(56, 189, 248, 0.35);

  &:hover {
    border-color: rgba(56, 189, 248, 0.55);
  }
}

.current-text {
  min-width: 0;
  flex: 1 1 auto;
}

.model-icon {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  font-size: 12px;
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.12);
}

.name {
  font-size: 12px;
  font-weight: 600;
  color: #e2e8f0;
  line-height: 1.25;
  min-width: 0;
}
</style>
