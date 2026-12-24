<template>
  <div>
    <div class="ck-drawer-mask" :class="{ open: visible }" @click="close"></div>
    <aside class="ck-drawer" :class="{ open: visible }">
      <div class="ck-drawer-h">
        <span v-if="alarm" class="ck-badge" :class="'level-' + alarm.level">{{ meta.icon }} {{ meta.tag }}</span>
        <strong>{{ alarm ? alarm.stationName + ' · ' + alarm.subType : '' }}</strong>
        <button title="关闭" @click="close">✕</button>
      </div>
      <div v-if="alarm && station" class="ck-drawer-b">
        <!-- 基本信息网格 -->
        <div class="ck-info-grid">
          <div><span style="color:#64748b;">报警编号：</span><b>{{ alarm.id }}</b></div>
          <div><span style="color:#64748b;">当前状态：</span><span class="ck-tag" :class="statusClass(alarm.status)">{{ alarm.status }}</span></div>
          <div><span style="color:#64748b;">测站档案：</span><b>{{ station.name }}</b> ({{ station.code }} · {{ station.type }})</div>
          <div><span style="color:#64748b;">流域政区：</span>{{ station.basin }} / {{ station.region }}</div>
          <div><span style="color:#64748b;">当前监测值：</span><b :style="{ color: meta.color, fontSize: '0.875rem' }">{{ alarm.currentVal }}</b></div>
          <div><span style="color:#64748b;">触发阈值：</span><b>{{ alarm.thresholdVal }}</b></div>
          <div><span style="color:#64748b;">发生时间：</span>{{ alarm.occurTime }}</div>
          <div><span style="color:#64748b;">当前责任人：</span><b>{{ alarm.handler }}</b></div>
        </div>

        <!-- 实时水文要素快照 -->
        <div class="ck-snap">
          <div style="background:#eff6ff;">
            实时水位
            <b style="color:#096dd9;">{{ station.currentWl }} m</b>
            警戒 {{ station.warnWl }}m
          </div>
          <div style="background:#ecfdf5;">
            1h/3h雨量
            <b style="color:#059669;">{{ station.rain1h }}/{{ station.rain3h }}</b>
            单位 mm
          </div>
          <div style="background:#fff7e6;">
            实测流量
            <b style="color:#d46b08;">{{ station.currentFlow }}</b>
            单位 m³/s
          </div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;">
            终端电压/经纬
            <b style="font-size:0.8125rem;">{{ station.voltage }} V</b>
            {{ station.lng.toFixed(2) }},{{ station.lat.toFixed(2) }}
          </div>
        </div>

        <!-- 触发条件与处置建议 -->
        <div class="ck-advice">
          <div class="t1">触发条件说明：</div>
          <div>{{ alarm.desc }}</div>
          <div class="t2">规程处置建议：</div>
          <div class="d2">{{ alarm.advice }}</div>
        </div>

        <!-- 24小时过程线 -->
        <div class="ck-panel">
          <div class="ck-panel-t">近24小时水文过程线与警戒阈值对比</div>
          <div ref="chart" style="height:13.125rem;"></div>
        </div>

        <!-- 同站关联报警 -->
        <div v-if="sameStationAlarms.length" style="margin-bottom:0.875rem;">
          <div class="ck-panel-t" style="font-size:0.78125rem;">同测站关联报警 ({{ sameStationAlarms.length }})</div>
          <div v-for="sa in sameStationAlarms" :key="sa.id" class="ck-same" @click="open(sa.id)">
            <span>{{ levelIcon(sa.level) }} {{ sa.subType }} ({{ sa.currentVal }})</span>
            <span class="ck-tag" :class="statusClass(sa.status)">{{ sa.status }}</span>
          </div>
        </div>

        <!-- 处置流程时间轴 -->
        <div style="margin-bottom:1rem;">
          <div class="ck-panel-t">值班处置跟踪记录</div>
          <div class="ck-recs">
            <div v-for="(r, i) in alarm.records" :key="i">
              <div class="rh"><b>{{ r.action }} · {{ r.actor }}</b><span>{{ r.time }}</span></div>
              <div>{{ r.note }}</div>
            </div>
          </div>
        </div>

        <!-- 值班处置操作表单 -->
        <div class="ck-form">
          <div class="t">值班员处置登记</div>
          <label>处置动作/状态变更</label>
          <select v-model="form.action">
            <option value="已确认">确认报警（纳入跟踪）</option>
            <option value="处置中">现场核查 / 处置中</option>
            <option value="已办结">处置完成并办结</option>
            <option value="误报">判定为仪器/通信误报</option>
          </select>
          <label>经办责任人 / 转交对象</label>
          <input type="text" v-model="form.handler" />
          <label>值班研判与处置意见</label>
          <textarea v-model="form.note" rows="2" placeholder="请输入现场核实情况、下游通知结果或数据复核结论..."></textarea>
          <div class="ops">
            <button class="btn" @click="close">取消</button>
            <button class="btn primary" @click="submit">提交处置结果</button>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

<script type="text/ecmascript-6">
import * as echarts from 'echarts'
import { cockpitStore } from '@/mock/data/cockpit'
import { hasPermission } from '@/utils/permission'

const { LEVEL_META } = cockpitStore

export default {
  name: 'AlarmDrawer',
  data () {
    return {
      visible: false,
      alarm: null,
      station: null,
      chartInst: null,
      form: { action: '已办结', handler: '', note: '' }
    }
  },
  computed: {
    meta () {
      return this.alarm ? LEVEL_META[this.alarm.level] : {}
    },
    sameStationAlarms () {
      if (!this.alarm || !this.station) return []
      return cockpitStore.getAlarms()
        .filter(a => a.stationId === this.station.id && a.id !== this.alarm.id)
        .slice(0, 4)
    }
  },
  methods: {
    open (alarmId) {
      const alarm = cockpitStore.getAlarms().find(a => a.id === alarmId)
      if (!alarm) return
      const stations = cockpitStore.getStations()
      this.alarm = alarm
      this.station = stations.find(s => s.id === alarm.stationId) || stations[0]
      this.form = {
        action: '已办结',
        handler: cockpitStore.getRoster().currentChief.split('（')[0],
        note: '已电话联系测站及下游防办核实水情，遥测数据准确，已按防汛调度预案完成预警发布与跟踪。'
      }
      this.visible = true
      this.$nextTick(() => this.renderChart())
    },
    close () {
      this.visible = false
      if (this.chartInst) {
        this.chartInst.dispose()
        this.chartInst = null
      }
    },
    async submit () {
      if (!hasPermission('hydrolink:warn:handle')) {
        this.$message.warning('当前账号无报警处置权限')
        return
      }
      await cockpitStore.disposeAlarm(this.alarm.id, this.form.action, this.form.handler, this.form.note)
      this.$message({ type: 'success', message: `报警 ${this.alarm.id} 处置完成：${this.form.action}` })
      this.close()
      this.$emit('refresh')
    },
    levelIcon (level) { return LEVEL_META[level].icon },
    statusClass (status) {
      return { 未确认: 'st-0', 已确认: 'st-1', 处置中: 'st-2', 已办结: 'st-3', 误报: 'st-4' }[status] || 'st-0'
    },
    renderChart () {
      if (!this.$refs.chart || !this.station) return
      if (this.chartInst) this.chartInst.dispose()
      const st = this.station
      this.chartInst = echarts.init(this.$refs.chart)
      this.chartInst.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['水位(m)', '1h雨量(mm)'], top: 0, textStyle: { fontSize: 11 } },
        grid: { left: 45, right: 42, top: 30, bottom: 24 },
        xAxis: { type: 'category', data: st.series24h.hours, axisLabel: { fontSize: 10 } },
        yAxis: [
          { type: 'value', name: '水位', scale: true, axisLabel: { fontSize: 10 } },
          { type: 'value', name: '雨量', axisLabel: { fontSize: 10 } }
        ],
        series: [
          {
            name: '水位(m)', type: 'line', smooth: true, data: st.series24h.wlArr,
            itemStyle: { color: '#1890ff' },
            markLine: st.type === '水文站' ? {
              symbol: 'none',
              data: [
                { yAxis: st.warnWl, name: '警戒', lineStyle: { color: '#fa8c16', type: 'dashed' } },
                { yAxis: st.guarWl, name: '保证', lineStyle: { color: '#ff4d4f', type: 'solid' } }
              ]
            } : undefined
          },
          {
            name: '1h雨量(mm)', type: 'bar', yAxisIndex: 1, data: st.series24h.rainArr,
            itemStyle: { color: 'rgba(16, 185, 129, 0.55)' }
          }
        ]
      })
    }
  },
  beforeDestroy () {
    if (this.chartInst) this.chartInst.dispose()
  }
}
</script>
