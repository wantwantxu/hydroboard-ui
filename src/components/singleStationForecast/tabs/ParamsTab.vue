<template>
  <div class="tab-panel params-tab">
    <div class="hydro-card head-card">
      <h2 class="card-title"><span class="bar"></span>{{ model.title }} · 参数</h2>
      <div class="actions">
        <button type="button" class="btn-ghost" @click="$emit('reset')">恢复基准</button>
        <button type="button" class="btn-primary" @click="$emit('save')">存入方案</button>
      </div>
    </div>

    <div v-if="initialGroup" class="hydro-card group-card">
      <div class="group-hd">
        <h3>初始状态</h3>
      </div>
      <table class="param-table">
        <thead>
          <tr>
            <th>参数</th>
            <th>代码</th>
            <th>取值</th>
            <th>单位</th>
            <th>范围</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in initialGroup.params" :key="p.key">
            <td>
              <span>{{ p.name }}</span>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="p.desc || p.name"
              >
                <i class="el-icon-info init-tip" aria-label="参数说明"></i>
              </el-tooltip>
            </td>
            <td class="pkey">{{ p.key }}</td>
            <td>
              <el-input-number
                :value="paramsMap[p.key]"
                :min="p.min"
                :max="p.max"
                :step="p.step"
                size="mini"
                controls-position="right"
                @change="onNum(p.key, $event)"
              />
            </td>
            <td class="unit">{{ p.unit }}</td>
            <td class="range">{{ p.min }} ~ {{ p.max }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="modelGroups.length" class="params-grid" :class="{ single: modelGroups.length === 1 }">
      <div v-for="(group, gi) in modelGroups" :key="gi" class="hydro-card group-card">
        <div class="group-hd">
          <h3>{{ group.groupName }}</h3>
        </div>
        <table class="param-table">
          <thead>
            <tr>
              <th>参数</th>
              <th>代码</th>
              <th>取值</th>
              <th>单位</th>
              <th>范围</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in group.params" :key="p.key">
              <td>
                <span>{{ p.name }}</span>
                <el-tooltip
                  effect="dark"
                  placement="top"
                  :content="p.desc || p.name"
                >
                  <i class="el-icon-info init-tip" aria-label="参数说明"></i>
                </el-tooltip>
              </td>
              <td class="pkey">{{ p.key }}</td>
              <td>
                <el-input-number
                  :value="paramsMap[p.key]"
                  :min="p.min"
                  :max="p.max"
                  :step="p.step"
                  size="mini"
                  controls-position="right"
                  @change="onNum(p.key, $event)"
                />
              </td>
              <td class="unit">{{ p.unit }}</td>
              <td class="range">{{ p.min }} ~ {{ p.max }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <upload-params-panel
      v-if="needsAuxPanel"
      :model="model"
      :basin="basin"
      :params-map="paramsMap"
      @update-param="$emit('update-param', $event)"
      @save-config="$emit('save-config', $event)"
    />
  </div>
</template>

<script>
import UploadParamsPanel from './UploadParamsPanel.vue'

export default {
  name: 'ParamsTab',
  components: { UploadParamsPanel },
  props: {
    model: { type: Object, required: true },
    paramsMap: { type: Object, default: () => ({}) },
    basin: { type: Object, default: null }
  },
  computed: {
    needsAuxPanel() {
      return this.model.key === 'api' || this.model.key === 'giuh' || this.model.paramMode === 'upload'
    },
    initialGroup() {
      return (this.model.paramGroups || []).find((g) => g.kind === 'initial' || (g.groupName || '').includes('初始'))
    },
    modelGroups() {
      return (this.model.paramGroups || []).filter((g) => !(g.kind === 'initial' || (g.groupName || '').includes('初始')))
    }
  },
  methods: {
    onNum(key, val) {
      this.$emit('update-param', { key, val: Number(val) })
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.params-tab {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.head-card {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.actions { display: flex; gap: 6px; }

.params-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.params-grid.single { grid-template-columns: 1fr; }
@media (max-width: 1000px) { .params-grid { grid-template-columns: 1fr; } }

.group-hd h3 {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  padding: 0 0 6px 8px;
  border-bottom: 1px solid #e2e8f0;
  border-left: 3px solid #0284c7;
}

.param-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  table-layout: fixed;

  th, td {
    padding: 4px 6px;
    text-align: left;
    border-bottom: 1px solid #eef2f6;
    vertical-align: middle;
  }

  th:nth-child(1), td:nth-child(1) { width: 42%; }
  th:nth-child(2), td:nth-child(2) { width: 14%; }
  th:nth-child(3), td:nth-child(3) { width: 22%; }
  th:nth-child(4), td:nth-child(4) { width: 10%; }
  th:nth-child(5), td:nth-child(5) { width: 12%; }

  th {
    color: #64748b;
    font-weight: 600;
    background: #f8fafc;
    white-space: nowrap;
  }

  td:first-child {
    color: #1e293b;
    min-width: 0;
  }

  tbody tr:hover td { background: #f8fbfe; }
}

.pkey {
  font-family: Consolas, Monaco, monospace;
  color: #0284c7;
  white-space: nowrap;
}
.unit, .range {
  color: #64748b;
  white-space: nowrap;
}
.init-tip {
  margin-left: 4px;
  font-size: 12px;
  color: #94a3b8;
  cursor: help;
  &:hover { color: #0284c7; }
}

.param-table ::v-deep .el-input-number {
  width: 108px;
}
.param-table ::v-deep .el-input-number .el-input__inner {
  padding-left: 6px;
  padding-right: 28px;
  height: 26px;
  line-height: 26px;
}
</style>
