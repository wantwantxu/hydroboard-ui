<template>
  <!-- 内容与原卡片一致，仅更换为宽版横排样式 -->
  <div class="ck-power">
    <div class="ck-hero-num">
      <b :class="powerStnN ? 'warn' : 'ok'">{{ powerStnN }}<small>站报警</small></b>
      <span>在运电站 {{ plants.length }} 座</span>
    </div>
    <div class="ck-power-stats">
      <div>流量涨幅报警 <b :class="riseN ? 'warn' : ''">{{ riseN }}<small> 站</small></b></div>
      <div>流量降幅报警 <b :class="fallN ? 'warn' : ''">{{ fallN }}<small> 站</small></b></div>
      <div>流量超限报警 <b :class="flowOver ? 'warn' : ''">{{ flowOver }}<small> 站</small></b></div>
      <div>水位超限报警 <b :class="wlOverHp ? 'warn' : ''">{{ wlOverHp }}<small> 站</small></b></div>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'PowerFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    plants () { return this.stations.filter(s => s.type === '水电站') },
    powerStnN () { return new Set(this.alarms.map(a => a.stationName)).size },
    riseN () { return this.plants.filter(s => s.flowChangePct >= 30).length },
    fallN () { return this.plants.filter(s => s.flowChangePct <= -30).length },
    flowOver () { return this.plants.filter(s => s.flowOverLimit > 0).length },
    wlOverHp () { return this.plants.filter(s => s.overWarning > 0 || s.overGuarantee > 0).length }
  }
}
</script>
