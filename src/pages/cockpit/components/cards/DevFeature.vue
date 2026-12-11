<template>
  <div>
    <div v-for="row in rows" :key="row.label" class="ck-devrow">
      <span>{{ row.label }}</span>
      <div class="bar"><i :class="row.cls" :style="{ width: row.width + '%' }"></i></div>
      <b :class="row.count ? 'warn' : 'ok'">{{ row.count ? row.count + ' 异常' : '✓ 正常' }}</b>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'DevFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    hydro () { return this.stations.filter(s => s.type === '水文站') },
    lowVolt () { return this.hydro.filter(s => s.voltage < 11.8).length },
    voltHighN () { return this.stations.filter(s => s.voltage > 14.8).length },
    ampHigh () { return this.stations.filter(s => s.type !== '水电站' && s.current > 3).length },
    gateOver () { return this.stations.filter(s => s.gateOpening >= 4.8).length },
    rows () {
      const mk = (label, count, total) => {
        const pct = Math.min(100, Math.round(count / Math.max(total, 1) * 100 * 2.5))
        return {
          label,
          count,
          cls: count >= 5 ? 'bad' : count > 0 ? 'warn' : '',
          width: count ? Math.max(pct, 8) : 0
        }
      }
      return [
        mk('低电压', this.lowVolt, this.hydro.length),
        mk('电压超阈值', this.voltHighN, this.stations.length),
        mk('电流超阈值', this.ampHigh, this.stations.length),
        mk('开度超阈值', this.gateOver, this.stations.length)
      ]
    }
  }
}
</script>
