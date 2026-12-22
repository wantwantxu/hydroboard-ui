<template>
  <div class="tab-panel">
    <div class="hydro-card head-card">
      <div class="left">
        <label>历史场次</label>
        <el-select
          :value="eventId"
          size="mini"
          style="min-width:240px"
          popper-class="hydro-light-select"
          @change="$emit('event-change', $event)"
        >
          <el-option
            v-for="e in eventOptions"
            :key="e.id"
            :label="optionLabel(e)"
            :value="e.id"
          />
        </el-select>
      </div>
      <div class="right">
        <span class="grade">{{ data.metrics.grade }}级</span>
      </div>
    </div>

    <div class="metrics">
      <div class="hydro-card metric"><span>确定性系数 (NSE)</span><strong>{{ data.metrics.nse }}</strong></div>
      <div class="hydro-card metric"><span>克林-古普塔效率 (KGE)</span><strong>{{ data.metrics.kge }}</strong></div>
      <div class="hydro-card metric"><span>洪峰相对误差 (%)</span><strong>{{ data.metrics.peakErr }}%</strong></div>
      <div class="hydro-card metric"><span>峰现时差 (h)</span><strong>{{ data.metrics.timeErr > 0 ? '+' : '' }}{{ data.metrics.timeErr }}</strong></div>
    </div>

    <div class="hydro-card">
      <h3>预报 / 实测对比</h3>
      <div ref="chartRef" class="chart"></div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { buildCompareSeries } from '@/mock/data/hydroTwin'

export default {
  name: 'CompareTab',
  props: {
    eventId: { type: String, default: '' },
    events: { type: Array, default: () => [] },
    active: { type: Boolean, default: false }
  },
  data() {
    return { chart: null }
  },
  computed: {
    eventOptions() {
      return (this.events || []).filter((e) => e.enabled && (e.tags || []).includes('compare'))
    },
    data() {
      return buildCompareSeries(this.eventId, this.events)
    }
  },
  watch: {
    eventId() {
      this.$nextTick(() => this.render())
    },
    events: {
      deep: true,
      handler() {
        this.$nextTick(() => this.render())
      }
    },
    active(val) {
      if (val) this.$nextTick(() => {
        this.render()
        this.resize()
      })
    }
  },
  mounted() {
    this.$nextTick(() => this.render())
    window.addEventListener('resize', this.resize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resize)
    if (this.chart) this.chart.dispose()
  },
  methods: {
    optionLabel(e) {
      return `${e.name} (洪峰 ${Number(e.peakQ).toLocaleString()} m³/s)`
    },
    resize() {
      if (this.chart) this.chart.resize()
    },
    render() {
      if (!this.$refs.chartRef) return
      if (!this.chart) this.chart = echarts.init(this.$refs.chartRef)
      const x = this.data.series.map((i) => i.step)
      this.chart.setOption({
        grid: { left: 48, right: 20, top: 36, bottom: 30 },
        legend: { data: ['实测', '预报'], textStyle: { color: '#64748b' } },
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'category', data: x, name: '时段', axisLabel: { color: '#64748b' } },
        yAxis: { type: 'value', name: 'm³/s', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e2e8f0' } } },
        series: [
          { name: '实测', type: 'line', data: this.data.series.map((i) => i.obs), smooth: true, showSymbol: false, lineStyle: { color: '#0f172a', width: 2 } },
          { name: '预报', type: 'line', data: this.data.series.map((i) => i.sim), smooth: true, showSymbol: false, lineStyle: { color: '#0284c7', width: 2 } }
        ]
      })
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.head-card {
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-bottom: 10px;
}
.left { display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  label { font-size: 12px; font-weight: 600; color: #334155; }
}
.right { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.grade {
  font-size: 12px; font-weight: 700; color: #fff; background: #059669;
  border-radius: 4px; padding: 4px 8px;
}
.metrics {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px;
}
.metric { padding: 8px 10px; }
@media (max-width: 1000px) { .metrics { grid-template-columns: 1fr 1fr; } }
.metric span { display: block; font-size: 12px; color: #64748b; }
.metric strong {
  display: block; margin-top: 4px; font-size: 20px; color: #0f172a;
  font-family: Consolas, Monaco, monospace;
}
h3 { margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #0f172a; }
.chart { height: min(360px, calc(100vh - 22rem)); width: 100%; min-height: 240px; }
</style>
