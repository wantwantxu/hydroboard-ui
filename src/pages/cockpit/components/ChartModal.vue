<template>
  <div v-if="visible" class="ck-modal-mask" @click.self="close">
    <div class="ck-modal">
      <div class="ck-modal-h">
        <strong>{{ title }}</strong>
        <button title="关闭" @click="close">✕</button>
      </div>
      <div class="ck-modal-b">
        <!-- 文字说明 -->
        <div v-if="typeof extra === 'string' && extra" class="ck-note">{{ extra }}</div>
        <!-- 报讯缺报站列表 -->
        <div v-else-if="Array.isArray(extra) && extra.length" class="ck-pop-rows">
          <div v-for="row in extra" :key="row.name" class="r">
            <span>{{ row.name }}</span>
            <span class="bar"><i :style="{ width: row.width + '%', background: row.color }"></i></span>
            <span>{{ row.label }}</span>
          </div>
        </div>
        <div v-else-if="Array.isArray(extra)" class="ck-note">当前没有缺报站</div>
        <!-- 历史表格 -->
        <table v-if="histRows" class="ck-table">
          <thead>
            <tr><th>时间</th><th>站名</th><th>类型</th><th>现值</th><th>状态</th></tr>
          </thead>
          <tbody>
            <tr v-for="a in histRows" :key="a.id">
              <td>{{ formatOccurTime(a.occurTime) }}</td>
              <td>{{ a.stationName }}</td>
              <td>{{ a.subType }}</td>
              <td>{{ a.currentVal }}</td>
              <td>{{ a.status }}</td>
            </tr>
            <tr v-if="!histRows.length"><td colspan="5" style="padding:0.75rem;">暂无历史记录</td></tr>
          </tbody>
        </table>
        <!-- 图表 -->
        <div v-show="option" ref="chart" class="ck-chart-box"></div>
      </div>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
import * as echarts from 'echarts'
import { buildPopup } from '../chartBuilders'

export default {
  name: 'ChartModal',
  data () {
    return {
      visible: false,
      title: '',
      option: null,
      extra: '',
      histRows: null,
      chartInst: null
    }
  },
  methods: {
    open (topic, kind) {
      const { title, option, extraHtml, histRows } = buildPopup(topic, kind)
      this.title = title
      this.option = option
      this.extra = extraHtml
      this.histRows = histRows
      this.visible = true
      this.$nextTick(() => {
        if (option && this.$refs.chart) {
          this.disposeChart()
          this.chartInst = echarts.init(this.$refs.chart)
          this.chartInst.setOption(option)
        }
      })
    },
    close () {
      this.visible = false
      this.disposeChart()
    },
    disposeChart () {
      if (this.chartInst) {
        this.chartInst.dispose()
        this.chartInst = null
      }
    },
    resize () {
      if (this.chartInst) this.chartInst.resize()
    },
    formatOccurTime (value) {
      if (value == null || value === '') return ''
      const text = String(value)
      if (/^\d{11,}$/.test(text)) {
        const d = new Date(Number(text))
        const p = n => String(n).padStart(2, '0')
        return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
      }
      return text.length >= 16 ? text.slice(5, 16) : text
    }
  },
  beforeDestroy () {
    this.disposeChart()
  }
}
</script>
