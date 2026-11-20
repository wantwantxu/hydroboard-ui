<template>
  <div class="tab-panel">
    <div class="hydro-card head-card">
      <h2 class="card-title"><span class="bar"></span>{{ model.title }} · 基础数据配置</h2>
    </div>

    <div class="hydro-card" v-if="model.key === 'api' && auxTables.length">
      <h3 class="sec-title">基础数据表</h3>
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
      <h3 class="sec-title">参数配置</h3>
      <el-form label-width="140px" size="small" class="cfg-form">
        <el-form-item label="上游测站">
          <el-select v-model="form.upStcd" filterable style="width:280px" popper-class="hydro-light-select">
            <el-option v-for="s in stations" :key="s.id" :label="s.name + ' (' + s.code + ')'" :value="s.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="传播时间(小时)">
          <el-input-number v-model="form.propagationHours" :min="0" :step="0.5" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item label="基本径流">
          <el-input-number v-model="form.baseRunoff" :min="0" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item>
          <button type="button" class="btn-primary" @click="saveForm">保存参数</button>
        </el-form-item>
      </el-form>
    </div>

    <div class="hydro-card" v-else>
      <div class="net-head">
        <div>
          <h3 class="sec-title no-border">河网参数设置</h3>
          <p class="tip">按 Strahler 分级维护河网；可新增/删除河阶行，最高河阶 Ω 随行数自动更新。</p>
        </div>
        <button type="button" class="btn-ghost" @click="addNetworkRow">
          <i class="el-icon-plus"></i> 新增河阶
        </button>
      </div>

      <el-table :data="networkRows" size="small" border class="net-table">
        <el-table-column label="河阶 ω" width="100" align="center">
          <template slot-scope="{ row }">
            <el-input-number v-model="row.order" :min="1" :max="12" :step="1" :controls="false" size="mini" style="width:72px" />
          </template>
        </el-table-column>
        <el-table-column label="河道数 N(ω)" min-width="120">
          <template slot-scope="{ row }">
            <el-input-number v-model="row.count" :min="1" :step="1" :controls="false" size="mini" style="width:100%" />
          </template>
        </el-table-column>
        <el-table-column label="平均河长 L(ω) (km)" min-width="150">
          <template slot-scope="{ row }">
            <el-input-number v-model="row.meanLen" :min="0" :step="0.1" :controls="false" size="mini" style="width:100%" />
          </template>
        </el-table-column>
        <el-table-column label="平均面积 A(ω) (km²)" min-width="160">
          <template slot-scope="{ row }">
            <el-input-number v-model="row.meanArea" :min="0" :step="0.1" :controls="false" size="mini" style="width:100%" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="center" fixed="right">
          <template slot-scope="{ $index }">
            <button type="button" class="link-danger" :disabled="networkRows.length <= 1" @click="removeNetworkRow($index)">
              删除
            </button>
          </template>
        </el-table-column>
      </el-table>

      <div class="ratio-row">
        <div class="ratio-chip">Ω = {{ giuhForm.Omega }}</div>
        <div class="ratio-chip">RB ≈ {{ derivedRB }}</div>
        <div class="ratio-chip">RL ≈ {{ derivedRL }}</div>
        <div class="ratio-chip">RA ≈ {{ derivedRA }}</div>
      </div>

      <el-form label-width="160px" size="small" class="cfg-form giuh-form" style="margin-top:14px">
        <el-form-item label="分岔比 RB">
          <el-input-number v-model="giuhForm.RB" :min="2" :max="8" :step="0.01" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item label="河长比 RL">
          <el-input-number v-model="giuhForm.RL" :min="1" :max="5" :step="0.01" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item label="面积比 RA">
          <el-input-number v-model="giuhForm.RA" :min="2" :max="8" :step="0.01" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item label="特征波速 V (m/s)">
          <el-input-number v-model="giuhForm.V_wave" :min="0.2" :max="8" :step="0.05" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item label="特征河长 LΩ (km)">
          <el-input-number v-model="giuhForm.L_omega" :min="1" :max="500" :step="0.5" :controls="false" style="width:180px" />
        </el-form-item>
        <el-form-item>
          <button type="button" class="btn-primary" @click="saveGiuhForm">保存河网参数</button>
          <button type="button" class="btn-ghost" style="margin-left:8px" @click="applyDerivedRatios">采用推算霍顿比</button>
        </el-form-item>
      </el-form>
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
    basin: { type: Object, default: null }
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
      networkRows: DEMO_NETWORK.map((r) => ({ ...r }))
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
        this.syncOmegaFromNetwork()
      }
    },
    'model.key'(key) {
      this.activeKey = this.auxTables[0] ? this.auxTables[0].key : ''
      if (key === 'giuh') this.syncGiuhFromModel()
    }
  },
  created() {
    if (this.model.key === 'giuh') this.syncGiuhFromModel()
    this.syncOmegaFromNetwork()
  },
  methods: {
    syncGiuhFromModel() {
      const map = {}
      ;(this.model.paramGroups || []).forEach((g) => {
        ;(g.params || []).forEach((p) => { map[p.key] = p.val })
      })
      Object.keys(this.giuhForm).forEach((k) => {
        if (map[k] != null) this.giuhForm[k] = map[k]
      })
    },
    syncOmegaFromNetwork() {
      const maxOrder = this.networkRows.reduce((m, r) => Math.max(m, Number(r.order) || 0), 0)
      this.giuhForm.Omega = maxOrder || this.networkRows.length
      const top = [...this.networkRows].sort((a, b) => b.order - a.order)[0]
      if (top && top.meanLen) this.giuhForm.L_omega = Number(top.meanLen)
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
      if (typeof this.derivedRB === 'number') this.giuhForm.RB = this.derivedRB
      if (typeof this.derivedRL === 'number') this.giuhForm.RL = this.derivedRL
      if (typeof this.derivedRA === 'number') this.giuhForm.RA = this.derivedRA
      this.$message.success('已采用河网分级推算的霍顿比')
    },
    openTable(key) {
      this.activeKey = key
      this.tableVisible = true
    },
    onTableSave() {},
    saveForm() {
      this.$emit('save-config', { ...this.form })
      this.$message.success('参数已保存')
    },
    saveGiuhForm() {
      this.syncOmegaFromNetwork()
      this.$emit('save-config', {
        ...this.giuhForm,
        network: this.networkRows.map((r) => ({ ...r }))
      })
      this.$message.success('河网参数已保存')
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.head-card { margin-bottom: 14px; }
.sec-title {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
  padding-bottom: 8px;
  border-bottom: 1px solid #e2e8f0;
  &.no-border {
    margin-bottom: 4px;
    padding-bottom: 0;
    border-bottom: 0;
  }
}
.net-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}
.btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.table-btn {
  appearance: none;
  border: 1px solid #bae6fd;
  background: #f0f9ff;
  color: #0369a1;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
  padding: 10px 14px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  &:hover {
    background: #e0f2fe;
    border-color: #7dd3fc;
  }
}
.cfg-form { max-width: 560px; }
.giuh-form { max-width: 720px; }
.tip { margin: 0; font-size: 13px; color: #64748b; line-height: 1.6; }
.hydro-card + .hydro-card { margin-top: 14px; }
.net-table { width: 100%; }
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
  gap: 8px;
  margin-top: 12px;
}
.ratio-chip {
  font-size: 12px;
  font-weight: 700;
  color: #0369a1;
  background: #e0f2fe;
  border: 1px solid #bae6fd;
  border-radius: 999px;
  padding: 4px 10px;
  font-family: Consolas, Monaco, monospace;
}
</style>
