import Api from '@/api'
import { getToken, setToken, removeToken } from '@/utils/token'

const state = {
  token: getToken() || '',
  userInfo: {}
}

const mutations = {
  SET_TOKEN(state, token) {
    state.token = token || ''
    if (token) {
      setToken(token)
    } else {
      removeToken()
    }
  },
  SET_USER_INFO(state, userInfo) {
    state.userInfo = userInfo || {}
  }
}

const actions = {
  async login({ commit }, credentials) {
    const response = await Api.login(credentials)
    const payload = response.result || response.data || response
    const token = payload.token || payload.accessToken || payload.access_token
    if (!token) {
      throw new Error('登录接口未返回有效令牌')
    }
    commit('SET_TOKEN', token)
    return payload
  },
  async getUserInfo({ commit }) {
    const response = await Api.listLoginUserInfo()
    const userInfo = response.result || response.data || response
    commit('SET_USER_INFO', userInfo)
    return userInfo
  },
  async logout({ commit }) {
    try {
      await Api.logout()
    } finally {
      commit('SET_TOKEN', '')
      commit('SET_USER_INFO', {})
    }
  }
}

const getters = {
  token: state => state.token,
  userInfo: state => state.userInfo
}

export default {
  namespaced: true,
  state,
  mutations,
  actions,
  getters
}
