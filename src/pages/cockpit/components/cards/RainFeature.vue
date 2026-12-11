<template>
  <div>
    <div class="ck-hero">
      <div class="ck-hero-num">
        <b :class="rainStnN ? 'warn' : 'ok'">{{ rainStnN }}<small>站报警</small></b>
        <span>面雨量 {{ maxBasin ? maxBasin.basinRain : '-' }} mm · 共 {{ hydro.length }} 站</span>
      </div>
      <div class="ck-hero-side cols-1">
        <div>1h 雨量报警 <b :class="r1N ? 'warn' : ''">{{ r1N }} 站</b></div>
        <div>3h 雨量报警 <b :class="r3N ? 'warn' : ''">{{ r3N }} 站</b></div>
        <div>6h 雨量报警 <b :class="r6N ? 'warn' : ''">{{ r6N }} 站</b></div>
        <div>流域雨量报警 <b :class="rBasinN ? 'warn' : ''">{{ rBasinN }} 站</b></div>
      </div>
    </div>
    <svg class="ck-spark" viewBox="0 0 260 46" height="46">
      <g v-for="(g, i) in bars" :key="g.short">
        <rect :x="g.x" :y="g.y" :width="g.w" :height="g.h" rx="2"
              :fill="g.color" :opacity="g.n ? 0.88 : 0.25">
          <title>{{ g.label }}：{{ g.n }} 站</title>
        </rect>
        <text v-if="g.n" :x="g.cx" :y="g.ty" font-size="11.5" fill="#e2e8f0" text-anchor="middle">{{ g.n }}</text>
        <text :x="g.cx" y="45" font-size="11" fill="#64748b" text-anchor="middle">{{ g.short }}</text>
      </g>
    </svg>
    <div class="ck-spark-cap"><span>1h 雨量分级站数分布</span><span>具体站点过程见弹窗</span></div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'RainFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    hydro () { return this.stations.filter(s => s.type === '水文站') },
    rainStnN () { return new Set(this.alarms.map(a => a.stationName)).size },
    maxBasin () {
      if (!this.hydro.length) return null
      return this.hydro.reduce((m, s) => (s.basinRain > m.basinRain ? s : m))
    },
    r1N () { return this.hydro.filter(s => s.rain1h >= 50).length },
    r3N () { return this.hydro.filter(s => s.rain3h >= 75).length },
    r6N () { return this.hydro.filter(s => s.rain6h >= 80).length },
    rBasinN () { return this.hydro.filter(s => s.basinRain >= 45).length },
    grades () {
      return [
        { short: '暴雨', label: '暴雨 ≥50mm', color: '#ff4d4f', n: this.r1N },
        { short: '大雨', label: '大雨 25-50mm', color: '#fa8c16', n: this.hydro.filter(s => s.rain1h >= 25 && s.rain1h < 50).length },
        { short: '中雨', label: '中雨 10-25mm', color: '#eab308', n: this.hydro.filter(s => s.rain1h >= 10 && s.rain1h < 25).length },
        { short: '小雨', label: '小雨 <10mm', color: '#38bdf8', n: this.hydro.filter(s => s.rain1h > 0 && s.rain1h < 10).length },
        { short: '无雨', label: '无雨', color: '#475569', n: this.hydro.filter(s => s.rain1h <= 0).length }
      ]
    },
    bars () {
      const W = 260; const H = 46
      const max = Math.max(...this.grades.map(g => g.n), 1)
      const bw = W / this.grades.length
      return this.grades.map((g, i) => {
        // 预留顶部 12px 给柱顶数字（基线 ty = H-14-bh，字号 11.5，bh 过大时数字会超出 viewBox 被裁掉）
        const bh = Math.max(g.n ? 3 : 1, g.n / max * (H - 26))
        const cx = i * bw + bw / 2
        return {
          ...g,
          x: (cx - bw * 0.3).toFixed(1),
          y: (H - 11 - bh).toFixed(1),
          w: (bw * 0.6).toFixed(1),
          h: bh.toFixed(1),
          cx: cx.toFixed(1),
          ty: (H - 14 - bh).toFixed(1)
        }
      })
    }
  }
}
</script>
