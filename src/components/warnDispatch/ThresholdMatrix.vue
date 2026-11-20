<template>
  <div class="threshold-matrix bg-com" :class="{ collapsed: !expanded }">
    <div class="matrix-hd">
      <div class="title-wrap">
        <span class="title"><i class="el-icon-s-grid"></i> 山洪气象预报与临界雨量综合判别矩阵</span>
        <span class="sub">对比不同历时 (1h / 3h / 6h / 24h) 临界雨量与当前实测雨量判定超警状态</span>
      </div>
      <button type="button" class="toggle-btn" @click="expanded = !expanded">
        <i :class="expanded ? 'el-icon-arrow-down' : 'el-icon-arrow-up'"></i>
        {{ expanded ? '折叠判别矩阵' : '展开判别矩阵' }}
      </button>
    </div>
    <div v-show="expanded" class="matrix-body">
      <el-table :data="rows" size="mini" height="140" stripe>
        <el-table-column prop="code" label="编码" width="90" align="center" />
        <el-table-column prop="name" label="隐患点名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="r1" label="1h 临界/实测" min-width="110" align="center" />
        <el-table-column prop="r3" label="3h 临界/实测" min-width="110" align="center" />
        <el-table-column prop="r6" label="6h 临界/实测" min-width="110" align="center" />
        <el-table-column prop="r24" label="24h 临界/实测" min-width="110" align="center" />
        <el-table-column label="当前判定状态" min-width="150" align="center">
          <template slot-scope="{ row }">
            <span class="status" :class="row.status">{{ row.text }}</span>
          </template>
        </el-table-column>
        <el-table-column label="处置指引" width="100" align="center">
          <template slot-scope="{ row }">
            <el-button type="text" size="mini" @click="$emit('guide', row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WarnThresholdMatrix',
  props: {
    rows: { type: Array, default: () => [] }
  },
  data() {
    return {
      expanded: true
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.threshold-matrix {
  border: 1px solid rgba(0, 255, 246, 0.28);
  border-radius: 0;
  backdrop-filter: blur(12px);
  box-shadow: none;
  padding: 8px 10px;
  box-sizing: border-box;
}

.matrix-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.title-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.title {
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  display: inline-flex;
  align-items: center;
  gap: 6px;

  i { color: #00fff6; }
}

.sub {
  font-size: 11px;
  color: rgba(155, 190, 205, 0.8);
}

.toggle-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: #00fff6;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;

  &:hover { color: #ccff00; }
}

.matrix-body {
  margin-top: 8px;
}

.status {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;

  &.red {
    color: #fecaca;
    background: rgba(239, 68, 68, 0.2);
    border: 1px solid rgba(239, 68, 68, 0.4);
  }
  &.orange {
    color: #fed7aa;
    background: rgba(249, 115, 22, 0.2);
    border: 1px solid rgba(249, 115, 22, 0.4);
  }
  &.yellow {
    color: #fef08a;
    background: rgba(234, 179, 8, 0.2);
    border: 1px solid rgba(234, 179, 8, 0.4);
  }
}

::v-deep .el-table,
::v-deep .el-table__expanded-cell,
::v-deep .el-table th,
::v-deep .el-table tr,
::v-deep .el-table td {
  background-color: transparent !important;
  color: rgba(255, 255, 255, 0.88);
}

::v-deep .el-table--striped .el-table__body tr.el-table__row--striped td {
  background: rgba(0, 255, 246, 0.06) !important;
}

::v-deep .el-button--text {
  color: #00fff6;
}
</style>
