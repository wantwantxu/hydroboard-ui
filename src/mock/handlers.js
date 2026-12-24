import { getPortalInitPayload, DEMO_DICTS, DEMO_PORTAL_CONFIG, DEMO_USER } from './data/portal'
import {
  listStations,
  getStationDetail,
  listRainLatest,
  listRainTop,
  listBeyondRain,
  listRiverLatest,
  listRsvrLatest,
  listWaterLatest,
  listHistorySeries,
  listExceedRiver,
  listExceedRsvr
} from './data/stations'
import {
  listHydroStatReport,
  listHydroStatExtreme,
  listHydroStatHourly,
  listHydroRealtime,
  listHydroStationStat,
  listHydroMultiReport,
  listHydroLatest,
  listHydroFsltdCheck,
  listHydroStorage,
  listHydroPeriodRows,
  listHydroAverage,
  listHydroFloodVolume,
  listHydroCompare
} from './data/hydroStat'
import {
  listDangerAreaForecast,
  listXyRainSeries,
  listXyRainMinuteSeries,
  mockGeocoder,
  listFcstObjects,
  listFcstModels,
  listFcstPlans,
  listFcstPlanResults,
  listFcstObjectsGeom
} from './data/forecast'

function ok(result) {
  return {
    code: 200,
    msg: 'success',
    message: 'success',
    result,

    data: result
  }
}

function parseParams(config) {
  const params = { ...(config.params || {}) }
  if (typeof config.data === 'string' && config.data) {
    try {
      const sp = new URLSearchParams(config.data)
      sp.forEach((v, k) => { params[k] = v })
    } catch (e) {  }
  } else if (config.data && typeof config.data === 'object') {
    Object.assign(params, config.data)
  }
  return params
}

function match(url, pattern) {
  return url.includes(pattern)
}


export function resolveMockResponse(config) {
  const url = String(config.url || '')
  const method = String(config.method || 'get').toLowerCase()
  const params = parseParams(config)


  if (match(url, '/sysPortal/init') || match(url, '/sys/sysPortal/init')) return ok(getPortalInitPayload())
  if (match(url, '/sysDict/listDict') || match(url, '/sys/sysDict/listDict')) return ok(DEMO_DICTS)
  if (match(url, '/portalConfig/getBySystem')) return ok(DEMO_PORTAL_CONFIG)
  if (match(url, '/sysUser/info') || match(url, '/sys/sysUser/info')) return ok(DEMO_USER)
  if (match(url, '/auth/login') || match(url, '/sys/sysUser/login')) {
    return ok({ token: 'demo-token', accessToken: 'demo-token', tokenType: 'Bearer', expiresIn: 86400 })
  }
  if (match(url, '/auth/logout') || match(url, '/oauth/token/')) return ok(true)


  if (match(url, '/stPptnR/getLatestRain') || match(url, '/stPptnR/listLatestInstantRain')) {
    return ok(listRainLatest(params.sttpList))
  }
  if (match(url, '/stPptnR/listTopRainStation') || match(url, '/stats/rainfall/getTopRainStations')) return ok(listRainTop())
  if (match(url, '/stats/rainfall/listAreaRainfall')) {
    const dim = params.dim || 'addvcd'
    const areaMap = {
      addvcd: [
        { name: '示范市', dim: 'addvcd', drp: 36.5 },
        { name: '青云区', dim: 'addvcd', drp: 42.1 },
        { name: '锦江县', dim: 'addvcd', drp: 28.8 },
        { name: '望川县', dim: 'addvcd', drp: 31.4 },
        { name: '飞霞区', dim: 'addvcd', drp: 25.6 }
      ],
      rvnm: [
        { name: '青云河', dim: 'rvnm', drp: 41.2 },
        { name: '锦江', dim: 'rvnm', drp: 33.5 },
        { name: '澄江', dim: 'rvnm', drp: 27.9 },
        { name: '清河', dim: 'rvnm', drp: 22.4 },
        { name: '白鹭河', dim: 'rvnm', drp: 18.7 }
      ],
      basin: [
        { name: '青云河流域', dim: 'basin', drp: 39.6 },
        { name: '锦江流域', dim: 'basin', drp: 34.1 },
        { name: '中游示范流域', dim: 'basin', drp: 45.0 },
        { name: '下游联防区', dim: 'basin', drp: 29.3 }
      ]
    }
    return ok(areaMap[dim] || areaMap.addvcd)
  }
  if (match(url, '/stats/hydro/report')) return ok(listHydroStatReport(params))
  if (match(url, '/stats/hydro/extreme')) return ok(listHydroStatExtreme(params))
  if (match(url, '/stats/hydro/hourly')) return ok(listHydroStatHourly(params))
  if (match(url, '/stats/hydro/realtime')) return ok(listHydroRealtime(params))
  if (match(url, '/stats/hydro/station')) return ok(listHydroStationStat(params))
  if (match(url, '/stats/hydro/multi')) return ok(listHydroMultiReport(params))
  if (match(url, '/stats/hydro/latest')) return ok(listHydroLatest(params))
  if (match(url, '/stats/hydro/fsltd')) return ok(listHydroFsltdCheck(params))
  if (match(url, '/stats/hydro/storage')) return ok(listHydroStorage(params))
  if (match(url, '/stats/hydro/period')) return ok(listHydroPeriodRows(params))
  if (match(url, '/stats/hydro/average')) return ok(listHydroAverage(params))
  if (match(url, '/stats/hydro/flood')) return ok(listHydroFloodVolume(params))
  if (match(url, '/stats/hydro/compare')) return ok(listHydroCompare(params))
  if (match(url, '/stPptnR/listTopBeyondStation')) return ok(listBeyondRain())
  if (match(url, '/stPptnR/countExceedingThreshold')) return ok(listBeyondRain().length)
  if (match(url, '/stPptnR/listRainRecords')) return ok(listHistorySeries(2, 1).map((p) => ({ ...p, stcd: params.stcd || 'DEMO001', stnm: '青云站' })))


  if (match(url, '/duty/warn/log/listPage')) {
    const stations = listStations().slice(0, 4)
    const records = stations.map((s, i) => ({
      id: 9201 + i,
      stcd: s.stcd,
      stnm: s.stnm,
      warnType: i % 2 === 0 ? '水位超警戒' : '1小时雨量超警',
      warnLevel: (i % 3) + 1,
      rtValue: 12.5,
      triggerValue: 12.5,
      thresholdValue: 10.0,
      unit: i % 2 === 0 ? 'm' : 'mm',
      triggerTime: new Date(Date.now() - i * 15 * 60000).toISOString(),
      handleStatus: i === 3 ? '已办结' : '未确认',
      lgtd: s.lgtd || 104.06,
      lttd: s.lttd || 30.68,
      bsnm: s.bsnm || '',
      addvnm: s.addvnm || ''
    }))
    return ok({ records, total: records.length })
  }
  if (match(url, '/duty/warn/log/updateHandleStatus')) return ok(1)
  if (match(url, '/duty/warn/log/')) return ok({ records: [], total: 0, list: [] })
  if (match(url, '/threshold/') && String(url).includes('/list')) return ok([])
  if (match(url, '/notify/dutySchedule/listDutyPersonnel')) {
    return ok([
      { id: 9101, personnelName: '王建华', personnelTel: '13907110001', dutyRole: '带班领导' },
      { id: 9102, personnelName: '李明轩', personnelTel: '13907110002', dutyRole: '主班' },
      { id: 9103, personnelName: '赵倩', personnelTel: '13907110003', dutyRole: '副班' }
    ])
  }
  if (match(url, '/reservoir/getOne') || match(url, '/ssReservoir/getOne')) {
    return ok({ stcd: params.stcd || 'DEMO009', stnm: '云梦水库', fsltdz: 68, dsflz: 75 })
  }

  if (match(url, '/stStbprpB/list')) return ok(listStations(params.sttpList))
  if (match(url, '/stStbprpB/get')) {
    return ok(getStationDetail(params.stcd))
  }
  if (match(url, '/water/listLatest')) {
    const types = [].concat(params.sttpList || []).flatMap((v) => String(v).split(',')).map((s) => s.trim()).filter(Boolean)
    const all = listWaterLatest()
    return ok(types.length ? all.filter((s) => types.includes(s.sttp)) : all)
  }
  if (match(url, '/stRiverR/listLatestWaterByStation')) {
    const types = [].concat(params.sttpList || []).flatMap((v) => String(v).split(',')).map((s) => s.trim()).filter(Boolean)
    const all = listRiverLatest()
    return ok(types.length ? all.filter((s) => types.includes(s.sttp)) : all)
  }
  if (match(url, '/stRsvrR/listLatestWaterByStation')) return ok(listRsvrLatest())
  if (match(url, '/stRiverR/listHistoricalData')) return ok(listHistorySeries(5.2, 0.4))
  if (match(url, '/stRsvrR/listHistoricalData')) return ok(listHistorySeries(58, 1.2))

  if (match(url, '/stRvfcchB/list')) {
    return ok([{ stcd: params.stcd || 'DEMO006', wrz: 7.5, grz: 8.8, hlz: 4.2 }])
  }
  if (match(url, '/stRsvrfcchB/list') || match(url, '/stRsvrfsrB/list')) {
    return ok([{ stcd: params.stcd || 'DEMO009', fsltdz: 68, dsflz: 75, normz: 62 }])
  }
  if (match(url, '/stZvarlB/list')) {
    return ok([{ stcd: params.stcd || 'DEMO009', rz: 60, w: 3200 }])
  }
  if (match(url, '/stZvarlB/getW')) return ok({ w: 3200, rz: 60 })
  if (match(url, '/waterLevelCalculation/getStationMinMaxValue')) {
    return ok({ minZ: 4.0, maxZ: 9.2, minQ: 10, maxQ: 900 })
  }


  if (match(url, '/stats/river/listExceedWarning')) return ok(listExceedRiver())
  if (match(url, '/stats/river/listExceedGuarantee')) return ok([])
  if (match(url, '/stats/rsvr/listExceedFloodLimit')) return ok(listExceedRsvr())
  if (match(url, '/stats/rsvr/listExceedCheckLevel')) return ok([])


  if (match(url, '/dangerArea/info/list')) return ok(listDangerAreaForecast())
  if (match(url, '/dangerArea/warn/list')) return ok([])


  if (String(url).includes('/forecast/single/scenarios/')) {
    const startTime = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 19)
    const rainfall = Array.from({ length: 72 }, (_, i) => Number(Math.max(0, 3 * Math.exp(-Math.pow((i - 6) / 4, 2)) + 0.4 * Math.sin(i / 3)).toFixed(2)))
    return ok({ id: 9001, stcd: params.stcd || 'DEMO001', scenarioName: '模拟降雨情景', startTime, hours: 72, rainfall })
  }
  if (match(url, '/forecast/single/scenarios')) {
    const startTime = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 19)
    return ok([{ id: 9001, stcd: params.stcd || 'DEMO001', scenarioName: '模拟降雨情景', startTime, hours: 72 }])
  }
  if (match(url, '/forecast/objects/list')) return ok(listFcstObjects())
  if (match(url, '/forecast/model/list')) return ok(listFcstModels())
  if (match(url, '/forecast/objects/boundary/list')) return ok(listFcstObjectsGeom(params))
  if (match(url, '/forecast/plan/listByModelId') || match(url, '/forecast/plan/list')) return ok(listFcstPlans(params))
  if (match(url, '/forecast/planResults/list')) return ok(listFcstPlanResults(params))
  if (match(url, '/forecast/planRelStation/') || match(url, '/forecast/planParams/') ||
      match(url, '/forecast/model/params/') || match(url, '/forecast/reachRel/') ||
      match(url, '/forecast/paramsCalibration') || match(url, '/forecast/unitHydrograph/') ||
      match(url, '/forecast/pr/') || match(url, '/forecast/peakLagTime/') || match(url, '/forecast/riverNet/')) {
    return ok([])
  }
  if (match(url, '/forecast/') && (method === 'post' || method === 'put' || method === 'delete' || method === 'del')) {
    return ok(true)
  }


  if (match(url, 'listFeatureXyRainMinute') || match(url, '/listFeatureXyRainMinute')) {
    return ok(listXyRainMinuteSeries(params.hour || 3))
  }
  if (match(url, 'listFeatureXyRain') || match(url, '/listFeatureXyRain')) {
    return ok(listXyRainSeries(params.hour || 72))
  }
  if (match(url, '/crontab/contour/getLastModified')) {
    return ok({ lastModified: Date.now(), tm: new Date().toISOString() })
  }
  if (match(url, '/tdt/geocoder') || match(url, '/geocoder')) {
    return ok(mockGeocoder())
  }


  if (match(url, 'rainfall/24.json') || match(url, 'rainfall/48.json') || match(url, 'rainfall/72.json')) {
    const hours = match(url, '72') ? 72 : match(url, '48') ? 48 : 24
    return ok({ times: listXyRainSeries(hours).map((i) => i.date), data: listXyRainSeries(hours) })
  }
  if (match(url, '/contour/idw')) {
    return ok({ type: 'FeatureCollection', features: [] })
  }


  if (match(url, '/warn-release-api/')) return ok([])


  if (url.includes('/crontab/')) {
    if (method === 'get' || method === 'post') return ok([])
  }


  if (match(url, 'basin.json') || match(url, 'GetFeature') || match(url, '/ows')) {
    return ok({ type: 'FeatureCollection', features: [] })
  }


  if (method === 'get' || method === 'post' || method === 'put' || method === 'delete') {
    if (url.includes('/api') || url.startsWith('/api') || url.includes('/sl/') || url.includes('/ss/') ||
        url.includes('/gp/') || url.includes('/sys/') || url.includes('/forecast') || url.includes('/statis') ||
        url.includes('/ys/') || url.includes('/call/') || url.includes('/warn-release')) {
      return ok([])
    }
  }


  return null
}
