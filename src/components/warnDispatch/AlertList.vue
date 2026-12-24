<template>
  <div class="alert-list">
    <div class="toolbar">
      <span class="hint">实时超警 / 强降雨雨量站列表</span>
      <span class="tag">超警戒水位/雨量</span>
    </div>
    <el-input
      v-model="keyword"
      size="mini"
      clearable
      prefix-icon="el-icon-search"
      placeholder="搜索站名、乡镇或村庄..."
    />
    <div class="list">
      <div
        v-for="item in filtered"
        :key="item.id"
        class="card"
        :class="[item.status, { active: item.id === activeId }]"
        @click="$emit('select', item)"
      >
        <div class="card-top">
          <div>
            <div class="name">{{ item.name }}</div>
            <div class="meta">{{ item.code }} · {{ item.town }} / {{ item.village }}</div>
          </div>
          <span class="status-pill">{{ statusText(item.status) }}</span>
        </div>
        <div class="metrics">
          <div><label>{{ item.metric1 || '1h' }}</label><strong>{{ item.rain1h }} {{ item.unit || 'mm' }}</strong></div>
          <div><label>{{ item.metric3 || '3h' }}</label><strong>{{ item.metric3Value || item.rain3h }} {{ item.metric3Value ? '' : (item.unit || 'mm') }}</strong></div>
          <div><label>警戒</label><strong>{{ item.warnRain }} {{ item.unit || 'mm' }}</strong></div>
          <div><label>超警</label><strong class="over">{{ item.overRate }}</strong></div>
        </div>
      </div>
      <div v-if="!filtered.length" class="empty">暂无匹配站点</div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WarnAlertList',
  props: {
    list: { type: Array, default: () => [] },
    activeId: { type: [String, Number], default: '' }
  },
  data() {
    return { keyword: '' }
  },
  computed: {
    filtered() {
      const q = (this.keyword || '').trim().toLowerCase()
      if (!q) return this.list
      return this.list.filter((item) => {
        const blob = [item.name, item.town, item.village, item.code].join(' ').toLowerCase()
        return blob.includes(q)
      })
    }
  },
  methods: {
    statusText(s) {
      return ({ red: '红色', orange: '橙色', yellow: '黄色', blue: '蓝色' })[s] || s
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.alert-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: 8px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.hint {
  font-size: 12px;
  color: rgba(155, 190, 205, 0.85);
}

.tag {
  font-size: 11px;
  font-weight: 700;
  color: #f87171;
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 3px;
  padding: 2px 8px;
  font-family: Consolas, Monaco, monospace;
}

.list {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 2px;
}

.card {
  padding: 10px;
  border-radius: 4px;
  background: rgba(0, 255, 246, 0.05);
  border: 1px solid rgba(0, 255, 246, 0.18);
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;

  &:hover,
  &.active {
    border-color: rgba(0, 255, 246, 0.55);
    background: rgba(0, 255, 246, 0.1);
  }

  &.red { border-left: 3px solid #ef4444; }
  &.orange { border-left: 3px solid #f97316; }
  &.yellow { border-left: 3px solid #eab308; }
  &.blue { border-left: 3px solid #38bdf8; }
}

.card-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.name {
  font-size: 13px;
  font-weight: 700;
  color: #f2fdff;
}

.meta {
  margin-top: 2px;
  font-size: 11px;
  color: rgba(155, 190, 205, 0.8);
}

.status-pill {
  align-self: flex-start;
  font-size: 11px;
  font-weight: 700;
  color: #00fff6;
  background: rgba(0, 255, 246, 0.12);
  border: 1px solid rgba(0, 255, 246, 0.3);
  border-radius: 999px;
  padding: 2px 8px;
  white-space: nowrap;
}

.metrics {
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;

  div {
    text-align: center;
    background: rgba(0, 18, 32, 0.45);
    border-radius: 3px;
    padding: 4px 2px;
  }

  label {
    display: block;
    font-size: 10px;
    color: rgba(155, 190, 205, 0.75);
  }

  strong {
    font-size: 12px;
    color: #fff;
    font-family: Consolas, Monaco, monospace;
  }

  .over { color: #f87171; }
}

.empty {
  text-align: center;
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
  padding: 24px 0;
}

::v-deep .el-input__inner {
  background: rgba(0, 18, 32, 0.6);
  border-color: rgba(0, 255, 246, 0.28);
  color: #fff;
}
</style>
