<template>
  <div>
    <div class="ck-hero" style="margin-bottom:0.375rem;">
      <div class="ck-hero-num">
        <b :class="dryStnN ? 'warn' : 'ok'">{{ dryStnN }}<small>站报警</small></b>
        <span>最低同期 {{ driest ? driest.droughtRatio + '%' : '-' }} · {{ driest ? driest.name.replace('水文站', '') : '-' }}</span>
      </div>
      <div class="ck-hero-side cols-1">
        <div>持续偏枯 <b>{{ persistN }} 站</b></div>
        <div>最长持续 <b>{{ maxDays }} 天</b></div>
      </div>
    </div>
    <div class="ck-drybar">
      <i class="d0" :style="{ width: pcts.d0 + '%' }"></i>
      <i class="d1" :style="{ width: pcts.d1 + '%' }"></i>
      <i class="d2" :style="{ width: pcts.d2 + '%' }"></i>
      <i class="d3" :style="{ width: pcts.d3 + '%' }"></i>
    </div>
    <div class="ck-drylegend">
      <span><i style="background:rgba(16,185,129,0.75);"></i>正常 {{ counts.d0 }}</span>
      <span><i style="background:rgba(234,179,8,0.8);"></i>偏枯 {{ counts.d1 }}</span>
      <span><i style="background:rgba(250,140,22,0.85);"></i>枯水 {{ counts.d2 }}</span>
      <span><i style="background:rgba(255,77,79,0.9);"></i>特枯 {{ counts.d3 }}</span>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'DroughtFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    hydro () { return this.stations.filter(s => s.type === '水文站') },
    dryStnN () { return new Set(this.alarms.map(a => a.stationName)).size },
    driest () {
      if (!this.hydro.length) return null
      return this.hydro.reduce((m, s) => (s.droughtRatio < m.droughtRatio ? s : m))
    },
    persistN () { return this.hydro.filter(s => s.droughtDays > 0).length },
    maxDays () { return this.hydro.length ? Math.max(...this.hydro.map(s => s.droughtDays), 0) : 0 },
    counts () {
      const d3 = this.hydro.filter(s => s.droughtRatio < 35).length
      const d2 = this.hydro.filter(s => s.droughtRatio >= 35 && s.droughtRatio < 50).length
      const d1 = this.hydro.filter(s => s.droughtRatio >= 50 && s.droughtRatio < 75).length
      return { d3, d2, d1, d0: Math.max(0, this.hydro.length - d1 - d2 - d3) }
    },
    pcts () {
      const total = Math.max(this.hydro.length, 1)
      return {
        d0: this.counts.d0 / total * 100,
        d1: this.counts.d1 / total * 100,
        d2: this.counts.d2 / total * 100,
        d3: this.counts.d3 / total * 100
      }
    }
  }
}
</script>
