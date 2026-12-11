

import pageHome from '../pages/home/index.vue'
import pageCockpit from '../pages/cockpit/index.vue'
import pageWarning from '../pages/warning/index.vue'
import pageRainfall from '../pages/rainfall/index.vue'
import pageWater from '../pages/water/index.vue'
import pageRadar from '../pages/radar/index.vue'
import pageSingle from '../pages/single/index.vue'
import pageForecast from '../pages/forecast/index.vue'
import pageAnalysis from '../pages/analysis/index.vue'
import pageLogin from '../pages/login/index.vue'
import Vue from 'vue'
import Router from 'vue-router'

Vue.use(Router)

const router = new Router({
  mode: 'history',
  linkActiveClass: 'active',
  linkExactActiveClass: '',
  routes: [
    {
      path: '/login',
      component: pageLogin
    },
    {
      path: '/',
      component: pageHome
    },
    {
      path: '/index',
      component: pageHome
    },
    {
      path: '/cockpit',
      component: pageCockpit
    },
    {
      path: '/warning',
      component: pageWarning
    },
    {
      path: '/rainfall',
      component: pageRainfall
    },
    {
      path: '/water',
      component: pageWater
    },
    {
      path: '/radar',
      component: pageRadar
    },
    {
      path: '/single',
      component: pageSingle
    },
    {
      path: '/forecast',
      component: pageForecast
    },
    {
      path: '/analysis',
      component: pageAnalysis
    },
    {
      path: '/flood',
      redirect: '/index'
    }
  ]
})

export default router
