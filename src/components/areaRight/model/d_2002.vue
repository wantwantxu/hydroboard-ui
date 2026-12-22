<template>
  <div class="wrap hb-panel rain-forecast-panel" :class="{'bg-com':!isMin}">
    <title-box title="降雨预报" second isVariable @change="toggle"/>

    <template v-if="!isMin">
      <el-form class="hb-form" :model="formData" label-width="3rem">
        <el-form-item label="筛选">
          <el-input
            v-model="search"
            clearable
            prefix-icon="el-icon-search"
            placeholder="请输入地区名称"
          />
        </el-form-item>
      </el-form>

      <div class="rain-legend">
        <span class="legend-label">雨量等级</span>
        <span v-for="lv in rainLegend" :key="lv.value" class="legend-item" :class="'c_' + lv.value">
          <i class="dot"></i>{{ lv.name }}
        </span>
      </div>

      <div class="hb-summary">
        <span>预报地区 <strong>{{ filteredTableData.length }}</strong> 个</span>
        <span>未来 2 小时降雨趋势</span>
      </div>

      <div class="hb-body">
        <div class="hb-table">
          <el-table
            ref="table"
            :data="filteredTableData"
            height="100%"
            stripe
            highlight-current-row
            class="rain-forecast-table hb-compact-table"
            @row-click="changeTr"
          >
            <el-table-column label="序号" width="44" align="center">
              <template slot-scope="scope">{{ scope.$index + 1 }}</template>
            </el-table-column>
            <el-table-column label="地区" prop="dangerAreaName" min-width="86" align="left" show-overflow-tooltip />
            <el-table-column label="现在" width="74" align="center">
              <template slot-scope="{ row }">
                <div class="rain-cell" :class="cName(row.mean[0])">
                  <span class="lv">{{ getRainLevel(row.mean[0]) }}</span>
                  <em class="mm">{{ formatRain(row.mean[0]) }}</em>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="1小时" width="74" align="center">
              <template slot-scope="{ row }">
                <div class="rain-cell" :class="cName(row.mean[1])">
                  <span class="lv">{{ getRainLevel(row.mean[1]) }}</span>
                  <em class="mm">{{ formatRain(row.mean[1]) }}</em>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="2小时" width="74" align="center">
              <template slot-scope="{ row }">
                <div class="rain-cell" :class="cName(row.mean[2])">
                  <span class="lv">{{ getRainLevel(row.mean[2]) }}</span>
                  <em class="mm">{{ formatRain(row.mean[2]) }}</em>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </template>
    <div class="bg-border" />
  </div>
</template>

<script type="text/ecmascript-6">
  import titleBox from '@/components/titleBox'
  import { rainType } from '@/assets/js/common'
  import Api from '@/api'

  export default {
    components: {
      titleBox
    },
    props: {
      isPopShow: {
        type: Boolean,
        default() {
          return false
        }
      },
      isMin: {
        type: Boolean,
        default() {
          return false
        }
      }
    },
    data() {
      return {
        type: 3001,
        tableData: [],
        search: '',
        isOver: false,
        rainLegend: [
          { value: 0, name: '无雨' },
          { value: 1, name: '小雨' },
          { value: 2, name: '中雨' },
          { value: 3, name: '大雨' },
          { value: 4, name: '暴雨' },
          { value: 5, name: '大暴雨' },
          { value: 6, name: '特大暴雨' }
        ]
      }
    },
    computed: {
      filteredTableData() {
        const q = (this.search || '').trim().toLowerCase()
        if (!q) return this.tableData
        return this.tableData.filter(item =>
          String(item.dangerAreaName || '').toLowerCase().includes(q)
        )
      }
    },
    created() {
      this.init()
    },
    methods: {
      init() {
        Api.getDangerAreaNew({ range: 3 }).then(response => {
          const list = (response && (response.result || response.data)) || []
          if (!Array.isArray(list)) return
          this.tableData = list
          const dangerAreaPoint = list.map(item => ({
            id: item.id,
            stnm: item.dangerAreaName,
            lttd: item.y,
            lgtd: item.x,
            type: this.type
          }))
          if (window.mpPlugin && window.mpPlugin.dangerAreaPoint) {
            window.mpPlugin.dangerAreaPoint().showPoint(dangerAreaPoint)
          }
        }).catch(() => {
          this.tableData = []
        })
      },
      cName(v) {
        const n = Number(v)
        return 'c_' + ((v || v === 0) ? rainType(n, true).value : 0)
      },
      toggle(type) {
        if (type === 'max' && !this.isMin) return
        this.$emit('sizeChange', !this.isMin)
      },
      getRainLevel(rain) {
        if (rain === null || rain === undefined || rain === '') return '-'
        return rainType(Number(rain), true).name
      },
      formatRain(rain) {
        if (rain === null || rain === undefined || rain === '') return '-'
        return `${Number(rain).toFixed(1)}mm`
      },
      changeTr(row) {
        if (row && window.mpPlugin && window.mpPlugin.dangerAreaPoint) {
          const data = {
            id: row.id,
            stnm: row.dangerAreaName,
            lttd: row.y,
            lgtd: row.x
          }
          window.mpPlugin.dangerAreaPoint().showPointPopup(data)
        }
      }
    },
    watch: {
      isPopShow(v) {
        if (!v && this.$refs.table) {
          this.$refs.table.setCurrentRow()
        }
      }
    }
  }
</script>

<style type="text/scss" lang="scss" scoped>
.rain-legend {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 0 0 6px;
  font-size: 11px;
  color: rgba(210, 255, 252, 0.78);

  .legend-label {
    color: rgba(210, 255, 252, 0.55);
    margin-right: 2px;
  }

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 3px;

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
      background: currentColor;
    }

    &.c_0 { color: rgba(255, 255, 255, 0.55); }
    &.c_1 { color: rgba(0, 210, 255, 0.95); }
    &.c_2 { color: rgba(0, 255, 141, 0.95); }
    &.c_3 { color: rgba(255, 238, 77, 0.95); }
    &.c_4 { color: rgba(255, 153, 74, 0.95); }
    &.c_5 { color: rgba(255, 83, 47, 0.95); }
    &.c_6 { color: #f472b6; }
  }
}

.rain-forecast-table {
  ::v-deep td {
    padding-top: 4px;
    padding-bottom: 4px;
  }
}

.rain-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.25;

  .lv {
    font-size: 12px;
    font-weight: 600;
  }

  .mm {
    font-style: normal;
    font-size: 10px;
    color: rgba(210, 255, 252, 0.55);
    font-family: Consolas, Monaco, monospace;
  }

  &.c_0 .lv { color: rgba(255, 255, 255, 0.55); }
  &.c_1 .lv { color: rgba(0, 210, 255, 0.95); }
  &.c_2 .lv { color: rgba(0, 255, 141, 0.95); }
  &.c_3 .lv { color: rgba(255, 238, 77, 0.95); }
  &.c_4 .lv { color: rgba(255, 153, 74, 0.95); }
  &.c_5 .lv { color: rgba(255, 83, 47, 0.95); }
  &.c_6 .lv { color: #f472b6; }
}
</style>
