<template>
  <div class="content single-forecast-page hydro-html-theme">
    <header-area/>

    <div class="workbench">
      <div class="workbench-aside">
        <single-station-forecast
          v-model="state.modelKey"
          :pa-active="viewMode === 'pa'"
          @input="onModelChange"
          @select-pa="onSelectPa"
        />
      </div>

      <div v-if="viewMode === 'pa'" class="workbench-main pa-main">
        <pa-tab
          :stations="state.basins"
          :active-stcd="currentBasin && currentBasin.code ? currentBasin.code : ''"
        />
      </div>

      <div v-else class="workbench-main">
        <scheme-bar
          :objects-list="basinOptions"
          :plan-list="schemeOptions"
          :objects-id="state.basinId"
          :plan-id="activeSchemeId"
          :can-run="!running"
          @objects-change="onBasinChange"
          @plan-change="onSchemeChange"
          @plan-create="openSchemeCreate"
          @plan-rename="openSchemeRename"
          @plan-save="onSchemeSave"
          @admin="basinDialogVisible = true"
          @events="eventDialogVisible = true"
          @run="runForecast"
        />

        <div class="scenario-bar">
          <label>上游站
            <el-select v-model="state.upstreamStcd" size="mini" clearable placeholder="上下游模型必选" class="scenario-input" popper-class="hydro-light-select">
              <el-option v-for="item in basinOptions" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </label>
          <label>面积(km²)
            <el-input-number v-model="state.area" :min="0.01" :precision="2" size="mini" controls-position="right" class="num-input" />
          </label>
          <label>起报时间
            <el-date-picker v-model="scenario.startTime" type="datetime" size="mini" value-format="yyyy-MM-dd HH:mm" format="yyyy-MM-dd HH:mm" class="scenario-input" />
          </label>
          <label>时长(h)
            <el-input-number v-model="scenario.hours" :min="1" :max="720" size="mini" controls-position="right" class="num-input" />
          </label>
          <label>种子
            <el-input-number v-model="scenario.seed" size="mini" controls-position="right" class="num-input" />
          </label>
          <label>总雨量(mm)
            <el-input-number v-model="scenario.totalRainfall" :min="0" size="mini" controls-position="right" class="num-input" />
          </label>
          <label>数据库情景
            <el-select v-model="state.scenarioId" size="mini" clearable placeholder="生成并入库" class="scenario-input" popper-class="hydro-light-select" @change="onScenarioChange">
              <el-option v-for="item in state.scenarios" :key="item.id" :label="`${item.scenarioName} / ${item.source}`" :value="item.id" />
            </el-select>
          </label>
          <button type="button" class="scenario-btn" :disabled="scenarioBusy" @click="generateScenario">
            {{ scenarioBusy ? '入库中...' : '生成模拟雨量并入库' }}
          </button>
        </div>

        <workbench-tabs v-model="activeTab" :tabs="tabs" />

        <div class="tab-body">
          <stations-tab
            v-if="activeTab === 'stations'"
            :basin="currentBasin"
            @change="noop"
          />

          <params-tab
            v-show="activeTab === 'params'"
            :model="currentModel"
            :params-map="state.paramsMap"
            :basin="currentBasin"
            @update-param="onParamUpdate"
            @reset="onParamsReset"
            @save="onSchemeSave"
            @save-config="onUploadConfigSave"
          />

          <calibration-tab
            v-if="activeTab === 'calibration' && supportsCalibration"
            :model="currentModel"
            :params-map="state.paramsMap"
            :stcd="currentBasin.code"
            :upstream-stcd="state.upstreamStcd"
            :area="state.area"
            @apply="onCalibApply"
            @complete="onCalibrationComplete"
          />

          <result-tab
            v-show="activeTab === 'forecast'"
            :active="activeTab === 'forecast'"
            :payload="state.forecastPayload"
            :model-key="state.modelKey"
            :title="forecastTitle"
          />

          <compare-tab
            v-show="activeTab === 'comparison'"
            :active="activeTab === 'comparison'"
            :event-id="state.compareEventId"
            :events="state.events"
            @event-change="state.compareEventId = $event"
          />
        </div>
      </div>
    </div>

    <basin-dialog
      :visible.sync="basinDialogVisible"
      :basins="state.basins"
      :basin-id="state.basinId"
      @select="onBasinChange"
      @save="onBasinSave"
      @add-basin="onBasinAdd"
      @delete-basin="onBasinDelete"
    />

    <scheme-dialog
      :visible.sync="schemeDialogVisible"
      :mode="schemeDialogMode"
      :model-name="currentModel.name"
      :scheme-list="schemeOptionsFull"
      :active-scheme="activeScheme"
      @submit="onSchemeDialogSubmit"
    />

    <event-library-dialog
      :visible.sync="eventDialogVisible"
      :events="state.events"
      :sample-sets="state.sampleSets"
      :basins="basinOptions"
      @save-event="onSaveEvent"
      @remove-event="onRemoveEvent"
      @save-set="onSaveSet"
      @remove-set="onRemoveSet"
    />
  </div>
</template>

<script>
import headerArea from '@/components/header'
import singleStationForecast from '@/components/singleStationForecast/index.vue'
import SchemeBar from '@/components/singleStationForecast/SchemeBar.vue'
import WorkbenchTabs from '@/components/singleStationForecast/WorkbenchTabs.vue'
import BasinDialog from '@/components/singleStationForecast/BasinDialog.vue'
import SchemeDialog from '@/components/singleStationForecast/SchemeDialog.vue'
import EventLibraryDialog from '@/components/singleStationForecast/EventLibraryDialog.vue'
import StationsTab from '@/components/singleStationForecast/tabs/StationsTab.vue'
import ParamsTab from '@/components/singleStationForecast/tabs/ParamsTab.vue'
import CalibrationTab from '@/components/singleStationForecast/tabs/CalibrationTab.vue'
import ResultTab from '@/components/singleStationForecast/tabs/ResultTab.vue'
import CompareTab from '@/components/singleStationForecast/tabs/CompareTab.vue'
import PaTab from '@/components/singleStationForecast/tabs/PaTab.vue'
import {
  createHydroState,
  getBasin,
  getModel,
  getSchemeList,
  getActiveScheme,
  applySchemeParams,
  resetDefaultParams,
  saveCurrentScheme,
  createScheme,
  renameScheme,
  switchModel,
  upsertEvent,
  removeEvent,
  upsertSampleSet,
  removeSampleSet
} from '@/components/singleStationForecast/hydroStore'
import forecastApi from '@/api/forecast'
import { hasPermission } from '@/utils/permission'

const BASE_TABS = [
  { key: 'stations', label: '测站拓扑', icon: 'el-icon-share' },
  { key: 'params', label: '模型参数', icon: 'el-icon-s-operation' },
  { key: 'calibration', label: '参数率定', icon: 'el-icon-s-tools' },
  { key: 'forecast', label: '预报结果', icon: 'el-icon-data-line' },
  { key: 'comparison', label: '预报对比', icon: 'el-icon-s-data' }
]

export default {
  components: {
    headerArea,
    singleStationForecast,
    SchemeBar,
    WorkbenchTabs,
    BasinDialog,
    SchemeDialog,
    EventLibraryDialog,
    StationsTab,
    ParamsTab,
    CalibrationTab,
    ResultTab,
    CompareTab,
    PaTab
  },
  data() {
    return {
      activeTab: 'params',
      viewMode: 'workbench',
      state: createHydroState(),
      basinDialogVisible: false,
      schemeDialogVisible: false,
      schemeDialogMode: 'create',
      eventDialogVisible: false,
      running: false,
      scenarioBusy: false,
      scenarioRequestId: 0,
      scenario: {
        startTime: '',
        hours: 72,
        seed: 20261130,
        totalRainfall: 135
      }
    }
  },
  created() {
    const now = new Date()
    now.setMinutes(0, 0, 0)
    const pad = (value) => String(value).padStart(2, '0')
    this.scenario.startTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:00`
    this.loadStations()
  },
  watch: {
    'state.modelKey'() { this.loadScenarios() },
    'state.basinId'() { this.loadScenarios() },
    'state.upstreamStcd'() { this.loadScenarios() }
  },
  computed: {
    isRouting() {
      return ['muskingum', 'updown'].includes(this.state.modelKey)
    },
    currentBasin() {
      return getBasin(this.state)
    },
    currentModel() {
      return getModel(this.state)
    },
    supportsCalibration() {
      return this.currentModel.supportsCalibration !== false && this.currentModel.paramMode !== 'upload'
    },
    tabs() {
      if (this.supportsCalibration) return BASE_TABS
      return BASE_TABS.filter((t) => t.key !== 'calibration')
    },
    basinOptions() {
      return this.state.basins.map((b) => ({ id: b.id, name: b.name }))
    },
    schemeOptions() {
      return getSchemeList(this.state).map((s) => ({ id: s.id, name: s.name }))
    },
    schemeOptionsFull() {
      return getSchemeList(this.state)
    },
    activeScheme() {
      return getActiveScheme(this.state)
    },
    activeSchemeId() {
      const sch = this.activeScheme
      return sch ? sch.id : ''
    },
    forecastTitle() {
      const b = this.currentBasin
      const m = this.currentModel
      if (!b) return `${m.name} · 72h 过程线`
      return `${b.name} · ${m.name} · 72h 过程线`
    }
  },
  methods: {
    noop() {},
    async loadStations() {
      try {
        const response = await forecastApi.listStations()
        const data = response.result || response
        const stations = Array.isArray(data) ? data : (data.records || [])
        this.state.basins = stations.map((station) => ({
          id: station.stcd,
          code: station.stcd,
          name: station.stnm || station.stcd,
          river: station.rvnm || station.bsnm || '未配置流域',
          area: 1000,
          length: 50,
          slope: 1.2,
          warnZ: 0,
          warnQ: 0,
          guarQ: 0,
          baseFlow: 0,
          selectedNodeId: `${station.stcd}_outlet`,
          stations: [{
            id: `${station.stcd}_outlet`,
            code: station.stcd,
            name: station.stnm || station.stcd,
            type: station.sttp || '水文站',
            elev: '',
            weight: 1,
            reading: '',
            active: true,
            x: 420,
            y: 220,
            targetId: '',
            dist: 0,
            lag: 0
          }]
        }))
        if (this.state.basins.length && !this.state.basins.some((b) => b.id === this.state.basinId)) {
          this.state.basinId = this.state.basins[0].id
        }
        await this.loadScenarios()
      } catch (error) {
        this.state.basins = []
        this.state.basinId = ''
      }
    },
    onSelectPa() {
      this.viewMode = 'pa'
    },
    onModelChange(key) {
      this.viewMode = 'workbench'
      switchModel(this.state, key)
      this.state.forecastPayload = null
      this.state.calibrationId = null
      if (!this.supportsCalibration && this.activeTab === 'calibration') {
        this.activeTab = 'params'
      }
    },
    onUploadConfigSave() {},
    onBasinChange(id) {
      this.state.basinId = id
      this.state.forecastPayload = null
      this.state.calibrationId = null
    },
    onBasinSave(form) {
      const b = this.currentBasin
      Object.assign(b, form)
      this.$message.success('已保存')
    },
    onBasinAdd() {
      const id = `basin_${Date.now()}`
      this.state.basins.push({
        id,
        name: '新建预报断面',
        code: 'NEW000',
        river: '示范水系',
        area: 1000,
        length: 50,
        slope: 1.2,
        warnZ: 100,
        warnQ: 2000,
        guarQ: 3000,
        baseFlow: 200,
        selectedNodeId: '',
        stations: [
          { id: `${id}_s1`, code: 'N1', name: '上游雨量站', type: '雨量站', elev: '500 m', weight: 0.5, reading: '10 mm/h', active: true, x: 160, y: 160, targetId: `${id}_s2`, dist: 30, lag: 2 },
          { id: `${id}_s2`, code: 'N2', name: '控制断面', type: '水文站', elev: '120 m', weight: 0.5, reading: '800 m³/s', active: true, x: 420, y: 220, targetId: '', dist: 0, lag: 0 }
        ]
      })
      this.state.basinId = id
      this.$message.success('已新增断面')
    },
    onBasinDelete() {
      if (this.state.basins.length <= 1) {
        this.$message.warning('至少保留一个断面')
        return
      }
      this.state.basins = this.state.basins.filter((b) => b.id !== this.state.basinId)
      this.state.basinId = this.state.basins[0].id
      this.$message.success('断面已删除')
    },
    onSchemeChange(id) {
      applySchemeParams(this.state, id)
    },
    openSchemeCreate() {
      this.schemeDialogMode = 'create'
      this.schemeDialogVisible = true
    },
    openSchemeRename() {
      this.schemeDialogMode = 'rename'
      this.schemeDialogVisible = true
    },
    onSchemeDialogSubmit({ mode, name, desc, copyFromId }) {
      if (mode === 'rename') {
        renameScheme(this.state, { name, desc })
        this.$message.success('方案已更新')
        return
      }
      createScheme(this.state, { name, desc, copyFromId })
      this.$message.success('已新增方案')
    },
    onSchemeSave() {
      saveCurrentScheme(this.state)
      this.$message.success('已存入方案')
    },
    onParamUpdate({ key, val }) {
      this.$set(this.state.paramsMap, key, val)
      this.state.schemeDirty = true
    },
    onParamsReset() {
      resetDefaultParams(this.state)
      this.$message.success('已恢复基准')
    },
    onCalibApply(bestMap) {
      Object.keys(bestMap).forEach((k) => {
        this.$set(this.state.paramsMap, k, bestMap[k])
      })
      this.state.schemeDirty = true
      saveCurrentScheme(this.state)
    },
    onCalibrationComplete(result) {
      this.state.calibrationId = result.id
    },
    async loadScenarios() {
      const requestId = ++this.scenarioRequestId
      const stcd = this.isRouting ? this.state.upstreamStcd : this.currentBasin?.code
      this.state.scenarioId = null
      this.state.scenarios = []
      if (!stcd) return
      try {
        const response = await forecastApi.listRainfallScenarios({ stcd, limit: 30 })
        if (requestId !== this.scenarioRequestId) return
        const result = response.result || response
        this.state.scenarios = result.records || result || []
      } catch (error) {
        if (requestId === this.scenarioRequestId) this.state.scenarios = []
      }
    },
    onScenarioChange(id) {
      this.state.forecastPayload = null
      this.state.calibrationId = null
    },
    async generateScenario() {
      const stcd = this.isRouting ? this.state.upstreamStcd : this.currentBasin?.code
      if (!stcd || !this.scenario.startTime) {
        this.$message.warning('请选择测站和起报时间')
        return
      }
      this.scenarioBusy = true
      try {
        const response = await forecastApi.generateRainfallScenario({
          stcd,
          scenarioName: `模拟降雨_${this.scenario.startTime}_${this.scenario.seed}`,
          startTime: this.scenario.startTime,
          hours: this.scenario.hours,
          seed: this.scenario.seed,
          totalRainfall: this.scenario.totalRainfall
        })
        const result = response.result || response
        await this.loadScenarios()
        this.state.scenarioId = result.id
        this.$message.success(`雨量情景已入库，ID：${result.id}`)
        if (stcd !== (this.isRouting ? this.state.upstreamStcd : this.currentBasin?.code)) {
          this.state.scenarioId = null
        }
      } catch (error) {
        this.$message.error(error?.response?.data?.message || error?.message || '模拟雨量入库失败')
      } finally {
        this.scenarioBusy = false
      }
    },
    onSaveEvent(form) {
      const saved = upsertEvent(this.state, form)
      if (saved && (saved.tags || []).includes('compare') && saved.enabled && !this.state.compareEventId) {
        this.state.compareEventId = saved.id
      }
    },
    onRemoveEvent(id) {
      if (!removeEvent(this.state, id)) {
        this.$message.warning('至少保留一场次')
      }
    },
    onSaveSet(form) {
      upsertSampleSet(this.state, form)
    },
    onRemoveSet(id) {
      if (!removeSampleSet(this.state, id)) {
        this.$message.warning('至少保留一个样本集')
      }
    },
    async runForecast() {
      if (!hasPermission('hydrolink:fcst:run')) {
        this.$message.warning('当前账号无预报计算权限')
        return
      }
      if (this.running) return
      if (!this.currentBasin || !this.currentBasin.code) {
        this.$message.warning('当前账号没有可用的预报测站')
        return
      }
      if (this.state.modelKey === 'giuh') {
        this.$message.warning('GIUH 前端参数与后端 K/A 参数契约不一致，暂无可执行接口')
        return
      }
      if (!this.state.scenarioId) {
        this.$message.warning('请先生成模拟雨量并入库，再执行预报')
        return
      }
      if (this.isRouting && !this.state.upstreamStcd) {
        this.$message.warning('上下游和马斯京根模型必须选择上游站')
        return
      }
      this.running = true
      try {
        const response = await forecastApi.singleRun({
          modelKey: this.state.modelKey,
          stcd: this.currentBasin.code,
          upstreamStcd: this.isRouting ? this.state.upstreamStcd : undefined,
          scenarioId: this.state.scenarioId,
          calibrationId: this.state.calibrationId || undefined,
          area: this.state.area,
          baseFlow: this.currentBasin.baseFlow,
          warnQ: this.currentBasin.warnQ,
          guarQ: this.currentBasin.guarQ,
          params: this.state.paramsMap
        })
        const result = response.result || response
        this.state.forecastPayload = result
        this.activeTab = 'forecast'
        this.$message.success(`预报完成，运行记录 ID：${result.runId}`)
      } catch (error) {
        this.$message.error(error?.response?.data?.message || error?.message || '预报失败')
      } finally {
        this.running = false
      }
    }
  }
}
</script>

<style type="text/scss" lang="scss">
@import '@/components/singleStationForecast/hydro-html-theme.scss';
</style>

<style type="text/scss" lang="scss" scoped>
.single-forecast-page {
  --panel-gap: 0;
  --panel-top: var(--header-h, 5rem);
  --wb-ink: #0f172a;
  --wb-muted: #64748b;
  --wb-line: #d5e2ee;
  --wb-accent: #0284c7;
  --wb-canvas: #e7eef5;
  background: var(--wb-canvas);
  color: #334155;
  font-family: Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.scenario-bar {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  padding: 8px 14px;
  background: #f7fafc;
  border-bottom: 1px solid var(--wb-line);
  color: #475569;
  font-size: 12px;

  label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }
}

.scenario-input { width: 168px; }
.num-input { width: 108px; }

.scenario-btn {
  appearance: none;
  height: 28px;
  border: 1px solid #7dd3fc;
  border-radius: 4px;
  background: #f0f9ff;
  color: #0369a1;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  &:hover:not(:disabled) { background: #e0f2fe; }
  &:disabled { opacity: .5; cursor: not-allowed; }
}

.workbench {
  position: absolute;
  z-index: 500;
  top: var(--panel-top, 5rem);
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.workbench-aside {
  width: 15.5rem;
  flex: 0 0 15.5rem;
  min-width: 0;
  height: 100%;
}

.workbench-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(900px 280px at 0 0, rgba(14, 165, 233, 0.08), transparent 58%),
    linear-gradient(180deg, #edf3f8 0%, #e6eef5 100%);
}

.workbench-main.pa-main {
  overflow: hidden;
  padding: 0;
  min-height: 0;
  height: 100%;
}

.tab-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: 10px 12px 16px;
  width: 100%;
  box-sizing: border-box;
}

@media (max-width: 1100px) {
  .workbench { flex-direction: column; }
  .workbench-aside {
    width: 100%;
    flex-basis: auto;
    height: auto;
    max-height: 34vh;
  }
}
</style>
