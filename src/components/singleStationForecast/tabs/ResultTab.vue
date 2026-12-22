<template>
  <div class="tab-panel" v-if="payload">
    <div class="summary-grid">
      <div class="hydro-card">
        <div class="s-label">洪峰流量</div>
        <div class="s-value rose">{{ payload.summary.peakQ }} <small>m³/s</small></div>
        <div class="s-sub">超警 {{ overDelta }}</div>
      </div>
      <div class="hydro-card">
        <div class="s-label">峰现时间</div>
        <div class="s-value dark mono">{{ payload.summary.peakTime }}</div>
        <div class="s-sub">第 {{ payload.summary.peakStep }} 时段</div>
      </div>
      <div class="hydro-card">
        <div class="s-label">总径流量</div>
        <div class="s-value dark">{{ payload.summary.totalVol }} <small>万m³</small></div>
        <div class="s-sub">净雨 {{ payload.summary.runoffDepth }} mm</div>
      </div>
      <div class="hydro-card">
        <div class="s-label">超警历时</div>
        <div class="s-value dark">{{ payload.summary.overHours }} <small>h</small></div>
        <div class="s-sub">警戒 {{ payload.summary.warnQ }} m³/s</div>
      </div>
      <div class="hydro-card warn-card">
        <div class="s-label warn">预警等级</div>
        <div class="badge">{{ payload.summary.warnLevel }}</div>
      </div>
    </div>

    <div class="chart-grid" :class="{ withGiuh: showGiuh }">
      <div class="hydro-card chart-card">
        <div class="chart-hd">
          <h3>{{ title }}</h3>
        </div>
        <div ref="chartRef" class="chart"></div>
      </div>
      <div v-if="showGiuh" class="hydro-card giuh-card">
        <h4>GIUH 响应核 u(t)</h4>
        <div class="giuh-metrics">
          <div><span>峰值 qp</span><strong>{{ giuh.qp }} h⁻¹</strong></div>
          <div><span>峰现 tp</span><strong>{{ giuh.tp }} h</strong></div>
        </div>
        <div ref="giuhRef" class="giuh-chart"></div>
      </div>
    </div>

    <div v-if="showGiuh" class="hydro-card table-wrap">
      <div class="table-hd">
        <h3>响应核 u(t) 表</h3>
      </div>
      <el-table :data="giuh.series" size="mini" height="280" stripe>
        <el-table-column prop="t" label="时段 t (h)" width="120" />
        <el-table-column prop="u" label="u(t)" min-width="140" />
      </el-table>
    </div>

    <div class="hydro-card table-wrap">
      <div class="table-hd">
        <h3>预报明细 (Δt=1h)</h3>
        <button type="button" class="btn-export" @click="exportCsv">导出 CSV</button>
      </div>
      <el-table :data="payload.series" size="mini" height="280" stripe>
        <el-table-column prop="step" label="时段" width="70" />
        <el-table-column prop="tm" label="预报时间" min-width="140" />
        <el-table-column prop="rain" label="面雨量 (mm)" width="110" />
        <el-table-column prop="netRain" label="净雨深" width="90" />
        <el-table-column prop="q" label="预报流量 (m³/s)" width="130" />
        <el-table-column prop="z" label="预计断面水位" width="120" />
        <el-table-column prop="status" label="水势判别" width="100" />
      </el-table>
    </div>
  </div>
  <div v-else class="empty-state">
    <i class="el-icon-data-line"></i>
    <strong>尚未执行预报</strong>
    <p>完成情景入库后，点击右上角「执行预报」查看过程线与明细。</p>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { buildGiuhKernel } from '@/mock/data/hydroTwin'

export default {
  name: 'ResultTab',
  props: {
    payload: { type: Object, default: null },
    title: { type: String, default: '未来72小时流域降雨-径流预报过程线' },
    modelKey: { type: String, default: '' },
    active: { type: Boolean, default: false }
  },
  data() {
    return {
      chart: null,
      giuhChart: null,
      giuh: buildGiuhKernel()
    }
  },
  computed: {
    showGiuh() {
      return this.modelKey === 'giuh'
    },
    overDelta() {
      if (!this.payload) return 0
      return Math.max(0, Math.round(this.payload.summary.peakQ - this.payload.summary.warnQ))
    }
  },
  watch: {
    payload: {
      deep: true,
      handler() {
        this.$nextTick(() => {
          this.renderMain()
          if (this.showGiuh) this.renderGiuh()
        })
      }
    },
    showGiuh(val) {
      if (val) this.$nextTick(() => this.renderGiuh())
    },
    active(val) {
      if (val) this.$nextTick(() => {
        this.renderMain()
        if (this.showGiuh) this.renderGiuh()
        this.resize()
      })
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.renderMain()
      if (this.showGiuh) this.renderGiuh()
    })
    window.addEventListener('resize', this.resize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resize)
    if (this.chart) this.chart.dispose()
    if (this.giuhChart) this.giuhChart.dispose()
  },
  methods: {
    resize() {
      if (this.chart) this.chart.resize()
      if (this.giuhChart) this.giuhChart.resize()
    },
    renderMain() {
      if (!this.payload || !this.$refs.chartRef) return
      if (!this.chart) this.chart = echarts.init(this.$refs.chartRef)
      const x = this.payload.series.map((i) => i.tm.slice(5))
      const rain = this.payload.series.map((i) => i.rain)
      const q = this.payload.series.map((i) => i.q)
      const warn = this.payload.summary.warnQ
      this.chart.setOption({
        grid: [{ left: 50, right: 20, top: 30, height: '22%' }, { left: 50, right: 20, top: '42%', height: '48%' }],
        tooltip: { trigger: 'axis' },
        axisPointer: { link: [{ xAxisIndex: [0, 1] }] },
        xAxis: [
          { type: 'category', data: x, gridIndex: 0, show: false },
          { type: 'category', data: x, gridIndex: 1, axisLabel: { color: '#64748b', fontSize: 10 } }
        ],
        yAxis: [
          { type: 'value', gridIndex: 0, inverse: true, name: '雨量', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e2e8f0' } } },
          { type: 'value', gridIndex: 1, name: '流量', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e2e8f0' } } }
        ],
        series: [
          { type: 'bar', xAxisIndex: 0, yAxisIndex: 0, data: rain, itemStyle: { color: 'rgba(56,189,248,0.7)' }, barMaxWidth: 8 },
          { type: 'line', xAxisIndex: 1, yAxisIndex: 1, data: q, smooth: true, showSymbol: false, lineStyle: { color: '#1d4ed8', width: 2 }, areaStyle: { color: 'rgba(29,78,216,0.08)' } },
          { type: 'line', xAxisIndex: 1, yAxisIndex: 1, data: q.map(() => warn), showSymbol: false, lineStyle: { color: '#ef4444', type: 'dashed', width: 2 } }
        ]
      })
    },
    renderGiuh() {
      if (!this.$refs.giuhRef) return
      if (!this.giuhChart) this.giuhChart = echarts.init(this.$refs.giuhRef)
      this.giuhChart.setOption({
        grid: { left: 40, right: 12, top: 20, bottom: 28 },
        xAxis: { type: 'category', data: this.giuh.series.map((i) => i.t), axisLabel: { color: '#64748b' } },
        yAxis: { type: 'value', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#d1fae5' } } },
        series: [{
          type: 'line',
          data: this.giuh.series.map((i) => i.u),
          smooth: true,
          areaStyle: { color: 'rgba(16,185,129,0.18)' },
          lineStyle: { color: '#059669' },
          itemStyle: { color: '#059669' },
          showSymbol: false
        }]
      })
    },
    exportCsv() {
      if (!this.payload) return
      const header = '时段,预报时间,面雨量mm,净雨深,预报流量,断面水位,水势\n'
      const body = this.payload.series.map((r) => [r.step, r.tm, r.rain, r.netRain, r.q, r.z, r.status].join(',')).join('\n')
      const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'forecast_result.csv'
      a.click()
      URL.revokeObjectURL(url)
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.summary-grid {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px;
}
.summary-grid .hydro-card { padding: 8px 10px; }
@media (max-width: 1200px) { .summary-grid { grid-template-columns: repeat(2, 1fr); } }
.s-label { font-size: 12px; color: #64748b; &.warn { color: #92400e; font-weight: 700; } }
.s-value {
  margin-top: 4px; font-size: 20px; font-weight: 700; font-family: Consolas, Monaco, monospace;
  small { font-size: 12px; font-weight: 400; color: #64748b; }
  &.rose { color: #e11d48; } &.dark { color: #0f172a; } &.mono { font-size: 18px; }
}
.s-sub { margin-top: 4px; font-size: 11px; color: #94a3b8; &.warn { color: #b45309; } }
.warn-card { background: linear-gradient(135deg, #fffbeb, #fff7ed); border-color: #fde68a; }
.badge {
  display: inline-block; margin-top: 6px; padding: 3px 8px; border-radius: 4px;
  background: #f59e0b; color: #fff; font-size: 12px; font-weight: 700;
}

.chart-grid { display: grid; grid-template-columns: 1fr; gap: 10px; margin-bottom: 10px;
  &.withGiuh { grid-template-columns: minmax(0, 8fr) minmax(240px, 4fr); }
}
@media (max-width: 1100px) { .chart-grid.withGiuh { grid-template-columns: 1fr; } }
.chart-hd h3 { margin: 0 0 8px; font-size: 13px; color: #0f172a; }
.chart { height: 360px; width: 100%; }
.giuh-card {
  background: rgba(236, 253, 245, 0.45); border-color: #a7f3d0;
  h4 { margin: 0 0 8px; color: #065f46; font-size: 13px; }
}
.giuh-metrics {
  display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;
  div { background: #fff; border: 1px solid #d1fae5; border-radius: 4px; padding: 6px 8px;
    span { display: block; font-size: 10px; color: #94a3b8; }
    strong { color: #047857; font-family: Consolas, Monaco, monospace; }
  }
}
.giuh-chart { height: 220px; }

.table-wrap { padding: 0; overflow: hidden; margin-bottom: 10px; }
.table-wrap:last-child { margin-bottom: 0; }
.table-hd {
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  padding: 8px 12px; border-bottom: 1px solid #dbe7f1; background: #f8fafc;
  h3 { margin: 0; font-size: 13px; font-weight: 700; color: #0f172a; }
}
.btn-export {
  appearance: none; border: 0; border-radius: 4px; height: 28px; padding: 0 10px;
  background: #059669; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer;
}
</style>
