import router from './router'
import store from './store'
import appService from '@/store/services/appService'
import { getToken } from '@/utils/token'

router.onError((err) => {
  window.__trace = window.__trace || []
  window.__trace.push('router:error:' + (err && (err.message || err)))
})

router.afterEach((to) => {
  window.__trace = window.__trace || []
  window.__trace.push('router:afterEach:' + to.path + ' matched=' + to.matched.length)
})

router.beforeEach(async (to, from, next) => {
  if (to.path === '/login') {
    if (getToken() && await appService.initializeAuth()) {
      return next(appService.getFirstMenuPath())
    }
    store.dispatch('auth/completeAuth', false)
    return next()
  }

  if (!getToken()) {
    store.dispatch('auth/completeAuth', false)
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  const authenticated = await appService.initializeAuth()
  if (!authenticated) {
    store.dispatch('auth/completeAuth', false)
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  if (!appService.isPathAllowed(to.path)) {
    return next(appService.getFirstMenuPath())
  }

  next()
})
