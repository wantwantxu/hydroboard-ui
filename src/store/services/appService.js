import store from '../index'
import Api from '@/api'
import { getToken, removeToken, removeAllCookies } from '@/utils/token'

const MENU_PATH_ALIASES = {
  '/': '/index',
  '/sl323/striver': '/water',
  '/sl323/stpptn': '/rainfall',
  '/sl323/strsvr': '/water'
}

const VALID_ROUTES = new Set([
  '/index',
  '/cockpit',
  '/warning',
  '/rainfall',
  '/water',
  '/radar',
  '/single',
  '/forecast',
  '/analysis'
])

let initialization = null

function unwrap(response) {
  return (response && (response.result || response.data)) || response || {}
}

function normalizeMenuPath(path) {
  if (!path) return ''
  const cleanPath = String(path).split('?')[0]
  return MENU_PATH_ALIASES[cleanPath] || cleanPath
}

function clearPortalState() {
  store.commit('menu/SET_MENUS', [])
  store.commit('dict/SET_DICTS', {})
  store.commit('dict/SET_PORTAL_CONFIG', {})
  window.userMenus = []
  window.layerTree = []
  window.baseLayers = []
  window.portalConfig = {}
  window.dicts = {}
  window.dict = {}
}

function resetInitialization() {
  initialization = null
}

export default {
  clearAll() {
    removeAllCookies()
    removeToken()
    localStorage.removeItem('dict')
    localStorage.removeItem('portalConfig')
    clearPortalState()
    store.dispatch('auth/completeAuth', false)
    resetInitialization()
  },

  getUserInfo() {
    return store.getters['user/userInfo'] || {}
  },

  getMenus() {
    return store.getters['menu/menus'] || []
  },

  getMenuItems() {
    const items = []
    const seen = new Set()
    const visit = (menus) => {
      ;(menus || []).forEach((menu) => {
        const hidden = menu.isShow === 0 || menu.isShow === '0' || menu.isShow === false
        if (!hidden) {
          const path = normalizeMenuPath(menu.path)
          if (path && VALID_ROUTES.has(path) && !seen.has(path)) {
            seen.add(path)
            items.push({
              id: menu.id,
              name: menu.name,
              path,
              icon: menu.icon,
              permission: menu.permission,
              meta: { icon: menu.icon }
            })
          }
        }
        if (Array.isArray(menu.children) && menu.children.length) visit(menu.children)
      })
    }
    visit(this.getMenus())
    return items
  },

  getFirstMenuPath() {
    const menus = this.getMenuItems()
    return menus.length ? menus[0].path : '/index'
  },

  isPathAllowed(path) {
    const normalized = normalizeMenuPath(path)
    if (normalized === '/index') return true
    return this.getMenuItems().some((item) => item.path === normalized)
  },

  getDict(dictKey) {
    const dicts = store.getters['dict/dicts'] || {}
    return dicts[dictKey] || []
  },

  getAllDicts() {
    const dicts = store.getters['dict/dicts'] || {}
    if (!dicts || !Object.keys(dicts).length) {
      return store.dispatch('dict/getDictList').then(() => this.applyPortalConfigToDicts())
    }
    return Promise.resolve(this.applyPortalConfigToDicts())
  },

  applyPortalConfigToDicts() {
    const dicts = store.getters['dict/dicts'] || {}
    const portalConfig = window.portalConfig || {}
    const merged = { ...dicts }
    Object.keys(portalConfig).forEach((key) => {
      if (merged[key] === undefined) {
        merged[key] = [{ value: portalConfig[key] }]
      }
    })
    if (!merged.wmsServices || !merged.wmsServices.length) {
      merged.wmsServices = [{ value: '{"ip":"/api","loadAreaServices":"","floodIP":"","gaoQingIP":""}' }]
    }
    if (!merged.imageBounds || !merged.imageBounds.length) {
      merged.imageBounds = [{ value: '[[30.95, 103.70], [30.30, 104.45]]' }]
    }
    window.dicts = Object.freeze(merged)
    window.dict = window.dicts
    return merged
  },

  getPortalConfig() {
    const config = store.state.dict.portalConfig || {}
    window.portalConfig = config
    return config
  },

  getPortalConfigValue(key, defaultValue) {
    const value = this.getPortalConfig()[key]
    return value === undefined || value === null || value === '' ? defaultValue : value
  },

  async loadPortalData() {
    const portalRaw = await Api.portalInit()
    const portalData = unwrap(portalRaw)

    if (portalData.userInfo) {
      store.commit('user/SET_USER_INFO', portalData.userInfo)
    }

    store.commit('menu/SET_MENUS', portalData.menus || [])
    window.userPermissions = portalData.permissions || []
    window.layerTree = portalData.layerTree || []
    store.commit('dict/SET_PORTAL_CONFIG', portalData.portalConfig || {})
    window.baseLayers = portalData.baseLayers || []

    return portalData
  },

  async initializeAuth() {
    if (initialization) return initialization

    initialization = (async () => {
      if (!getToken()) {
        store.dispatch('auth/completeAuth', false)
        return false
      }

      try {
        await store.dispatch('user/getUserInfo')
        await this.loadPortalData()
        try {
          await this.getAllDicts()
        } catch (error) {
          console.error('字典加载失败，已降级为空字典', error)
          this.applyPortalConfigToDicts()
        }
        store.dispatch('auth/completeAuth', true)
        return true
      } catch (error) {
        console.error('门户初始化失败', error)
        this.clearAll()
        return false
      }
    })()

    return initialization
  },

  async login(credentials) {
    try {
      await store.dispatch('user/login', credentials)
      await this.loadPortalData()
      try {
        await this.getAllDicts()
      } catch (error) {
        console.error('字典加载失败，已降级为空字典', error)
        this.applyPortalConfigToDicts()
      }
      store.dispatch('auth/completeAuth', true)
      initialization = Promise.resolve(true)
      return this.getUserInfo()
    } catch (error) {
      this.clearAll()
      throw error
    }
  },

  async logout() {
    try {
      await store.dispatch('user/logout')
    } finally {
      this.clearAll()
    }
  },

  async initDevApp() {
    return this.initializeAuth()
  },

  async initApp() {
    return this.initializeAuth()
  }
}
