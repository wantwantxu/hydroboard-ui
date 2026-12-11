<template>
  <div>
    <div class="ck-hero">
      <div class="ck-hero-num">
        <b :class="telStnN ? 'warn' : 'ok'">{{ telStnN }}<small>站异常</small></b>
        <span>今日缺报 {{ missN }} 站</span>
      </div>
    </div>
    <div class="ck-tstats">
      <div :class="segMiss ? 'hot' : ''" :title="`四段制缺报 ${segMiss} 站 · 点击查看`" @click="$emit('open')">
        <b>{{ segMiss }}</b><span>四段制缺报</span>
      </div>
      <div :class="contMiss ? 'hot' : ''" :title="`连续缺报 ${contMiss} 站 · 点击查看`" @click="$emit('open')">
        <b>{{ contMiss }}</b><span>连续缺报</span>
      </div>
      <div :class="peaceMiss ? 'hot' : ''" :title="`缺平安报 ${peaceMiss} 站 · 点击查看`" @click="$emit('open')">
        <b>{{ peaceMiss }}</b><span>缺平安报</span>
      </div>
    </div>
    <div class="ck-tflow">
      <div class="tf-node"><i></i><span>08时</span></div>
      <div class="tf-node"><i></i><span>14时</span></div>
      <div class="tf-node"><i></i><span>20时</span></div>
      <div class="tf-node"><i></i><span>02时</span></div>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  name: 'TelFeature',
  props: {
    stations: { type: Array, required: true },
    alarms: { type: Array, required: true }
  },
  computed: {
    hydro () { return this.stations.filter(s => s.type === '水文站') },
    telStnN () { return new Set(this.alarms.map(a => a.stationName)).size },
    missN () { return this.stations.filter(s => s.missedReports > 0).length },
    segMiss () { return this.hydro.filter(s => s.reportScheme.indexOf('四段制') >= 0 && s.missedReports > 0).length },
    peaceMiss () { return this.hydro.filter(s => s.reportScheme.indexOf('平安') >= 0 && s.missedReports > 0).length },
    contMiss () { return this.stations.filter(s => s.missedReports >= 3).length }
  }
}
</script>
