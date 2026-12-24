<template>
  <div class="content">
    <header-area/>

    <div class="ck-stage">
      <div class="ck-head">
        <div class="ck-duty" :class="{ pin: dutyPinned }"
             :title="'当前班次：' + roster.shiftName + ' · 点击固定值班联系表'"
             @click.stop="dutyPinned = !dutyPinned">
          <i class="ck-duty-dot"></i>当班：<strong>{{ dutyText }}</strong>
          <div class="ck-duty-pop" @click.stop>
            <div class="t">
              值班人员联系表
              <button class="ck-duty-copy" title="复制全部联系方式" @click.stop="copyDuty">复制</button>
            </div>
            <div v-for="m in dutyTeam" :key="m.role" class="r">
              <span class="role">{{ m.role }}</span>
              <b>{{ m.name }}</b>
              <span class="phone">{{ m.phone }}</span>
            </div>
            <div class="shift">{{ roster.shiftName }}</div>
          </div>
        </div>
        <div class="ck-head-sep"></div>
        <div class="ck-legend">
          <span><i class="legend-dot" style="background:#ff4d4f;"></i>红</span>
          <span><i class="legend-dot" style="background:#fa8c16;"></i>橙</span>
          <span><i class="legend-dot" style="background:#eab308;"></i>黄</span>
          <span><i class="legend-dot" style="background:#1890ff;"></i>蓝</span>
          <span><i class="legend-dot" style="background:#10b981;"></i>正常</span>
          <span>⚡电站 ▲水工</span>
        </div>
        <button v-if="canHandover" class="ck-handover-btn" title="发起值班交接班（自动汇总待办）" @click="openHandover">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h6"/></svg>
          值班交接
        </button>
        <button class="ck-demo-btn" :class="{ on: demoNoAlarm }"
                :title="demoNoAlarm ? '点击恢复真实报警状态' : '点击预览全局无报警样式（全部卡片+地图点位）'"
                @click="demoNoAlarm = !demoNoAlarm">
          {{ demoNoAlarm ? '恢复报警' : '无报警演示' }}
        </button>
        <!-- 卡片展示配置：自定义要展示的卡片（自动保存，左右两侧优先、溢出到底部） -->
        <div class="ck-cfg">
          <button class="ck-cfg-btn" :class="{ on: cfgOpen }" title="自定义要展示的卡片" @click.stop="cfgOpen = !cfgOpen">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </button>
          <div class="ck-cfg-mask" v-if="cfgOpen" @click="cfgOpen = false"></div>
          <div class="ck-cfg-pop" v-if="cfgOpen" @click.stop>
            <div class="t">
              展示卡片配置
              <span class="ops">
                <a @click="showAllCards">全选</a>
                <a @click="hideAllCards">清空</a>
              </span>
            </div>
            <div v-for="k in cardOrder" :key="k" class="r" :class="{ off: isClosed(k) }" @click="toggleCard(k)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                   stroke-linecap="round" stroke-linejoin="round" v-html="defs[k].icon"></svg>
              <span class="name">{{ defs[k].title }}</span>
              <i class="ck-switch"></i>
            </div>
            <div class="hint">左右两侧优先（各 3 张），超出自动排到底部；配置自动保存</div>
          </div>
        </div>
      </div>

      <!-- 卡片布局：可见卡片按固定顺序先排满左右两侧（各 3 张），超出自动落底部条 -->
      <div v-for="col in sideColumns" :key="col.name" class="ck-overlay"
           :class="[col.cls, { hide: !col.cards.length, sparse: col.cards.length > 0 && col.cards.length < 3 }]">
        <template v-for="k in col.cards">
          <dispatch-feature v-if="k === 'dispatch'" :key="k" :alarms="viewAlarms"
                            @dispatch="onDispatch" @open="onDispatchOpen" @close="closeCard(k)"/>
          <cockpit-card v-else :key="k" :title="defs[k].title" :cat="defs[k].cat" :alarms="viewAlarms"
                        :class="{ 'ck-wide': defs[k].wide }"
                        @chip="onChip(defs[k].cat, $event)" @deal="openDrawer"
                        @chart="openChart(defs[k].chart, defs[k].kind)" @close="closeCard(k)">
            <component :is="defs[k].feature" slot="feature" :stations="viewStations"
                       :alarms="byCat(defs[k].cat)" @open="onFeatureOpen(k)"/>
          </cockpit-card>
        </template>
      </div>

      <!-- 底部条：两侧（共 6 张）放不下时的溢出区 -->
      <div class="ck-bottom" v-if="layout.bottom.length"
           :class="{ 'no-left': !layout.left.length, 'no-right': !layout.right.length }">
        <template v-for="k in layout.bottom">
          <dispatch-feature v-if="k === 'dispatch'" :key="k" :alarms="viewAlarms"
                            @dispatch="onDispatch" @open="onDispatchOpen" @close="closeCard(k)"/>
          <cockpit-card v-else :key="k" :title="defs[k].title" :cat="defs[k].cat" :alarms="viewAlarms"
                        :class="{ 'ck-wide': defs[k].wide }"
                        @chip="onChip(defs[k].cat, $event)" @deal="openDrawer"
                        @chart="openChart(defs[k].chart, defs[k].kind)" @close="closeCard(k)">
            <component :is="defs[k].feature" slot="feature" :stations="viewStations"
                       :alarms="byCat(defs[k].cat)" @open="onFeatureOpen(k)"/>
          </cockpit-card>
        </template>
      </div>

      <!-- 复用项目原生地图工具：测量 / 经纬网 / 地图图源 -->
      <panel-right/>
    </div>

    <!-- 弹层置于 .ck-stage 之外：避免其 z-index 堆叠上下文导致被顶部菜单遮挡 -->
    <chart-modal ref="chartModal"/>
    <alarm-drawer ref="drawer" @refresh="refreshAlarms"/>
    <handover-modal ref="handoverModal" @handover="onHandover"/>
  </div>
</template>

<script type="text/ecmascript-6">
import headerArea from '@/components/header'
import CockpitCard from './components/CockpitCard.vue'
import RainFeature from './components/cards/RainFeature.vue'
import WaterFeature from './components/cards/WaterFeature.vue'
import PowerFeature from './components/cards/PowerFeature.vue'
import TelFeature from './components/cards/TelFeature.vue'
import DevFeature from './components/cards/DevFeature.vue'
import DispatchFeature from './components/cards/DispatchFeature.vue'
import DroughtFeature from './components/cards/DroughtFeature.vue'
import HydraulicFeature from './components/cards/HydraulicFeature.vue'
import ChartModal from './components/ChartModal.vue'
import AlarmDrawer from './components/AlarmDrawer.vue'
import HandoverModal from './components/HandoverModal.vue'
import panelRight from '@/components/panelRight'
import { cockpitStore } from '@/mock/data/cockpit'
import { hasPermission } from '@/utils/permission'
import './styles.scss'

const { LEVEL_META } = cockpitStore

/* 卡片注册表：新增卡片只需在此登记 + 注册特性组件，布局自动适配
   feature 为 null 表示该卡片是独立组件（如 dispatch 发送通知）
   openCat：特性组件 @open 事件联动打开的报警分类（可选） */
const CARD_ORDER = ['rain', 'water', 'drought', 'tel', 'dev', 'dispatch', 'power', 'hydraulic']
const CARD_DEFS = {
  rain: { title: '雨情监测', cat: '雨量报警', feature: 'rain-feature', chart: 'rain', kind: 'line', icon: '<path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><line x1="16" y1="13" x2="16" y2="21"/><line x1="8" y1="13" x2="8" y2="21"/><line x1="12" y1="15" x2="12" y2="23"/>' },
  water: { title: '水情监测', cat: '水位报警', feature: 'water-feature', chart: 'water', kind: 'line', icon: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>' },
  drought: { title: '枯水监测', cat: '枯水报警', feature: 'drought-feature', chart: 'drought', kind: 'compare', icon: '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>' },
  tel: { title: '报讯监测', cat: '报讯异常', feature: 'tel-feature', chart: 'report', kind: 'line', openCat: '报讯异常', icon: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/>' },
  dev: { title: '设备监测', cat: '设备运行报警', feature: 'dev-feature', chart: 'device', kind: 'line', icon: '<rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>' },
  dispatch: { title: '发送通知', cat: null, feature: null, icon: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>' },
  power: { title: '水电站监测', cat: '水电站报警', feature: 'power-feature', chart: 'power', kind: 'line', wide: true, icon: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
  hydraulic: { title: '水工监测', cat: '水工监测报警', feature: 'hydraulic-feature', chart: 'hydraulic', kind: 'line', openCat: '水工监测报警', icon: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>' }
}
/* 每侧列最多容纳卡片数；可见卡片超过两侧总和后溢出到底部条 */
const SIDE_CAPACITY = 3
const HIDDEN_CARDS_KEY = 'cockpit-hidden-cards'

export default {
  name: 'CockpitPage',
  components: {
    headerArea,
    CockpitCard,
    RainFeature,
    WaterFeature,
    PowerFeature,
    TelFeature,
    DevFeature,
    DispatchFeature,
    DroughtFeature,
    HydraulicFeature,
    ChartModal,
    AlarmDrawer,
    HandoverModal,
    panelRight
  },
  data () {
    // 读取上次的卡片展示配置（localStorage 持久化）
    let savedHidden = []
    try {
      const raw = JSON.parse(localStorage.getItem(HIDDEN_CARDS_KEY) || '[]')
      if (Array.isArray(raw)) savedHidden = raw.filter(k => CARD_ORDER.includes(k))
    } catch (e) { }
    return {
      stations: cockpitStore.getStations(),
      alarms: cockpitStore.getAlarms(),
      roster: { ...cockpitStore.getRoster() },
      dutyTeam: cockpitStore.getDutyTeam(),
      dutyPinned: false,
      // 无报警演示开关（顶栏按钮切换）：开启后全部卡片/地图点位均呈现无报警状态
      demoNoAlarm: false,
      // 卡片注册表与固定排列顺序（常量，模板引用）
      defs: CARD_DEFS,
      cardOrder: CARD_ORDER,
      // 被隐藏（关闭）的卡片 key 列表：顶栏配置面板/卡片 × 按钮维护，自动保存
      closedCards: savedHidden,
      cfgOpen: false,
      map: null,
      markerLayer: null,
      prevView: null,
      mapWaitTimer: null
    }
  },
  computed: {
    /* 无报警演示开启时，所有卡片/摘要/点位一律按无报警渲染（不动 mock 数据） */
    viewAlarms () {
      return this.demoNoAlarm ? [] : this.alarms
    },
    /* 演示时站点指标同步置空：保证所有计数全 0、无任何标红 */
    viewStations () {
      return this.demoNoAlarm ? [] : this.stations
    },
    active () {
      return this.viewAlarms.filter(a => a.status !== '已办结' && a.status !== '误报')
    },
    /* 布局分配：可见卡片按固定顺序先排左右两侧（各 SIDE_CAPACITY 张，左右均衡），
       剩余溢出到底部条；任一侧为空时底部条自动扩展占满 */
    layout () {
      const vis = CARD_ORDER.filter(k => !this.closedCards.includes(k))
      const sideN = Math.min(vis.length, SIDE_CAPACITY * 2)
      const leftN = Math.ceil(sideN / 2)
      return {
        left: vis.slice(0, leftN),
        right: vis.slice(leftN, sideN),
        bottom: vis.slice(sideN)
      }
    },
    sideColumns () {
      return [
        { name: 'left', cls: 'ck-left', cards: this.layout.left },
        { name: 'right', cls: 'ck-right', cards: this.layout.right }
      ]
    },
    dutyText () {
      return `${this.roster.currentChief.split('（')[0]}(主) / ${this.roster.currentDeputy.split('（')[0]}(副)`
    },
    canHandover () { return hasPermission('hydrolink:duty:handover') }
  },
  watch: {
    /* 无报警演示切换后重绘地图点位（全绿/恢复分级） */
    demoNoAlarm () {
      this.renderMarkers()
    },
    /* 卡片展示配置变更 → 持久化到 localStorage */
    closedCards: {
      deep: true,
      handler (v) {
        try { localStorage.setItem(HIDDEN_CARDS_KEY, JSON.stringify(v)) } catch (e) { }
      }
    }
  },
  mounted () {
    this.mapReadyBound = this.onMapReady.bind(this)
    window.addEventListener('map-ready', this.mapReadyBound)
    this.waitForMap()
    window.addEventListener('resize', this.onResize)
    this.reloadDuty()
  },
  beforeDestroy () {
    this._destroyed = true
    window.removeEventListener('resize', this.onResize)
    if (this.mapReadyBound) {
      window.removeEventListener('map-ready', this.mapReadyBound)
      this.mapReadyBound = null
    }
    if (this.mapWaitTimer) {
      clearTimeout(this.mapWaitTimer)
      this.mapWaitTimer = null
    }
    if (this.viewTimer) {
      clearTimeout(this.viewTimer)
      this.viewTimer = null
    }
    this.teardownMap(true)
  },
  methods: {
    byCat (cat) {
      return this.active.filter(a => a.category === cat)
    },
    /* ---------- 卡片显示配置（顶栏齿轮面板 / 卡片 × 按钮） ---------- */
    isClosed (key) {
      return this.closedCards.includes(key)
    },
    closeCard (key) {
      if (!this.closedCards.includes(key)) this.closedCards.push(key)
    },
    openCard (key) {
      this.closedCards = this.closedCards.filter(k => k !== key)
    },
    toggleCard (key) {
      this.isClosed(key) ? this.openCard(key) : this.closeCard(key)
    },
    showAllCards () {
      this.closedCards = []
    },
    hideAllCards () {
      this.closedCards = CARD_ORDER.slice()
    },
    /* 特性组件 @open 联动（报讯/水工）：打开该卡片对应分类的最优先报警 */
    onFeatureOpen (key) {
      const cat = CARD_DEFS[key] && CARD_DEFS[key].openCat
      if (cat) this.onChip(cat)
    },
    /* ---------- 弹窗 / 抽屉 ---------- */
    openChart (topic, kind) {
      this.$refs.chartModal.open(topic, kind)
    },
    openDrawer (alarm) {
      if (alarm) this.$refs.drawer.open(alarm.id)
    },
    onChip (cat, level) {
      let list = this.byCat(cat)
      if (level) list = list.filter(a => a.level === level)
      const top = list.sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank || String(b.occurTime).localeCompare(String(a.occurTime)))[0]
      if (top) {
        this.$refs.drawer.open(top.id)
      } else {
        this.$message({ type: 'success', message: '当前无未办结报警' })
      }
    },
    /* 处置完成后刷新数据与地图标记 */
    async reloadDuty () {
      try {
        await cockpitStore.load()
        this.stations = cockpitStore.getStations()
        this.alarms = cockpitStore.getAlarms().slice()
        this.roster = { ...cockpitStore.getRoster() }
        this.dutyTeam = cockpitStore.getDutyTeam()
        this.renderMarkers()
      } catch (e) {
        this.$message.error('值班驾驶舱数据加载失败')
      }
    },
    refreshAlarms () {
      this.reloadDuty()
    },
    /* 一键发送通知：高等级未确认报警通知值班人员 */
    async onDispatch () {
      if (!hasPermission('hydrolink:warn:handle')) {
        this.$message.warning('当前账号无报警处置权限')
        return
      }
      const n = await cockpitStore.dispatchTopAlarms(5)
      this.alarms = cockpitStore.getAlarms().slice()
      if (n > 0) {
        this.$message({ type: 'success', message: `已将 ${n} 条高优先级报警通知发送至值班人员` })
      } else {
        this.$message({ type: 'success', message: '当前无待通知报警' })
      }
    },
    /* 通知卡/电站瓦片联动：打开对应报警抽屉 */
    onDispatchOpen (alarm) {
      if (alarm) {
        this.$refs.drawer.open(alarm.id)
      } else {
        this.$message({ type: 'info', message: '该状态下暂无报警' })
      }
    },
    /* ---------- 值班交接 ---------- */
    openHandover () {
      this.$refs.handoverModal.open()
    },
    onHandover () {
      this.reloadDuty()
    },
    /* 复制值班联系方式到剪贴板 */
    copyDuty () {
      const text = this.dutyTeam.map(m => `${m.role}：${m.name}  ${m.phone}`).join('\n') + `\n班次：${this.roster.shiftName}`
      const done = () => this.$message({ type: 'success', message: '值班联系方式已复制到剪贴板' })
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => this.fallbackCopy(text, done))
      } else {
        this.fallbackCopy(text, done)
      }
    },
    fallbackCopy (text, done) {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.cssText = 'position:fixed;opacity:0;'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        done()
      } catch (e) {
        this.$message({ type: 'warning', message: '复制失败，请手动选择文本复制' })
      }
      document.body.removeChild(ta)
    },
    /* ---------- 地图（复用项目全局 map 组件 window.map） ---------- */
    waitForMap (retry = 0) {
      // 必须等全局地图完成初始化（fitBounds 等），否则视野会被覆盖
      if (window.map && window.L && window.mapReady) {
        this.initMap()
      } else if (retry < 100) {
        this.mapWaitTimer = setTimeout(() => this.waitForMap(retry + 1), 100)
      }
    },
    /* 全局地图可能被重建（map-area 重新挂载），届时需重新接管 */
    onMapReady () {
      if (this._destroyed) return
      if (this.map && this.map === window.map) return // 同一实例，跳过
      this.teardownMap(false) // 不还原旧地图状态（旧实例已失效）
      this.waitForMap(0)
    },
    initMap () {
      const L = window.L
      const map = window.map
      this.map = map

      // 底图沿用项目当前/默认底图，可通过右侧「地图图源」自由切换（与其他页面一致）

      // 仅保留站点点位（不再绘制流域面/河流线，避免遮挡底图）
      this.markerLayer = L.layerGroup().addTo(map)
      this.renderMarkers()

      // 站点弹窗内「查看监控详情」按钮（事件委托）
      map.getContainer().addEventListener('click', this.onMapClick)

      // 全局地图自身的 fitBounds 是带动画的（结束后才应用视野），
      // 必须等动画落地后再接管视野，否则会被动画覆盖
      this.viewTimer = setTimeout(() => {
        if (this._destroyed || this.map !== window.map) return
        try { map.stop() } catch (e) { } // 取消残余动画
        // 记录进入前状态（动画结束后的自然视野），离开时还原
        this.prevView = { center: map.getCenter(), zoom: map.getZoom() }
        map.setView([30.65, 112.95], 7, { animate: false })
      }, 450)
    },
    teardownMap (restore = true) {
      if (!this.map) return
      const map = this.map
      try { map.getContainer().removeEventListener('click', this.onMapClick) } catch (e) { }
      try { map.closePopup() } catch (e) { }
      if (this.markerLayer) {
        try { map.removeLayer(this.markerLayer) } catch (e) { }
        this.markerLayer = null
      }
      // 离开页面时还原视野（地图被重建的旧实例则无需还原）
      if (restore) {
        if (this.prevView) {
          try { map.setView(this.prevView.center, this.prevView.zoom, { animate: false }) } catch (e) { }
        }
      }
      this.map = null
    },
    renderMarkers () {
      if (!this.map || !this.markerLayer) return
      const L = window.L
      this.markerLayer.clearLayers()
      this.stations.forEach(st => {
        const lvl = this.demoNoAlarm ? 'normal' : cockpitStore.getStationHighestLevel(st.id)
        const meta = LEVEL_META[lvl]
        const size = lvl === 'red' ? 18 : (lvl !== 'normal' ? 15 : 11)
        const shapeSymbol = st.type === '水电站' ? '⚡' : (st.type === '水工监测点' ? '▲' : '')
        const iconHtml = `<div class="custom-station-pin ${lvl === 'red' ? 'pin-pulse-red' : ''}"
          style="width:${size}px;height:${size}px;background:${meta.color};">${shapeSymbol}</div>`
        const marker = L.marker([st.lat, st.lng], {
          icon: L.divIcon({ className: '', html: iconHtml, iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
        })
        marker.bindPopup(`
          <div style="min-width:210px;font-size:12px;line-height:1.6;">
            <div style="font-weight:700;font-size:13.5px;color:#0F172A;border-bottom:1px solid #E2E8F0;padding-bottom:4px;margin-bottom:5px;">
              ${st.name} <span style="font-size:11px;color:#64748B;">(${st.type})</span>
            </div>
            <div><b>所属流域：</b>${st.basin} · ${st.region}</div>
            <div><b>当前状态：</b><span style="color:${meta.color};font-weight:700;">${meta.tag}</span></div>
            <div><b>实时水位：</b>${st.currentWl} m (警戒 ${st.warnWl}m)</div>
            <div><b>1h/3h雨量：</b>${st.rain1h} / ${st.rain3h} mm</div>
            <div><b>实时流量：</b>${st.currentFlow} m³/s</div>
            <div style="margin-top:6px;text-align:right;">
              <button class="ck-pop-btn" data-station="${st.id}"
                style="background:#1890FF;color:#FFF;border:none;padding:3px 10px;border-radius:4px;cursor:pointer;">
                查看监控详情 &gt;
              </button>
            </div>
          </div>
        `)
        this.markerLayer.addLayer(marker)
      })
    },
    onMapClick (e) {
      const btn = e.target.closest && e.target.closest('.ck-pop-btn')
      if (!btn) return
      const stationId = btn.getAttribute('data-station')
      const top = this.active
        .filter(a => a.stationId === stationId)
        .sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank || String(b.occurTime).localeCompare(String(a.occurTime)))[0]
      if (top) {
        this.$refs.drawer.open(top.id)
      } else {
        this.$message({ type: 'info', message: '该站当前无未办结报警' })
      }
    },
    onResize () {
      if (this.$refs.chartModal) this.$refs.chartModal.resize()
    }
  }
}
</script>
