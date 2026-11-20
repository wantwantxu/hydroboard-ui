<template>
  <el-dialog
    :title="title"
    :visible.sync="dialogVisible"
    width="460px"
    append-to-body
    :z-index="12000"
    custom-class="hydro-light-dialog"
    @open="onOpen"
  >
    <el-form ref="form" :model="form" :rules="rules" label-position="top" size="small" class="scheme-form">
      <el-form-item label="方案名称" prop="name">
        <el-input v-model="form.name" maxlength="64" placeholder="例如：2026特大暴雨率定方案_V3" />
      </el-form-item>
      <el-form-item v-if="mode === 'create'" label="参数复制来源" prop="copyFromId">
        <el-select v-model="form.copyFromId" style="width:100%" popper-class="hydro-light-select">
          <el-option
            v-for="item in schemeList"
            :key="item.id"
            :label="'复制自：' + item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="方案备注" prop="desc">
        <el-input
          v-model="form.desc"
          type="textarea"
          :rows="2"
          maxlength="200"
          placeholder="适用季节、洪水量级或率定依据"
        />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button size="small" @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" size="small" @click="submit">确认保存</el-button>
    </span>
  </el-dialog>
</template>

<script>
export default {
  name: 'SchemeDialog',
  props: {
    visible: { type: Boolean, default: false },
    mode: { type: String, default: 'create' },
    modelName: { type: String, default: '' },
    schemeList: { type: Array, default: () => [] },
    activeScheme: { type: Object, default: null }
  },
  data() {
    return {
      form: {
        name: '',
        desc: '',
        copyFromId: ''
      },
      rules: {
        name: [{ required: true, message: '请输入方案名称', trigger: 'blur' }]
      }
    }
  },
  computed: {
    dialogVisible: {
      get() { return this.visible },
      set(val) { this.$emit('update:visible', val) }
    },
    title() {
      if (this.mode === 'rename') return '修改 / 重命名方案'
      return this.modelName ? `新增【${this.modelName}】参数方案` : '新增模型参数方案'
    }
  },
  methods: {
    onOpen() {
      const active = this.activeScheme || this.schemeList[0] || null
      if (this.mode === 'rename' && active) {
        this.form = {
          name: active.name || '',
          desc: active.desc || '',
          copyFromId: active.id || ''
        }
      } else {
        this.form = {
          name: '',
          desc: '',
          copyFromId: active ? active.id : ''
        }
      }
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    submit() {
      this.$refs.form.validate((ok) => {
        if (!ok) return
        this.$emit('submit', {
          mode: this.mode,
          name: this.form.name.trim(),
          desc: (this.form.desc || '').trim(),
          copyFromId: this.form.copyFromId
        })
        this.dialogVisible = false
      })
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.scheme-form {
  ::v-deep .el-form-item__label {
    padding: 0 0 4px;
    line-height: 1.4;
    color: #475569 !important;
    font-weight: 600;
  }
}
</style>
