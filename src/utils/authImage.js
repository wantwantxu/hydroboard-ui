import { getToken } from '@/utils/token'

export async function loadAuthImage(url) {
  const token = getToken()
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  const res = await fetch(url, { headers })
  if (!res.ok) {
    throw new Error('预报图加载失败：HTTP ' + res.status)
  }
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}
