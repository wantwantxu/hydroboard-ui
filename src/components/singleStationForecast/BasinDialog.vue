<template>
  <el-dialog
    title="断面管理"
    :visible.sync="dialogVisible"
    width="1100px"
    top="6vh"
    append-to-body
    :z-index="12000"
    custom-class="hydro-light-dialog"
    @opened="onOpened"
  >
    <basin-tab
      ref="basinTab"
      :basins="basins"
      :basin-id="basinId"
      @select="$emit('select', $event)"
      @save="$emit('save', $event)"
      @add-basin="$emit('add-basin')"
      @delete-basin="$emit('delete-basin')"
    />
  </el-dialog>
</template>

<script>
import BasinTab from './tabs/BasinTab.vue'

export default {
  name: 'BasinDialog',
  components: { BasinTab },
  props: {
    visible: { type: Boolean, default: false },
    basins: { type: Array, default: () => [] },
    basinId: { type: String, default: '' }
  },
  computed: {
    dialogVisible: {
      get() { return this.visible },
      set(val) { this.$emit('update:visible', val) }
    }
  },
  methods: {
    onOpened() {
      this.$nextTick(() => {
        const tab = this.$refs.basinTab
        if (tab && tab.resize) tab.resize()
        if (tab && tab.renderChart) tab.renderChart()
      })
    }
  }
}
</script>
