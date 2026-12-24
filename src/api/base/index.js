import {http} from '@/http'
const API_HOST = process.env.API_HOST
const SYSTEM_CODE = process.env.SYSTEM_CODE || 'hydrolink'

const API_URL = API_HOST + '/sl'
const SS_API = API_HOST + '/ss'
const THRESHOLD_API = API_HOST + '/threshold'
const GP_API = API_HOST + '/gp'

const STATIS_API = API_HOST + '/stats'
const DY_VIDEOURL_API = API_HOST + '/sl/hik'

const AUTH_API = API_HOST + '/auth'
const SYS_API = API_HOST
const API_HOST_MAP = process.env.API_HOST_MAP
const API_URL_MAP = API_HOST_MAP + '/map/geoserver/demo'

export default {

  listDict: () => http(SYS_API + '/sysDict/listDict', 'get'),
  getPortalConfig: (systemCode = SYSTEM_CODE) => http(SS_API + '/portalConfig/getBySystem?systemCode=' + encodeURIComponent(systemCode), 'get'),
  login: (data) => http(AUTH_API + '/login', 'postJson', data),
  logout: () => http(AUTH_API + '/logout', 'postJson'),
  getToken: (data) => http(AUTH_API + '/login', 'postJson', data),

  portalInit: (systemCode = SYSTEM_CODE) => http(SYS_API + '/sysPortal/init?systemCode=' + encodeURIComponent(systemCode), 'get'),
  getFujiangGeojson: () => http(API_HOST + '/static/basin.json', 'get', {}),
  getExtent: (data) => http(API_URL_MAP + '/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=demo:basin&maxFeatures=50&outputFormat=application%2Fjson', 'get', data),
  getExtentBaseArea: (data) => http(API_URL_MAP + '/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=demo:basin&maxFeatures=50&outputFormat=application%2Fjson', 'get', data),

  getRainList: (data) => http(API_URL + '/stPptnR/listRainRecords', 'get', data),
  getRainSumList: (data) => http(API_URL + '/stPptnR/getLatestRain', 'get', data),
  getRainTopList: (data) => http(API_URL + '/stPptnR/listTopRainStation', 'get', data),

  getTopRainStations: (data) => http(API_HOST + '/stats/rainfall/getTopRainStations', 'get', data),

  listAreaRainfall: (data) => http(API_HOST + '/stats/rainfall/listAreaRainfall', 'get', data),

  // 统计分析：分组统计 / 极值统计 / 分小时统计
  listHydroStatReport: (data) => http(API_HOST + '/stats/hydro/report', 'get', data),
  listHydroStatExtreme: (data) => http(API_HOST + '/stats/hydro/extreme', 'get', data),
  listHydroStatHourly: (data) => http(API_HOST + '/stats/hydro/hourly', 'get', data),
  listHydroRealtime: (data) => http(API_HOST + '/stats/hydro/realtime', 'get', data),
  listHydroStationStat: (data) => http(API_HOST + '/stats/hydro/station', 'get', data),
  listHydroMultiReport: (data) => http(API_HOST + '/stats/hydro/multi', 'get', data),
  // 统计报表：最新水情 / 超汛限校核 / 蓄水量 / 时段列表 / 均值 / 洪量
  listHydroLatest: (data) => http(API_HOST + '/stats/hydro/latest', 'get', data),
  listHydroFsltdCheck: (data) => http(API_HOST + '/stats/hydro/fsltd', 'get', data),
  listHydroStorage: (data) => http(API_HOST + '/stats/hydro/storage', 'get', data),
  listHydroPeriodRows: (data) => http(API_HOST + '/stats/hydro/period', 'get', data),
  listHydroAverage: (data) => http(API_HOST + '/stats/hydro/average', 'get', data),
  listHydroFloodVolume: (data) => http(API_HOST + '/stats/hydro/flood', 'get', data),
  // 分析图表：任意时段水位流量对比 / 降雨历史对比
  listHydroCompare: (data) => http(API_HOST + '/stats/hydro/compare', 'get', data),
  getBeyondRainList: (data) => http(API_URL + '/stPptnR/listTopBeyondStation', 'get', data),

  countBeyondRain: (data) => http(API_URL + '/stPptnR/countExceedingThreshold', 'get', data),

  getStationList: (data) => http(API_URL + '/stStbprpB/list', 'get', data),
  getStationInfo: (data) => http(API_URL + '/stStbprpB/get', 'get', data),
  listNewRiverAll: (data) => http(API_URL + '/water/listLatest', 'get', data),
  listNewRiver: (data) => http(API_URL + '/stRiverR/listLatestWaterByStation', 'get', data),
  listNewRsvr: (data) => http(API_URL + '/stRsvrR/listLatestWaterByStation', 'get', data),
  getNewRiver: (data) => http(API_URL + '/stRiverR/listLatestWaterByStation', 'get', data),
  getNewRsvr: (data) => http(API_URL + '/stRsvrR/listLatestWaterByStation', 'get', data),
  listZvarl: (data) => http(API_URL + '/stZvarlB/list', 'get', data),
  listRiver: (data) => http(API_URL + '/stRiverR/listHistoricalData', 'get', data),
  listRsvr: (data) => http(API_URL + '/stRsvrR/listHistoricalData', 'get', data),
  listRiverStcd: (data) => http(SS_API + '/ssRiverDbls/listStcd', 'get', data),
  listRiverZ: (data) => http(SS_API + '/ssRiverZarea/list', 'get', data),
  listSection: (data) => http(SS_API + '/ssSectionInfo/list', 'get', data),

  getRsvrRw: (data) => http(API_URL + '/stZvarlB/getW', 'get', data),

  listStRvfcchB: (data) => http(API_URL + '/stRvfcchB/list', 'get', data),

   getMinMax: (data) => http(API_URL + '/waterLevelCalculation/getStationMinMaxValue', 'get', data),

  listStRsvrfcchB: (data) => http(API_URL + '/stRsvrfcchB/list', 'get', data),

  getOneReservoir: (data) => http(SS_API + '/reservoir/getOne', 'get', data),

  listStRsvrfsrB: (data) => http(API_URL + '/stRsvrfsrB/list', 'get', data),
  getYsToken: () => http(API_HOST + '/ys/config/getToken', 'get'),
  getDeviceList: (data) => http(API_HOST + '/ys/videoDevice/listByStcd', 'get', data),

  getWeatherRadar: (data) => http(API_HOST_MAP + '/weatherservice/imgs/radar/default', 'get', data),
  getweatherRadaMapUrl: () => { return API_HOST_MAP + '/weatherservice/imgs/radar/' },

  getWeatherRT: (data) => http(API_HOST_MAP + '/weatherservice/diamond1/view/json?callback=diamond1_view_json', 'get', data),

  listMapFeature: (data) => http(SS_API + '/mapFeature/list', 'get', data),
  getShList: (data) => http(SS_API + '/sh/list', 'get', data),
  getSwzList: (data) => http(SS_API + '/swz/list', 'get', data),
  getFloodDangerArea: (data) => http(SS_API + '/dangerArea/info/list', 'get', data),

  // 驾驶舱：阈值配置（threshold 包）+ 值班报警日志 / 排班既有接口
  listColorThreshold: (data) => http(THRESHOLD_API + '/color/list', 'get', data),
  listOverThreshold: (data) => http(THRESHOLD_API + '/over/list', 'get', data),
  listRainThreshold: (data) => http(THRESHOLD_API + '/rain/list', 'get', data),
  listRiseThreshold: (data) => http(THRESHOLD_API + '/rise/list', 'get', data),
  listVoltageThreshold: (data) => http(THRESHOLD_API + '/voltage/list', 'get', data),
  updateDutyWarnHandleStatus: (data) => http(SS_API + '/duty/warn/log/updateHandleStatus', 'get', data),
  listDutyPersonnel: (data) => http(SS_API + '/notify/dutySchedule/listDutyPersonnel', 'get', data),

  listDutyWarnPage: (data) => http(SS_API + '/duty/warn/log/listPage', 'post1', data),
  listDutyWarnCountByTypeAndStation: (data) => http(SS_API + '/duty/warn/log/listWarnCountByTypeAndStation', 'get', data),
  getDutyRecentWarnLogsSseUrl: (params = {}) => {
    const qs = Object.keys(params || {})
      .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
      .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
      .join('&')
    return API_HOST + '/ss/duty/warn/log/sseRecentWarnLogs' + (qs ? ('?' + qs) : '')
  },

  listOut: (data) => http(API_HOST + '/stats/river/listExceedWarning', 'get', data),
  listOutOfGrz: (data) => http(API_HOST + '/stats/river/listExceedGuarantee', 'get', data),
  listOutReservoir: (data) => http(API_HOST + '/stats/rsvr/listExceedFloodLimit', 'get', data),
  listOutReservoirDsflz: (data) => http(API_HOST + '/stats/rsvr/listExceedCheckLevel', 'get', data),
  getRainStationList: (data) => http(API_URL + '/stPptnR/getCumulativeRainByHours', 'get', data),
  listOutReservoirFsltdz: (data) => http(API_HOST + '/stats/rsvr/listExceedFloodLimit', 'get', data),

  listHexinzhouislandInfo: (data) => http(SS_API + '/hexinzhouislandInfo/list', 'get', data),

  listSsdimentNew: (data) => http(SS_API + '/ssSediment/listNew', 'get', data),
  listSsdiment: (data) => http(SS_API + '/ssSediment/list', 'get', data),

  listNewFlow: (data) => http(GP_API + '/flow/listNew', 'get', data),

  listFlow: (data) => http(GP_API + '/flow/list', 'get', data),
  listGpStation: (data) => http(GP_API + '/station/list', 'get', data),
  listGpStationLL: (data) => http(GP_API + '/stationLL/listStation', 'get', data),

  listGpFlowYear: (data) => http(GP_API + '/flow/listGpFlowYear', 'get', data),

  listZYearRiver: (data) => http(STATIS_API + '/water/day/getFullWaterLevelTable', 'get', data),

  listQYearRiver: (data) => http(STATIS_API + '/water/day/getFullFlowTable', 'get', data),

  geocoder: (data) => http(API_HOST + '/tdt/tdt/geocoder', 'get', data),

  getUrl: (url, data) => http(url, 'get', data),
  getDYVideoUrl: (data) => http(DY_VIDEOURL_API + '/cameras/preview/getUrlByStcd', 'get', data),
  listWaringWater: (data) => http('/warn-release-api/warn/query/record/list', 'get'),
  listWaringWater1: (data) => http('/warn-release-api/unit/query/list/level/first', 'get'),

  sendText: (data) => http('/call/sms/sendSMS', 'post', data),
  callNumber: (data) => http('/call/message/call/phones', 'get', data),
  sendNew: (data) => http('/call/api/v1/send', 'postJson', data),

  getFeatureWfs: (url, data) => http(url + '/ows?', 'getWfs', data),
  postWfsQuery: (url,data) => http(url+ '/ows','postJson', data),

  listLoginUserInfo: () => http(SYS_API + '/sysUser/info', 'get'),

  getContour: (data) => http(API_HOST + '/contour/idw', 'get', data),

}
