<template>
  <div v-if="visible" class="ck-modal-mask" @click.self="close">
    <div class="ck-modal" style="width:44rem;">
      <div class="ck-modal-h">
        <strong>值班交接班确认单（自动汇总当前全网态势）</strong>
        <button title="关闭" @click="close">✕</button>
      </div>
      <div class="ck-modal-b">
        <!-- 自动汇总交接清单 -->
        <div class="ck-ho-summary">
          <div class="t">系统自动汇总交接清单：</div>
          <div>• <b>当前未办结报警：</b><span class="danger">{{ unresolved.length }} 条</span>（红色 {{ redN }} 条 / 橙色 {{ orangeN }} 条）</div>
          <div>• <b>重点风险测站：</b>{{ keyStations || '无' }}</div>
          <div>• <b>连续缺报测站：</b>{{ missedStations || '无' }}</div>
          <div>• <b>设备低电压测站：</b>{{ lowVoltStations || '无' }}</div>
        </div>

        <!-- 交接表单 -->
        <div class="ck-form" style="background:#f8fafc;border-color:#e2e8f0;">
          <div class="ck-ho-grid">
            <div>
              <label>交班主/副班人员</label>
              <input type="text" :value="fromOfficers" readonly />
            </div>
            <div>
              <label>接班主/副班人员 *</label>
              <input type="text" v-model="form.toOfficers" />
            </div>
            <div>
              <label>接班班次时段</label>
              <input type="text" v-model="form.nextShift" />
            </div>
            <div>
              <label>交接时间</label>
              <input type="text" :value="nowStr" readonly />
            </div>
            <div class="full">
              <label>交接班重点注意事项与跟踪要求</label>
              <textarea v-model="form.summary" rows="3"></textarea>
            </div>
          </div>
          <div class="ops">
            <button class="btn" @click="close">取消</button>
            <button class="btn primary" @click="submit">确认完成交接班</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script type="text/ecmascript-6">
import { cockpitStore } from '@/mock/data/cockpit'

export default {
  name: 'HandoverModal',
  data () {
    return {
      visible: false,
      unresolved: [],
      keyStations: '',
      missedStations: '',
      lowVoltStations: '',
      fromOfficers: '',
      nowStr: '',
      form: { toOfficers: '', nextShift: '', summary: '' }
    }
  },
  computed: {
    redN () { return this.unresolved.filter(a => a.level === 'red').length },
    orangeN () { return this.unresolved.filter(a => a.level === 'orange').length }
  },
  methods: {
    open () {
      const roster = cockpitStore.getRoster()
      const stations = cockpitStore.getStations()
      this.unresolved = cockpitStore.getAlarms().filter(a => a.status !== '已办结' && a.status !== '误报')
      this.keyStations = stations
        .filter(s => s.overWarning > 0 || s.rain1h >= 40 || s.hydraulicThrust >= 88)
        .map(s => s.name).slice(0, 5).join('、')
      this.missedStations = stations.filter(s => s.missedReports >= 3).map(s => s.name).join('、')
      this.lowVoltStations = stations.filter(s => s.voltage < 11.4).map(s => s.name).join('、')
      this.fromOfficers = `${roster.currentChief.split('（')[0]} / ${roster.currentDeputy.split('（')[0]}`
      const d = new Date()
      const p = n => String(n).padStart(2, '0')
      this.nowStr = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
      const night = d.getHours() >= 8 && d.getHours() < 20
      const shiftDate = night ? d : new Date(d.getTime() + 24 * 3600 * 1000)
      this.form = {
        toOfficers: '周志强 / 赵明宇',
        nextShift: `${shiftDate.getFullYear()}年${shiftDate.getMonth() + 1}月${shiftDate.getDate()}日 ${night ? '夜班 (20:00 - 次日08:00)' : '白班 (08:00 - 20:00)'}`,
        summary: `当前未办结报警 ${this.unresolved.length} 条已逐一交代，请接班重点盯防${this.keyStations || '重点控制站'}水位及降雨过程，跟进缺报测站通信恢复。`
      }
      this.visible = true
    },
    close () {
      this.visible = false
    },
    async submit () {
      await cockpitStore.submitHandover({
        fromOfficers: this.fromOfficers,
        toOfficers: this.form.toOfficers.trim() || '周志强 / 赵明宇',
        nextShift: this.form.nextShift.trim(),
        summary: this.form.summary.trim()
      })
      this.$message({ type: 'success', message: `值班交接完成！当前当班人员已切换为 ${this.form.toOfficers}` })
      this.close()
      this.$emit('handover')
    }
  }
}
</script>
