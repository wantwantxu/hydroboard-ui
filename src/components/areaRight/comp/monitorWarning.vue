<template>
  <el-table
    :data="filteredData"
    @selection-change="handleSelectionChange"
    ref="multipleTable"
    style="width: 100%;"
    height="100%"
    class="rc-bd hb-compact-table">
    <el-table-column type="selection" width="38" align="center" />
    <el-table-column label="序号" type="index" width="42" align="center" />
    <el-table-column prop="stnm" label="站名" min-width="88" align="center" show-overflow-tooltip />
    <el-table-column prop="type" label="类型" width="58" align="center" show-overflow-tooltip />
    <el-table-column prop="tm" label="时间" width="84" align="center">
      <template slot-scope="scope">
        <span>{{ fmt(scope.row.tm) }}</span>
      </template>
    </el-table-column>
  </el-table>
</template>

<script type="text/ecmascript-6">
import Api from '@/api'
import dayjs from 'dayjs'

export default {
  name: 'monitorWarning',
  props: {
    search: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      tableData: [],
      multipleSelection: []
    }
  },
  computed: {
    filteredData() {
      const q = (this.search || '').trim().toLowerCase()
      if (!q) return this.tableData
      return this.tableData.filter(item => {
        return [item.stnm, item.stationId, item.type].some(v =>
          String(v || '').toLowerCase().includes(q)
        )
      })
    }
  },
  mounted() {
    this.initData()
  },
  methods: {
    initData() {
      Api.getWarnInfoList().then(res => {
        const list = (res && (res.result || res.data)) || []
        this.tableData = Array.isArray(list) ? list : []
        this.$emit('count', this.tableData.length)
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
