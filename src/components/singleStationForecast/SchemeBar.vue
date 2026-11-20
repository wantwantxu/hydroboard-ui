<template>
  <div class="scheme-bar">
    <div class="scheme-left">
      <div class="field field-basin">
        <span class="label"><i class="el-icon-location-outline"></i> 预报断面:</span>
        <el-select
          :value="objectsId"
          size="small"
          placeholder="选择断面"
          filterable
          class="scheme-select"
          popper-class="hydro-light-select"
          @change="$emit('objects-change', $event)"
        >
          <el-option
            v-for="item in objectsList"
            :key="item.id"
            :label="item.name + ' (' + item.id + ')'"
            :value="item.id"
          />
        </el-select>
        <button type="button" class="icon-btn" title="进入流域/断面管理" @click="$emit('admin')">
          <i class="el-icon-setting"></i>
        </button>
      </div>

      <div class="field field-scheme">
        <span class="label"><i class="el-icon-folder-opened"></i> 模型方案:</span>
        <el-select
          :value="planId"
          size="small"
          placeholder="选择方案"
          filterable
          class="scheme-select scheme-select-wide"
          popper-class="hydro-light-select"
          @change="$emit('plan-change', $event)"
        >
          <el-option
            v-for="item in planList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
        <div class="scheme-actions">
          <button type="button" class="icon-btn sky" title="新增方案" @click="$emit('plan-create')">
            <i class="el-icon-plus"></i>
          </button>
          <button type="button" class="icon-btn" title="重命名方案" @click="$emit('plan-rename')">
            <i class="el-icon-edit"></i>
          </button>
          <button type="button" class="icon-btn" title="保存方案" @click="$emit('plan-save')">
            <i class="el-icon-document-checked"></i>
          </button>
        </div>
      </div>

      <button type="button" class="lib-btn" title="场次样本库" @click="$emit('events')">
        <i class="el-icon-notebook-2"></i> 场次库
      </button>
    </div>

    <div class="scheme-right">
      <button type="button" class="run-btn" :disabled="!canRun" @click="$emit('run')">
        <i class="el-icon-video-play"></i> 执行预报
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SchemeBar',
  props: {
    objectsList: { type: Array, default: () => [] },
    planList: { type: Array, default: () => [] },
    objectsId: { type: [String, Number], default: '' },
    planId: { type: [String, Number], default: '' },
    canRun: { type: Boolean, default: false }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.scheme-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  box-sizing: border-box;
}

.scheme-left,
.scheme-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.field {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 8px;
  padding: 6px 10px;
}

.field-basin {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.field-scheme {
  background: rgba(240, 249, 255, 0.7);
  border: 1px solid rgba(186, 230, 253, 0.8);
}

.label {
  color: #0369a1;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.field-scheme .label {
  color: #0a1f3d;
}

.scheme-select {
  min-width: 140px;
}

.scheme-select-wide {
  min-width: 160px;
  max-width: 230px;
}

.scheme-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: 4px;
  padding-left: 8px;
  border-left: 1px solid #bae6fd;
}

.lib-btn {
  appearance: none;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
  border-radius: 8px;
  padding: 7px 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &:hover {
    color: #0284c7;
    border-color: #7dd3fc;
    background: #f0f9ff;
  }
}

.icon-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: #94a3b8;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;

  &:hover {
    color: #0284c7;
    background: rgba(186, 230, 253, 0.6);
  }

  &.sky {
    color: #0369a1;
  }
}

.run-btn {
  appearance: none;
  border: 0;
  padding: 8px 16px;
  border-radius: 8px;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(90deg, #0284c7 0%, #0d9488 100%);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
  transition: filter 0.15s ease, transform 0.1s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.06);
  }

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

::v-deep .el-input__inner {
  background: transparent;
  border: 0;
  color: #1e293b;
  font-weight: 700;
  font-size: 13px;
  padding-left: 0;
  height: 28px;
  line-height: 28px;
}

::v-deep .el-input__suffix {
  right: 0;
}
</style>
