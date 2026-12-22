<template>
  <div class="wrap hb-panel warn-panel" :class="{'bg-com':!isMin}">
    <title-box title="水情预警" second isVariable @change="toggle"/>

    <template v-if="!isMin">
      <el-form class="hb-form warn-filter" :model="formData" label-width="4.5rem">
        <el-form-item label="起止时间" prop="date">
          <el-date-picker
            v-model="formData.date"
            type="datetimerange"
            :default-time="defaultTime"
            range-separator="至"
            format="MM-dd HH:mm"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="yyyy-MM-dd HH:mm:ss"
            :clearable="true"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="筛选">
          <el-input
            v-model="search"
            clearable
            prefix-icon="el-icon-search"
            placeholder="请输入站名 / 类型 / 预警内容"
          />
        </el-form-item>
      </el-form>

      <div class="warn-action-row">
        <span class="warn-tip"><i class="el-icon-info"></i> 勾选站点后发布预警</span>
        <button type="button" class="hb-action-btn warn-publish-btn" @click="issueWarning">
          <i class="el-icon-s-promotion"></i><span>预警发布</span>
        </button>
      </div>

      <div class="warn-tabs">
        <el-tabs v-model="activeName" @tab-click="handleClick">
          <el-tab-pane name="monitor">
            <span slot="label"><i class="el-icon-bell"></i> 监测预警 <em class="tab-count">{{ monitorCount }}</em></span>
          </el-tab-pane>
          <el-tab-pane name="department">
            <span slot="label"><i class="el-icon-s-claim"></i> 水利部预警 <em class="tab-count">{{ deptCount }}</em></span>
          </el-tab-pane>
        </el-tabs>
      </div>

      <div class="hb-body">
        <div class="hb-table">
          <monitor-warning
            v-if="activeName === 'monitor'"
            ref="monitor"
            :search="search"
            @count="monitorCount = $event"
          />
          <water-department-warning
            v-if="activeName === 'department'"
            ref="departmentWarn"
            :search="search"
            @count="deptCount = $event"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<script type="text/ecmascript-6">
  import titleBox from '@/components/titleBox'
  import { formatDate } from '@/assets/js/common'
  import MonitorWarning from '../comp/monitorWarning'
  import WaterDepartmentWarning from '../comp/waterDepartmentWarning'

  export default {
    components: {
      WaterDepartmentWarning,
      MonitorWarning,
      titleBox
    },
    props: {
      isMin: {
        type: Boolean,
        default() {
          return false
        }
      }
    },
    data() {
      return {
        defaultTime: ['00:00:00', formatDate(new Date(), 'yyyy-MM-dd hh:mm:ss')],
        formData: {
          date: []
        },
        search: '',
        activeName: 'monitor',
        monitorCount: 0,
        deptCount: 0
      }
    },
    methods: {
      toggle(type) {
        if (type === 'max' && !this.isMin) return
        this.$emit('sizeChange', !this.isMin)
      },
      issueWarning() {
        const target = this.activeName === 'monitor' ? this.$refs.monitor : this.$refs.departmentWarn
        const selected = (target && target.multipleSelection) || []
        window.eventBus.$emit('openIssueWarningPopup', selected, this.activeName)
      },
      handleClick() {
        this.$nextTick(() => {
          const target = this.activeName === 'monitor' ? this.$refs.monitor : this.$refs.departmentWarn
          if (target && target.cleanCheckBox) target.cleanCheckBox()
        })
      }
    }
  }
</script>

<style type="text/scss" lang="scss" scoped>
.warn-action-row {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 0 8px;
  box-sizing: border-box;
}

.warn-tip {
  font-size: 12px;
  color: rgba(210, 255, 252, 0.62);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  i {
    color: rgba(0, 255, 246, 0.75);
    margin-right: 3px;
  }
}

.warn-publish-btn {
  width: auto;
  flex: 0 0 auto;
  height: 28px;
  padding: 0 12px;
  font-size: 12px;
}

.warn-tabs {
  flex: 0 0 auto;
  padding: 0;

  ::v-deep .el-tabs__header {
    margin: 0 0 6px;
  }

  ::v-deep .el-tabs__content {
    display: none;
  }

  ::v-deep .el-tabs__item {
    height: 34px;
    line-height: 34px;
  }

  .tab-count {
    display: inline-block;
    min-width: 18px;
    height: 16px;
    line-height: 16px;
    padding: 0 4px;
    margin-left: 4px;
    border-radius: 8px;
    font-style: normal;
    font-size: 11px;
    font-family: Consolas, Monaco, monospace;
    color: #00141e;
    background: rgba(0, 255, 246, 0.85);
    text-align: center;
  }
}
</style>
