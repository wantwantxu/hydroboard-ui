<template>
  <div>
    <div class="ck-hero">
      <div class="ck-hero-num">
        <b :class="overWarn > 0 ? 'warn' : 'ok'">{{ overWarn }}<small>站超阈值</small></b>
        <span>水位超警戒 · 共 {{ hydro.length }} 站</span>
      </div>
      <div class="ck-hero-side cols-1">
        <div>水位涨幅报警 <b :class="wlRiseN ? 'warn' : ''">{{ wlRiseN }} 站</b></div>
        <div>流量涨幅报警 <b :class="flowRiseN ? 'warn' : ''">{{ flowRiseN }} 站</b></div>
      </div>
    </div>
    <div class="ck-duo">
      <span></span><em>水位涨幅</em><em>流量涨幅</em>
      <template v-for="row in duoRows">
        <span :key="row.t + '-t'">{{ row.t }}</span>
        <b :key="row.t + '-w'" :class="row.wn ? 'warn' : ''">+{{ row.wv }}m<small>{{ row.wn }} 站</small></b>
        <b :key="row.t + '-f'" :class="row.fn ? 'warn' : ''">+{{ row.fv }}m³/s<small>{{ row.fn }} 站</small></b>
      </template>
    </div>
    <div v-for="row in levelRows" :key="row.label" class="ck-devrow">
      <span>{{ row.label }}</span>
      <div class="bar"><i :style="{ width: row.width + '%', background: row.color, opacity: 0.75 }"></i></div>
      <b :class="row.n ? 'warn' : 'ok'">{{ row.n }} 站</b>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'WaterFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    hydro () { return this.stations.filter(s => s.type === '水文站') },
    overWarn () { return this.hydro.filter(s => s.overWarning > 0).length },
    maxW1 () { return this.maxBy(s => s.wlChange1h) },
    maxW2 () { return this.maxBy(s => s.wlChange2h) },
    maxW3 () { return this.maxBy(s => s.wlChange3h) },
    maxF1 () { return this.maxBy(s => s.flowRise1h) },
    maxF2 () { return this.maxBy(s => s.flowRise2h) },
    maxF3 () { return this.maxBy(s => s.flowRise3h) },
    w1N () { return this.hydro.filter(s => s.wlChange1h >= 0.45).length },
    w2N () { return this.hydro.filter(s => s.wlChange2h >= 0.6).length },
    w3N () { return this.hydro.filter(s => s.wlChange3h >= 0.9).length },
    f1N () { return this.hydro.filter(s => s.flowRise1h >= s.currentFlow * 0.04).length },
    f2N () { return this.hydro.filter(s => s.flowRise2h >= s.currentFlow * 0.06).length },
    f3N () { return this.hydro.filter(s => s.flowRise3h >= s.currentFlow * 0.08).length },
    wlRiseN () {
      const fromAlarms = new Set(this.alarms.filter(a => a.subType.indexOf('涨') >= 0 || a.subType.indexOf('变幅') >= 0).map(a => a.stationName)).size
      return fromAlarms || (this.w1N + this.w2N + this.w3N)
    },
    flowRiseN () { return this.f3N },
    duoRows () {
      return [
        { t: '1h', wv: this.maxW1 ? this.maxW1.wlChange1h : '-', wn: this.w1N, fv: this.maxF1 ? this.maxF1.flowRise1h : '-', fn: this.f1N },
        { t: '2h', wv: this.maxW2 ? this.maxW2.wlChange2h : '-', wn: this.w2N, fv: this.maxF2 ? this.maxF2.flowRise2h : '-', fn: this.f2N },
        { t: '3h', wv: this.maxW3 ? this.maxW3.wlChange3h : '-', wn: this.w3N, fv: this.maxF3 ? this.maxF3.flowRise3h : '-', fn: this.f3N }
      ]
    },
    levelRows () {
      const colorN = (lv) => new Set(this.alarms.filter(a => a.level === lv).map(a => a.stationName)).size
      return [
        { label: '红色', color: '#ff4d4f', n: colorN('red') },
        { label: '橙色', color: '#fa8c16', n: colorN('orange') },
        { label: '黄色', color: '#eab308', n: colorN('yellow') },
        { label: '蓝色', color: '#38bdf8', n: colorN('blue') }
      ].map(r => ({
        ...r,
        width: Math.max(r.n / Math.max(this.hydro.length, 1) * 100, r.n ? 3 : 0)
      }))
    }
  },
  methods: {
    maxBy (pick) {
      if (!this.hydro.length) return null
      return this.hydro.reduce((m, s) => (pick(s) > pick(m) ? s : m))
    }
  }
}
</script>
