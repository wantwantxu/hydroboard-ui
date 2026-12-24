<template>
  <div class="content warn-dispatch-page">
    <header-area/>

    <div class="dispatch-layout">
      <status-strip
        class="strip"
        :summary="summary"
        :emergency-level="emergencyLevel"
        @level-change="setEmergencyLevel"
      />

      <div class="dispatch-body">
        <div class="area-left">
          <left-panel
            :alerts="alerts"
            :officers="officers"
            :active-alert-id="activeAlertId"
            :alert-count="summary.red"
            @select-alert="selectAlert"
            @call-officer="openCall"
            @publish="handlePublish"
          />
        </div>

        <div class="area-right-panel">
          <right-panel
            :series="series"
            :spots="spots"
            :spot-id="spotId"
            :logs="logs"
            @spot-change="spotId = $event"
            @urge="urgeTransfer"
          />
        </div>
      </div>

      <div class="map-tools-anchor">
        <div class="map-tools">
          <right-layer />
          <legend-box ref="legend" :checked="[2002]"/>
        </div>
      </div>

      <threshold-matrix
        class="matrix"
        :rows="matrixRows"
        @guide="onMatrixGuide"
      />
    </div>

    <pop-box ref="pop" @close="isPopShow=false"/>

    <call-modal
      :visible="callVisible"
      :officer="callOfficer"
      @close="callVisible = false"
      @force-insert="onForceInsert"
    />
  </div>
</template>

<script type="text/ecmascript-6">
  import headerArea from '@/components/header'
  import popBox from '@/components/popBox'
  import legendBox from '@/components/legend'
  import rightLayer from '@/components/rightLayer'
  import StatusStrip from '@/components/warnDispatch/StatusStrip.vue'
  import LeftPanel from '@/components/warnDispatch/LeftPanel.vue'
  import RightPanel from '@/components/warnDispatch/RightPanel.vue'
  import ThresholdMatrix from '@/components/warnDispatch/ThresholdMatrix.vue'
  import CallModal from '@/components/warnDispatch/CallModal.vue'
  import Api from '@/api'
  import { hasPermission } from '@/utils/permission'

  export default {
    components: {
      headerArea,
      popBox,
      legendBox,
      rightLayer,
      StatusStrip,
      LeftPanel,
      RightPanel,
      ThresholdMatrix,
      CallModal
    },
    data() {
      return {
        isPopShow: false,
        summary: { red: 0, orange: 0, yellow: 0, blue: 0 },
        emergencyLevel: 'I',
        alerts: [],
        officers: [],
        spots: [],
        spotId: '',
        matrixRows: [],
        logs: [],
        series: [],
        activeAlertId: '',
        callVisible: false,
        callOfficer: {}
      }
    },
    mounted() {
      if (this.$refs.legend) this.$refs.legend.set(2002)
      this.loadBoard()
    },
    methods: {
      setEmergencyLevel(lv) {
        this.emergencyLevel = lv
        this.$message.success(`已切换应急响应等级为 ${lv} 级`)
      },
      selectAlert(item) {
        this.activeAlertId = item.id
        this.locatePoint(item.lat, item.lng, item.name)
        this.prependLog({
          time: this.nowHM(),
          type: item.status || 'info',
          text: `【选中站点】${item.name}（1h ${item.rain1h}mm，超警 ${item.overRate}）`
        })
      },
      locatePoint(lat, lng, name) {
        try {
          if (window.mpPlugin && window.mpPlugin.forecastLayer) {
            window.mpPlugin.forecastLayer().showLocate({ lat, lng })
            return
          }
        } catch (e) { /* ignore */ }
        this.$message.info(`已选中：${name || '目标点'}（地图定位演示）`)
      },
      openCall(officer) {
        this.callOfficer = officer || {}
        this.callVisible = true
      },
      onForceInsert(officer) {
        this.$message.success(`已成功接入 ${officer.name || '责任人'} 现场语音广播大喇叭`)
        this.prependLog({
          time: this.nowHM(),
          type: 'success',
          text: `【强插广播】已接入 ${officer.name || '责任人'} 大喇叭通道`
        })
      },
      urgeTransfer(spot) {
        if (!spot) return
        this.$message.success('已向该隐患点包保责任人发送现场强催促转移指令')
        this.prependLog({
          time: this.nowHM(),
          type: 'orange',
          text: `【督促转移】已催促包保责任人处理：${spot.name}`
        })
        this.openCall({
          name: spot.officer,
          phone: '演示专线'
        })
      },
      async loadBoard() {
        try {
          const res = await Api.dutyCockpitRadar()
          const data = (res && (res.result || res.data)) || {}
          this.summary = data.summary || this.summary
          this.emergencyLevel = (data.summary && data.summary.emergencyLevel) || this.emergencyLevel
          this.alerts = data.alerts || []
          this.officers = data.officers || []
          this.spots = data.spots || []
          this.matrixRows = data.matrix || []
          this.logs = data.logs || []
          this.series = data.series || []
          this.spotId = (this.spots[0] && this.spots[0].id) || ''
        } catch (e) {
          this.$message.error('预警值班数据加载失败')
        }
      },
      handlePublish(form) {
        if (!hasPermission('hydrolink:warn:publish')) {
          this.$message.warning('当前账号无预警发布权限')
          return
        }
        const channels = (form.channels || []).join('、')
        this.$message.success(`已提交${form.level}预警发布（渠道：${channels}）`)
        this.prependLog({
          time: this.nowHM(),
          type: 'red',
          text: `【预警发布】${form.level}预警已下发至 ${form.target}；渠道：${channels}`
        })
        try {
          if (window.eventBus) {
            window.eventBus.$emit('openIssueWarningPopup', [], 'monitor')
          }
        } catch (e) { /* ignore */ }
      },
      onMatrixGuide(row) {
        this.$message.info(`${row.name}：${row.text}`)
      },
      prependLog(item) {
        this.logs = [item, ...this.logs].slice(0, 30)
      },
      nowHM() {
        const d = new Date()
        const p = (n) => String(n).padStart(2, '0')
        return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
      }
    }
  }
</script>

<style type="text/scss" lang="scss" scoped>
.warn-dispatch-page {
  --panel-gap: 0;
  --panel-top: var(--header-h, 5rem);
  --warn-left-w: min(26.25rem, 28vw);
  --warn-right-w: min(27.5rem, 30vw);
}

.dispatch-layout {
  position: absolute;
  z-index: 502;
  top: var(--panel-top, 5rem);
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  min-height: 0;
  pointer-events: none;
}

.strip,
.area-left,
.area-right-panel,
.matrix {
  pointer-events: auto;
}

/* 锚在底部矩阵上方：折叠/展开矩阵时图层图例始终贴着矩阵顶边 */
.map-tools-anchor {
  position: relative;
  flex: 0 0 0;
  height: 0;
  z-index: 520;
  pointer-events: none;
}

.map-tools {
  position: absolute;
  left: var(--warn-left-w);
  right: var(--warn-right-w);
  bottom: 0.75rem;
  display: flex;
  justify-content: flex-end;
  align-items: flex-end;
  gap: 0.5rem;
  pointer-events: none;
}

.map-tools ::v-deep .legend-box,
.map-tools ::v-deep .right-layer {
  position: relative;
  right: auto;
  bottom: auto;
  z-index: 1;
  pointer-events: auto;
}

.dispatch-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  justify-content: space-between;
  gap: 0;
  pointer-events: none;
}

.area-left {
  width: min(26.25rem, 28vw);
  min-width: 20rem;
  max-width: 26.25rem;
  height: 100%;
  pointer-events: auto;
}

.area-right-panel {
  width: min(27.5rem, 30vw);
  min-width: 20rem;
  max-width: 27.5rem;
  height: 100%;
  pointer-events: auto;
}

.matrix {
  flex: 0 0 auto;
}

@media (max-width: 1200px) {
  .dispatch-body {
    flex-direction: column;
  }

  .area-left,
  .area-right-panel {
    width: 100%;
    max-width: none;
    min-width: 0;
    height: auto;
    max-height: 42vh;
  }

  .map-tools {
    left: 0.75rem;
    right: 0.75rem;
  }
}
</style>
