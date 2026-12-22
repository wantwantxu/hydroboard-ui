<template>
  <div class="title-box" :class="{ second: second, open: open }">
    <h2>{{ title }}</h2>
    <button
      v-if="isVariable"
      class="title-arrow"
      type="button"
      :title="open ? '展开面板' : '收起面板'"
      :tabindex="open ? 0 : -1"
      @click.stop="change"
    >
      <i class="el-icon-arrow-right"></i>
    </button>
  </div>
</template>

<script type="text/ecmascript-6">
export default {
  inject: {
    getAreaPanelMin: { default: null }
  },
  props: {
    title: {
      type: String,
      default() {
        return '标题'
      }
    },
    second: {
      type: Boolean,
      default() {
        return false
      }
    },
    isVariable: {
      type: Boolean,
      default() {
        return false
      }
    },

    collapsed: {
      type: Boolean,
      default: undefined
    }
  },
  data() {
    return {
      open: false
    }
  },
  watch: {
    collapsed: {
      immediate: true,
      handler(v) {
        if (typeof v === 'boolean') {
          this.open = v
        }
      }
    }
  },
  created() {
    if (typeof this.getAreaPanelMin === 'function' && typeof this.collapsed !== 'boolean') {
      this.$watch(
        () => this.getAreaPanelMin(),
        (v) => { this.open = !!v },
        { immediate: true }
      )
    }
  },
  methods: {
    change() {
      this.open = !this.open
      this.$emit('change', this.open)
    },
    toMax() {
      this.$emit('change', 'max')
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.title-box {
  position: relative;
  width: 100%;
  height: 40px;
  box-sizing: border-box;
  padding: 0 42px;
  display: flex;
  align-items: center;
  justify-content: center;

  h2 {
    margin: 0;
    padding: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 1.125rem;
    line-height: 1.4;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #fff;
    border: 0;
    border-radius: 0;
    background: transparent;
  }

  &.second {
    h2 {
      color: #00fff6;
    }
  }

  .title-arrow {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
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

    &:hover {
      background: rgba(0, 255, 246, 0.22);
      border-color: #00fff6;
      color: #fff;
    }
  }

  &.open {
    .title-arrow i {
      transform: rotate(180deg);
    }
  }
}
</style>
