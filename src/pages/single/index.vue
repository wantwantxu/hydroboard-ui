<template>
  <div class="content single-forecast-page hydro-html-theme">
    <header-area/>

    <div class="workbench">
      <div class="workbench-aside">
        <single-station-forecast v-model="state.modelKey" @input="onModelChange" />
      </div>

      <div class="workbench-main">
        <scheme-bar
          :objects-list="basinOptions"
          :plan-list="schemeOptions"
          :objects-id="state.basinId"
          :plan-id="activeSchemeId"
          :can-run="true"
          @objects-change="onBasinChange"
          @plan-change="onSchemeChange"
          @plan-create="openSchemeCreate"
          @plan-rename="openSchemeRename"
          @plan-save="onSchemeSave"
          @admin="basinDialogVisible = true"
          @events="eventDialogVisible = true"
          @run="runForecast"
        />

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
            :sample-sets="state.sampleSets"
            :calib-set-id="state.calibSetId"
            :valid-set-id="state.validSetId"
            @calib-set-change="state.calibSetId = $event"
            @valid-set-change="state.validSetId = $event"
            @apply="onCalibApply"
          />

          <result-tab
            v-show="activeTab === 'forecast'"
            :payload="state.forecastPayload"
            :model-key="state.modelKey"
            :title="forecastTitle"
          />

          <compare-tab
            v-show="activeTab === 'comparison'"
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
import { buildForecastSeries } from '@/mock/data/hydroTwin'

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
    CompareTab
  },
  data() {
    return {
      activeTab: 'params',
      state: createHydroState(),
      basinDialogVisible: false,
      schemeDialogVisible: false,
      schemeDialogMode: 'create',
      eventDialogVisible: false
    }
  },
  computed: {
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
      return `${b.name} · ${m.name} · 72h 过程线`
    }
  },
  methods: {
    noop() {},
    onModelChange(key) {
      switchModel(this.state, key)
      this.state.forecastPayload = null
      if (!this.supportsCalibration && this.activeTab === 'calibration') {
        this.activeTab = 'params'
      }
    },
    onUploadConfigSave() {},
    onBasinChange(id) {
      this.state.basinId = id
      this.state.forecastPayload = null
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
    runForecast() {
      this.state.forecastPayload = buildForecastSeries(this.currentBasin, this.state.modelKey, 72)
      this.activeTab = 'forecast'
      this.$message.success('预报完成')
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
  background: #f1f5f9;
  color: #334155;
  font-family: Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif;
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
  background: #f1f5f9;
}

.tab-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-gutter: stable;
  padding: 16px 20px;
  width: 100%;
  max-width: 1640px;
  margin: 0 auto;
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
