<template>
  <div class="tab-panel">
    <div class="panel-grid">
      <div class="col-list">
        <div class="hydro-card head-card">
          <h2 class="card-title"><span class="bar"></span>断面名录</h2>
          <button type="button" class="btn-primary" @click="$emit('add-basin')">
            <i class="el-icon-plus"></i> 新增
          </button>
        </div>

        <div
          v-for="item in basins"
          :key="item.id"
          class="hydro-card basin-card"
          :class="{ active: item.id === basinId }"
          @click="$emit('select', item.id)"
        >
          <div class="basin-top">
            <div>
              <div class="basin-name">{{ item.name }}</div>
              <div class="basin-code">{{ item.code }} · {{ item.river }}</div>
            </div>
            <span v-if="item.id === basinId" class="badge">当前</span>
          </div>
          <div class="basin-meta">
            <span>面积 <strong>{{ item.area }}</strong> km²</span>
            <span>站网 <strong>{{ item.stations.length }}</strong></span>
            <span>警戒Q <strong>{{ item.warnQ }}</strong></span>
          </div>
        </div>
      </div>

      <div class="col-detail" v-if="current">
        <div class="hydro-card">
          <div class="detail-head">
            <h3 class="detail-title">{{ form.name }}</h3>
            <div class="head-actions">
              <button type="button" class="btn-ghost danger" @click="$emit('delete-basin')">删除</button>
              <button type="button" class="btn-primary" @click="save">保存</button>
            </div>
          </div>
          <div class="attr-grid">
            <div class="attr"><label>流域/断面名称</label><el-input v-model="form.name" size="small" /></div>
            <div class="attr"><label>水文站/断面编码</label><el-input v-model="form.code" size="small" /></div>
            <div class="attr"><label>所属水系</label><el-input v-model="form.river" size="small" /></div>
            <div class="attr"><label>集水控制面积 (km²)</label><el-input-number v-model="form.area" size="small" :controls="false" style="width:100%" /></div>
            <div class="attr"><label>干流主河长 (km)</label><el-input-number v-model="form.length" size="small" :controls="false" :step="0.1" style="width:100%" /></div>
            <div class="attr"><label>河道平均比降 (‰)</label><el-input-number v-model="form.slope" size="small" :controls="false" :step="0.01" style="width:100%" /></div>
            <div class="attr warn"><label>警戒水位 (m)</label><el-input-number v-model="form.warnZ" size="small" :controls="false" :step="0.01" style="width:100%" /></div>
            <div class="attr warn"><label>警戒流量阈值 (m³/s)</label><el-input-number v-model="form.warnQ" size="small" :controls="false" style="width:100%" /></div>
            <div class="attr danger"><label>保证流量阈值 (m³/s)</label><el-input-number v-model="form.guarQ" size="small" :controls="false" style="width:100%" /></div>
          </div>
        </div>

        <div class="hydro-card">
          <div class="zq-hd">
            <h4>水位-流量 (Z-Q) 曲线</h4>
            <span class="mono-tag">Q = C · (Z - Z₀)^n</span>
          </div>
          <div ref="chartRef" class="chart"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { buildZqCurve } from '@/mock/data/hydroTwin'

export default {
  name: 'BasinTab',
  props: {
    basins: { type: Array, default: () => [] },
    basinId: { type: String, default: '' }
  },
  data() {
    return {
      form: {},
      chart: null
    }
  },
  computed: {
    current() {
      return this.basins.find((b) => b.id === this.basinId) || null
    }
  },
  watch: {
    current: {
      immediate: true,
      handler(val) {
        if (!val) return
        this.form = {
          name: val.name,
          code: val.code,
          river: val.river,
          area: val.area,
          length: val.length,
          slope: val.slope,
          warnZ: val.warnZ,
          warnQ: val.warnQ,
          guarQ: val.guarQ
        }
        this.$nextTick(() => this.renderChart())
      }
    }
  },
  mounted() {
    window.addEventListener('resize', this.resize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resize)
    if (this.chart) this.chart.dispose()
  },
  methods: {
    save() {
      this.$emit('save', { ...this.form })
    },
    resize() {
      if (this.chart) this.chart.resize()
    },
    renderChart() {
      if (!this.$refs.chartRef || !this.current) return
      if (!this.chart) this.chart = echarts.init(this.$refs.chartRef)
      const data = buildZqCurve(this.current)
      this.chart.setOption({
        grid: { left: 48, right: 20, top: 20, bottom: 36 },
        tooltip: { trigger: 'axis' },
        xAxis: {
          type: 'value',
          name: 'Q',
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: '#e2e8f0' } }
        },
        yAxis: {
          type: 'value',
          name: 'Z',
          axisLabel: { color: '#64748b' },
          splitLine: { lineStyle: { color: '#e2e8f0' } }
        },
        series: [{
          type: 'line',
          data: data.map((d) => [d.q, d.z]),
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { color: '#0284c7', width: 2 },
          itemStyle: { color: '#0ea5e9' },
          areaStyle: { color: 'rgba(14,165,233,0.08)' }
        }]
      })
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.panel-grid {
  display: grid;
  grid-template-columns: minmax(280px, 5fr) minmax(320px, 7fr);
  gap: 16px;
}

@media (max-width: 1100px) {
  .panel-grid { grid-template-columns: 1fr; }
}

.col-list, .col-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.head-card, .detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.detail-head {
  padding-bottom: 12px;
  margin-bottom: 14px;
  border-bottom: 1px solid #e2e8f0;
}

.detail-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}

.head-actions {
  display: flex;
  gap: 8px;
}

.basin-card {
  cursor: pointer;
  transition: border-color .15s ease, box-shadow .15s ease;
  &:hover { border-color: #7dd3fc; }
  &.active {
    border-color: #38bdf8;
    box-shadow: 0 0 0 3px rgba(14,165,233,.12);
  }
}

.basin-top { display: flex; justify-content: space-between; gap: 8px; }
.basin-name { font-size: 14px; font-weight: 700; color: #1e293b; }
.basin-code { margin-top: 2px; font-size: 12px; color: #64748b; }
.badge {
  font-size: 11px; font-weight: 700; color: #0369a1;
  background: #e0f2fe; border: 1px solid #bae6fd;
  border-radius: 999px; padding: 2px 8px; height: fit-content;
}
.basin-meta {
  margin-top: 10px; display: flex; flex-wrap: wrap; gap: 12px;
  font-size: 12px; color: #64748b;
  strong { color: #0f172a; font-family: Consolas, Monaco, monospace; }
}

.attr-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
@media (max-width: 900px) {
  .attr-grid { grid-template-columns: 1fr 1fr; }
}
.attr label {
  display: block; margin-bottom: 4px;
  font-size: 12px; font-weight: 600; color: #64748b;
}
.attr.warn label { color: #b45309; }
.attr.danger label { color: #be123c; }

.zq-hd {
  display: flex; justify-content: space-between; gap: 10px; margin-bottom: 10px;
  h4 { margin: 0 0 4px; font-size: 14px; color: #1e293b; }
  p { margin: 0; font-size: 12px; color: #64748b; }
}
.mono-tag {
  font-size: 11px; font-family: Consolas, Monaco, monospace;
  color: #0369a1; background: #e0f2fe; border: 1px solid #bae6fd;
  border-radius: 6px; padding: 4px 8px; height: fit-content;
}
.chart { height: 220px; width: 100%; }
.btn-ghost.danger { color: #e11d48; border-color: #fecdd3; background: #fff1f2; }
</style>
