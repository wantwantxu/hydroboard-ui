<template>
  <section class="ck-card" :class="levelClass">
    <div class="ck-card-h">
      <strong>{{ title }}</strong>
      <div class="ck-chips">
        <em v-for="chip in chips" :key="chip.level"
            class="ck-chip" :class="'c-' + chip.level"
            :title="`${chip.meta.name} ${chip.count} 条 · 点击查看`"
            @click.stop="$emit('chip', chip.level)">
          <i></i>{{ chip.count }}
        </em>
        <em v-if="!chips.length" class="ck-chip c-ok"><i></i>无报警</em>
        <button class="ck-card-close" title="隐藏卡片（顶栏齿轮配置可恢复）" @click.stop="$emit('close')">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>
    <div class="ck-feature">
      <slot name="feature"></slot>
    </div>
    <div class="ck-latest" @click="latestAlarm && $emit('deal', latestAlarm)">
      <span class="lt" :title="latestAlarm ? latestAlarm.desc : ''">{{ latestText }}</span>
      <button v-if="latestAlarm" class="ck-go ck-deal" title="处置该报警"
              @click.stop="$emit('deal', latestAlarm)">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
      </button>
      <button class="ck-go" title="查看图表" @click.stop="$emit('chart')">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>
      </button>
    </div>
  </section>
</template>

<script type="text/ecmascript-6">
import { cockpitStore } from '@/mock/data/cockpit'

const { LEVEL_META } = cockpitStore

export default {
  name: 'CockpitCard',
  props: {
    title: { type: String, required: true },
    cat: { type: String, required: true }, // 报警分类，用于统计等级 chips
    alarms: { type: Array, required: true } // 全部报警（组件内部按 cat 过滤）
  },
  computed: {
    catAlarms () {
      return this.alarms.filter(a => a.category === this.cat)
    },
    active () {
      return this.catAlarms.filter(a => a.status !== '已办结' && a.status !== '误报')
    },
    counts () {
      const c = { red: 0, orange: 0, yellow: 0, blue: 0 }
      this.active.forEach(a => { c[a.level]++ })
      return c
    },
    chips () {
      return ['red', 'orange', 'yellow', 'blue']
        .filter(l => this.counts[l] > 0)
        .map(l => ({ level: l, count: this.counts[l], meta: LEVEL_META[l] }))
    },
    worst () {
      return this.active.length
        ? [...this.active].sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank || String(b.occurTime).localeCompare(String(a.occurTime)))[0].level
        : 'normal'
    },
    levelClass () {
      return this.worst === 'normal' ? 'lvl-ok' : 'lvl-' + this.worst
    },
    latestAlarm () {
      return this.catAlarms.slice().sort((a, b) => String(b.occurTime).localeCompare(String(a.occurTime)))[0] || null
    },
    latestText () {
      const a = this.latestAlarm
      return a ? `最新：${a.stationName} ${a.subType}` : '最新：暂无报警'
    }
  },
  methods: {
    // 供父组件按等级取该分类最优先的活跃报警（chips 点击用）
    topAlarmOf (level) {
      return this.active
        .filter(a => a.level === level)
        .sort((a, b) => String(b.occurTime).localeCompare(String(a.occurTime)))[0] || null
    }
  }
}
</script>
