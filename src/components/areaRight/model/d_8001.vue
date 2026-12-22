<template>
  <div class="wrap hb-panel video-panel" :class="{ 'bg-com': !isMin }">
    <title-box title="视频监控" second isVariable @change="toggle"/>

    <template v-if="!isMin">
      <div class="video-toolbar">
        <el-input
          v-model="search"
          size="mini"
          clearable
          placeholder="搜索摄像头名称 / 站码"
          prefix-icon="el-icon-search"
        />
        <el-tooltip content="分屏会商" placement="bottom">
          <button type="button" class="hb-icon-btn" @click="openMonitor()">
            <i class="el-icon-monitor"></i>
          </button>
        </el-tooltip>
      </div>

      <div class="hb-seg-tabs">
        <button
          v-for="g in groupModes"
          :key="g.value"
          type="button"
          :class="{ active: groupMode === g.value }"
          @click="groupMode = g.value"
        >
          <i :class="g.icon"></i><span>{{ g.label }}</span>
        </button>
      </div>

      <div class="hb-summary">
        <span>共 <strong>{{ list.length }}</strong> 路</span>
        <span>在线 <strong class="ok">{{ onlineCount }}</strong> · 离线 <strong class="off">{{ offlineCount }}</strong></span>
      </div>

      <div class="hb-body">
        <div class="video-tree-wrap">
          <el-tree
            ref="tree"
            :key="groupMode"
            class="video-tree"
            :data="treeData"
            node-key="id"
            :props="treeProps"
            :filter-node-method="filterNode"
            highlight-current
            default-expand-all
            :expand-on-click-node="false"
            @node-click="onNodeClick"
            @node-dblclick="onNodeDblClick"
          >
            <span slot-scope="{ data }" class="tree-node" :class="{ leaf: !!data.stcd }">
              <i v-if="data.stcd" class="node-icon" :class="data.online ? 'el-icon-video-camera' : 'el-icon-video-camera-solid'"></i>
              <i v-else class="node-icon folder el-icon-folder-opened"></i>
              <span class="name">{{ data.label }}</span>
              <em v-if="data.stcd" class="status" :class="data.online ? 'on' : 'off'">{{ data.online ? '在线' : '离线' }}</em>
              <span v-else class="tree-count">{{ leafCount(data) }}</span>
            </span>
          </el-tree>
        </div>
      </div>
    </template>

    <video-monitor
      :visible.sync="monitorVisible"
      :focus-id="focusId"
    />
  </div>
</template>

<script>
import titleBox from '@/components/titleBox'
import VideoMonitor from '@/components/videoMonitor/index.vue'
import { DEMO_VIDEO_TREE, listVideoCameras } from '@/mock/data/videoMonitor'

export default {
  name: 'D8001',
  components: { titleBox, VideoMonitor },
  props: {
    isMin: { type: Boolean, default: false }
  },
  data() {
    return {
      search: '',
      groupMode: 'basin',
      groupModes: [
        { value: 'basin', label: '按流域', icon: 'el-icon-map-location' },
        { value: 'river', label: '按河流', icon: 'el-icon-share' },
        { value: 'region', label: '按行政区', icon: 'el-icon-office-building' }
      ],
      treeProps: { children: 'children', label: 'label' },
      list: listVideoCameras(),
      monitorVisible: false,
      focusId: '',
      markerMap: {},
      activeId: '',
      mapPopup: null
    }
  },
  computed: {
    onlineCount() {
      return this.list.filter(i => i.online).length
    },
    offlineCount() {
      return this.list.length - this.onlineCount
    },
    treeData() {
      if (this.groupMode === 'basin') return DEMO_VIDEO_TREE
      const field = this.groupMode === 'river' ? 'river' : 'region'
      const groups = new Map()
      this.list.forEach((cam) => {
        const key = cam[field] || '未分组'
        if (!groups.has(key)) {
          groups.set(key, {
            id: `${this.groupMode}_${key}`,
            label: key,
            children: []
          })
        }
        groups.get(key).children.push({
          ...cam,
          id: cam.id,
          label: cam.stnm || cam.label
        })
      })
      return Array.from(groups.values())
    }
  },
  watch: {
    search(val) {
      this.$nextTick(() => {
        if (this.$refs.tree) this.$refs.tree.filter(val)
      })
    },
    groupMode() {
      this.$nextTick(() => {
        if (this.$refs.tree && this.search) this.$refs.tree.filter(this.search)
      })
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
    onNodeClick(data) {
      if (!data || !data.stcd) return
      this.focusOnMap(data)
    },
    onNodeDblClick(data) {
      if (!data || !data.stcd) return
      this.openMonitor(data.id)
    },
    filterNode(value, data) {
      if (!value) return true
      const q = String(value).toLowerCase()
      if (String(data.label || '').toLowerCase().includes(q)) return true
      if (String(data.stcd || '').toLowerCase().includes(q)) return true
      if (Array.isArray(data.children) && data.children.length) {
        return data.children.some(child => this.filterNode(value, child))
      }
      return false
    },
    leafCount(node) {
      if (!node) return 0
      if (node.stcd) return 1
      return (node.children || []).reduce((sum, child) => sum + this.leafCount(child), 0)
    },
    focusOnMap(row) {
      if (!window.map || !window.L || row.lat == null || row.lng == null) return
      const latlng = [row.lat, row.lng]
      window.map.setView(latlng, Math.max(window.map.getZoom(), 13), { animate: true })
      this.setActiveMarker(row.id)
      this.openMapBubble(row, latlng)
    },
    buildBubbleHtml(cam) {
      const statusCls = cam.online ? 'on' : 'off'
      const body = cam.online
        ? `<div class="video-bubble-live"><i>▶</i><span>实时预览</span></div>`
        : `<div class="video-bubble-off">暂无视频信号</div>`
      return `
        <div class="video-map-bubble">
          <div class="hd">
            <strong>${cam.stnm || cam.label || ''}</strong>
            <em class="${statusCls}">${cam.online ? '在线' : '离线'}</em>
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
.video-toolbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 0 4px;
  box-sizing: border-box;

  ::v-deep .el-input {
    flex: 1 1 auto;
    min-width: 0;
  }

  ::v-deep .el-input__inner {
    height: 30px;
    line-height: 30px;
    font-size: 13px;
  }

  ::v-deep .el-input__icon {
    line-height: 30px;
  }
}

.video-tree-wrap {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 2px;

  &::-webkit-scrollbar {
    width: 5px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(0, 255, 246, 0.3);
    border-radius: 3px;
  }
}

.video-tree {
  background: transparent;
  color: #cfefff;

  ::v-deep .el-tree-node__content {
    height: 30px;
    border-radius: 4px;
    padding-right: 6px;
  }

  ::v-deep .el-tree-node__content:hover {
    background: rgba(0, 255, 246, 0.1);
  }

  ::v-deep .el-tree-node:focus > .el-tree-node__content {
    background: rgba(0, 255, 246, 0.08);
  }

  ::v-deep .el-tree-node.is-current > .el-tree-node__content {
    background: rgba(0, 255, 246, 0.16);
    color: #fff;
  }

  ::v-deep .el-tree-node__expand-icon {
    color: rgba(0, 255, 246, 0.75);
    font-size: 12px;
    padding: 4px;
  }

  ::v-deep .el-tree-node__expand-icon.is-leaf {
    color: transparent;
  }
}

.tree-node {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  line-height: 30px;

  .node-icon {
    flex: 0 0 auto;
    font-size: 13px;
    color: rgba(0, 255, 246, 0.8);

    &.folder {
      color: #fbbf24;
    }
  }

  .name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status {
    flex: 0 0 auto;
    font-style: normal;
    font-size: 10px;
    line-height: 16px;
    padding: 0 5px;
    border-radius: 3px;

    &.on {
      color: #34d399;
      background: rgba(16, 185, 129, 0.16);
    }

    &.off {
      color: #94a3b8;
      background: rgba(148, 163, 184, 0.16);
    }
  }

  .tree-count {
    flex: 0 0 auto;
    font-size: 11px;
    color: rgba(210, 255, 252, 0.55);
    font-family: Consolas, Monaco, monospace;
  }
}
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
