<template>
  <header class="header">
    <span class="header-corner is-tl" aria-hidden="true"></span>
    <span class="header-corner is-tr" aria-hidden="true"></span>
    <span class="header-corner is-bl" aria-hidden="true"></span>
    <span class="header-corner is-br" aria-hidden="true"></span>
    <div class="header-brand">
      <span class="brand-mark" aria-hidden="true"></span>
      <h1 ref="logoRef"></h1>
    </div>

    <div class="header-nav-wrap">
      <button
        v-show="canScrollLeft"
        type="button"
        class="nav-scroll-btn is-left"
        aria-label="向左滑动菜单"
        @click="scrollNav(-1)"
      >
        <i class="el-icon-arrow-left"></i>
      </button>

      <nav ref="navRef" class="header-nav" aria-label="主导航" @scroll="updateScrollState">
        <button
          v-for="item in menu"
          :key="item.path"
          type="button"
          class="nav-item"
          :class="{ active: isActive(item.path) }"
          @click="menuClick(item.path)"
        >
          <i :class="navIcon(item)"></i>
          <span>{{ item.name }}</span>
        </button>
      </nav>

      <button
        v-show="canScrollRight"
        type="button"
        class="nav-scroll-btn is-right"
        aria-label="向右滑动菜单"
        @click="scrollNav(1)"
      >
        <i class="el-icon-arrow-right"></i>
      </button>
    </div>

    <div class="header-tools">
      <div class="header-time">
        <span v-if="nowTime.time" class="time-clock">{{ nowTime.time }}</span>
        <span v-if="nowTime.yml" class="time-date">{{ nowTime.yml }} 星期{{ week[nowTime.week] }}</span>
      </div>
      <div class="header-actions">
        <el-tooltip placement="bottom" content="刷新当前界面">
          <button type="button" class="action-btn" @click="refreshPage">
            <i class="el-icon-refresh-left"></i>
          </button>
        </el-tooltip>
        <el-tooltip placement="bottom" content="退出界面">
          <button type="button" class="action-btn is-danger" @click="logoutClick">
            <i class="el-icon-error"></i>
          </button>
        </el-tooltip>
      </div>
    </div>
  </header>
</template>

<script type="text/ecmascript-6">
import { formatDate } from '@/assets/js/common'
import AppService from '@/store/services/appService'
import { Message } from 'element-ui'

export default {
  data() {
    return {
      routeKey: '/',
      nowTime: {},
      timer: null,
      week: ['日', '一', '二', '三', '四', '五', '六'],
      menu: [],
      canScrollLeft: false,
      canScrollRight: false,
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.refreshMenus()
      this.init()
      this.updateScrollState()
    })
    window.addEventListener('resize', this.updateScrollState)
  },
  destroyed() {
    clearTimeout(this.timer)
    window.removeEventListener('resize', this.updateScrollState)
  },
  methods: {
    refreshMenus() {
      const title = window.portalConfig?.title || '水文综合服务平台'
      if (this.$refs.logoRef) {
        this.$refs.logoRef.innerHTML = title
      }
      document.title = title
      const backendMenus = window.userMenus
      if (backendMenus && backendMenus.length > 0) {

        this.menu = backendMenus
          .filter(m => m.path !== '/flood' && m.name !== '洪水淹没')
          .map(m => ({
            name: m.name,
            path: m.path,
            meta: m.meta || {}
          }))
        this.$nextTick(() => this.updateScrollState())
      }
    },
    navIcon(item) {
      const map = {
        '/index': 'el-icon-s-home',
        '/rain': 'el-icon-heavy-rain',
        '/water': 'el-icon-s-data',
        '/flood': 'el-icon-warning-outline',
        '/forecast': 'el-icon-s-flag',
        '/analysis': 'el-icon-data-analysis',
        '/single': 'el-icon-data-line',
        '/radar': 'el-icon-map-location',
      }
      return (item.meta && item.meta.icon) || map[item.path] || 'el-icon-menu'
    },
    updateScrollState() {
      const nav = this.$refs.navRef
      if (!nav) return
      this.canScrollLeft = nav.scrollLeft > 2
      this.canScrollRight = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2
    },
    scrollNav(direction) {
      const nav = this.$refs.navRef
      if (!nav) return
      const step = Math.max(240, nav.clientWidth * 0.7)
      nav.scrollBy({ left: direction * step, behavior: 'smooth' })
    },
    init() {
      this.pathCheck(this.$route)
      const auto = () => {
        const time = new Date()
        this.nowTime = {
          yml: formatDate(time, 'yyyy.MM.dd'),
          week: time.getDay(),
          time: formatDate(time, 'hh:mm:ss'),
        }
        this.timer = setTimeout(() => {
          auto()
        }, 1000)
      }
      auto()
    },
    refreshPage() {
      window.location.reload()
    },
    async logoutClick() {
      AppService.clearAll()
      Message.success('演示版无需登录，已刷新本地状态')
      window.location.reload()
    },
    menuClick(path) {
      if (!path || this.isActive(path)) return

      try {
        if (window.popBox && typeof window.popBox.close === 'function') {
          window.popBox.close()
        }
      } catch (e) {  }

      try { window.mpPlugin && window.mpPlugin.clearAll() } catch (e) {  }
      this.$router.push({ path }).catch(() => {})
    },
    isActive(path) {
      const current = this.routeKey === '/' ? '/index' : this.routeKey
      return path === current
    },
    pathCheck(r) {
      if (r.params.id) {
        let nr = r.path.split('/')
        nr = nr.length ? (nr[1] ? '/' + nr[1] : r.path) : r.path
        this.routeKey = nr
      } else {
        this.routeKey = r.path
      }
    },
  },
  watch: {
    $route(r) {
      this.pathCheck(r)

      if (!this.menu.length) {
        this.refreshMenus()
      }
    },
  },
}
</script>

<style type="text/scss" lang="scss" scoped>
.header {
  height: var(--header-h, 5rem);
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10050;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0 1rem 0 1.25rem;
  pointer-events: auto;

  background: linear-gradient(
    180deg,
    rgba(0, 22, 38, 0.88) 0%,
    rgba(0, 16, 30, 0.78) 100%
  );
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(0, 255, 246, 0.4);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
}

.header-corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border: 1px solid #00fff6;
  pointer-events: none;
  z-index: 2;

  &.is-tl {
    left: 0;
    top: 0;
    border-right: 0;
    border-bottom: 0;
  }

  &.is-tr {
    right: 0;
    top: 0;
    border-left: 0;
    border-bottom: 0;
  }

  &.is-bl {
    left: 0;
    bottom: 0;
    border-right: 0;
    border-top: 0;
  }

  &.is-br {
    right: 0;
    bottom: 0;
    border-left: 0;
    border-top: 0;
  }
}

.header-brand {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 28%;

  h1 {
    margin: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 1.25rem;
    line-height: 1.2;
    font-weight: 700;
    letter-spacing: 0.02em;
    white-space: nowrap;
    color: #fff;
    background-image: linear-gradient(180deg, #ffffff 28%, #7dfff8);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
}

.brand-mark {
  width: 0.25rem;
  height: 1.5rem;
  border-radius: 2px;
  flex-shrink: 0;
  background: #00fff6;
  box-shadow: 0 0 10px rgba(0, 255, 246, 0.75);
}

.header-nav-wrap {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.header-nav {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin: 0;
  padding: 3px;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: smooth;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }

  .nav-item:first-child { margin-left: auto; }
  .nav-item:last-child { margin-right: auto; }
}

.nav-scroll-btn {
  appearance: none;
  flex: 0 0 auto;
  width: 1.875rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(0, 255, 246, 0.35);
  border-radius: 6px;
  background: rgba(0, 20, 34, 0.85);
  color: #00fff6;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    background: rgba(0, 255, 246, 0.18);
    border-color: rgba(0, 255, 246, 0.75);
    box-shadow: 0 0 10px rgba(0, 255, 246, 0.3);
  }
  i { font-weight: 700; }
}

.nav-item {
  appearance: none;
  flex: 0 0 auto;
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(210, 255, 252, 0.78);
  font-size: 1.0625rem;
  line-height: 1;
  height: 2.5rem;
  padding: 0 0.9rem;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;

  i {
    font-size: 1.0625rem;
    opacity: 0.85;
    transition: opacity 0.2s ease, transform 0.2s ease;
  }

  &:hover {
    color: #fff;
    background: rgba(0, 255, 246, 0.1);
    border-color: rgba(0, 255, 246, 0.28);
    i { opacity: 1; transform: scale(1.08); }
  }

  &.active {
    color: #fff;
    font-weight: 700;
    border-color: rgba(0, 255, 246, 0.55);
    background: linear-gradient(180deg, rgba(0, 255, 246, 0.24), rgba(0, 255, 246, 0.05));
    box-shadow: 0 0 14px rgba(0, 255, 246, 0.22);

    i { opacity: 1; color: #7dfff8; }
    &::after {
      content: '';
      position: absolute;
      left: 18%;
      right: 18%;
      bottom: 0;
      height: 2px;
      border-radius: 2px;
      background: #00fff6;
      box-shadow: 0 0 8px #00fff6;
    }
  }
}

.header-tools {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 0 0 auto;
  margin-left: auto;
  padding-left: 0.75rem;
}

.header-time {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  color: #00fff6;
  line-height: 1;
  white-space: nowrap;
}

.time-clock {
  font-family: 'hb-digit', 'Arial', sans-serif;
  font-size: 1.125rem;
}

.time-date {
  font-size: 0.75rem;
  letter-spacing: 0.02em;
  opacity: 0.85;
}

.header-actions {
  display: flex;
  align-items: center;
}

.action-btn {
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  font-size: 1.125rem;
  color: #35cc4b;

  &.is-danger {
    color: #fc635e;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
}
</style>
