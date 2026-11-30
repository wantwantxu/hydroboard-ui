<template>
  <div class="wrapper">
    <login-page v-if="!authCompleted || !authSuccess" />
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
    },
    data() {
      return {
      }
    },
    created() {
      console.log('初始化app', this.authSuccess)
      console.log('初始化app', this.authSuccess)
    }
  }

</script>

<style type="text/scss" lang="scss" scoped>
</style>
