/**
 * 降雨预报面板/图表数据适配：统一使用后端 forecast 包接口（/forecast/objects、/forecast/single/scenarios）。
 * 不再使用模拟的 dangerArea/mean 接口。
 */
import forecastApi from './index'
import baseApi from '../base'

function unwrap(res) {
  if (!res) return null
  return res.result !== undefined ? res.result : res
}

function toList(res) {
  const data = unwrap(res)
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.records)) return data.records
  return []
}

function avg(list) {
  if (!list.length) return 0
  const sum = list.reduce((s, v) => s + (Number(v) || 0), 0)
  return Number((sum / list.length).toFixed(1))
}

function toMean(rainfall) {
  const rain = Array.isArray(rainfall) ? rainfall : []
  return [
    avg(rain.slice(0, 2)),
    avg(rain.slice(2, 4)),
    avg(rain.slice(4, 6))
  ]
}

async function loadStationCoordMap() {
  const [sh, swz] = await Promise.all([
    baseApi.getShList({}).catch(() => null),
    baseApi.getSwzList({}).catch(() => null)
  ])
  const map = {}
  toList(sh).concat(toList(swz)).forEach(s => {
    if (s && s.stcd) map[s.stcd] = s
  })
  return map
}

async function resolveStcd(obj) {
  const rel = await forecastApi.getPlanRelStation({ objectsId: obj.id }).then(toList).catch(() => [])
  if (rel.length && rel[0].stcd) return rel[0].stcd
  return obj.stcd || obj.id
}

async function loadLatestScenario(stcd) {
  const list = toList(await forecastApi.listRainfallScenarios({ stcd, limit: 5 }).catch(() => null))
  if (!list.length) return null
  const detail = unwrap(await forecastApi.getRainfallScenario(list[0].id).catch(() => null))
  return detail || null
}

/** 按预报对象生成区域降雨预报列表（mean: [现在, 1小时, 2小时]） */
export async function fetchRainForecastAreas({ maxObjects = 30 } = {}) {
  const objects = toList(await forecastApi.fcstObjectsList({}).catch(() => null)).slice(0, maxObjects)
  if (!objects.length) return []
  const coordMap = await loadStationCoordMap()
  const rows = await Promise.all(objects.map(async obj => {
    try {
      const stcd = await resolveStcd(obj)
      const scenario = await loadLatestScenario(stcd)
      if (!scenario || !Array.isArray(scenario.rainfall) || !scenario.rainfall.length) return null
      const coord = coordMap[stcd] || {}
      return {
        id: obj.id,
        stcd,
        dangerAreaName: obj.name || coord.stnm || stcd,
        x: coord.lgtd != null ? Number(coord.lgtd) : null,
        y: coord.lttd != null ? Number(coord.lttd) : null,
        mean: toMean(scenario.rainfall),
        rainfall: scenario.rainfall,
        startTime: scenario.startTime
      }
    } catch (e) {
      return null
    }
  }))
  return rows.filter(Boolean)
}

/** 单个预报对象/危险区的预报雨量过程（rtList 实测留空，futureList 来自 forecast 雨量情景） */
export async function fetchRainForecastProcess({ dangerAreaId, stcd } = {}) {
  let targetStcd = stcd
  if (!targetStcd && dangerAreaId) {
    const objects = toList(await forecastApi.fcstObjectsList({}).catch(() => null))
    const obj = objects.find(o => String(o.id) === String(dangerAreaId) || o.name === dangerAreaId) || { id: dangerAreaId }
    targetStcd = await resolveStcd(obj)
  }
  if (!targetStcd) return { rtList: [], futureList: [] }
  const scenario = await loadLatestScenario(targetStcd)
  if (!scenario || !Array.isArray(scenario.rainfall)) return { rtList: [], futureList: [] }
  const baseMs = scenario.startTime ? Date.parse(scenario.startTime) : Date.now()
  const futureList = scenario.rainfall.map((drp, i) => ({
    tm: new Date(baseMs + (i + 1) * 3600 * 1000).toISOString(),
    drp: Number(drp) || 0
  }))
  return { rtList: [], futureList }
}
