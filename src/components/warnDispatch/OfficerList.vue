<template>
  <div class="officer-list">
    <div class="toolbar">
      <span class="hint">四级防汛责任人名册与在岗状态</span>
      <el-select v-model="level" size="mini" placeholder="全部层级" clearable>
        <el-option label="全部层级" value="" />
        <el-option label="县级包保领导" value="县级" />
        <el-option label="乡镇责任人" value="乡级" />
        <el-option label="村两委负责人" value="村级" />
        <el-option label="监测巡查员" value="组级" />
      </el-select>
    </div>
    <div class="list">
      <div v-for="(item, idx) in filtered" :key="idx" class="card">
        <div class="card-top">
          <div>
            <div class="name">{{ item.name }} <span class="level">{{ item.level }}</span></div>
            <div class="meta">{{ item.title }} · {{ item.zone }}</div>
          </div>
          <button type="button" class="call-btn" @click="$emit('call', item)">
            <i class="el-icon-phone"></i> 呼叫
          </button>
        </div>
        <div class="foot">
          <span class="phone">{{ item.phone }}</span>
          <span class="online">{{ item.status }}</span>
        </div>
      </div>
      <div v-if="!filtered.length" class="empty">暂无责任人</div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WarnOfficerList',
  props: {
    list: { type: Array, default: () => [] }
  },
  data() {
    return { level: '' }
  },
  computed: {
    filtered() {
      if (!this.level) return this.list
      return this.list.filter((i) => i.level === this.level)
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.officer-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: 8px;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.hint {
  font-size: 12px;
  color: rgba(155, 190, 205, 0.85);
}

.list {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card {
  padding: 10px;
  border-radius: 4px;
  background: rgba(0, 255, 246, 0.05);
  border: 1px solid rgba(0, 255, 246, 0.18);
}

.card-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.name {
  font-size: 13px;
  font-weight: 700;
  color: #f2fdff;

  .level {
    margin-left: 6px;
    font-size: 11px;
    font-weight: 600;
    color: #00fff6;
    background: rgba(0, 255, 246, 0.12);
    border-radius: 3px;
    padding: 1px 6px;
  }
}

.meta {
  margin-top: 2px;
  font-size: 11px;
  color: rgba(155, 190, 205, 0.8);
}

.call-btn {
  appearance: none;
  border: 1px solid rgba(0, 255, 246, 0.45);
  background: rgba(0, 255, 246, 0.12);
  color: #00fff6;
  font-size: 12px;
  border-radius: 3px;
  padding: 4px 8px;
  cursor: pointer;
  white-space: nowrap;
  height: fit-content;

  &:hover {
    color: #ccff00;
    border-color: #00fff6;
  }
}

.foot {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.phone {
  color: rgba(255, 255, 255, 0.75);
  font-family: Consolas, Monaco, monospace;
}

.online {
  color: #34d399;
}

.empty {
  text-align: center;
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
  padding: 24px 0;
}

::v-deep .el-input__inner {
  background: rgba(0, 18, 32, 0.6);
  border-color: rgba(0, 255, 246, 0.28);
  color: #fff;
}
</style>
