/**
 * 综合驾驶舱数据层：页面仍通过 cockpitStore 读取。
 * 数据全部来自后端既有接口：
 * - 阈值配置：com.bixww.threshold 包（color/over/rain/rise/voltage /list）
 * - 报警日志：/ss/duty/warn/log/listPage 与 /updateHandleStatus
 * - 值班排班：/ss/notify/dutySchedule/listDutyPersonnel
 * - 测站位置/实时水情：/ss/swz/list
 */
import Api from '@/api'

export const LEVEL_META = {
  red: { key: 'red', name: '红色报警', tag: '红色·特急', icon: '🔴', color: '#FF4D4F', rank: 4 },
  orange: { key: 'orange', name: '橙色报警', tag: '橙色·严重', icon: '🟠', color: '#FA8C16', rank: 3 },
  yellow: { key: 'yellow', name: '黄色报警', tag: '黄色·较重', icon: '🟡', color: '#EAB308', rank: 2 },
  blue: { key: 'blue', name: '蓝色报警', tag: '蓝色·一般', icon: '🔵', color: '#1890FF', rank: 1 },
  normal: { key: 'normal', name: '正常运行', tag: '正常', icon: '🟢', color: '#10B981', rank: 0 }
}

export const BASINS = []

let stations = []
let alarms = []
let dutyRoster = {
  shiftName: '白班 (08:00 - 20:00)',
  currentChief: '未排班',
  currentDeputy: '未排班',
  prevChief: '',
  prevDeputy: ''
}
let dutyTeam = []
let handovers = []

// 后端 updateHandleStatus 仅落库状态，经办人/意见在本次会话内补充展示
const sessionNotes = {}
const sessionDispatches = []

function unwrap(res) {
  if (!res) return null
  if (res.result !== undefined && res.result !== null) return res.result
  if (res.data !== undefined && res.data !== null) return res.data
  return res
}

function asList(res) {
  const data = unwrap(res)
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.records)) return data.records
  if (data && Array.isArray(data.list)) return data.list
  return []
}

function toListPromise(promise) {
  return promise.then(asList).catch(() => [])
}

function num(v, def = 0) {
  const n = Number(v)
  return isFinite(n) ? n : def
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function fmtTime(t) {
  if (!t) return ''
  const d = new Date(t)
  if (isNaN(d.getTime())) return String(t)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function levelKey(warnLevel) {
  const lv = Number(warnLevel)
  if (lv === 1) return 'red'
  if (lv === 2) return 'orange'
  if (lv === 3) return 'yellow'
  return 'blue'
}

function normStatus(handleStatus) {
  const s = handleStatus == null ? '' : String(handleStatus)
  if (['未确认', '已确认', '处置中', '已办结', '误报'].includes(s)) return s
  if (s === '0') return '未确认'
  if (s === '1') return '已确认'
  if (s === '2') return '处置中'
  if (s === '3' || s === '4') return '已办结'
  return '未确认'
}

function mapCategory(warnType) {
  const t = String(warnType || '')
  if (/雨|rain/i.test(t)) return '雨量报警'
  if (/水位|水情|水库|超警|超汛|water/i.test(t)) return '水位报警'
  if (/水电|电站|发电/i.test(t)) return '水电站报警'
  if (/枯水|干旱/i.test(t)) return '枯水报警'
  if (/报讯|缺报|离线|通信|offline/i.test(t)) return '报讯异常'
  if (/工情|水工|渗压|推力/i.test(t)) return '水工监测报警'
  if (/电压|设备|电源|voltage/i.test(t)) return '设备运行报警'
  return '水位报警'
}

function buildHours() {
  const now = new Date()
  const hours = []
  for (let i = 23; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 3600 * 1000)
    hours.push(`${pad(d.getHours())}:00`)
  }
  return hours
}

function getStationHighestLevel(stationId) {
  const stAlarms = alarms.filter(a => String(a.stationId) === String(stationId) && a.status !== '已办结' && a.status !== '误报')
  if (!stAlarms.length) return 'normal'
  let best = 'normal'
  stAlarms.forEach(a => {
    if (LEVEL_META[a.level] && LEVEL_META[a.level].rank > LEVEL_META[best].rank) best = a.level
  })
  return best
}

export const cockpitStore = {
  LEVEL_META,
  BASINS,
  async load() {
    const [warnRows, colorList, overList, rainList, riseList, voltList, schedule, swzList] = await Promise.all([
      toListPromise(Api.listDutyWarnPage({ current: 1, size: 100 })),
      toListPromise(Api.listColorThreshold({})),
      toListPromise(Api.listOverThreshold({})),
      toListPromise(Api.listRainThreshold({})),
      toListPromise(Api.listRiseThreshold({})),
      toListPromise(Api.listVoltageThreshold({})),
      toListPromise(Api.listDutyPersonnel({})),
      toListPromise(Api.getSwzList({}))
    ])

    // 1. 值班排班
    dutyTeam = schedule.map(s => ({
      role: s.dutyRole || '值班人员',
      name: s.personnelName || '-',
      phone: s.personnelTel || '-'
    }))
    const chief = schedule.find(s => /带班|主班/.test(s.dutyRole || '')) || schedule[0]
    const deputy = schedule.find(s => /副班/.test(s.dutyRole || '')) || schedule[1]
    const hour = new Date().getHours()
    const dayShift = hour >= 8 && hour < 20
    dutyRoster = {
      shiftName: dayShift ? '白班 (08:00 - 20:00)' : '夜班 (20:00 - 次日08:00)',
      currentChief: chief ? `${chief.personnelName}（${chief.dutyRole || '主班'}）` : '未排班',
      currentDeputy: deputy ? `${deputy.personnelName}（${deputy.dutyRole || '副班'}）` : '未排班',
      prevChief: '',
      prevDeputy: ''
    }

    // 2. 阈值索引（threshold 包接口）
    const byStcd = (list) => {
      const m = {}
      list.forEach(r => { if (r && r.stcd) m[r.stcd] = r })
      return m
    }
    const colorMap = byStcd(colorList)
    const overMap = byStcd(overList)
    const rainMap = byStcd(rainList)
    const riseMap = byStcd(riseList)
    const voltMap = byStcd(voltList)

    // 3. 组装测站（swz 实时水位/坐标 + 报警与阈值中出现的测站）
    const stationMap = {}
    const hours = buildHours()
    const ensureStation = (stcd) => {
      if (!stationMap[stcd]) {
        stationMap[stcd] = {
          id: stcd,
          stationId: stcd,
          code: stcd,
          name: stcd,
          stnm: stcd,
          type: '水文站',
          basin: '未指定流域',
          region: '',
          lng: 104.06,
          lat: 30.68,
          currentWl: 0,
          warnWl: 0,
          guarWl: 0,
          warnRain: 0,
          overWarning: 0,
          currentFlow: 0,
          flowChangePct: 0,
          histAvgFlow: 0,
          droughtRatio: 1,
          rain1h: 0,
          rain3h: 0,
          rain6h: 0,
          basinRain: 0,
          wlChange1h: 0,
          wlChange2h: 0,
          wlChange3h: 0,
          flowRise1h: 0,
          flowRise2h: 0,
          flowRise3h: 0,
          missedReports: 0,
          reportScheme: '平安报',
          voltage: 12.6,
          current: 0,
          gateOpening: 0,
          online: true,
          hydraulicThrust: 0,
          seepagePressure: 0,
          series24h: { hours: hours.slice(), wlArr: Array(24).fill(0), rainArr: Array(24).fill(0), voltArr: Array(24).fill(12.6) }
        }
      }
      return stationMap[stcd]
    }

    swzList.forEach(s => {
      if (!s || !s.stcd) return
      const st = ensureStation(s.stcd)
      st.name = s.stnm || st.name
      st.stnm = st.name
      if (s.lgtd != null && s.lttd != null) {
        st.lng = num(s.lgtd, st.lng)
        st.lat = num(s.lttd, st.lat)
      }
      if (s.rz != null) st.currentWl = num(s.rz, st.currentWl)
      if (s.inq != null) st.currentFlow = num(s.inq, st.currentFlow)
    })

    warnRows.forEach(w => {
      if (!w || !w.stcd) return
      const st = ensureStation(w.stcd)
      if (w.stnm) st.name = st.stnm = w.stnm
      if (w.lgtd != null && w.lttd != null && st.lng === 104.06) {
        st.lng = num(w.lgtd, st.lng)
        st.lat = num(w.lttd, st.lat)
      }
      if (w.bsnm) st.basin = w.bsnm
      if (w.addvnm) st.region = w.addvnm
    })

    const applyThresholds = (stcd) => {
      const st = stationMap[stcd]
      const c = colorMap[stcd] || {}
      const o = overMap[stcd] || {}
      const r = rainMap[stcd] || {}
      const rise = riseMap[stcd] || {}
      const v = voltMap[stcd] || {}
      st.warnWl = num(c.waterYellowThreshold != null ? c.waterYellowThreshold : o.waterOverWarning, st.warnWl)
      st.guarWl = num(c.waterRedThreshold != null ? c.waterRedThreshold : o.waterOverGuarantee, st.guarWl)
      st.warnRain = num(r.oneHourThreshold, st.warnRain)
      st.overWarning = st.warnWl > 0 && st.currentWl > st.warnWl ? num((st.currentWl - st.warnWl).toFixed(2), 0.01) : 0
      st.wlChange1h = num(rise.waterStartRise, st.wlChange1h)
      if (v && typeof v === 'object') {
        st.voltage = num(v.thresholdValue != null ? v.thresholdValue : v.voltageThreshold, st.voltage)
      }
      st.series24h.wlArr = Array(24).fill(st.currentWl)
    }
    Object.keys(colorMap).concat(Object.keys(overMap), Object.keys(rainMap), Object.keys(riseMap), Object.keys(voltMap)).forEach(stcd => {
      ensureStation(stcd)
      applyThresholds(stcd)
    })

    stations = Object.keys(stationMap).map(k => stationMap[k])

    // 4. 组装报警
    alarms = warnRows.map(w => {
      const status = normStatus(w.handleStatus)
      const occurTime = fmtTime(w.triggerTime || w.tm) || '-'
      const currentVal = `${w.triggerValue != null ? w.triggerValue : (w.rtValue != null ? w.rtValue : '-')} ${w.unit || ''}`.trim()
      const thresholdVal = `${w.thresholdValue != null ? w.thresholdValue : '-'} ${w.unit || ''}`.trim()
      const records = [{
        action: '报警触发',
        actor: '值班系统',
        time: occurTime,
        note: w.warnContent || `${w.stnm || w.stcd} 触发${w.warnType || '报警'}，实测/触发值 ${currentVal}，阈值 ${thresholdVal}。`
      }]
      if (status !== '未确认') {
        records.push({ action: '发送通知', actor: '值班系统', time: occurTime, note: '报警通知已下发至值班人员' })
      }
      if (status === '已确认' || status === '处置中' || status === '已办结') {
        records.push({ action: '值班确认', actor: '值班员', time: occurTime, note: '报警已纳入值班跟踪' })
      }
      if (status === '处置中') {
        records.push({ action: '处置跟踪', actor: '值班员', time: occurTime, note: '现场核查处置中' })
      }
      if (status === '已办结') {
        records.push({ action: '处置办结', actor: '值班员', time: occurTime, note: '报警已办结' })
      }
      const extra = sessionNotes[w.id]
      if (extra) records.push(extra)
      sessionDispatches.filter(d => String(d.id) === String(w.id)).forEach(d => records.push(d.rec))
      records.sort((a, b) => String(b.time).localeCompare(String(a.time)))
      return {
        id: w.id,
        stationId: w.stcd,
        stationName: w.stnm || w.stcd,
        level: levelKey(w.warnLevel),
        status,
        category: mapCategory(w.warnType),
        subType: w.warnType || '报警',
        currentVal,
        thresholdVal,
        value: num(w.triggerValue != null ? w.triggerValue : w.rtValue),
        threshold: num(w.thresholdValue),
        unit: w.unit || '',
        occurTime,
        time: occurTime,
        handler: dutyRoster.currentChief.split('（')[0],
        desc: w.warnContent || `${w.stnm || w.stcd} 于 ${occurTime} 触发 ${w.warnType || '报警'}，触发值 ${currentVal}，阈值 ${thresholdVal}。`,
        advice: '请值班人员及时核实水雨情信息，按防汛调度预案跟踪处置并反馈结果。',
        records
      }
    })

    return { stations, alarms, roster: dutyRoster, dutyTeam, handovers }
  },
  getStations: () => stations,
  getAlarms: () => alarms,
  getRoster: () => dutyRoster,
  getDutyTeam: () => dutyTeam,
  getHandovers: () => handovers,
  getStationHighestLevel,
  async disposeAlarm(alarmId, action, handler, note) {
    await Api.updateDutyWarnHandleStatus({ id: Number(alarmId), handleStatus: action })
    sessionNotes[alarmId] = {
      action: action || '更新状态',
      actor: handler || '值班员',
      time: fmtTime(new Date()),
      note: note || ''
    }
    await this.load()
    return alarms.find(a => String(a.id) === String(alarmId))
  },
  async dispatchTopAlarms(n = 5) {
    const targets = alarms
      .filter(a => a.status === '未确认')
      .sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank)
      .slice(0, Math.max(0, Number(n) || 5))
    const results = await Promise.all(targets.map(a =>
      Api.updateDutyWarnHandleStatus({ id: Number(a.id), handleStatus: '已确认' })
        .then(() => {
          sessionDispatches.push({
            id: a.id,
            rec: { action: '发送通知', actor: '值班系统', time: fmtTime(new Date()), note: '一键发送高优先级报警通知', session: true }
          })
          return true
        })
        .catch(() => false)
    ))
    const count = results.filter(Boolean).length
    await this.load()
    return count
  },
  async submitHandover(payload) {
    const item = {
      id: Date.now(),
      time: fmtTime(new Date()),
      from: payload.fromOfficers || '',
      to: payload.toOfficers || '',
      unresolved: alarms.filter(a => a.status !== '已办结' && a.status !== '误报').length,
      summary: payload.summary || '',
      shiftName: payload.nextShift || ''
    }
    handovers = [item].concat(handovers).slice(0, 20)
    if (item.to) {
      dutyRoster = Object.assign({}, dutyRoster, { prevChief: dutyRoster.currentChief, currentChief: item.to.split(' / ')[0] || dutyRoster.currentChief })
    }
    return item
  }
}

export default cockpitStore
