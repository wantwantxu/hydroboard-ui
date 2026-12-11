<template>
  <section class="ck-card" :class="worstClass">
    <div class="ck-card-h">
      <strong>发送通知</strong>
      <div class="ck-chips">
        <em class="ck-chip" :class="pending ? 'c-red' : 'c-ok'"
            :title="pending ? `待通知 ${pending} 条 · 点击查看` : '无待通知报警'"
            @click.stop="openTop('未确认')">
          <i></i>待通知 {{ pending }}
        </em>
        <button class="ck-card-close" title="隐藏卡片（顶栏齿轮配置可恢复）" @click.stop="$emit('close')">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>
    <div class="ck-feature">
      <div class="ck-tstats">
        <div :class="{ hot: pending }" title="查看最优先待通知报警" @click="openTop('未确认')">
          <b>{{ pending }}</b><span>待通知</span>
        </div>
        <div title="查看已通知（处置中）报警" @click="openTop('处置中')">
          <b style="color:#ffc069;">{{ handling }}</b><span>已通知</span>
        </div>
        <div title="查看今日已办结报警" @click="openTop('已办结')">
          <b>{{ done }}</b><span>今日办结</span>
        </div>
      </div>
      <button class="ck-dispatch-btn" title="将高等级未确认报警通知值班人员" @click="$emit('dispatch')">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
        一键发送通知
      </button>
      <div class="ck-dhint">高等级未确认报警将短信 / 平台通知带班领导、主班、副班</div>
      <div class="ck-dlist">
        <div v-for="r in recent" :key="r.key" class="ck-drow" :title="`${r.stationName} · ${r.action} · ${r.actor}`" @click="$emit('open', r.alarm)">
          <i class="dot" :style="{ background: r.color }"></i>
          <span class="t">{{ r.stationName }} · {{ r.action }}</span>
          <em>{{ r.time.slice(11, 16) }}</em>
        </div>
        <div v-if="!recent.length" class="ck-dempty">今日暂无处置动态</div>
      </div>
    </div>
  </section>
</template>

<script type="text/ecmascript-6">
import { cockpitStore } from '@/mock/data/cockpit'

const { LEVEL_META } = cockpitStore
const isActive = a => a.status !== '已办结' && a.status !== '误报'

export default {
  name: 'DispatchFeature',
  props: {
    alarms: { type: Array, required: true }
  },
  computed: {
    pending () {
      return this.alarms.filter(a => a.status === '未确认').length
    },
    handling () {
      return this.alarms.filter(a => a.status === '处置中' || a.status === '已确认').length
    },
    done () {
      return this.alarms.filter(a => a.status === '已办结').length
    },
    worstClass () {
      const pend = this.alarms.filter(a => a.status === '未确认')
      if (!pend.length) return 'lvl-ok'
      const worst = pend.sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank)[0].level
      return 'lvl-' + worst
    },
    /* 全量报警中的通知动态（通知/确认/办结），按时间倒序取 4 条 */
    recent () {
      const color = { 发送通知: '#38bdf8', 值班确认: '#ffc069', 处置办结: '#10b981' }
      const rows = []
      this.alarms.forEach(a => {
        (a.records || []).forEach(rec => {
          if (color[rec.action]) {
            rows.push({
              key: `${a.id}-${rec.time}-${rec.action}`,
              stationName: a.stationName,
              action: rec.action,
              actor: rec.actor,
              time: rec.time,
              session: !!rec.session,
              color: color[rec.action],
              alarm: a
            })
          }
        })
      })
      // 本次会话的实时派发记录优先，其余按时间倒序
      return rows
        .sort((x, y) => Number(y.session) - Number(x.session) || String(y.time).localeCompare(String(x.time)))
        .slice(0, 4)
    }
  },
  methods: {
    openTop (status) {
      const list = this.alarms.filter(a => status === '已办结' ? a.status === '已办结' : (isActive(a) && (status === '处置中' ? (a.status === '处置中' || a.status === '已确认') : a.status === status)))
      const top = list.sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank || String(b.occurTime).localeCompare(String(a.occurTime)))[0]
      this.$emit('open', top || null)
    }
  }
}
</script>
