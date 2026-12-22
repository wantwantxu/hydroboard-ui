<template>
  <div class="right-control">

    <div class="rc-box bg-com" :class="{'hide':box2}">
      <div class="rc-title" @click="toggle('box2')">
        <span class="rc-title-text">模式预报</span>
        <button class="rc-collapse" type="button" :title="box2 ? '展开面板' : '收起面板'" @click.stop="toggle('box2')">
          <i class="el-icon-arrow-up" :class="{'is-open':box2}"></i>
        </button>
      </div>
      <transition name="rc-fold">
        <div class="rc-body" v-show="!box2">
          <div class="rc-mt">预报模式</div>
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
      </transition>
      <div class="bg-border"/>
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
    width: 12.75rem;
    box-sizing: border-box;

    .rc-box {
      padding: 12px;
      box-sizing: border-box;
      transition: padding 0.32s cubic-bezier(0.4, 0, 0.2, 1);

      &.hide {
        padding-bottom: 12px;
      }
    }

    .rc-title {
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      position: relative;
      padding: 0 4px;
      box-sizing: border-box;
      color: #00fff6;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.04em;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;

      .rc-title-text {
        white-space: nowrap;
      }

      .rc-collapse {
        flex: 0 0 26px;
        width: 26px;
        height: 26px;
        padding: 0;
        border: 1px solid rgba(0, 255, 246, 0.35);
        border-radius: 50%;
        background: rgba(0, 255, 246, 0.08);
        color: rgba(0, 255, 246, 0.85);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        outline: none;
        transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;

        i {
          font-size: 12px;
          font-weight: 700;
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        &.is-open i {
          transform: rotate(180deg);
        }

        &:hover {
          background: rgba(0, 255, 246, 0.22);
          border-color: #00fff6;
          color: #fff;
        }
      }
    }

    .rc-fold-enter-active,
    .rc-fold-leave-active {
      transition: opacity 0.28s ease, max-height 0.32s cubic-bezier(0.4, 0, 0.2, 1);
      overflow: hidden;
      max-height: 520px;
    }

    .rc-fold-enter,
    .rc-fold-leave-to {
      opacity: 0;
      max-height: 0;
    }

    .rc-mt {
      height: 30px;
      line-height: 30px;
      padding-left: 8px;
      margin-top: 8px;
      color: #cfefff;
      font-size: 13px;
      font-weight: 600;
      border-left: 3px solid #00fff6;
      background: rgba(0, 255, 246, .08);
    }

    .rc-bd {
      padding: 8px 2px 2px;
      color: #00fff6;

      ::v-deep .el-radio-group {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        width: 100%;
      }

      ::v-deep .el-radio {
        margin-right: 0;
        margin-bottom: 8px;
        color: #d4f7ff;
        font-size: 13px;
        line-height: 22px;

        &:last-child {
          margin-bottom: 0;
        }

        .el-radio__label {
          font-size: 13px;
        }

        .el-radio__inner {
          border-color: rgba(0, 255, 246, 0.55);
          background: rgba(0, 255, 246, 0.06);
        }

        &.is-checked {
          .el-radio__label {
            color: #00fff6;
          }
          .el-radio__inner {
            border-color: #00fff6;
            background: #00fff6;
            &:after {
              background: #03212b;
            }
          }
        }
      }

      ::v-deep .el-checkbox {
        color: #d4f7ff;
        font-size: 13px;

        .el-checkbox__input.is-checked .el-checkbox__inner {
          background: #00fff6;
          border-color: #00fff6;
          &:after {
            border-color: #03212b;
          }
        }
        .el-checkbox__input.is-checked + .el-checkbox__label {
          color: #00fff6;
        }
        .el-checkbox__inner {
          border-color: rgba(0, 255, 246, 0.55);
          background: rgba(0, 255, 246, 0.06);
        }
      }
    }

    .rc-source {
      margin-top: 6px;
      font-size: 11px;
      color: rgba(0, 255, 246, 0.72);
    }
  }
</style>
