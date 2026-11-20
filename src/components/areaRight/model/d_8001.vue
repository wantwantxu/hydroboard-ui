<template>
  <div class="wrap" :class="{ 'bg-com': !isMin }">
    <title-box title="视频监控" second isVariable @change="toggle"/>

    <div v-if="!isMin" class="body">
      <div class="toolbar">
        <el-input
          v-model="search"
          size="small"
          clearable
          placeholder="请输入名称"
          prefix-icon="el-icon-search"
        />
        <button type="button" class="btn-monitor" @click="openMonitor()">
          <i class="el-icon-monitor"></i> 分屏会商
        </button>
      </div>

      <div class="table-box">
        <el-table
          :data="filteredList"
          height="100%"
          stripe
          highlight-current-row
          style="width: 100%"
          @row-click="onRowClick"
        >
          <el-table-column label="序号" width="48" align="center">
            <template slot-scope="scope">{{ scope.$index + 1 }}</template>
          </el-table-column>
          <el-table-column label="摄像头" align="left" show-overflow-tooltip>
            <template slot-scope="{ row }">
              <span class="dot" :class="row.online ? 'on' : 'off'"></span>
              {{ row.stnm }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="64" align="center">
            <template slot-scope="{ row }">
              <span :class="row.online ? 'c-on' : 'c-off'">{{ row.online ? '在线' : '离线' }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <video-monitor
      :visible.sync="monitorVisible"
      :focus-id="focusId"
    />
  </div>
</template>

<script>
import titleBox from '@/components/titleBox'
import VideoMonitor from '@/components/videoMonitor/index.vue'
import { listVideoCameras } from '@/mock/data/videoMonitor'

export default {
  name: 'D8001',
  components: { titleBox, VideoMonitor },
  props: {
    isMin: { type: Boolean, default: false }
  },
  data() {
    return {
      search: '',
      list: listVideoCameras(),
      monitorVisible: false,
      focusId: '',
      markerMap: {},
      activeId: '',
      mapPopup: null
    }
  },
  computed: {
    filteredList() {
      const q = (this.search || '').trim().toLowerCase()
      if (!q) return this.list
      return this.list.filter((i) => String(i.stnm || '').toLowerCase().includes(q))
    }
  },
  mounted() {
    this.showMarkers()
  },
  beforeDestroy() {
    this.clearMarkers()
  },
  methods: {
    toggle() {
      this.$emit('sizeChange', !this.isMin)
    },
    openMonitor(id = '') {
      this.focusId = id || ''
      this.monitorVisible = true
    },
    onRowClick(row) {
      this.focusOnMap(row)
    },
    focusOnMap(row) {
      if (!window.map || !window.L || row.lat == null || row.lng == null) return
      const latlng = [row.lat, row.lng]
      window.map.setView(latlng, Math.max(window.map.getZoom(), 13), { animate: true })
      this.setActiveMarker(row.id)
      this.openMapBubble(row, latlng)
    },
    buildBubbleHtml(cam) {
      const status = cam.online ? '在线' : '离线'
      const statusCls = cam.online ? 'on' : 'off'
      const body = cam.online
        ? `<div class="video-bubble-live"><i>▶</i><span>实时预览</span></div>`
        : `<div class="video-bubble-off">暂无视频信号</div>`
      return `
        <div class="video-map-bubble">
          <div class="hd">
            <strong>${cam.stnm || cam.label || ''}</strong>
            <em class="${statusCls}">${status}</em>
          </div>
          <div class="bd">${body}</div>
          <div class="ft">${cam.stcd || ''} · ${cam.ptz ? '支持云台' : '固定镜头'}</div>
        </div>
      `
    },
    openMapBubble(cam, latlng) {
      if (!window.map || !window.L) return
      if (this.mapPopup) {
        try { window.map.closePopup(this.mapPopup) } catch (e) { /* ignore */ }
        this.mapPopup = null
      }
      const marker = this.markerMap[cam.id]
      const popup = window.L.popup({
        className: 'video-cam-leaflet-popup',
        closeButton: true,
        maxWidth: 260,
        minWidth: 220,
        offset: [0, -8],
        autoPan: true,
        autoPanPaddingTopLeft: [80, 90],
        autoPanPaddingBottomRight: [320, 40]
      }).setContent(this.buildBubbleHtml(cam))

      if (marker) {
        marker.unbindPopup()
        marker.bindPopup(popup)
        marker.openPopup()
        this.mapPopup = marker.getPopup()
      } else {
        popup.setLatLng(latlng).openOn(window.map)
        this.mapPopup = popup
      }
    },
    setActiveMarker(id) {
      this.activeId = id
      Object.keys(this.markerMap).forEach((key) => {
        const marker = this.markerMap[key]
        const cam = this.list.find((i) => i.id === key)
        if (!marker || !cam) return
        marker.setIcon(this.createIcon(cam, key === id))
        marker.setZIndexOffset(key === id ? 1000 : 0)
      })
    },
    createIcon(cam, active) {
      const color = cam.online ? '#06b6d4' : '#64748b'
      const cls = active ? 'video-cam-marker active' : 'video-cam-marker'
      return window.L.divIcon({
        html: `<div class="${cls}" style="background:${color}"></div>`,
        className: 'video-cam-icon',
        iconSize: active ? [18, 18] : [14, 14],
        iconAnchor: active ? [9, 9] : [7, 7]
      })
    },
    showMarkers() {
      this.clearMarkers()
      if (!window.L || !window.map) return
      this.list.forEach((cam) => {
        if (cam.lat == null || cam.lng == null) return
        const marker = window.L.marker([cam.lat, cam.lng], {
          icon: this.createIcon(cam, false),
          zIndexOffset: 0
        }).bindTooltip(cam.stnm, { direction: 'top', offset: [0, -6] })
        marker.on('click', () => this.focusOnMap(cam))
        marker.addTo(window.map)
        this.$set(this.markerMap, cam.id, marker)
      })
    },
    clearMarkers() {
      if (this.mapPopup && window.map) {
        try { window.map.closePopup(this.mapPopup) } catch (e) { /* ignore */ }
      }
      this.mapPopup = null
      Object.keys(this.markerMap).forEach((key) => {
        try {
          if (window.map) window.map.removeLayer(this.markerMap[key])
        } catch (e) { /* ignore */ }
      })
      this.markerMap = {}
      this.activeId = ''
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.wrap {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}
.body {
  flex: 1;
  min-height: 0;
  padding: 0 8px 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  flex: 0 0 auto;
  min-width: 0;
}
.toolbar ::v-deep .el-input {
  flex: 1 1 auto;
  min-width: 0;
}
.btn-monitor {
  appearance: none;
  flex: 0 0 auto;
  border: 1px solid rgba(0, 255, 246, 0.45);
  background: rgba(0, 255, 246, 0.12);
  color: #67e8f9;
  border-radius: 4px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  &:hover {
    color: #fff;
    background: rgba(0, 255, 246, 0.22);
  }
}
.table-box {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}
.table-box ::v-deep .el-table {
  width: 100% !important;
}
.table-box ::v-deep .el-table__header-wrapper,
.table-box ::v-deep .el-table__body-wrapper {
  overflow-x: hidden !important;
}
.table-box ::v-deep .el-table__body,
.table-box ::v-deep .el-table__header {
  width: 100% !important;
  table-layout: fixed !important;
}
.dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 4px;
  vertical-align: middle;
  &.on { background: #34d399; }
  &.off { background: #64748b; }
}
.c-on { color: #34d399; }
.c-off { color: #94a3b8; }
</style>

<style type="text/scss" lang="scss">
.video-cam-icon {
  background: transparent !important;
  border: 0 !important;
}
.video-cam-marker {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #ecfeff;
  box-shadow: 0 0 0 2px rgba(6, 182, 212, 0.35);
  box-sizing: border-box;
  &.active {
    width: 16px;
    height: 16px;
    border-width: 3px;
    box-shadow: 0 0 0 4px rgba(34, 211, 238, 0.45), 0 0 12px rgba(34, 211, 238, 0.8);
  }
}
.video-cam-leaflet-popup .leaflet-popup-content-wrapper {
  background: rgba(1, 16, 30, 0.94);
  border: 1px solid rgba(0, 255, 246, 0.45);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  color: #e2e8f0;
  padding: 0;
}
.video-cam-leaflet-popup .leaflet-popup-tip {
  background: rgba(1, 16, 30, 0.94);
  border: 1px solid rgba(0, 255, 246, 0.35);
}
.video-cam-leaflet-popup .leaflet-popup-content {
  margin: 0;
  min-width: 220px;
}
.video-cam-leaflet-popup a.leaflet-popup-close-button {
  color: #94a3b8;
  top: 6px;
  right: 6px;
}
.video-map-bubble .hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px 6px;
  strong { font-size: 13px; color: #f8fafc; }
  em {
    font-style: normal;
    font-size: 11px;
    border-radius: 4px;
    padding: 1px 6px;
    &.on { color: #34d399; background: rgba(16, 185, 129, 0.18); }
    &.off { color: #94a3b8; background: rgba(148, 163, 184, 0.18); }
  }
}
.video-map-bubble .bd {
  margin: 0 10px;
  height: 120px;
  border-radius: 6px;
  background: #020617;
  border: 1px solid rgba(0, 255, 246, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}
.video-bubble-live {
  text-align: center;
  color: #67e8f9;
  i { display: block; font-style: normal; font-size: 22px; margin-bottom: 4px; }
  span { font-size: 12px; color: #94a3b8; }
}
.video-bubble-off {
  font-size: 12px;
  color: #94a3b8;
}
.video-map-bubble .ft {
  padding: 6px 12px 10px;
  font-size: 11px;
  color: #64748b;
}
</style>
