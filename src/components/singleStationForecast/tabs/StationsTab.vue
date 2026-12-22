<template>
  <div class="tab-panel" v-if="basin">
    <div class="hydro-card stats-card">
      <div class="stats">
        <div>
          <div class="stat-label">启用站网</div>
          <div class="stat-value">{{ activeCount }} / {{ basin.stations.length }}</div>
        </div>
        <div class="divider"></div>
        <div>
          <div class="stat-label">权重 ΣW</div>
          <div class="stat-row">
            <span class="stat-value" :class="weightOk ? 'ok' : 'bad'">{{ weightSum }}</span>
            <span class="pill" :class="weightOk ? 'ok' : 'bad'">{{ weightOk ? '已归一' : '未归一' }}</span>
          </div>
        </div>
        <div class="divider"></div>
        <div>
          <div class="stat-label">面雨量</div>
          <div class="stat-value accent">{{ avgRain }} mm</div>
        </div>
      </div>
      <div class="tools">
        <div class="view-switch">
          <button type="button" :class="{ active: view === 'topo' }" @click="view = 'topo'">拓扑</button>
          <button type="button" :class="{ active: view === 'table' }" @click="view = 'table'">矩阵</button>
        </div>
        <button type="button" class="btn-ghost" @click="normalize">归一化</button>
        <button type="button" class="btn-primary" @click="addStation">新增测站</button>
      </div>
    </div>

    <div v-if="view === 'topo'" class="topo-grid">
      <div class="hydro-card canvas-card">
        <div class="canvas-hd">
          <h3>{{ basin.name }} · 站网拓扑</h3>
          <div class="legend">
            <span><i class="dot rain"></i>雨量站</span>
            <span><i class="dot hydro"></i>水文站</span>
            <span><i class="dot res"></i>梯级水库</span>
            <span><i class="dot stage"></i>水位站</span>
          </div>
        </div>
        <svg viewBox="0 0 760 440" class="topo-svg">
          <defs>
            <marker id="arrow-flow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
            </marker>
            <pattern id="grid-bg" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#e2e8f0" stroke-width="0.7"/>
            </pattern>
          </defs>
          <rect width="760" height="440" fill="url(#grid-bg)" rx="8" />
          <path d="M 40,60 Q 220,15 430,45 T 720,140 Q 735,280 650,390 T 260,415 Q 65,375 35,230 Z"
                fill="rgba(224, 242, 254, 0.35)" stroke="#bae6fd" stroke-width="2" stroke-dasharray="6 4" />
          <g v-for="link in links" :key="link.key">
            <line
              :x1="link.x1" :y1="link.y1" :x2="link.x2" :y2="link.y2"
              stroke="#0284c7" stroke-width="2.5" marker-end="url(#arrow-flow)"
              stroke-dasharray="8 4" class="flow-line"
            />
            <text :x="(link.x1+link.x2)/2" :y="(link.y1+link.y2)/2 - 6" class="link-label">
              {{ link.dist }}km / {{ link.lag }}h
            </text>
          </g>
          <g
            v-for="st in basin.stations"
            :key="st.id"
            class="topo-node"
            :class="{ selected: st.id === selectedId }"
            @click="selectNode(st.id)"
          >
            <circle v-if="st.type === '雨量站' || st.type === '水位站'" :cx="st.x" :cy="st.y" r="12"
              :fill="st.type === '水位站' ? '#f3e8ff' : '#0ea5e9'"
              :stroke="st.type === '水位站' ? '#9333ea' : '#0284c7'" stroke-width="2" />
            <rect v-else-if="st.type === '梯级水库'" :x="st.x-11" :y="st.y-11" width="22" height="22" rx="3"
              fill="#f59e0b" stroke="#d97706" stroke-width="2" />
            <polygon v-else :points="diamond(st.x, st.y)" fill="#0d9488" stroke="#0f766e" stroke-width="2" />
            <text :x="st.x" :y="st.y + 28" text-anchor="middle" class="node-name">{{ st.name }}</text>
          </g>
        </svg>
      </div>

      <div class="hydro-card side-card" v-if="selected">
        <div class="side-hd">
          <h3>{{ selected.name }}</h3>
          <span class="type-pill">{{ selected.type }}</span>
        </div>
        <div class="form">
          <div class="field"><label>测站编码</label><div class="mono">{{ selected.code }}</div></div>
          <div class="field"><label>高程</label><div>{{ selected.elev }}</div></div>
          <div class="field"><label>实时读数</label><div>{{ selected.reading }}</div></div>
          <div class="field">
            <label>面雨量权重</label>
            <el-input-number v-model="selected.weight" :min="0" :max="1" :step="0.01" size="mini" controls-position="right" style="width:100%" @change="dirty" />
          </div>
          <div class="field">
            <label>河段传播滞时 τ (h)</label>
            <el-input-number v-model="selected.lag" :min="0" :step="0.5" size="mini" controls-position="right" style="width:100%" @change="dirty" />
          </div>
          <div class="field">
            <label>下游汇入节点</label>
            <el-select v-model="selected.targetId" clearable size="mini" style="width:100%" popper-class="hydro-light-select" @change="dirty">
              <el-option v-for="s in otherStations" :key="s.id" :label="s.name" :value="s.id" />
            </el-select>
          </div>
          <div class="field row">
            <el-checkbox v-model="selected.active" @change="dirty">启用</el-checkbox>
          </div>
        </div>
        <button type="button" class="btn-ghost danger" @click="removeNode">删除节点</button>
      </div>
    </div>

    <div v-else class="hydro-card table-card">
      <el-table :data="basin.stations" size="mini" stripe height="480">
        <el-table-column prop="code" label="站码" width="110" />
        <el-table-column prop="name" label="站名" min-width="140" />
        <el-table-column prop="type" label="类型" width="90" />
        <el-table-column prop="weight" label="权重" width="80" />
        <el-table-column prop="lag" label="滞时(h)" width="90" />
        <el-table-column prop="dist" label="河段长(km)" width="100" />
        <el-table-column label="下游" min-width="120">
          <template slot-scope="{ row }">{{ targetName(row.targetId) }}</template>
        </el-table-column>
        <el-table-column label="启用" width="70" align="center">
          <template slot-scope="{ row }">{{ row.active ? '是' : '否' }}</template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script>
export default {
  name: 'StationsTab',
  props: {
    basin: { type: Object, default: null }
  },
  data() {
    return {
      view: 'topo',
      selectedId: ''
    }
  },
  computed: {
    selected() {
      if (!this.basin) return null
      return this.basin.stations.find((s) => s.id === this.selectedId) || this.basin.stations[0] || null
    },
    otherStations() {
      if (!this.basin || !this.selected) return []
      return this.basin.stations.filter((s) => s.id !== this.selected.id)
    },
    activeCount() {
      return (this.basin.stations || []).filter((s) => s.active).length
    },
    weightSum() {
      const sum = (this.basin.stations || []).filter((s) => s.active).reduce((a, s) => a + Number(s.weight || 0), 0)
      return sum.toFixed(3)
    },
    weightOk() {
      return Math.abs(Number(this.weightSum) - 1) < 0.02
    },
    avgRain() {
      const act = (this.basin.stations || []).filter((s) => s.active && s.type === '雨量站')
      if (!act.length) return '0.0'
      const w = act.reduce((a, s) => a + Number(s.weight || 0), 0) || 1
      const v = act.reduce((a, s) => {
        const mm = parseFloat(String(s.reading).replace(/[^\d.]/g, '')) || 0
        return a + mm * Number(s.weight || 0)
      }, 0)
      return (v / w).toFixed(1)
    },
    links() {
      if (!this.basin) return []
      const map = {}
      this.basin.stations.forEach((s) => { map[s.id] = s })
      return this.basin.stations.filter((s) => s.targetId && map[s.targetId]).map((s) => {
        const t = map[s.targetId]
        return {
          key: s.id + '-' + t.id,
          x1: s.x, y1: s.y, x2: t.x, y2: t.y,
          dist: s.dist, lag: s.lag
        }
      })
    }
  },
  watch: {
    basin: {
      immediate: true,
      handler(val) {
        if (!val) return
        this.selectedId = val.selectedNodeId || (val.stations[0] && val.stations[0].id) || ''
      }
    }
  },
  methods: {
    diamond(x, y) {
      return `${x},${y - 12} ${x + 12},${y} ${x},${y + 12} ${x - 12},${y}`
    },
    selectNode(id) {
      this.selectedId = id
      if (this.basin) this.basin.selectedNodeId = id
    },
    dirty() {
      this.$emit('change')
    },
    normalize() {
      const act = this.basin.stations.filter((s) => s.active)
      const sum = act.reduce((a, s) => a + Number(s.weight || 0), 0)
      if (!sum) return
      act.forEach((s) => { s.weight = Number((Number(s.weight || 0) / sum).toFixed(3)) })
      this.$message.success('权重已归一化')
      this.dirty()
    },
    addStation() {
      const n = this.basin.stations.length + 1
      const id = `new${Date.now()}`
      this.basin.stations.push({
        id,
        code: `NEW${n}`,
        name: `新增测站${n}`,
        type: '雨量站',
        elev: '—',
        weight: 0.05,
        reading: '0 mm/h',
        active: true,
        x: 120 + (n % 5) * 80,
        y: 80 + Math.floor(n / 5) * 70,
        targetId: this.selected ? this.selected.id : '',
        dist: 20,
        lag: 1.5
      })
      this.selectedId = id
      this.dirty()
    },
    removeNode() {
      if (!this.selected || this.basin.stations.length <= 2) {
        this.$message.warning('至少保留两个节点')
        return
      }
      const id = this.selected.id
      this.basin.stations = this.basin.stations.filter((s) => s.id !== id)
      this.basin.stations.forEach((s) => { if (s.targetId === id) s.targetId = '' })
      this.selectedId = this.basin.stations[0].id
      this.dirty()
    },
    targetName(id) {
      const hit = this.basin.stations.find((s) => s.id === id)
      return hit ? hit.name : '—'
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

.stats-card {
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-bottom: 10px;
}
.stats { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
.stat-label { font-size: 11px; color: #64748b; }
.stat-value { margin-top: 2px; font-size: 18px; font-weight: 700; color: #1e293b; font-family: Consolas, Monaco, monospace;
  &.ok { color: #059669; } &.bad { color: #dc2626; } &.accent { color: #0284c7; }
}
.stat-row { display: flex; align-items: center; gap: 8px; }
.divider { width: 1px; height: 32px; background: #e2e8f0; }
.pill {
  font-size: 11px; font-weight: 600; border-radius: 4px; padding: 2px 8px;
  &.ok { background: #d1fae5; color: #047857; }
  &.bad { background: #fee2e2; color: #b91c1c; }
}
.tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.view-switch {
  display: inline-flex; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 4px; padding: 2px;
  button {
    appearance: none; border: 0; background: transparent; color: #64748b;
    font-size: 12px; font-weight: 600; height: 24px; padding: 0 10px; border-radius: 3px; cursor: pointer;
    &.active { background: #fff; color: #0369a1; box-shadow: 0 1px 2px rgba(15,23,42,.08); }
  }
}

.topo-grid {
  display: grid; grid-template-columns: minmax(0, 8fr) minmax(240px, 4fr); gap: 10px;
}
@media (max-width: 1100px) { .topo-grid { grid-template-columns: 1fr; } }

.canvas-hd {
  display: flex; justify-content: space-between; gap: 10px; margin-bottom: 8px;
  h3 { margin: 0 0 4px; font-size: 14px; font-weight: 800; color: #1e293b; }
  p { margin: 0; font-size: 11px; color: #64748b; }
}
.legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 11px; color: #475569; }
.dot {
  width: 10px; height: 10px; display: inline-block; margin-right: 4px; vertical-align: middle;
  &.rain { border-radius: 50%; background: #0ea5e9; }
  &.hydro { transform: rotate(45deg); background: #0d9488; }
  &.res { border-radius: 2px; background: #f59e0b; }
  &.stage { border-radius: 50%; background: #f3e8ff; border: 2px solid #9333ea; box-sizing: border-box; }
}
.topo-svg { width: 100%; height: 420px; background: linear-gradient(180deg, #f8fafc, #f0f9ff); border-radius: 4px; }
.flow-line { animation: flowDash 1.2s linear infinite; }
@keyframes flowDash { to { stroke-dashoffset: -24; } }
.link-label { fill: #0369a1; font-size: 10px; font-family: Consolas, Monaco, monospace; }
.topo-node { cursor: pointer; }
.topo-node.selected circle,
.topo-node.selected rect,
.topo-node.selected polygon { stroke: #f59e0b; stroke-width: 3.5; }
.node-name { fill: #334155; font-size: 11px; }

.side-hd {
  display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;
  padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;
  h3 { margin: 0; font-size: 13px; color: #0f172a; }
}
.type-pill {
  font-size: 11px; font-weight: 600; color: #0369a1; background: #e0f2fe;
  border-radius: 4px; padding: 2px 8px;
}
.form { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
.field label { display: block; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 4px; }
.field .mono, .field > div:not(.el-input-number) { font-size: 13px; color: #0f172a; font-weight: 600; }
.btn-ghost.danger { color: #e11d48; border-color: #fecdd3; background: #fff1f2; width: 100%; }
.table-card { padding: 8px; }
</style>
