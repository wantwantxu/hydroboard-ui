<template>
  <div class="right-panel bg-com">
    <div class="block">
      <div class="block-hd">
        <h3><i class="el-icon-data-line"></i> 降雨-水位实时联动曲线</h3>
        <span class="mono-tag">Δt = 1h</span>
      </div>
      <div ref="chartRef" class="chart"></div>
    </div>

    <div class="block">
      <div class="block-hd">
        <h3><i class="el-icon-location-outline"></i> 重点高危隐患点速查与人员转移</h3>
      </div>
      <el-select :value="spotId" size="mini" style="width: 100%" @change="$emit('spot-change', $event)">
        <el-option v-for="s in spots" :key="s.id" :label="s.name" :value="s.id" />
      </el-select>
      <div class="evac-grid" v-if="currentSpot">
        <div class="evac-item">
          <span>应转移总人数</span>
          <strong>{{ currentSpot.total }} 人</strong>
        </div>
        <div class="evac-item">
          <span>实际已转移</span>
          <strong class="ok">{{ currentSpot.done }} 人</strong>
        </div>
        <div class="evac-item">
          <span>转移完成率</span>
          <strong class="accent">{{ evacRate }}%</strong>
        </div>
      </div>
      <div class="spot-detail" v-if="currentSpot">
        <div><label>指定避险安置点</label><strong>{{ currentSpot.shelter }}</strong></div>
        <div><label>最优转移路线</label><strong class="warn">{{ currentSpot.route }}</strong></div>
        <div><label>包保巡查责任人</label><strong class="accent">{{ currentSpot.officer }}</strong></div>
      </div>
      <button type="button" class="action-btn" @click="$emit('urge', currentSpot)">
        <i class="el-icon-message-solid"></i> 一键呼叫包保责任人督促转移
      </button>
    </div>

    <div class="block logs-block">
      <div class="block-hd">
        <h3><i class="el-icon-time"></i> 实时险情上报与指挥处置日志</h3>
        <span class="mono-tag">实时滚动</span>
      </div>
      <div class="logs">
        <div v-for="(log, i) in logs" :key="i" class="log-item" :class="log.type">
          <span class="time">{{ log.time }}</span>
          <span class="text">{{ log.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'WarnRightPanel',
  props: {
    series: { type: Array, default: () => [] },
    spots: { type: Array, default: () => [] },
    spotId: { type: String, default: '' },
    logs: { type: Array, default: () => [] }
  },
  data() {
    return {
      chart: null
    }
  },
  computed: {
    currentSpot() {
      return this.spots.find((s) => s.id === this.spotId) || this.spots[0] || null
    },
    evacRate() {
      if (!this.currentSpot || !this.currentSpot.total) return '0.0'
      return ((this.currentSpot.done / this.currentSpot.total) * 100).toFixed(1)
    }
  },
  watch: {
    series: {
      deep: true,
      handler() {
        this.renderChart()
      }
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.initChart()
      this.renderChart()
    })
    window.addEventListener('resize', this.resizeChart)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeChart)
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    initChart() {
      if (!this.$refs.chartRef) return
      this.chart = echarts.init(this.$refs.chartRef)
    },
    resizeChart() {
      if (this.chart) this.chart.resize()
    },
    renderChart() {
      if (!this.chart) this.initChart()
      if (!this.chart) return
      const x = this.series.map((i) => (i.tm || '').slice(11, 16))
      const rain = this.series.map((i) => i.rain)
      const z = this.series.map((i) => i.z)
      this.chart.setOption({
        backgroundColor: 'transparent',
        grid: { left: 42, right: 42, top: 28, bottom: 28 },
        tooltip: { trigger: 'axis' },
        legend: {
          data: ['降雨', '水位'],
          textStyle: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
          top: 0
        },
        xAxis: {
          type: 'category',
          data: x,
          axisLabel: { color: 'rgba(155,190,205,0.85)', fontSize: 10 },
          axisLine: { lineStyle: { color: 'rgba(0,255,246,0.25)' } }
        },
        yAxis: [
          {
            type: 'value',
            name: 'mm',
            nameTextStyle: { color: 'rgba(155,190,205,0.75)', fontSize: 10 },
            axisLabel: { color: 'rgba(155,190,205,0.85)', fontSize: 10 },
            splitLine: { lineStyle: { color: 'rgba(0,255,246,0.08)' } }
          },
          {
            type: 'value',
            name: 'm',
            nameTextStyle: { color: 'rgba(155,190,205,0.75)', fontSize: 10 },
            axisLabel: { color: 'rgba(155,190,205,0.85)', fontSize: 10 },
            splitLine: { show: false }
          }
        ],
        series: [
          {
            name: '降雨',
            type: 'bar',
            data: rain,
            itemStyle: { color: 'rgba(56, 189, 248, 0.75)' },
            barMaxWidth: 10
          },
          {
            name: '水位',
            type: 'line',
            yAxisIndex: 1,
            data: z,
            smooth: true,
            symbol: 'none',
            lineStyle: { color: '#00fff6', width: 2 },
            areaStyle: { color: 'rgba(0,255,246,0.12)' }
          }
        ]
      })
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.right-panel {
  height: 100%;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid rgba(0, 255, 246, 0.28);
  border-radius: 0;
  backdrop-filter: blur(12px);
  box-shadow: none;
}

.block {
  padding: 12px;
  border-radius: 4px;
  background: rgba(0, 255, 246, 0.05);
  border: 1px solid rgba(0, 255, 246, 0.16);
}

.block-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;

  h3 {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: #f2fdff;
    display: flex;
    align-items: center;
    gap: 6px;

    i { color: #00fff6; }
  }
}

.mono-tag {
  font-size: 10px;
  font-family: Consolas, Monaco, monospace;
  color: #00fff6;
  background: rgba(0, 255, 246, 0.12);
  border: 1px solid rgba(0, 255, 246, 0.28);
  border-radius: 3px;
  padding: 2px 6px;
}

.chart {
  height: 180px;
  width: 100%;
}

.evac-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.evac-item {
  text-align: center;
  padding: 8px 4px;
  border-radius: 4px;
  background: rgba(0, 18, 32, 0.5);
  border: 1px solid rgba(0, 255, 246, 0.14);

  span {
    display: block;
    font-size: 10px;
    color: rgba(155, 190, 205, 0.8);
  }

  strong {
    display: block;
    margin-top: 4px;
    font-size: 14px;
    color: #fff;
    font-family: Consolas, Monaco, monospace;

    &.ok { color: #34d399; }
    &.accent { color: #00fff6; }
  }
}

.spot-detail {
  margin-top: 10px;
  padding: 10px;
  border-radius: 4px;
  background: rgba(0, 18, 32, 0.55);
  border: 1px solid rgba(0, 255, 246, 0.14);
  display: flex;
  flex-direction: column;
  gap: 8px;

  div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  label {
    font-size: 11px;
    color: rgba(155, 190, 205, 0.8);
  }

  strong {
    font-size: 12px;
    color: #fff;
    line-height: 1.4;

    &.warn { color: #fbbf24; }
    &.accent { color: #7dd3fc; }
  }
}

.action-btn {
  margin-top: 10px;
  width: 100%;
  appearance: none;
  border: 1px solid rgba(0, 255, 246, 0.5);
  background: rgba(0, 255, 246, 0.14);
  color: #00fff6;
  font-size: 12px;
  font-weight: 700;
  border-radius: 4px;
  padding: 9px 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;

  &:hover {
    color: #ccff00;
    background: rgba(0, 255, 246, 0.22);
  }
}

.logs-block {
  flex: 1 1 auto;
  min-height: 140px;
  display: flex;
  flex-direction: column;
}

.logs {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 180px;
}

.log-item {
  display: flex;
  gap: 8px;
  font-size: 12px;
  line-height: 1.45;
  padding: 8px;
  border-radius: 4px;
  background: rgba(0, 18, 32, 0.45);
  border-left: 3px solid rgba(0, 255, 246, 0.35);

  .time {
    flex: 0 0 auto;
    color: #00fff6;
    font-family: Consolas, Monaco, monospace;
  }

  .text { color: rgba(255, 255, 255, 0.82); }

  &.red { border-left-color: #ef4444; }
  &.orange { border-left-color: #f97316; }
  &.success { border-left-color: #34d399; }
  &.info { border-left-color: #38bdf8; }
}

::v-deep .el-input__inner {
  background: rgba(0, 18, 32, 0.6);
  border-color: rgba(0, 255, 246, 0.28);
  color: #fff;
}
</style>
