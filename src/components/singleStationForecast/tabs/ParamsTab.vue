<template>
  <div>
    <div v-if="initialGroup" class="tab-panel init-wrap">
      <div class="hydro-card init-card">
        <div class="init-row">
          <div v-for="p in initialGroup.params" :key="p.key" class="init-item">
            <div class="init-label">
              <span>{{ p.key }}</span>
              <el-tooltip
                effect="dark"
                placement="top"
                :content="(p.desc ? `${p.name}：${p.desc}` : p.name)"
              >
                <i class="el-icon-info init-tip" aria-label="参数说明"></i>
              </el-tooltip>
            </div>
            <div class="init-ctrl">
              <el-input-number
                :value="paramsMap[p.key]"
                :min="p.min"
                :max="p.max"
                :step="p.step"
                size="mini"
                controls-position="right"
                @change="onNum(p.key, $event)"
              />
              <span class="unit">{{ p.unit }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <upload-params-panel
      v-if="isUploadMode"
      :model="model"
      :basin="basin"
      @save-config="$emit('save-config', $event)"
    />

    <div v-else class="tab-panel">
      <div class="hydro-card head-card">
        <h2 class="card-title"><span class="bar"></span>{{ model.title }} · 参数</h2>
        <div class="actions">
          <button type="button" class="btn-ghost" @click="$emit('reset')">恢复基准</button>
          <button type="button" class="btn-primary" @click="$emit('save')">存入方案</button>
        </div>
      </div>

      <div class="params-grid">
        <div v-for="(group, gi) in modelGroups" :key="gi" class="hydro-card group-card">
          <h3>{{ group.groupName }}</h3>
          <div v-for="p in group.params" :key="p.key" class="param-row">
            <div class="param-hd">
              <div class="pname">{{ p.name }} <span class="pkey">{{ p.key }}</span></div>
              <div class="pvalue">
                <el-input-number
                  :value="paramsMap[p.key]"
                  :min="p.min"
                  :max="p.max"
                  :step="p.step"
                  size="mini"
                  controls-position="right"
                  @change="onNum(p.key, $event)"
                />
                <span class="unit">{{ p.unit }}</span>
              </div>
            </div>
            <el-slider
              :value="Number(paramsMap[p.key])"
              :min="p.min"
              :max="p.max"
              :step="p.step"
              :show-tooltip="false"
              @input="onNum(p.key, $event)"
            />
          </div>
        </div>
      </div>
    </div>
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
    isUploadMode() {
      return this.model.paramMode === 'upload' || this.model.key === 'api' || this.model.key === 'giuh'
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

.head-card {
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-bottom: 14px;
}
.actions { display: flex; gap: 8px; }

.init-wrap {
  padding-bottom: 0;
  margin-bottom: 14px;
}
.init-card {
  background: linear-gradient(180deg, #f8fafc 0%, #ffffff 56%);
  border: 1px solid #cbd5e1;
}
.init-row {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 2px;
}
.init-item {
  flex: 1 1 0;
  min-width: 112px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 8px 6px;
}
.init-label {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
  span {
    font-size: 12px;
    font-weight: 700;
    font-family: Consolas, Monaco, monospace;
    color: #334155;
  }
}
.init-tip {
  font-size: 13px;
  color: #64748b;
  cursor: help;
  opacity: 0.8;
  &:hover { color: #0284c7; opacity: 1; }
}
.init-ctrl {
  display: flex;
  align-items: center;
  gap: 4px;
}
.init-ctrl ::v-deep .el-input-number {
  width: 100%;
}
.init-ctrl ::v-deep .el-input-number .el-input__inner {
  padding-left: 4px;
  padding-right: 28px;
}

.params-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px;
}
@media (max-width: 1000px) { .params-grid { grid-template-columns: 1fr; } }
.group-card h3 {
  margin: 0 0 12px; font-size: 14px; font-weight: 700; color: #0f172a;
  padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;
}
.param-row { margin-bottom: 14px; }
.param-hd { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 4px; }
.pname { font-size: 13px; font-weight: 700; color: #1e293b; }
.pkey {
  margin-left: 6px; font-size: 11px; font-family: Consolas, Monaco, monospace;
  color: #0284c7; background: #e0f2fe; border-radius: 4px; padding: 1px 6px;
}
.pvalue { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.unit { font-size: 11px; color: #64748b; min-width: 2.5em; }

::v-deep .el-slider__runway { margin: 8px 0; }
::v-deep .el-slider__bar { background: #0ea5e9; }
::v-deep .el-slider__button { border-color: #0284c7; }
</style>
