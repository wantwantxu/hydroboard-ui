<template>
  <div class="aux-panel">
    <div class="hydro-card" v-if="model.key === 'api' && auxTables.length">
      <div class="group-hd">
        <h3>基础数据表</h3>
      </div>
      <div class="btn-row">
        <button
          v-for="item in auxTables"
          :key="item.key"
          type="button"
          class="table-btn"
          @click="openTable(item.key)"
        >
          <i class="el-icon-document"></i> {{ item.label }}
        </button>
      </div>
    </div>

    <div class="hydro-card" v-if="model.key === 'api'">
      <div class="group-hd">
        <h3>作业配置</h3>
      </div>
      <table class="cfg-table">
        <thead>
          <tr>
            <th>项目</th>
            <th>取值</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>上游测站</td>
            <td>
              <el-select v-model="form.upStcd" filterable size="mini" class="cfg-select" popper-class="hydro-light-select">
                <el-option v-for="s in stations" :key="s.id" :label="s.name + ' (' + s.code + ')'" :value="s.code" />
              </el-select>
            </td>
            <td class="muted">经验相关断面关联站</td>
          </tr>
          <tr>
            <td>传播时间</td>
            <td>
              <el-input-number v-model="form.propagationHours" :min="0" :step="0.5" size="mini" controls-position="right" />
            </td>
            <td class="muted">小时</td>
          </tr>
          <tr>
            <td>基本径流</td>
            <td>
              <el-input-number v-model="form.baseRunoff" :min="0" size="mini" controls-position="right" />
            </td>
            <td class="muted">m³/s</td>
          </tr>
        </tbody>
      </table>
      <div class="cfg-actions">
        <button type="button" class="btn-primary" @click="saveForm">保存配置</button>
      </div>
    </div>

    <div class="hydro-card" v-else-if="model.key === 'giuh'">
      <div class="net-head">
        <div class="group-hd tight">
          <h3>河网分级</h3>
          <p class="tip">按 Strahler 分级维护；最高河阶 Ω 与特征河长随表自动更新。</p>
        </div>
        <button type="button" class="btn-ghost" @click="addNetworkRow">
          <i class="el-icon-plus"></i> 新增河阶
        </button>
      </div>

      <table class="net-table">
        <thead>
          <tr>
            <th>河阶 ω</th>
            <th>河道数 N(ω)</th>
            <th>平均河长 L(ω) (km)</th>
            <th>平均面积 A(ω) (km²)</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in networkRows" :key="index">
            <td>
              <el-input-number v-model="row.order" :min="1" :max="12" :step="1" size="mini" controls-position="right" />
            </td>
            <td>
              <el-input-number v-model="row.count" :min="1" :step="1" size="mini" controls-position="right" />
            </td>
            <td>
              <el-input-number v-model="row.meanLen" :min="0" :step="0.1" size="mini" controls-position="right" />
            </td>
            <td>
              <el-input-number v-model="row.meanArea" :min="0" :step="0.1" size="mini" controls-position="right" />
            </td>
            <td>
              <button type="button" class="link-danger" :disabled="networkRows.length <= 1" @click="removeNetworkRow(index)">
                删除
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="ratio-row">
        <span class="ratio-chip">Ω = {{ giuhForm.Omega }}</span>
        <span class="ratio-chip">RB ≈ {{ derivedRB }}</span>
        <span class="ratio-chip">RL ≈ {{ derivedRL }}</span>
        <span class="ratio-chip">RA ≈ {{ derivedRA }}</span>
        <button type="button" class="btn-ghost" @click="applyDerivedRatios">采用推算霍顿比</button>
        <button type="button" class="btn-primary" @click="saveGiuhForm">保存河网</button>
      </div>
    </div>

    <table-upload-dialog
      :visible.sync="tableVisible"
      :title="activeTable.label"
      :columns="activeTable.columns"
      :demo-rows="activeTable.demoRows"
      @save="onTableSave"
    />
  </div>
</template>

<script>
import TableUploadDialog from './TableUploadDialog.vue'

const API_TABLES = {
  unit: {
    key: 'unit',
    label: '单位线表',
    columns: [
      { prop: 'stepNo', label: '时段序号', width: 100 },
      { prop: 'ordinateValue', label: '单位线纵坐标值', minWidth: 160 }
    ],
    demoRows: [
      { stepNo: 1, ordinateValue: 0.02 },
      { stepNo: 2, ordinateValue: 0.08 },
      { stepNo: 3, ordinateValue: 0.18 },
      { stepNo: 4, ordinateValue: 0.25 },
      { stepNo: 5, ordinateValue: 0.2 },
      { stepNo: 6, ordinateValue: 0.12 },
      { stepNo: 7, ordinateValue: 0.08 },
      { stepNo: 8, ordinateValue: 0.05 },
      { stepNo: 9, ordinateValue: 0.02 }
    ]
  },
  relation: {
    key: 'relation',
    label: '降雨径流关系表',
    columns: [
      { prop: 'ppa', label: 'P+Pa (mm)', minWidth: 120 },
      { prop: 'r', label: '净雨深 R (mm)', minWidth: 120 }
    ],
    demoRows: [
      { ppa: 20, r: 2.1 },
      { ppa: 40, r: 8.4 },
      { ppa: 60, r: 18.6 },
      { ppa: 80, r: 32.5 },
      { ppa: 100, r: 48.2 }
    ]
  },
  lag: {
    key: 'lag',
    label: '洪峰滞时表',
    columns: [
      { prop: 'area', label: '面积 (km²)', minWidth: 120 },
      { prop: 'lag', label: '滞时 (h)', minWidth: 100 }
    ],
    demoRows: [
      { area: 500, lag: 4 },
      { area: 1500, lag: 7 },
      { area: 5000, lag: 12 },
      { area: 14000, lag: 18 }
    ]
  },
  pa: {
    key: 'pa',
    label: 'Pa 计算表',
    columns: [
      { prop: 'day', label: '日期', minWidth: 120 },
      { prop: 'rain', label: '日雨量 (mm)', minWidth: 110 },
      { prop: 'pa', label: 'Pa (mm)', minWidth: 100 }
    ],
    demoRows: [
      { day: '2026-07-10', rain: 0, pa: 36.2 },
      { day: '2026-07-11', rain: 12.5, pa: 42.8 },
      { day: '2026-07-12', rain: 28.4, pa: 58.1 },
      { day: '2026-07-13', rain: 6.2, pa: 55.4 }
    ]
  },
  zq: {
    key: 'zq',
    label: '水位流量关系',
    columns: [
      { prop: 'z', label: '水位 Z (m)', minWidth: 110 },
      { prop: 'q', label: '流量 Q (m³/s)', minWidth: 120 }
    ],
    demoRows: [
      { z: 192, q: 800 },
      { z: 195, q: 1800 },
      { z: 198, q: 3200 },
      { z: 200, q: 4500 },
      { z: 203, q: 6800 }
    ]
  }
}

const GIUH_AUX_TABLES = {}

const DEMO_NETWORK = [
  { order: 1, count: 186, meanLen: 2.4, meanArea: 8.6 },
  { order: 2, count: 45, meanLen: 5.3, meanArea: 36.2 },
  { order: 3, count: 11, meanLen: 11.8, meanArea: 148 },
  { order: 4, count: 3, meanLen: 26.5, meanArea: 620 },
  { order: 5, count: 1, meanLen: 68.5, meanArea: 2680 }
]

function meanRatio(rows, field) {
  const sorted = [...rows].sort((a, b) => a.order - b.order)
  const ratios = []
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = Number(sorted[i][field])
    const b = Number(sorted[i + 1][field])
    if (!a || !b) continue
    if (field === 'count') ratios.push(a / b)
    else ratios.push(b / a)
  }
  if (!ratios.length) return null
  return Number((ratios.reduce((s, n) => s + n, 0) / ratios.length).toFixed(2))
}

export default {
  name: 'UploadParamsPanel',
  components: { TableUploadDialog },
  props: {
    model: { type: Object, required: true },
    basin: { type: Object, default: null },
    paramsMap: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      tableVisible: false,
      activeKey: 'unit',
      form: {
        upStcd: '',
        propagationHours: 6,
        baseRunoff: 200
      },
      giuhForm: {
        Omega: 5,
        RB: 4.15,
        RL: 2.18,
        RA: 4.42,
        V_wave: 2.65,
        L_omega: 68.5
      },
      networkRows: DEMO_NETWORK.map((r) => ({ ...r })),
      networkReady: false
    }
  },
  computed: {
    auxTables() {
      if (this.model.key === 'giuh') return Object.values(GIUH_AUX_TABLES)
      return Object.values(API_TABLES)
    },
    tableMap() {
      return this.model.key === 'giuh' ? GIUH_AUX_TABLES : API_TABLES
    },
    activeTable() {
      return this.tableMap[this.activeKey] || this.auxTables[0] || { label: '', columns: [], demoRows: [] }
    },
    stations() {
      return (this.basin && this.basin.stations) || []
    },
    derivedRB() {
      return meanRatio(this.networkRows, 'count') || '—'
    },
    derivedRL() {
      return meanRatio(this.networkRows, 'meanLen') || '—'
    },
    derivedRA() {
      return meanRatio(this.networkRows, 'meanArea') || '—'
    }
  },
  watch: {
    basin: {
      immediate: true,
      handler(val) {
        if (!val) return
        const first = (val.stations || [])[0]
        if (first && !this.form.upStcd) this.form.upStcd = first.code
        if (val.baseFlow) this.form.baseRunoff = val.baseFlow
      }
    },
    networkRows: {
      deep: true,
      handler() {
        this.syncOmegaFromNetwork(this.networkReady)
      }
    },
    'model.key'(key) {
      this.activeKey = this.auxTables[0] ? this.auxTables[0].key : ''
      if (key === 'giuh') this.syncGiuhFromModel()
    }
  },
  created() {
    if (this.model.key === 'giuh') this.syncGiuhFromModel()
    this.syncOmegaFromNetwork(false)
    this.$nextTick(() => { this.networkReady = true })
  },
  methods: {
    syncGiuhFromModel() {
      const map = { ...(this.paramsMap || {}) }
      ;(this.model.paramGroups || []).forEach((g) => {
        ;(g.params || []).forEach((p) => {
          if (map[p.key] == null) map[p.key] = p.val
        })
      })
      Object.keys(this.giuhForm).forEach((k) => {
        if (map[k] != null) this.giuhForm[k] = map[k]
      })
    },
    syncOmegaFromNetwork(emit) {
      const maxOrder = this.networkRows.reduce((m, r) => Math.max(m, Number(r.order) || 0), 0)
      this.giuhForm.Omega = maxOrder || this.networkRows.length
      const top = [...this.networkRows].sort((a, b) => b.order - a.order)[0]
      if (top && top.meanLen) this.giuhForm.L_omega = Number(top.meanLen)
      if (emit && this.model.key === 'giuh') {
        this.emitIfChanged('Omega', this.giuhForm.Omega)
        this.emitIfChanged('L_omega', this.giuhForm.L_omega)
      }
    },
    emitIfChanged(key, val) {
      const next = Number(val)
      if (!Number.isFinite(next)) return
      if (Number(this.paramsMap[key]) === next) return
      this.$emit('update-param', { key, val: next })
    },
    addNetworkRow() {
      const nextOrder = this.networkRows.reduce((m, r) => Math.max(m, Number(r.order) || 0), 0) + 1
      const last = this.networkRows[this.networkRows.length - 1]
      this.networkRows.push({
        order: nextOrder,
        count: 1,
        meanLen: last ? Number((last.meanLen * 2.1).toFixed(1)) : 10,
        meanArea: last ? Number((last.meanArea * 4).toFixed(1)) : 100
      })
    },
    removeNetworkRow(index) {
      if (this.networkRows.length <= 1) return
      this.networkRows.splice(index, 1)
    },
    applyDerivedRatios() {
      if (typeof this.derivedRB === 'number') {
        this.giuhForm.RB = this.derivedRB
        this.$emit('update-param', { key: 'RB', val: this.derivedRB })
      }
      if (typeof this.derivedRL === 'number') {
        this.giuhForm.RL = this.derivedRL
        this.$emit('update-param', { key: 'RL', val: this.derivedRL })
      }
      if (typeof this.derivedRA === 'number') {
        this.giuhForm.RA = this.derivedRA
        this.$emit('update-param', { key: 'RA', val: this.derivedRA })
      }
      this.$message.success('已采用河网分级推算的霍顿比')
    },
    openTable(key) {
      this.activeKey = key
      this.tableVisible = true
    },
    onTableSave() {},
    saveForm() {
      this.$emit('save-config', { ...this.form })
      this.$message.success('配置已保存')
    },
    saveGiuhForm() {
      this.syncOmegaFromNetwork(true)
      this.$emit('save-config', {
        ...this.giuhForm,
        ...this.paramsMap,
        network: this.networkRows.map((r) => ({ ...r }))
      })
      this.$message.success('河网参数已保存')
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.aux-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.group-hd h3 {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  padding: 0 0 6px 8px;
  border-bottom: 1px solid #e2e8f0;
  border-left: 3px solid #0284c7;
}
.group-hd.tight h3 { margin-bottom: 4px; }

.net-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 8px;
}
.tip { margin: 0 0 8px 8px; font-size: 12px; color: #64748b; line-height: 1.4; }

.btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.table-btn {
  appearance: none;
  border: 1px solid #bae6fd;
  background: #f0f9ff;
  color: #0369a1;
  font-size: 12px;
  font-weight: 600;
  border-radius: 4px;
  height: 28px;
  padding: 0 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  &:hover {
    background: #e0f2fe;
    border-color: #7dd3fc;
  }
}

.cfg-table,
.net-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;

  th, td {
    padding: 4px 6px;
    text-align: left;
    border-bottom: 1px solid #eef2f6;
    vertical-align: middle;
  }
  th {
    color: #64748b;
    font-weight: 600;
    background: #f8fafc;
    white-space: nowrap;
  }
  tbody tr:hover td { background: #f8fbfe; }
}

.cfg-table {
  table-layout: fixed;
  th:nth-child(1), td:nth-child(1) { width: 18%; }
  th:nth-child(2), td:nth-child(2) { width: 32%; }
  th:nth-child(3), td:nth-child(3) { width: 50%; }
}
.cfg-select { width: 220px; }
.muted { color: #64748b; }

.net-table {
  th:nth-child(5), td:nth-child(5) { width: 72px; text-align: center; }
}

.cfg-actions { margin-top: 8px; }

.link-danger {
  appearance: none;
  border: 0;
  background: transparent;
  color: #dc2626;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  &:disabled {
    color: #cbd5e1;
    cursor: not-allowed;
  }
}

.ratio-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}
.ratio-chip {
  font-size: 12px;
  font-weight: 700;
  color: #0369a1;
  background: #e0f2fe;
  border: 1px solid #bae6fd;
  border-radius: 4px;
  padding: 3px 8px;
  font-family: Consolas, Monaco, monospace;
}

.cfg-table ::v-deep .el-input-number,
.net-table ::v-deep .el-input-number {
  width: 108px;
}
.cfg-table ::v-deep .el-input-number .el-input__inner,
.net-table ::v-deep .el-input-number .el-input__inner {
  padding-left: 6px;
  padding-right: 28px;
  height: 26px;
  line-height: 26px;
}
</style>
