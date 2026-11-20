<template>
  <el-dialog
    :visible.sync="dialogVisible"
    title="视频监控会商"
    width="92%"
    top="6vh"
    append-to-body
    :modal-append-to-body="true"
    :z-index="12000"
    :close-on-click-modal="false"
    custom-class="video-monitor-dialog"
    @closed="$emit('closed')"
  >
    <div class="monitor-body">
      <aside class="tree-pane">
        <div class="pane-hd">视频树</div>
        <el-input
          v-model="filterText"
          size="small"
          clearable
          placeholder="搜索摄像头"
          prefix-icon="el-icon-search"
          class="tree-search"
        />
        <el-tree
          ref="tree"
          class="video-tree"
          :data="treeData"
          node-key="id"
          :props="treeProps"
          :filter-node-method="filterNode"
          highlight-current
          default-expand-all
          @node-click="onNodeClick"
        >
          <span slot-scope="{ data }" class="tree-node">
            <i :class="data.stcd ? (data.online ? 'el-icon-video-camera' : 'el-icon-video-camera-solid') : 'el-icon-folder'"></i>
            <span class="name">{{ data.label }}</span>
            <em v-if="data.stcd" :class="data.online ? 'on' : 'off'">{{ data.online ? '在线' : '离线' }}</em>
          </span>
        </el-tree>
      </aside>

      <section class="view-pane">
        <div class="view-toolbar">
          <div class="split-btns">
            <button
              v-for="n in splitOptions"
              :key="n"
              type="button"
              class="split-btn"
              :class="{ active: split === n }"
              @click="setSplit(n)"
            >{{ n }} 分屏</button>
          </div>
          <div class="hint">双击树节点加入分屏；选中画面后可云台控制</div>
        </div>

        <div class="split-grid" :class="'cols-' + split">
          <div
            v-for="(slot, idx) in slots"
            :key="idx"
            class="cell"
            :class="{ active: activeSlot === idx, empty: !slot }"
            @click="activeSlot = idx"
          >
            <template v-if="slot">
              <div class="cell-hd">
                <span>{{ slot.label }}</span>
                <button type="button" class="cell-close" @click.stop="clearSlot(idx)"><i class="el-icon-close"></i></button>
              </div>
              <div class="cell-body">
                <img v-if="!slot.online" class="nosign" src="@/assets/images/nosignal.png" alt="无信号">
                <div v-else class="live-mock">
                  <i class="el-icon-video-play"></i>
                  <p>{{ slot.stcd }} · 实时预览</p>
                </div>
                <span class="badge" :class="slot.online ? 'on' : 'off'">{{ slot.online ? 'LIVE' : 'OFF' }}</span>
              </div>
            </template>
            <div v-else class="cell-empty">空闲窗口 {{ idx + 1 }}</div>
          </div>
        </div>
      </section>

      <aside class="ptz-pane">
        <div class="pane-hd">云台控制</div>
        <div class="ptz-target">
          <template v-if="activeCam">
            <strong>{{ activeCam.label }}</strong>
            <span>{{ activeCam.ptz ? '支持云台' : '固定镜头' }}</span>
          </template>
          <span v-else class="muted">请先选中分屏画面</span>
        </div>

        <div class="ptz-pad" :class="{ disabled: !canPtz }">
          <button type="button" class="ptz-btn" @mousedown="ptz('up')" @mouseup="ptzStop">上</button>
          <div class="ptz-mid">
            <button type="button" class="ptz-btn" @mousedown="ptz('left')" @mouseup="ptzStop">左</button>
            <button type="button" class="ptz-btn home" @click="ptz('home')">复位</button>
            <button type="button" class="ptz-btn" @mousedown="ptz('right')" @mouseup="ptzStop">右</button>
          </div>
          <button type="button" class="ptz-btn" @mousedown="ptz('down')" @mouseup="ptzStop">下</button>
        </div>

        <div class="zoom-row">
          <button type="button" class="ptz-btn" :disabled="!canPtz" @mousedown="ptz('zoomIn')" @mouseup="ptzStop">变焦+</button>
          <button type="button" class="ptz-btn" :disabled="!canPtz" @mousedown="ptz('zoomOut')" @mouseup="ptzStop">变焦-</button>
        </div>

        <div class="ptz-log">
          <div v-for="(line, i) in logs" :key="i">{{ line }}</div>
        </div>
      </aside>
    </div>
  </el-dialog>
</template>

<script>
import { DEMO_VIDEO_TREE } from '@/mock/data/videoMonitor'

const PTZ_LABEL = {
  up: '上仰',
  down: '下俯',
  left: '左转',
  right: '右转',
  home: '复位',
  zoomIn: '放大',
  zoomOut: '缩小',
  stop: '停止'
}

export default {
  name: 'VideoMonitorDialog',
  props: {
    visible: { type: Boolean, default: false },
    focusId: { type: String, default: '' }
  },
  data() {
    return {
      filterText: '',
      treeData: DEMO_VIDEO_TREE,
      treeProps: { children: 'children', label: 'label' },
      split: 4,
      splitOptions: [1, 4, 9],
      slots: [null, null, null, null],
      activeSlot: 0,
      logs: []
    }
  },
  computed: {
    dialogVisible: {
      get() { return this.visible },
      set(v) { this.$emit('update:visible', v) }
    },
    activeCam() {
      return this.slots[this.activeSlot] || null
    },
    canPtz() {
      return !!(this.activeCam && this.activeCam.ptz && this.activeCam.online)
    }
  },
  watch: {
    filterText(val) {
      this.$refs.tree && this.$refs.tree.filter(val)
    },
    visible(val) {
      if (val) this.$nextTick(() => this.focusCamera(this.focusId))
    },
    focusId(val) {
      if (this.visible) this.focusCamera(val)
    },
    split() {
      this.ensureSlots()
    }
  },
  methods: {
    filterNode(value, data) {
      if (!value) return true
      return String(data.label || '').indexOf(value) !== -1
    },
    ensureSlots() {
      const next = []
      for (let i = 0; i < this.split; i++) next.push(this.slots[i] || null)
      this.slots = next
      if (this.activeSlot >= this.split) this.activeSlot = 0
    },
    setSplit(n) {
      this.split = n
      this.ensureSlots()
    },
    onNodeClick(data) {
      if (!data.stcd) return
      this.placeCamera(data)
    },
    placeCamera(cam) {
      let idx = this.slots.findIndex((s) => !s)
      if (idx < 0) idx = this.activeSlot
      this.$set(this.slots, idx, { ...cam })
      this.activeSlot = idx
      this.pushLog(`接入 ${cam.label}`)
    },
    clearSlot(idx) {
      const cam = this.slots[idx]
      this.$set(this.slots, idx, null)
      if (cam) this.pushLog(`关闭 ${cam.label}`)
    },
    focusCamera(id) {
      if (!id || !this.$refs.tree) return
      this.$refs.tree.setCurrentKey(id)
      const find = (nodes) => {
        for (const n of nodes) {
          if (n.id === id) return n
          if (n.children) {
            const hit = find(n.children)
            if (hit) return hit
          }
        }
        return null
      }
      const cam = find(this.treeData)
      if (cam && cam.stcd) this.placeCamera(cam)
    },
    ptz(cmd) {
      if (!this.canPtz && cmd !== 'stop') return
      this.pushLog(`${this.activeCam.label} · ${PTZ_LABEL[cmd] || cmd}`)
    },
    ptzStop() {
      if (!this.activeCam) return
      this.pushLog(`${this.activeCam.label} · ${PTZ_LABEL.stop}`)
    },
    pushLog(text) {
      const d = new Date()
      const p = (n) => String(n).padStart(2, '0')
      const tm = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
      this.logs = [`[${tm}] ${text}`, ...this.logs].slice(0, 12)
    }
  }
}
</script>

<style type="text/scss" lang="scss">
.video-monitor-dialog {
  background: rgba(1, 16, 30, 0.96) !important;
  border: 1px solid rgba(0, 255, 246, 0.35);
  margin-top: 0 !important;
  .el-dialog__header {
    border-bottom: 1px solid rgba(0, 255, 246, 0.2);
    .el-dialog__title { color: #e2e8f0; font-weight: 700; }
    .el-dialog__headerbtn .el-dialog__close { color: #94a3b8; }
  }
  .el-dialog__body { padding: 12px 14px 16px; }
}
</style>

<style type="text/scss" lang="scss" scoped>
.monitor-body {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr) 200px;
  gap: 12px;
  height: min(78vh, 820px);
  min-height: 520px;
}
.pane-hd {
  font-size: 13px;
  font-weight: 700;
  color: #67e8f9;
  margin-bottom: 8px;
}
.tree-pane,
.ptz-pane {
  background: rgba(0, 255, 246, 0.04);
  border: 1px solid rgba(0, 255, 246, 0.2);
  border-radius: 8px;
  padding: 10px;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.tree-search { margin-bottom: 8px; }
.video-tree {
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: transparent;
  color: #cbd5e1;

  ::v-deep .el-tree-node__content {
    height: 32px;
    color: #e2e8f0;
    border-radius: 4px;
    &:hover {
      background: rgba(0, 255, 246, 0.1);
    }
  }
  ::v-deep .el-tree-node:focus > .el-tree-node__content {
    background: transparent;
  }
  ::v-deep .el-tree-node.is-current > .el-tree-node__content {
    background: rgba(0, 255, 246, 0.18) !important;
    color: #ecfeff !important;
  }
  ::v-deep .el-tree-node__expand-icon {
    color: #67e8f9;
  }
  ::v-deep .el-tree-node__expand-icon.is-leaf {
    color: transparent;
  }
  ::v-deep .el-tree-node.is-current .tree-node .name {
    color: #ecfeff;
  }
}
.tree-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: inherit;
  .name { color: #e2e8f0; }
  em {
    font-style: normal;
    font-size: 10px;
    border-radius: 4px;
    padding: 0 5px;
    &.on { color: #34d399; background: rgba(16, 185, 129, 0.15); }
    &.off { color: #94a3b8; background: rgba(148, 163, 184, 0.15); }
  }
}
.view-pane {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.view-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.split-btns { display: flex; gap: 6px; }
.split-btn {
  appearance: none;
  border: 1px solid rgba(0, 255, 246, 0.35);
  background: rgba(0, 255, 246, 0.08);
  color: #67e8f9;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  &.active, &:hover {
    background: rgba(0, 255, 246, 0.22);
    color: #fff;
  }
}
.hint { font-size: 11px; color: #64748b; }
.split-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  gap: 8px;
  &.cols-1 { grid-template-columns: 1fr; grid-template-rows: 1fr; }
  &.cols-4 { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
  &.cols-9 { grid-template-columns: 1fr 1fr 1fr; grid-template-rows: 1fr 1fr 1fr; }
}
.cell {
  border: 1px solid rgba(0, 255, 246, 0.22);
  border-radius: 8px;
  background: #020617;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  &.active { border-color: #22d3ee; box-shadow: 0 0 0 1px rgba(34, 211, 238, 0.45); }
}
.cell-hd {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  font-size: 12px;
  color: #e2e8f0;
  background: rgba(15, 23, 42, 0.9);
}
.cell-close {
  appearance: none;
  border: 0;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  &:hover { color: #fff; }
}
.cell-body {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
}
.live-mock {
  text-align: center;
  color: #67e8f9;
  i { font-size: 28px; }
  p { margin: 6px 0 0; font-size: 12px; color: #94a3b8; }
}
.nosign { max-width: 46%; opacity: 0.7; }
.badge {
  position: absolute;
  right: 8px;
  bottom: 8px;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  &.on { color: #ecfdf5; background: rgba(16, 185, 129, 0.75); }
  &.off { color: #e2e8f0; background: rgba(100, 116, 139, 0.75); }
}
.cell-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #475569;
  font-size: 12px;
}
.ptz-target {
  min-height: 42px;
  margin-bottom: 10px;
  strong { display: block; color: #e2e8f0; font-size: 13px; }
  span { font-size: 11px; color: #67e8f9; }
  .muted { color: #64748b; font-size: 12px; }
}
.ptz-pad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  &.disabled { opacity: 0.45; pointer-events: none; }
}
.ptz-mid { display: flex; gap: 6px; }
.ptz-btn {
  appearance: none;
  border: 1px solid rgba(0, 255, 246, 0.35);
  background: rgba(0, 255, 246, 0.1);
  color: #e2e8f0;
  border-radius: 6px;
  min-width: 48px;
  height: 36px;
  font-size: 12px;
  cursor: pointer;
  &:hover { background: rgba(0, 255, 246, 0.22); }
  &.home { min-width: 56px; color: #67e8f9; font-weight: 700; }
  &:disabled { opacity: 0.4; cursor: not-allowed; }
}
.zoom-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-bottom: 12px;
}
.ptz-log {
  flex: 1;
  min-height: 0;
  overflow: auto;
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.6;
  border-top: 1px solid rgba(148, 163, 184, 0.2);
  padding-top: 8px;
}
@media (max-width: 1100px) {
  .monitor-body {
    grid-template-columns: 1fr;
    height: auto;
  }
}
</style>
