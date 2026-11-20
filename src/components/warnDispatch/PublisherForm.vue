<template>
  <div class="publisher-form">
    <div class="notice">
      <div class="notice-title"><i class="el-icon-warning-outline"></i> 预警指令多通道直达机制</div>
      <p>勾选发布渠道并确认目标区域与文案后，系统将通过演示通道秒级下发（第一期为前端演示）。</p>
    </div>

    <div class="field">
      <label>预警级别与类型</label>
      <el-select v-model="form.level" size="small" style="width: 100%">
        <el-option label="红色暴雨山洪灾害极高风险预警 (最高级)" value="红色" />
        <el-option label="橙色山洪灾害高风险预警" value="橙色" />
        <el-option label="黄色山洪灾害风险预警" value="黄色" />
        <el-option label="蓝色提示预警" value="蓝色" />
      </el-select>
    </div>

    <div class="field">
      <label>发布目标区域 / 影响村庄</label>
      <el-input v-model="form.target" size="small" type="textarea" :rows="2" />
    </div>

    <div class="field">
      <label>联动发布渠道 (可多选)</label>
      <el-checkbox-group v-model="form.channels" class="channels">
        <el-checkbox label="应急短信群发" />
        <el-checkbox label="微信网格通知" />
        <el-checkbox label="村村响大喇叭" />
        <el-checkbox label="声光报警器联动" />
      </el-checkbox-group>
    </div>

    <div class="field">
      <label>预警正文内容</label>
      <el-input v-model="form.content" type="textarea" :rows="5" />
    </div>

    <button type="button" class="publish-btn" @click="submit">
      <i class="el-icon-s-promotion"></i> 立即一键全通道广播发布
    </button>
  </div>
</template>

<script>
export default {
  name: 'WarnPublisherForm',
  data() {
    return {
      form: {
        level: '红色',
        target: '示范市青云区、蓝溪镇、石门乡受威胁群众',
        channels: ['应急短信群发', '微信网格通知', '村村响大喇叭', '声光报警器联动'],
        content: '【山洪紧急预警】受强对流云团影响，预计未来2小时内降雨量将突破85mm，河道水位暴涨。请各村组责任人立即组织受威胁群众向安置点转移，切勿逗留河道低洼地带！'
      }
    }
  },
  methods: {
    submit() {
      if (!this.form.channels.length) {
        this.$message.warning('请至少选择一个发布渠道')
        return
      }
      this.$emit('publish', { ...this.form })
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.publisher-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 0;
  overflow: auto;
  padding-right: 2px;
}

.notice {
  padding: 10px;
  border-radius: 4px;
  background: rgba(127, 29, 29, 0.35);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fecaca;
  font-size: 12px;

  p { margin: 4px 0 0; line-height: 1.5; }
}

.notice-title {
  font-weight: 700;
  color: #f87171;
  display: flex;
  align-items: center;
  gap: 6px;
}

.field {
  label {
    display: block;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 600;
    color: rgba(155, 190, 205, 0.9);
  }
}

.channels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.publish-btn {
  appearance: none;
  border: 0;
  margin-top: 4px;
  padding: 12px;
  border-radius: 4px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.9), rgba(234, 88, 12, 0.9));
  border: 1px solid rgba(248, 113, 113, 0.55);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  &:hover {
    filter: brightness(1.08);
  }
}

::v-deep .el-input__inner,
::v-deep .el-textarea__inner {
  background: rgba(0, 18, 32, 0.6);
  border-color: rgba(0, 255, 246, 0.28);
  color: #fff;
}

::v-deep .el-checkbox {
  margin: 0;
  padding: 8px;
  border-radius: 4px;
  background: rgba(0, 255, 246, 0.05);
  border: 1px solid rgba(0, 255, 246, 0.18);
  color: rgba(255, 255, 255, 0.85);
}

::v-deep .el-checkbox__label {
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
}
</style>
