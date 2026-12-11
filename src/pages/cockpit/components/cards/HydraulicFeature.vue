<template>
  <div class="ck-radar-wrap">
    <div class="ck-hero">
      <div class="ck-hero-num">
        <b :class="hyStnN ? 'warn' : 'ok'">{{ hyStnN }}<small>测点报警</small></b>
        <span>在测水工点 {{ works.length }} 处</span>
      </div>
    </div>
    <!-- 三指标横条行（替代原三轴雷达小三角：字大清晰，与设备监测行风格一致） -->
    <div class="ck-hym">
      <div v-for="m in metrics" :key="m.label" class="ck-devrow ck-hym-row"
           :title="`${m.label} ${m.n} 条 · 点击查看水工报警`" @click="$emit('open')">
        <span>{{ m.label }}</span>
        <span class="bar"><i :class="{ warn: m.n > 0 }" :style="{ width: m.pct + '%' }"></i></span>
        <b :class="m.n ? 'warn' : 'ok'">{{ m.n }}</b>
      </div>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'HydraulicFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    works () { return this.stations.filter(s => s.type === '水工监测点') },
    hyStnN () { return new Set(this.alarms.map(a => a.stationName)).size },
    hyThrustN () { return this.alarms.filter(a => a.subType.indexOf('推流') >= 0).length },
    hyOverN () { return this.alarms.filter(a => a.subType.indexOf('超限') >= 0 || a.subType.indexOf('参数') >= 0).length },
    hyTrendN () { return this.alarms.filter(a => a.subType.indexOf('趋势') >= 0 || a.subType.indexOf('异常') >= 0).length },
    full () { return Math.max(this.hyThrustN, this.hyOverN, this.hyTrendN, 10) },
    metrics () {
      return [
        { label: '推流报警', n: this.hyThrustN },
        { label: '数据超限', n: this.hyOverN },
        { label: '趋势报警', n: this.hyTrendN }
      ].map(m => ({ ...m, pct: m.n ? Math.max(m.n / this.full * 100, 8) : 0 }))
    }
  }
}
</script>
