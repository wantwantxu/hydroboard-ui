import Api from '@/api'
import { DEMO_DICTS, DEMO_PORTAL_CONFIG } from '@/mock/data/portal'

const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false'

const state = {
  dicts: [],
  portalConfig: {}
}

const mutations = {
  SET_DICTS(state, dicts) {
    state.dicts = dicts
    window.dicts = dicts

    window.dict = dicts
    localStorage.setItem('dict', JSON.stringify(dicts))
  },
  SET_PORTAL_CONFIG(state, config) {
    state.portalConfig = config || {}
    window.portalConfig = state.portalConfig
    localStorage.setItem('portalConfig', JSON.stringify(state.portalConfig))
  }
}

const actions = {
  async getDictList({ commit }) {
    try {
      const dictRes = await Api.listDict()
      commit('SET_DICTS', dictRes.result || dictRes.data || dictRes || {})
    } catch (e) {
      if (!USE_MOCK) throw e
      commit('SET_DICTS', DEMO_DICTS)
    }
  },
  async getPortalConfig({ commit }) {
    try {
      const res = await Api.getPortalConfig()
      commit('SET_PORTAL_CONFIG', res.result || res.data || res || {})
    } catch (e) {
      if (!USE_MOCK) throw e
      commit('SET_PORTAL_CONFIG', DEMO_PORTAL_CONFIG)
    }
  }
}

const getters = {
  dicts: state => {
    if (state.dicts && Object.keys(state.dicts).length > 0) {
      return state.dicts
    }
    const local = localStorage.getItem('dict')
    if (local) {
      try {
        const parsed = JSON.parse(local)
        state.dicts = parsed
        return parsed
      } catch (e) {
        return USE_MOCK ? DEMO_DICTS : {}
      }
    }
    return state.dicts
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions,
  getters
}
