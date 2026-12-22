<template>
  <div class="wrapper">
    <div v-if="!authCompleted" class="app-boot">
      <i class="el-icon-loading boot-spinner"></i>
      <span class="boot-text">加载中…</span>
    </div>
    <login-page v-else-if="!authSuccess" />
    <template v-else>
      <keep-alive>
        <map-area/>
      </keep-alive>
      <router-view/>
    </template>
  </div>
</template>

<script>
import mapArea from '@/components/map/leaflet'
import loginPage from '@/pages/login/index.vue'
import { mapState } from 'vuex'

  export default {
    name: 'App',
    components: {
      mapArea,
      loginPage
    },
    computed: {
      ...mapState('auth', [
        'authCompleted',
        'authSuccess'
      ])
    }
  }

</script>

<style type="text/scss" lang="scss" scoped>
.app-boot {
  position: fixed;
  inset: 0;
  z-index: 20000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: #f5f7fa;
  color: #64748b;
  font-size: 13px;
}

.boot-spinner {
  font-size: 28px;
  color: #2563eb;
}

.boot-text {
  letter-spacing: 0.04em;
}
</style>
