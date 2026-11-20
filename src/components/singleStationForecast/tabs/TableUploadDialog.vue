<template>
  <el-dialog
    :title="title"
    :visible.sync="dialogVisible"
    width="560px"
    append-to-body
    :z-index="13000"
    custom-class="hydro-light-dialog"
    @open="onOpen"
  >
    <div class="toolbar">
      <el-upload :auto-upload="false" action="#" :http-request="onImport" :show-file-list="false">
        <el-button size="small" type="primary">导入 Excel</el-button>
      </el-upload>
      <el-button size="small" @click="onExport">导出 Excel</el-button>
      <el-button size="small" type="success" plain @click="fillDemo">填充演示数据</el-button>
    </div>
    <el-table :data="rows" size="small" height="320" stripe style="width:100%;margin-top:10px">
      <el-table-column
        v-for="col in columns"
        :key="col.prop"
        :prop="col.prop"
        :label="col.label"
        :width="col.width"
        :min-width="col.minWidth || 120"
      />
    </el-table>
    <span slot="footer">
      <el-button size="small" @click="dialogVisible = false">关闭</el-button>
      <el-button type="primary" size="small" @click="onSave">保存</el-button>
    </span>
  </el-dialog>
</template>

<script>
export default {
  name: 'TableUploadDialog',
  props: {
    visible: { type: Boolean, default: false },
    title: { type: String, default: '数据表' },
    columns: { type: Array, default: () => [] },
    demoRows: { type: Array, default: () => [] }
  },
  data() {
    return { rows: [] }
  },
  computed: {
    dialogVisible: {
      get() { return this.visible },
      set(val) { this.$emit('update:visible', val) }
    }
  },
  methods: {
    onOpen() {
      if (!this.rows.length) this.rows = JSON.parse(JSON.stringify(this.demoRows || []))
    },
    fillDemo() {
      this.rows = JSON.parse(JSON.stringify(this.demoRows || []))
      this.$message.success('已填充演示数据')
    },
    onImport() {
      this.rows = JSON.parse(JSON.stringify(this.demoRows || []))
      this.$message.success('演示导入成功')
    },
    onExport() {
      this.$message.success('演示导出成功')
    },
    onSave() {
      this.$emit('save', this.rows)
      this.dialogVisible = false
      this.$message.success('已保存')
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
</style>
