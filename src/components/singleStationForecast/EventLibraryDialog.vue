<template>
  <div>
    <el-dialog
      title="场次样本库"
      :visible.sync="dialogVisible"
      width="1080px"
      top="5vh"
      append-to-body
      :z-index="12000"
      custom-class="hydro-light-dialog"
      @open="onOpen"
    >
      <div class="lib">
        <div class="pane">
          <div class="pane-hd">
            <h3>场次洪水</h3>
            <button type="button" class="btn-primary" @click="startAddEvent"><i class="el-icon-plus"></i> 新增</button>
          </div>
          <el-table
            :data="events"
            size="small"
            height="360"
            stripe
            highlight-current-row
            :current-row-key="selectedEventId"
            row-key="id"
            @current-change="onEventSelect"
          >
            <el-table-column prop="name" label="场次名称" min-width="150" show-overflow-tooltip />
            <el-table-column label="断面" min-width="120" show-overflow-tooltip>
              <template slot-scope="{ row }">{{ basinName(row.basinId) }}</template>
            </el-table-column>
            <el-table-column prop="peakQ" label="洪峰" width="90" />
            <el-table-column label="用途" width="130">
              <template slot-scope="{ row }">
                <span v-for="t in row.tags" :key="t" class="tag">{{ tagLabel(t) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="启用" width="60" align="center">
              <template slot-scope="{ row }">{{ row.enabled ? '是' : '否' }}</template>
            </el-table-column>
            <el-table-column label="操作" width="110">
              <template slot-scope="{ row }">
                <button type="button" class="link" @click.stop="editEvent(row)">编辑</button>
                <button type="button" class="link danger" @click.stop="removeEvent(row)">删除</button>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div class="pane">
          <div class="pane-hd">
            <h3>样本集</h3>
            <button type="button" class="btn-primary" @click="startAddSet"><i class="el-icon-plus"></i> 新增</button>
          </div>
          <el-table :data="sampleSets" size="small" height="180" stripe>
            <el-table-column prop="name" label="样本集" min-width="140" show-overflow-tooltip />
            <el-table-column label="用途" width="70">
              <template slot-scope="{ row }">{{ row.purpose === 'calib' ? '率定' : '检验' }}</template>
            </el-table-column>
            <el-table-column label="场次数" width="70" align="center">
              <template slot-scope="{ row }">{{ (row.eventIds || []).length }}</template>
            </el-table-column>
            <el-table-column label="操作" width="110">
              <template slot-scope="{ row }">
                <button type="button" class="link" @click.stop="editSet(row)">编辑</button>
                <button type="button" class="link danger" @click.stop="removeSet(row)">删除</button>
              </template>
            </el-table-column>
          </el-table>

          <div class="chart-card" v-if="selectedEvent">
            <div class="form-hd">{{ selectedEvent.name }} · 过程线</div>
            <div ref="chartRef" class="chart"></div>
          </div>
        </div>
      </div>
    </el-dialog>

    <el-dialog
      :title="eventForm.id ? '编辑场次' : '新增场次'"
      :visible.sync="eventFormVisible"
      width="560px"
      append-to-body
      :z-index="13000"
      custom-class="hydro-light-dialog"
    >
      <el-form :model="eventForm" label-position="top" size="small" class="grid-form">
        <el-form-item label="场次名称"><el-input v-model="eventForm.name" /></el-form-item>
        <el-form-item label="所属断面">
          <el-select v-model="eventForm.basinId" style="width:100%" popper-class="hydro-light-select">
            <el-option v-for="b in basins" :key="b.id" :label="b.name" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始时间"><el-input v-model="eventForm.startAt" placeholder="YYYY-MM-DD HH:mm" /></el-form-item>
        <el-form-item label="结束时间"><el-input v-model="eventForm.endAt" placeholder="YYYY-MM-DD HH:mm" /></el-form-item>
        <el-form-item label="洪峰流量"><el-input-number v-model="eventForm.peakQ" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="精度等级">
          <el-select v-model="eventForm.grade" style="width:100%" popper-class="hydro-light-select">
            <el-option label="甲级" value="甲级" />
            <el-option label="乙级" value="乙级" />
            <el-option label="丙级" value="丙级" />
          </el-select>
        </el-form-item>
        <el-form-item label="用途标签" class="span-2">
          <el-checkbox-group v-model="eventForm.tags">
            <el-checkbox v-for="t in tagOptions" :key="t.value" :label="t.value">{{ t.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="备注" class="span-2">
          <el-input v-model="eventForm.remark" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="启用"><el-switch v-model="eventForm.enabled" /></el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="eventFormVisible = false">取消</el-button>
        <el-button type="primary" size="small" @click="saveEvent">确认保存</el-button>
      </span>
    </el-dialog>

    <el-dialog
      :title="setForm.id ? '编辑样本集' : '新增样本集'"
      :visible.sync="setFormVisible"
      width="480px"
      append-to-body
      :z-index="13000"
      custom-class="hydro-light-dialog"
    >
      <el-form :model="setForm" label-position="top" size="small" class="grid-form">
        <el-form-item label="名称" class="span-2"><el-input v-model="setForm.name" /></el-form-item>
        <el-form-item label="用途">
          <el-select v-model="setForm.purpose" style="width:100%" popper-class="hydro-light-select">
            <el-option label="率定" value="calib" />
            <el-option label="检验" value="valid" />
          </el-select>
        </el-form-item>
        <el-form-item label="包含场次" class="span-2">
          <el-select v-model="setForm.eventIds" multiple style="width:100%" popper-class="hydro-light-select">
            <el-option v-for="e in events" :key="e.id" :label="e.name" :value="e.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" class="span-2"><el-input v-model="setForm.remark" /></el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="setFormVisible = false">取消</el-button>
        <el-button type="primary" size="small" @click="saveSet">确认保存</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { EVENT_TAG_OPTIONS, buildEventSeries } from '@/mock/data/hydroEvents'

export default {
  name: 'EventLibraryDialog',
  props: {
    visible: { type: Boolean, default: false },
    events: { type: Array, default: () => [] },
    sampleSets: { type: Array, default: () => [] },
    basins: { type: Array, default: () => [] }
  },
  data() {
    return {
      tagOptions: EVENT_TAG_OPTIONS,
      selectedEventId: '',
      eventFormVisible: false,
      setFormVisible: false,
      eventForm: this.emptyEvent(),
      setForm: this.emptySet(),
      chart: null
    }
  },
  computed: {
    dialogVisible: {
      get() { return this.visible },
      set(val) { this.$emit('update:visible', val) }
    },
    selectedEvent() {
      return this.events.find((e) => e.id === this.selectedEventId) || this.events[0] || null
    }
  },
  watch: {
    selectedEvent() {
      this.$nextTick(() => this.renderChart())
    }
  },
  beforeDestroy() {
    if (this.chart) this.chart.dispose()
  },
  methods: {
    onOpen() {
      this.selectedEventId = (this.events[0] && this.events[0].id) || ''
      this.eventFormVisible = false
      this.setFormVisible = false
      this.$nextTick(() => this.renderChart())
    },
    emptyEvent() {
      return {
        id: '',
        name: '',
        basinId: (this.basins[0] && this.basins[0].id) || '',
        startAt: '',
        endAt: '',
        peakQ: 3000,
        peakTime: '',
        tags: ['compare'],
        grade: '乙级',
        remark: '',
        enabled: true,
        nse: 0.85,
        peakErr: 5,
        timeErr: 1
      }
    },
    emptySet() {
      return { id: '', name: '', purpose: 'calib', eventIds: [], remark: '' }
    },
    basinName(id) {
      const b = this.basins.find((i) => i.id === id)
      return b ? b.name : id
    },
    tagLabel(v) {
      const t = this.tagOptions.find((i) => i.value === v)
      return t ? t.label : v
    },
    onEventSelect(row) {
      if (row) this.selectedEventId = row.id
    },
    startAddEvent() {
      this.eventForm = this.emptyEvent()
      this.eventFormVisible = true
    },
    editEvent(row) {
      this.eventForm = { ...row, tags: [...(row.tags || [])] }
      this.selectedEventId = row.id
      this.eventFormVisible = true
    },
    saveEvent() {
      if (!this.eventForm.name) {
        this.$message.warning('请填写场次名称')
        return
      }
      this.$emit('save-event', { ...this.eventForm })
      this.eventFormVisible = false
      this.$message.success('场次已保存')
    },
    removeEvent(row) {
      this.$confirm(`删除场次「${row.name}」？`, '提示', { type: 'warning' })
        .then(() => {
          this.$emit('remove-event', row.id)
          this.$message.success('已删除')
        })
        .catch(() => {})
    },
    startAddSet() {
      this.setForm = this.emptySet()
      this.setFormVisible = true
    },
    editSet(row) {
      this.setForm = { ...row, eventIds: [...(row.eventIds || [])] }
      this.setFormVisible = true
    },
    saveSet() {
      if (!this.setForm.name) {
        this.$message.warning('请填写样本集名称')
        return
      }
      this.$emit('save-set', { ...this.setForm })
      this.setFormVisible = false
      this.$message.success('样本集已保存')
    },
    removeSet(row) {
      this.$confirm(`删除样本集「${row.name}」？`, '提示', { type: 'warning' })
        .then(() => {
          this.$emit('remove-set', row.id)
          this.$message.success('已删除')
        })
        .catch(() => {})
    },
    renderChart() {
      if (!this.$refs.chartRef || !this.selectedEvent) return
      if (!this.chart) this.chart = echarts.init(this.$refs.chartRef)
      const series = buildEventSeries(this.selectedEvent)
      this.chart.setOption({
        grid: { left: 44, right: 12, top: 28, bottom: 28 },
        tooltip: { trigger: 'axis' },
        legend: { data: ['实测', '仿真'], textStyle: { color: '#64748b', fontSize: 11 } },
        xAxis: { type: 'category', data: series.map((i) => i.step), axisLabel: { color: '#64748b' } },
        yAxis: { type: 'value', axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e2e8f0' } } },
        series: [
          { name: '实测', type: 'line', data: series.map((i) => i.obs), showSymbol: false, lineStyle: { color: '#0f172a', width: 2 } },
          { name: '仿真', type: 'line', data: series.map((i) => i.sim), showSymbol: false, lineStyle: { color: '#0284c7', width: 2 } }
        ]
      })
      this.chart.resize()
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.lib {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 14px;
}
@media (max-width: 900px) {
  .lib { grid-template-columns: 1fr; }
}
.pane {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.pane-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  h3 { margin: 0; font-size: 14px; color: #0f172a; font-weight: 700; }
}
.btn-primary {
  appearance: none;
  border: 0;
  background: #0284c7;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  border-radius: 8px;
  padding: 6px 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  &:hover { background: #0369a1; }
}
.link {
  appearance: none;
  border: 0;
  background: transparent;
  color: #0284c7;
  font-size: 12px;
  cursor: pointer;
  padding: 0 4px;
  &.danger { color: #e11d48; }
  &:hover { text-decoration: underline; }
}
.tag {
  display: inline-block;
  margin: 0 4px 0 0;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
  background: #e0f2fe;
  color: #0369a1;
}
.chart-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
}
.form-hd {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 8px;
}
.grid-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 12px;
}
.span-2 { grid-column: span 2; }
.chart { height: 200px; width: 100%; }
::v-deep .el-form-item { margin-bottom: 10px; }
::v-deep .el-form-item__label { padding: 0 0 2px; line-height: 1.3; }
</style>
