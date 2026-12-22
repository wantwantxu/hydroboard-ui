<template>
  <el-table
    :data="filteredData"
    ref="multipleTable"
    style="width: 100%;"
    height="100%"
    class="rc-bd hb-compact-table"
    @selection-change="handleSelectionChange">
    <el-table-column type="selection" width="38" align="center" />
    <el-table-column type="index" label="序号" width="42" align="center" />
    <el-table-column label="预警内容" min-width="130" show-overflow-tooltip>
      <template slot-scope="scope">
        <span class="warn-cell">
          <img :src="scope.row.wrIcon" class="warnImg" />
          <span class="warn-title">{{ scope.row.wrTitle }}</span>
        </span>
      </template>
    </el-table-column>
    <el-table-column label="时间" width="82" align="center" show-overflow-tooltip>
      <template slot-scope="scope">
        <span>{{ fmt(scope.row.iymdh) }}</span>
      </template>
    </el-table-column>
  </el-table>
</template>

<script type="text/ecmascript-6">
import Api from '@/api'
import dayjs from 'dayjs'

export default {
  name: 'waterDepartmentWarning',
  props: {
    search: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      tableData: [],
      setIntervalHandler: null,
      multipleSelection: []
    }
  },
  computed: {
    filteredData() {
      const q = (this.search || '').trim().toLowerCase()
      if (!q) return this.tableData
      return this.tableData.filter(item => {
        return [item.wrTitle, item.unitName, item.wrDetail].some(v =>
          String(v || '').toLowerCase().includes(q)
        )
      })
    }
  },
  mounted() {
    this.getWaringData()
    this.setIntervalHandler = setInterval(this.getWaringData, 5 * 60 * 1000)
  },
  destroyed() {
    this.setIntervalHandler && clearInterval(this.setIntervalHandler)
  },
  methods: {
    getWaringData() {
      if (window.mpPlugin && window.mpPlugin.waterWarningPoint) {
        window.mpPlugin.waterWarningPoint().clearLayer()
      }
      Api.listWaringWater().then(res => {
        const list = (res && res.data && res.data.list) || (res && res.result && res.result.list) || []
        this.tableData = Array.isArray(list) ? list : []
        this.$emit('count', this.tableData.length)
        if (window.mpPlugin && window.mpPlugin.waterWarningPoint) {
          window.mpPlugin.waterWarningPoint().showPoint(this.tableData)
        }
      }).catch(() => {
        this.tableData = []
        this.$emit('count', 0)
      })
    },
    fmt(tm) {
      if (!tm) return '-'
      const d = dayjs(tm)
      return d.isValid() ? d.format('MM-DD HH:mm') : tm
    },
    handleSelectionChange(val) {
      this.multipleSelection = val
    },
    cleanCheckBox() {
      this.$refs.multipleTable.clearSelection()
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.warn-cell {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
}
.warnImg {
  width: 16px;
  min-width: 16px;
  height: 16px;
  flex: 0 0 auto;
}
.warn-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
