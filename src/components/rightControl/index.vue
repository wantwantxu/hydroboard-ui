<template>
  <div class="right-control">

    <div class="rc-box" :class="{'hide':box2}">
      <div class="rc-title" @click="toggle('box2')">模式预报 <i class="el-icon-d-arrow-left"></i></div>
      <div class="rc-bd">
        <el-radio-group v-model="options.model" @change="modelChange">
          <el-radio :label="1" v-if="flags.grid5km">5KM网格</el-radio>
          <el-radio :label="3" v-if="flags.caiyun">彩云天气</el-radio>
          <el-radio :label="2" v-if="flags.Meteorological">中央气象台</el-radio>
        </el-radio-group>
        <div v-if="sourceTip" class="rc-source">数据来源：{{ sourceTip }}</div>
      </div>
      <div class="rc-mt">预报类型</div>
      <div class="rc-bd">
        <el-radio-group v-model="options.forecastType" @change="change">
          <el-radio v-if="options.model===1 || options.model===3" :label="1">逐时降雨</el-radio>
          <el-radio :label="2">逐日降雨</el-radio>
          <el-radio v-if="options.model===1" :label="3">过程累计(时)</el-radio>
          <el-radio v-if="options.model===1" :label="4">过程累计(日)</el-radio>
        </el-radio-group>
      </div>
      <div class="rc-mt">显示效果</div>
      <div class="rc-bd">
        <el-checkbox v-model="options.level" @change="change">降雨等值面</el-checkbox>

      </div>
    </div>
  </div>
</template>
<script type="text/ecmascript-6">
const SOURCE_LABEL = {
  1: '5KM网格预报',
  2: '中央气象台',
  3: '彩云天气'
}

export default {

  data() {
    return {

      box1: false,

      box2: false,

      options: {

        trend: false,

        model: 1,

        forecastType: 2,

        level: true,

        grid: false,

        source: '5KM网格预报'
      },

      flags: {
        grid5km: false,
        caiyun: false,
        Meteorological: false
      },

      dict: {}
    }
  },

  computed: {
    sourceTip() {
      return SOURCE_LABEL[this.options.model] || ''
    }
  },

  created() {

    this.dict = window.dict

    this.init()

    this.change()
  },

  methods: {

    parseFlags() {
      try {
        const raw = (this.dict.modelForecast && this.dict.modelForecast[0] && this.dict.modelForecast[0].value) || '{}'
        const cfg = JSON.parse(raw)
        return {
          grid5km: !!(cfg.grid5km || cfg.lntelligentGrid),
          caiyun: !!(cfg.caiyun || cfg.hefeng),
          Meteorological: !!cfg.Meteorological
        }
      } catch (e) {
        return { grid5km: true, caiyun: true, Meteorological: true }
      }
    },

    init() {

      this.flags = this.parseFlags()

      if (this.flags.grid5km) {

        this.options.model = 1
      } else if (this.flags.Meteorological) {

        this.options.model = 2
      } else if (this.flags.caiyun) {

        this.options.model = 3
      }

      this.options.source = SOURCE_LABEL[this.options.model] || ''
    },

    toggle(key) {

      this[key] = !this[key]
    },

    modelChange(v) {

      if (v === 1) {

        window.mpPlugin.meteorology().clearLayer()
      }

      if (v === 2) {

        this.options.forecastType = 2
      }

      if (v === 3) {

        window.mpPlugin.meteorology().clearLayer()
      }

      this.options.source = SOURCE_LABEL[v] || ''

      this.change()
    },

    change() {

      this.options.source = SOURCE_LABEL[this.options.model] || ''

      this.$emit('change', this.options)
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
  .right-control {
    top: var(--panel-top, 6.25rem);
    right: var(--panel-gap, 1.25rem);
    position: absolute;
    z-index: 503;
    width: 10rem;

    .rc-box {
      margin-bottom: 1.25rem;
      border-radius: 4px;
      overflow: hidden;
      background: var(--panel-bg, rgba(0, 16, 30, 0.52));
      border: 1px solid rgba(0, 255, 246, 0.35);
      backdrop-filter: blur(8px);

      &:last-child {
        margin-bottom: 0;
      }

      &.hide {
        .rc-bd, .rc-mt, .rc-source {
          display: none;
        }
      }
    }

    .rc-title {
      height: 40px;
      text-align: center;
      line-height: 40px;
      color: #333;
      font-size: 16px;
      background: #00fff6;
      font-weight: bold;
      position: relative;
      cursor: pointer;

      .el-icon-d-arrow-left {
        position: absolute;
        right: 10px;
        top: 10px;
        transform: rotate(90deg);
      }
    }

    .rc-bd {
      padding: 15px 10px;
      color: #00fff6;
    }

    .rc-mt {
      height: 38px;
      line-height: 38px;
      text-align: center;
      color: #fff;
      background: rgba(0, 255, 246, .1);
      border-top: 1px solid rgba(0, 255, 246, .2);
      border-bottom: 1px solid rgba(0, 255, 246, .2);
    }

    .rc-source {
      margin-top: 8px;
      font-size: 12px;
      color: rgba(0, 255, 246, 0.85);
    }
  }
</style>
