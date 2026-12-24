import store from '@/store'

function currentUser() {
  return (store.getters && store.getters['user/userInfo']) || store.state.user.userInfo || {}
}

export function getUserRole() {
  const info = currentUser()
  return info.roleName || info.username || ''
}

export function isSuperAdmin() {
  const info = currentUser()
  return info.dataScope === 'ALL' || info.roleId === 'role_admin'
}

export function getPermissions() {
  return window.userPermissions || []
}

export function hasPermission(code) {
  if (!code) return true
  if (isSuperAdmin()) return true
  return getPermissions().indexOf(code) >= 0
}

export function filterMenuByRole(menuList) {
  return Array.isArray(menuList) ? menuList : []
}

export function filterLayersByRole(layerList) {
  return Array.isArray(layerList) ? layerList : []
}
