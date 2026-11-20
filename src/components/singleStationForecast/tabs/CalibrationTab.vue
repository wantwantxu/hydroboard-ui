<template>
  <div class="tab-panel">
    <div class="calib-grid">
      <div class="hydro-card left">
        <h2 class="card-title"><span class="bar"></span>参数率定</h2>
        <div class="form-grid">
          <div>
            <label>率定期典型样本</label>
            <el-select :value="calibSetId" size="small" style="width:100%" popper-class="hydro-light-select" @change="$emit('calib-set-change', $event)">
              <el-option
                v-for="s in calibSets"
                :key="s.id"
                :label="setLabel(s)"
                :value="s.id"
              />
            </el-select>
          </div>
          <div>
            <label>检验期验证样本</label>
            <el-select :value="validSetId" size="small" style="width:100%" popper-class="hydro-light-select" @change="$emit('valid-set-change', $event)">
              <el-option
                v-for="s in validSets"
                :key="s.id"
                :label="setLabel(s)"
                :value="s.id"
              />
            </el-select>
          </div>
          <div>
            <label>全局优化算法</label>
            <el-select v-model="algo" size="small" style="width:100%" popper-class="hydro-light-select">
              <el-option label="SCE-UA 复合形混合演化算法" value="SCE-UA" />
              <el-option label="GA 实数编码遗传算法" value="GA" />
              <el-option label="PSO 自适应粒子群优化" value="PSO" />
            </el-select>
          </div>
          <div>
            <label>目标函数准则</label>
            <el-select v-model="obj" size="small" style="width:100%" popper-class="hydro-light-select">
              <el-option label="最大化纳什效率系数 (NSE)" value="NSE" />
              <el-option label="最大化克林-古普塔效率 (KGE)" value="KGE" />
              <el-option label="洪峰相对误差最小化 + NSE" value="PEAK" />
            </el-select>
          </div>
        </div>

        <div class="table-hd">
          <span>率定区间</span>
          <span class="muted">代数 40</span>
        </div>
        <el-table :data="rows" size="mini" height="240" stripe>
          <el-table-column prop="name" label="参数" min-width="120" />
          <el-table-column prop="min" label="下限" width="70" />
          <el-table-column prop="max" label="上限" width="70" />
          <el-table-column prop="current" label="当前值" width="80" />
          <el-table-column prop="best" label="率定最优" width="90" />
        </el-table>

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
          <div class="metric"><span>洪峰合格率 (QR)</span><strong class="green">{{ metrics.qr }}%</strong></div>
        </div>
        <div class="progress"><div class="bar" :style="{ width: progress + '%' }"></div></div>
        <div ref="chartRef" class="chart"></div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'CalibrationTab',
  props: {
    model: { type: Object, required: true },
    paramsMap: { type: Object, default: () => ({}) },
    sampleSets: { type: Array, default: () => [] },
    calibSetId: { type: String, default: '' },
    validSetId: { type: String, default: '' }
  },
  data() {
    return {
      algo: 'SCE-UA',
      obj: 'NSE',
      running: false,
      done: false,
      progress: 0,
      metrics: { nse: '0.842', kge: '0.858', qr: '88.5' },
      bestMap: {},
      chart: null,
      timer: null,
      nseSeries: [],
      convSeries: []
    }
  },
  computed: {
    calibSets() {
      return (this.sampleSets || []).filter((s) => s.purpose === 'calib')
    },
    validSets() {
      return (this.sampleSets || []).filter((s) => s.purpose === 'valid')
    },
    calibParams() {
      const all = (this.model.paramGroups || []).flatMap((g) =>
        (g.kind === 'initial' || (g.groupName || '').includes('初始')) ? [] : (g.params || [])
      )
      const keys = this.model.calibKeys
      if (Array.isArray(keys) && keys.length) {
        const map = Object.fromEntries(all.map((p) => [p.key, p]))
        return keys.map((k) => map[k]).filter(Boolean)
      }
      return all.slice(0, 8)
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
      if (this.running) return '进化寻优中'
      if (this.done) return '已完成'
      return '待启动'
    },
    statusClass() {
      if (this.running) return 'run'
      if (this.done) return 'ok'
      return ''
    }
  },
  mounted() {
    this.$nextTick(() => this.initChart())
    window.addEventListener('resize', this.resize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resize)
    if (this.timer) clearInterval(this.timer)
    if (this.chart) this.chart.dispose()
  },
  methods: {
    setLabel(s) {
      const n = (s.eventIds || []).length
      return `${s.name}（${n}场）`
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
        grid: { left: 48, right: 48, top: 30, bottom: 30 },
        legend: { data: ['NSE', '收敛度%'], textStyle: { color: '#64748b', fontSize: 11 } },
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'category', data: this.nseSeries.map((_, i) => `G${i + 1}`), axisLabel: { color: '#64748b' } },
        yAxis: [
          { type: 'value', min: 0.5, max: 1, axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e2e8f0' } } },
          { type: 'value', min: 0, max: 100, axisLabel: { color: '#64748b' }, splitLine: { show: false } }
        ],
        series: [
          { name: 'NSE', type: 'line', data: this.nseSeries, smooth: true, lineStyle: { color: '#0284c7' }, itemStyle: { color: '#0284c7' } },
          { name: '收敛度%', type: 'line', yAxisIndex: 1, data: this.convSeries, smooth: true, lineStyle: { color: '#0d9488' }, itemStyle: { color: '#0d9488' } }
        ]
      })
    },
    start() {
      if (this.running) return
      this.running = true
      this.done = false
      this.progress = 0
      this.nseSeries = []
      this.convSeries = []
      this.bestMap = {}
      let gen = 0
      let nse = 0.72
      this.timer = setInterval(() => {
        gen += 1
        nse = Math.min(0.94, nse + 0.008 + Math.random() * 0.01)
        const conv = Math.min(98, gen * 2.4 + Math.random() * 2)
        this.nseSeries.push(Number(nse.toFixed(4)))
        this.convSeries.push(Number(conv.toFixed(1)))
        this.progress = Math.round((gen / 40) * 100)
        this.metrics = {
          nse: nse.toFixed(3),
          kge: (nse - 0.02).toFixed(3),
          qr: (80 + gen * 0.25).toFixed(1)
        }
        this.renderChart()
        if (gen >= 40) {
          clearInterval(this.timer)
          this.timer = null
          this.running = false
          this.done = true
          const map = {}
          this.calibParams.forEach((p) => {
            const cur = Number(this.paramsMap[p.key])
            map[p.key] = Number((cur * (0.97 + Math.random() * 0.08)).toFixed(3))
          })
          this.bestMap = map
          this.$message.success('率定完成')
        }
      }, 80)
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
  display: grid; grid-template-columns: minmax(280px, 5fr) minmax(320px, 7fr); gap: 14px;
}
@media (max-width: 1100px) { .calib-grid { grid-template-columns: 1fr; } }
.left { display: flex; flex-direction: column; gap: 12px; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.form-grid label { display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 4px; }
.table-hd { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #334155; }
.muted { color: #94a3b8; font-weight: 500; }
.actions { display: flex; gap: 8px; margin-top: auto; padding-top: 10px; border-top: 1px solid #e2e8f0; }
.grow { flex: 1; }
.btn-apply {
  appearance: none; border: 0; border-radius: 8px; padding: 8px 12px;
  background: #059669; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer;
  &:disabled { background: #cbd5e1; cursor: not-allowed; }
}
.right-hd { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 12px;
  h3 { margin: 0 0 4px; font-size: 15px; color: #0f172a; }
  p { margin: 0; font-size: 12px; color: #64748b; }
}
.status {
  font-size: 12px; font-weight: 700; border-radius: 999px; padding: 4px 10px;
  background: #f1f5f9; color: #64748b; height: fit-content;
  &.run { background: #e0f2fe; color: #0369a1; }
  &.ok { background: #d1fae5; color: #047857; }
}
.metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
.metric {
  background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px;
  span { display: block; font-size: 11px; color: #64748b; }
  strong { display: block; margin-top: 4px; font-size: 20px; font-family: Consolas, Monaco, monospace;
    &.sky { color: #0284c7; } &.indigo { color: #4f46e5; } &.green { color: #059669; }
  }
}
.progress { height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin-bottom: 12px;
  .bar { height: 100%; background: linear-gradient(90deg, #0ea5e9, #14b8a6); transition: width .15s linear; }
}
.chart { height: 260px; width: 100%; }
</style>
