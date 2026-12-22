<template>
  <div class="tab-panel">
    <div class="calib-grid">
      <div class="hydro-card left">
        <h2 class="card-title"><span class="bar"></span>参数率定</h2>
        <div class="form-grid">
          <div>
            <label>率定开始时间</label>
            <el-date-picker v-model="calibrationStart" type="datetime" size="mini" value-format="yyyy-MM-dd HH:mm" format="yyyy-MM-dd HH:mm" style="width:100%" />
          </div>
          <div>
            <label>率定结束时间</label>
            <el-date-picker v-model="calibrationEnd" type="datetime" size="mini" value-format="yyyy-MM-dd HH:mm" format="yyyy-MM-dd HH:mm" style="width:100%" />
          </div>
          <div>
            <label>独立检验开始</label>
            <el-date-picker v-model="validationStart" type="datetime" size="mini" value-format="yyyy-MM-dd HH:mm" format="yyyy-MM-dd HH:mm" style="width:100%" />
          </div>
          <div>
            <label>独立检验结束</label>
            <el-date-picker v-model="validationEnd" type="datetime" size="mini" value-format="yyyy-MM-dd HH:mm" format="yyyy-MM-dd HH:mm" style="width:100%" />
          </div>
          <div>
            <label>全局优化算法</label>
            <el-select model-value="DE" disabled size="mini" style="width:100%" popper-class="hydro-light-select">
              <el-option label="差分进化（确定性种子）" value="DE" />
            </el-select>
          </div>
          <div>
            <label>目标函数准则</label>
            <el-select model-value="NSE" disabled size="mini" style="width:100%" popper-class="hydro-light-select">
              <el-option label="最大化纳什效率系数 (NSE)" value="NSE" />
            </el-select>
          </div>
        </div>

        <div class="table-hd">
          <span>率定区间</span>
          <span class="muted">{{ calibrationSummary }}</span>
        </div>
        <div class="table-box">
          <el-table :data="rows" size="mini" height="220" stripe>
          <el-table-column prop="name" label="参数" min-width="120" />
          <el-table-column prop="min" label="下限" width="70" />
          <el-table-column prop="max" label="上限" width="70" />
          <el-table-column prop="current" label="当前值" width="80" />
          <el-table-column prop="best" label="率定最优" width="90" />
          </el-table>
        </div>

        <div class="actions">
          <button type="button" class="btn-primary grow" :disabled="running" @click="start">
            {{ running ? '率定中...' : '开始率定' }}
          </button>
          <button type="button" class="btn-apply" :disabled="!done" @click="apply">应用最优</button>
        </div>
      </div>

      <div class="hydro-card right">
        <div class="right-hd">
          <h3>收敛曲线</h3>
          <span class="status" :class="statusClass">{{ statusText }}</span>
        </div>
        <div class="metrics">
          <div class="metric"><span>率定期 NSE</span><strong class="sky">{{ metrics.nse }}</strong></div>
          <div class="metric"><span>检验期 KGE</span><strong class="indigo">{{ metrics.kge }}</strong></div>
          <div class="metric"><span>洪峰误差</span><strong class="green">{{ metrics.qr }}%</strong></div>
        </div>
        <div class="progress"><div class="bar" :style="{ width: progress + '%' }"></div></div>
        <div ref="chartRef" class="chart"></div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import forecastApi from '@/api/forecast'

export default {
  name: 'CalibrationTab',
  props: {
    model: { type: Object, required: true },
    paramsMap: { type: Object, default: () => ({}) },
    stcd: { type: String, required: true },
    area: { type: Number, default: 1000 },
    upstreamStcd: { type: String, default: '' }
  },
  data() {
    return {
      calibrationStart: '2025-01-01 00:00',
      calibrationEnd: '2025-01-31 00:00',
      validationStart: '2025-02-01 00:00',
      validationEnd: '2025-03-02 00:00',
      running: false,
      done: false,
      progress: 0,
      metrics: { nse: '—', kge: '—', qr: '—' },
      bestMap: {},
      chart: null,
      nseSeries: []
    }
  },
  computed: {
    calibrationSummary() {
      if (this.model.key === 'updown') return '0-24h 滞时扫描 · 固定关系独立检验'
      if (this.model.key === 'muskingum') return '两阶段确定性网格搜索'
      return '20 代 · 12 种群 · 确定性种子'
    },
    calibParams() {
      const all = (this.model.paramGroups || []).flatMap((g) => g.params || [])
      const keys = this.model.calibKeys
      const definitions = this.model.key === 'updown'
        ? [
          { key: 'lagHours', name: '传播滞时', min: 0, max: 24, unit: 'h' },
          { key: 'a', name: '流量回归系数', min: -10, max: 10, unit: '-' },
          { key: 'b', name: '流量回归截距', min: -1000, max: 1000, unit: 'm³/s' }
        ]
        : []
      const candidates = all.concat(definitions)
      if (Array.isArray(keys) && keys.length) {
        const map = Object.fromEntries(candidates.map((p) => [p.key, p]))
        return keys.map((k) => map[k]).filter(Boolean)
      }
      return candidates.slice(0, 8)
    },
    rows() {
      return this.calibParams.map((p) => ({
        key: p.key,
        name: p.name,
        min: p.min,
        max: p.max,
        current: this.paramsMap[p.key],
        best: this.bestMap[p.key] != null ? this.bestMap[p.key] : '—'
      }))
    },
    statusText() {
      if (this.running) return '后端率定中'
      if (this.done) return '已完成'
      return '待启动'
    },
    statusClass() {
      if (this.running) return 'run'
      if (this.done) return 'ok'
      return ''
    }
  },
  watch: {
    stcd() { this.resetResult() },
    'model.key'() { this.resetResult() }
  },
  mounted() {
    this.$nextTick(() => this.initChart())
    window.addEventListener('resize', this.resize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resize)
    if (this.chart) this.chart.dispose()
  },
  methods: {
    resetResult() {
      this.done = false
      this.progress = 0
      this.bestMap = {}
      this.nseSeries = []
      this.metrics = { nse: '—', kge: '—', qr: '—' }
      this.renderChart()
    },
    initChart() {
      if (!this.$refs.chartRef) return
      this.chart = echarts.init(this.$refs.chartRef)
      this.renderChart()
    },
    resize() {
      if (this.chart) this.chart.resize()
    },
    renderChart() {
      if (!this.chart) return
      this.chart.setOption({
        grid: { left: 48, right: 30, top: 30, bottom: 30 },
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'category', data: this.nseSeries.map((_, i) => `G${i + 1}`), axisLabel: { color: '#64748b' } },
        yAxis: { type: 'value', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e2e8f0' } } },
        series: [{ name: '率定期 NSE', type: 'line', data: this.nseSeries, smooth: true, lineStyle: { color: '#0284c7' }, itemStyle: { color: '#0284c7' } }]
      })
    },
    async start() {
      if (this.running || !this.stcd) return
      this.running = true
      this.done = false
      this.progress = 10
      this.nseSeries = []
      this.bestMap = {}
      try {
        const response = await forecastApi.runCalibration({
          modelKey: this.model.key,
          stcd: this.stcd,
          upstreamStcd: this.upstreamStcd || undefined,
          area: this.area,
          calibrationStart: this.calibrationStart,
          calibrationEnd: this.calibrationEnd,
          validationStart: this.validationStart,
          validationEnd: this.validationEnd,
          populationSize: 12,
          generations: 20,
          seed: 20261130
        })
        const result = response.result || response
        this.metrics = {
          nse: this.format(result.metrics?.calibration?.nse),
          kge: this.format(result.metrics?.validation?.kge),
          qr: this.format(result.metrics?.validation?.peakErrorPercent)
        }
        this.nseSeries = (result.convergence || []).map((point) => point.nse)
        ;(result.params || []).forEach((param) => { this.bestMap[param.name] = Number(param.value) })
        this.done = true
        this.progress = 100
        this.renderChart()
        this.$emit('complete', result)
        this.$message.success(`率定完成，数据源：${result.dataSource}`)
      } catch (error) {
        this.$message.error(error?.response?.data?.message || error?.message || '率定失败')
      } finally {
        this.running = false
      }
    },
    format(value) {
      return value == null || value === '' || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(3)
    },
    apply() {
      if (!this.done) return
      this.$emit('apply', { ...this.bestMap })
      this.$message.success('已应用最优参数')
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.calib-grid {
  display: grid; grid-template-columns: minmax(280px, 5fr) minmax(320px, 7fr); gap: 10px;
  align-items: stretch;
}
@media (max-width: 1100px) { .calib-grid { grid-template-columns: 1fr; } }
.left { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.form-grid label { display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 3px; }
.table-hd { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #334155; }
.table-box { min-height: 220px; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 4px; }
.muted { color: #94a3b8; font-weight: 500; }
.actions {
  display: flex; gap: 6px; margin-top: auto; padding-top: 8px;
  border-top: 1px solid #e2e8f0; background: #fff; position: relative; z-index: 1;
}
.grow { flex: 1; }
.btn-apply {
  appearance: none; border: 0; border-radius: 4px; height: 28px; padding: 0 10px;
  background: #059669; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer;
  &:disabled { background: #cbd5e1; cursor: not-allowed; }
}
.right-hd { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 8px;
  h3 { margin: 0; font-size: 13px; color: #0f172a; }
  p { margin: 0; font-size: 12px; color: #64748b; }
}
.status {
  font-size: 12px; font-weight: 600; border-radius: 4px; padding: 3px 8px;
  background: #f1f5f9; color: #64748b; height: fit-content;
  &.run { background: #e0f2fe; color: #0369a1; }
  &.ok { background: #d1fae5; color: #047857; }
}
.metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 8px; }
.metric {
  background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 8px 10px;
  span { display: block; font-size: 11px; color: #64748b; }
  strong { display: block; margin-top: 2px; font-size: 18px; font-family: Consolas, Monaco, monospace;
    &.sky { color: #0284c7; } &.indigo { color: #4f46e5; } &.green { color: #059669; }
  }
}
.progress { height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; margin-bottom: 8px;
  .bar { height: 100%; background: linear-gradient(90deg, #0ea5e9, #14b8a6); transition: width .15s linear; }
}
.chart { height: 260px; width: 100%; }
</style>
