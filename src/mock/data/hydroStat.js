// 统计分析演示数据：水位 / 流量 / 雨量报表
// 字段与行业常用表单对齐：逐日表（日值 + 月年统计）、洪水特征值统计表、
// 最大时段降水量统计表（1h/3h/6h、1d/3d/7d 点面统计）、分小时统计表。

const DIM_GROUPS = {
  addvcd: [
    { code: '510600', name: '示范市', rvnm: '青云河', bsnm: '青云河流域', stationCount: 27, z: 6.4, q: 286, drp: 36.5 },
    { code: '510603', name: '青云区', rvnm: '青云河', bsnm: '青云河流域', stationCount: 8, z: 7.2, q: 342, drp: 42.1 },
    { code: '510604', name: '锦江县', rvnm: '锦江', bsnm: '锦江流域', stationCount: 6, z: 5.8, q: 238, drp: 28.8 },
    { code: '510605', name: '望川县', rvnm: '澄江', bsnm: '中游示范流域', stationCount: 5, z: 5.1, q: 176, drp: 31.4 },
    { code: '510606', name: '飞霞区', rvnm: '清河', bsnm: '下游联防区', stationCount: 4, z: 4.6, q: 124, drp: 25.6 }
  ],
  rvnm: [
    { code: 'RV01', name: '青云河', rvnm: '青云河', bsnm: '青云河流域', stationCount: 9, z: 7.0, q: 328, drp: 41.2 },
    { code: 'RV02', name: '锦江', rvnm: '锦江', bsnm: '锦江流域', stationCount: 6, z: 5.9, q: 246, drp: 33.5 },
    { code: 'RV03', name: '澄江', rvnm: '澄江', bsnm: '中游示范流域', stationCount: 5, z: 5.4, q: 198, drp: 27.9 },
    { code: 'RV04', name: '清河', rvnm: '清河', bsnm: '中游示范流域', stationCount: 4, z: 4.8, q: 142, drp: 22.4 },
    { code: 'RV05', name: '白鹭河', rvnm: '白鹭河', bsnm: '下游联防区', stationCount: 3, z: 4.2, q: 96, drp: 18.7 }
  ],
  basin: [
    { code: 'BS01', name: '青云河流域', rvnm: '青云河', bsnm: '青云河流域', stationCount: 10, z: 7.1, q: 335, drp: 39.6 },
    { code: 'BS02', name: '锦江流域', rvnm: '锦江', bsnm: '锦江流域', stationCount: 7, z: 5.8, q: 232, drp: 34.1 },
    { code: 'BS03', name: '中游示范流域', rvnm: '澄江', bsnm: '中游示范流域', stationCount: 6, z: 6.6, q: 408, drp: 45.0 },
    { code: 'BS04', name: '下游联防区', rvnm: '白鹭河', bsnm: '下游联防区', stationCount: 4, z: 4.4, q: 118, drp: 29.3 }
  ]
}

const DIM_NAME = { addvcd: '行政区', rvnm: '河流', basin: '流域' }

const ELEMENTS = {
  waterLevel: { name: '水位', unit: 'm', digits: 2 },
  flow: { name: '流量', unit: 'm³/s', digits: 1 },
  rainfall: { name: '雨量', unit: 'mm', digits: 1 }
}

const SCALE_FACTOR = { hour: 0.42, day: 1, tenDay: 2.6, month: 5.2 }

// 固定种子的伪随机数，保证同一查询条件结果稳定
function randomBy(seed) {
  let h = 2166136261
  const str = String(seed)
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return function next() {
    h += 0x6D2B79F5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function round(value, digits) {
  const p = Math.pow(10, digits)
  return Math.round(value * p) / p
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function timeAt(day, hour, minute = 0) {
  return `${day} ${pad(hour)}:${pad(minute)}`
}

function normalize(params = {}) {
  const element = ELEMENTS[params.element] ? params.element : 'waterLevel'
  const dim = DIM_GROUPS[params.dim] ? params.dim : 'addvcd'
  const scale = SCALE_FACTOR[params.scale] ? params.scale : 'day'
  const day = /^\d{4}-\d{2}-\d{2}/.test(params.startDate || '') ? params.startDate.slice(0, 10) : today()
  return { element, dim, scale, day, conf: ELEMENTS[element] }
}

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 分组统计表：按 行政区 / 河流 / 流域 汇总水位、流量、雨量
export function listHydroStatReport(params) {
  const { element, dim, scale, day, conf } = normalize(params)
  const factor = SCALE_FACTOR[scale]
  const groups = DIM_GROUPS[dim]

  return groups.map((g) => {
    const rnd = randomBy(`${g.code}|${element}|${scale}|${day}`)
    let base
    if (element === 'waterLevel') base = g.z * (0.95 + rnd() * 0.1)
    else if (element === 'flow') base = g.q * (0.9 + rnd() * 0.2)
    else base = g.drp * factor * (0.9 + rnd() * 0.2)

    const fluctuation = 0.08 + rnd() * 0.16
    const max = round(base * (1 + fluctuation), conf.digits)
    const min = round(base * (1 - fluctuation * 0.85), conf.digits)
    const avg = round(base * (0.97 + rnd() * 0.04), conf.digits)
    const maxHour = 8 + Math.floor(rnd() * 14)
    const minHour = Math.floor(rnd() * 7)
    const exceedCount = max > base * (1 + fluctuation * 0.82) ? Math.ceil(rnd() * 3) : 0

    return {
      code: g.code,
      name: g.name,
      rvnm: g.rvnm,
      bsnm: g.bsnm,
      dimName: DIM_NAME[dim],
      stationCount: g.stationCount,
      avg,
      max,
      maxTime: timeAt(day, maxHour, Math.floor(rnd() * 6) * 10),
      min,
      minTime: timeAt(day, minHour, 0),
      range: round(max - min, conf.digits),
      total: element === 'rainfall' ? round(base * (1.6 + rnd() * 0.5), 1) : null,
      exceedCount,
      unit: conf.unit,
      yoy: round((rnd() * 40 - 12), 1),
      mom: round((rnd() * 30 - 10), 1)
    }
  })
}

// 极值统计表：洪水特征值 + 最大时段降水量（点统计 / 面统计）
const EXTREME_STATIONS = [
  { stcd: 'DEMO006', stnm: '锦江口', rvnm: '锦江', adnm: '青云区', bsnm: '锦江流域', z: 7.86, q: 486, drp: 68.4 },
  { stcd: 'DEMO007', stnm: '澄江桥', rvnm: '澄江', adnm: '望川县', bsnm: '中游示范流域', z: 6.52, q: 352, drp: 82.6 },
  { stcd: 'DEMO013', stnm: '桃花滩', rvnm: '锦江', adnm: '锦江县', bsnm: '锦江流域', z: 7.14, q: 418, drp: 54.2 },
  { stcd: 'DEMO016', stnm: '望江楼', rvnm: '澄江', adnm: '望川县', bsnm: '中游示范流域', z: 6.88, q: 395, drp: 47.5 },
  { stcd: 'DEMO008', stnm: '清河闸', rvnm: '清河', adnm: '飞霞区', bsnm: '中游示范流域', z: 5.96, q: 268, drp: 38.9 },
  { stcd: 'DEMO017', stnm: '金沙湾', rvnm: '青云河', adnm: '青云区', bsnm: '青云河流域', z: 8.42, q: 612, drp: 91.2 },
  { stcd: 'DEMO018', stnm: '柳林渡', rvnm: '青云河', adnm: '锦江县', bsnm: '青云河流域', z: 7.65, q: 472, drp: 63.8 },
  { stcd: 'DEMO019', stnm: '芦花荡', rvnm: '白鹭河', adnm: '飞霞区', bsnm: '下游联防区', z: 5.34, q: 188, drp: 72.4 },
  { stcd: 'DEMO009', stnm: '云梦水库', rvnm: '青云河', adnm: '青云区', bsnm: '青云河流域', z: 69.35, q: 236, drp: 33.5 },
  { stcd: 'DEMO010', stnm: '望川水库', rvnm: '白鹭河', adnm: '望川县', bsnm: '下游联防区', z: 64.12, q: 154, drp: 61.2 }
]

export function listHydroStatExtreme(params) {
  const { dim, day } = normalize(params)
  const group = params && params.group
  const filterKey = dim === 'addvcd' ? 'adnm' : dim === 'rvnm' ? 'rvnm' : 'bsnm'

  return EXTREME_STATIONS
    .filter((s) => !group || group === 'all' || s[filterKey] === group)
    .map((s) => {
      const rnd = randomBy(`${s.stcd}|extreme|${day}`)
      const zh = 6 + Math.floor(rnd() * 16)
      const qh = 6 + Math.floor(rnd() * 16)
      const isRsvr = s.stnm.includes('水库')
      return {
        stcd: s.stcd,
        stnm: s.stnm,
        rvnm: s.rvnm,
        adnm: s.adnm,
        bsnm: s.bsnm,
        zMax: round(s.z, 2),
        zTime: timeAt(day, zh, Math.floor(rnd() * 6) * 10),
        qMax: round(s.q, 1),
        qTime: timeAt(day, qh, 0),
        p1h: round(s.drp * 0.28, 1),
        p3h: round(s.drp * 0.46, 1),
        p6h: round(s.drp * 0.68, 1),
        p1d: round(s.drp * 0.82, 1),
        p3d: round(s.drp * 1.46, 1),
        p7d: round(s.drp * 2.08, 1),
        pTime: timeAt(day, 8 + Math.floor(rnd() * 12), 0),
        warnZ: isRsvr ? 68 : 7.5,
        isExceed: !isRsvr && s.z > 7.5
      }
    })
}

// 分小时统计表：24 小时逐时平均值与时段雨量
export function listHydroStatHourly(params) {
  const { dim, day, element } = normalize(params)
  const group = params && params.group
  const groups = DIM_GROUPS[dim]
  const target = groups.find((g) => g.name === group) || groups[0]
  const rnd = randomBy(`${target.code}|${element}|${day}`)
  const phase = Math.floor(rnd() * 4)

  return Array.from({ length: 24 }, (_, h) => {
    const rainShape = Math.exp(-Math.pow((h - (14 + phase)) / 4.2, 2)) + 0.5 * Math.exp(-Math.pow((h - (20 + phase)) / 3, 2))
    const riverLag = Math.exp(-Math.pow((h - (17 + phase)) / 5.5, 2))
    const jitter = 0.92 + rnd() * 0.16
    return {
      hour: `${pad(h)}:00`,
      hourIndex: h,
      z: round((target.z - 0.7 + riverLag * 1.5) * jitter, 2),
      q: round((target.q * 0.7 + riverLag * target.q * 0.65) * jitter, 1),
      drp: round(target.drp * 0.055 * rainShape * jitter, 1),
      accum: round(target.drp * 0.055 * rainShape * jitter * 1.2, 1)
    }
  })
}

export function listHydroStatDimOptions(dim) {
  return DIM_GROUPS[dim].map((g) => ({ code: g.code, name: g.name }))
}

// ---------------------------------------------------------------------------
// 实时统计 / 单站统计 / 多站对比
// 河道站：z 水位、q 流量、wrz 警戒、grz 保证
// 水库站：rz 库水位、w 库容（万 m³）、fsltdz 汛限、dsflz 设计、ckflz 校核
// ---------------------------------------------------------------------------
const STATION_MASTER = [
  { stcd: 'DEMO006', stnm: '锦江口', type: '河道', sttp: 'ZQ', rvnm: '锦江', adnm: '青云区', bsnm: '锦江流域', z: 7.86, q: 486, wrz: 7.5, grz: 8.8, drp: 68.4 },
  { stcd: 'DEMO007', stnm: '澄江桥', type: '河道', sttp: 'ZQ', rvnm: '澄江', adnm: '望川县', bsnm: '中游示范流域', z: 6.52, q: 352, wrz: 7.5, grz: 8.8, drp: 82.6 },
  { stcd: 'DEMO013', stnm: '桃花滩', type: '河道', sttp: 'ZQ', rvnm: '锦江', adnm: '锦江县', bsnm: '锦江流域', z: 7.14, q: 418, wrz: 7.5, grz: 8.8, drp: 54.2 },
  { stcd: 'DEMO016', stnm: '望江楼', type: '河道', sttp: 'ZQ', rvnm: '澄江', adnm: '望川县', bsnm: '中游示范流域', z: 6.88, q: 395, wrz: 7.5, grz: 8.8, drp: 47.5 },
  { stcd: 'DEMO008', stnm: '清河闸', type: '河道', sttp: 'ZZ', rvnm: '清河', adnm: '飞霞区', bsnm: '中游示范流域', z: 5.96, q: 268, wrz: 7.5, grz: 8.8, drp: 38.9 },
  { stcd: 'DEMO017', stnm: '金沙湾', type: '河道', sttp: 'ZP', rvnm: '青云河', adnm: '青云区', bsnm: '青云河流域', z: 8.42, q: 612, wrz: 7.5, grz: 8.8, drp: 91.2 },
  { stcd: 'DEMO018', stnm: '柳林渡', type: '河道', sttp: 'ZP', rvnm: '青云河', adnm: '锦江县', bsnm: '青云河流域', z: 7.65, q: 472, wrz: 7.5, grz: 8.8, drp: 63.8 },
  { stcd: 'DEMO019', stnm: '芦花荡', type: '河道', sttp: 'ZD', rvnm: '白鹭河', adnm: '飞霞区', bsnm: '下游联防区', z: 5.34, q: 188, wrz: 6.5, grz: 7.8, drp: 72.4 },
  { stcd: 'DEMO009', stnm: '云梦水库', type: '水库', sttp: 'RR', rvnm: '青云河', adnm: '青云区', bsnm: '青云河流域', rz: 69.35, w: 8650, totalW: 12600, fsltdz: 68, normz: 62, dsflz: 75, ckflz: 76.5, inq: 86, otq: 52, drp: 33.5 },
  { stcd: 'DEMO010', stnm: '望川水库', type: '水库', sttp: 'RR', rvnm: '白鹭河', adnm: '望川县', bsnm: '下游联防区', rz: 64.12, w: 5420, totalW: 9800, fsltdz: 66, normz: 60, dsflz: 73, ckflz: 74.5, inq: 48, otq: 61, drp: 61.2 },
  { stcd: 'DEMO015', stnm: '飞霞水库', type: '水库', sttp: 'RR', rvnm: '清河', adnm: '飞霞区', bsnm: '中游示范流域', rz: 58.6, w: 3180, totalW: 6200, fsltdz: 60, normz: 55, dsflz: 68, ckflz: 69.5, inq: 22, otq: 30, drp: 47.3 },
  { stcd: 'DEMO020', stnm: '映月水库', type: '水库', sttp: 'RR', rvnm: '锦江', adnm: '锦江县', bsnm: '锦江流域', rz: 52.4, w: 2460, totalW: 4800, fsltdz: 54, normz: 50, dsflz: 62, ckflz: 63.5, inq: 18, otq: 24, drp: 25.6 }
]

function stationStatus(s) {
  if (s.type === '水库') {
    if (s.rz > s.fsltdz) return { label: '超汛限', cls: 'danger', key: 'fsltd' }
    if (s.rz >= s.fsltdz - 0.5) return { label: '接近汛限', cls: 'warn', key: 'near-fsltd' }
    return { label: '正常', cls: 'ok', key: 'normal' }
  }
  if (s.z >= s.grz) return { label: '超保证', cls: 'danger', key: 'guarantee' }
  if (s.z >= s.wrz) return { label: '超警戒', cls: 'danger', key: 'warning' }
  if (s.z >= s.wrz - 0.5) return { label: '接近警戒', cls: 'warn', key: 'near-warning' }
  return { label: '正常', cls: 'ok', key: 'normal' }
}

function filterStations(params) {
  const type = (params && params.type) || 'all'
  const dim = params && params.dim
  const group = params && params.group
  const key = dim === 'addvcd' ? 'adnm' : dim === 'rvnm' ? 'rvnm' : 'bsnm'
  return STATION_MASTER.filter((s) => {
    if (type !== 'all' && (type === 'river' ? s.type !== '河道' : s.type !== '水库')) return false
    return !group || group === 'all' || s[key] === group
  })
}

function dateBefore(day, offset) {
  const d = new Date(day + 'T00:00:00')
  d.setDate(d.getDate() - offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 实时统计：站点当前值 + 距警戒/保证/汛限 + 库容占比
export function listHydroRealtime(params) {
  const day = normalize(params).day
  return filterStations(params).map((s, i) => {
    const rnd = randomBy(`${s.stcd}|realtime|${day}`)
    const status = stationStatus(s)
    const isRsvr = s.type === '水库'
    const currentZ = isRsvr ? s.rz : s.z
    const threshold = isRsvr ? s.fsltdz : s.wrz
    return {
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      sttp: s.sttp,
      rvnm: s.rvnm,
      adnm: s.adnm,
      bsnm: s.bsnm,
      z: currentZ,
      q: isRsvr ? null : s.q,
      rz: isRsvr ? s.rz : null,
      wrz: isRsvr ? null : s.wrz,
      grz: isRsvr ? null : s.grz,
      fsltdz: isRsvr ? s.fsltdz : null,
      dsflz: isRsvr ? s.dsflz : null,
      ckflz: isRsvr ? s.ckflz : null,
      normz: isRsvr ? s.normz : null,
      w: isRsvr ? s.w : null,
      totalW: isRsvr ? s.totalW : null,
      storageRate: isRsvr ? round(s.w / s.totalW * 100, 1) : null,
      inq: isRsvr ? s.inq : null,
      otq: isRsvr ? s.otq : null,
      toWarn: isRsvr ? round(s.fsltdz - s.rz, 2) : round(s.wrz - s.z, 2),
      toGuar: isRsvr ? round(s.dsflz - s.rz, 2) : round(s.grz - s.z, 2),
      warnLabel: isRsvr ? '距汛限' : '距警戒',
      guarLabel: isRsvr ? '距设计' : '距保证',
      exceedLabel: isRsvr ? '超汛限' : '超警戒',
      trend: rnd() > 0.55 ? '涨' : '落',
      status,
      tm: timeAt(day, 8 + Math.floor(rnd() * 8), Math.floor(rnd() * 6) * 10)
    }
  })
}

// 单站统计：历史逐日统计 + 24 小时过程 + 指标汇总
export function listHydroStationStat(params) {
  const { day } = normalize(params)
  const list = filterStations({ type: 'all' })
  const s = list.find((i) => i.stcd === (params && params.stcd)) || list[0]
  const isRsvr = s.type === '水库'
  const baseZ = isRsvr ? s.rz : s.z
  const threshold = isRsvr ? s.fsltdz : s.wrz
  const rnd = randomBy(`${s.stcd}|stationStat|${day}`)

  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = dateBefore(day, 6 - i)
    const r = randomBy(`${s.stcd}|${d}`)
    const maxZ = round(baseZ - 0.35 + r() * 0.8 + (i === 6 ? 0.25 : 0), 2)
    const minZ = round(maxZ - 0.25 - r() * 0.45, 2)
    const avgZ = round((maxZ + minZ) / 2, 2)
    const maxQ = isRsvr ? round(s.inq * (0.7 + r() * 0.7), 1) : round(s.q * (0.65 + r() * 0.7), 1)
    const drp = round(s.drp * (0.3 + r() * 0.9), 1)
    return {
      date: d,
      avgZ,
      maxZ,
      minZ,
      maxQ,
      inq: isRsvr ? maxQ : null,
      otq: isRsvr ? round(s.otq * (0.7 + r() * 0.6), 1) : null,
      drp,
      toWarn: round(threshold - maxZ, 2),
      exceedHours: maxZ > threshold ? Math.ceil(r() * 6) : 0
    }
  })

  const series = Array.from({ length: 24 }, (_, h) => {
    const peak = Math.exp(-Math.pow((h - 16) / 5, 2))
    const jitter = 0.96 + rnd() * 0.08
    return {
      hour: `${pad(h)}:00`,
      z: round(baseZ - 0.5 + peak * 0.9, 2),
      q: isRsvr ? round(s.inq * (0.5 + peak), 1) : round(s.q * (0.55 + peak * 0.85), 1),
      drp: round(s.drp * 0.05 * Math.exp(-Math.pow((h - 14) / 4, 2)), 1)
    }
  })
  series.forEach((p) => { p.z = round(p.z * (0.98 + rnd() * 0.04), 2) })

  const maxZ = Math.max.apply(null, daily.map((r) => r.maxZ))
  const minZ = Math.min.apply(null, daily.map((r) => r.minZ))
  const summary = {
    stcd: s.stcd,
    stnm: s.stnm,
    type: s.type,
    rvnm: s.rvnm,
    adnm: s.adnm,
    bsnm: s.bsnm,
    z: baseZ,
    q: isRsvr ? null : s.q,
    rz: isRsvr ? s.rz : null,
    w: isRsvr ? s.w : null,
    totalW: isRsvr ? s.totalW : null,
    storageRate: isRsvr ? round(s.w / s.totalW * 100, 1) : null,
    threshold,
    guardThreshold: isRsvr ? s.dsflz : s.grz,
    thresholdLabel: isRsvr ? '汛限水位' : '警戒水位',
    guardLabel: isRsvr ? '设计洪水位' : '保证水位',
    maxZ,
    minZ,
    avgZ: round(daily.reduce((sum, r) => sum + r.avgZ, 0) / daily.length, 2),
    maxQ: Math.max.apply(null, daily.map((r) => r.maxQ)),
    totalDrp: round(daily.reduce((sum, r) => sum + r.drp, 0), 1),
    exceedHours: daily.reduce((sum, r) => sum + r.exceedHours, 0),
    toWarn: round(threshold - maxZ, 2),
    toGuar: round((isRsvr ? s.dsflz : s.grz) - maxZ, 2),
    status: stationStatus(s)
  }

  return { station: summary, daily, series }
}

// 多站统计分析报表：站点级汇总，可跨河流 / 流域 / 行政区对比
export function listHydroMultiReport(params) {
  const { day } = normalize(params)
  return filterStations(params).map((s) => {
    const rnd = randomBy(`${s.stcd}|multi|${day}`)
    const isRsvr = s.type === '水库'
    const baseZ = isRsvr ? s.rz : s.z
    const threshold = isRsvr ? s.fsltdz : s.wrz
    const maxZ = round(baseZ - 0.2 + rnd() * 0.9, 2)
    const minZ = round(maxZ - 0.4 - rnd() * 0.6, 2)
    return {
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      rvnm: s.rvnm,
      adnm: s.adnm,
      bsnm: s.bsnm,
      z: baseZ,
      threshold,
      thresholdLabel: isRsvr ? '汛限水位' : '警戒水位',
      grz: isRsvr ? s.dsflz : s.grz,
      toWarn: round(threshold - baseZ, 2),
      toGuar: round((isRsvr ? s.dsflz : s.grz) - baseZ, 2),
      maxZ,
      minZ,
      avgZ: round((maxZ + minZ) / 2, 2),
      maxQ: isRsvr ? round(s.inq * (1 + rnd() * 0.6), 1) : round(s.q * (1 + rnd() * 0.5), 1),
      totalW: isRsvr ? s.totalW : null,
      w: isRsvr ? s.w : null,
      storageRate: isRsvr ? round(s.w / s.totalW * 100, 1) : null,
      totalDrp: round(s.drp * (0.8 + rnd() * 0.5), 1),
      status: stationStatus(s)
    }
  })
}

// ---------------------------------------------------------------------------
// 统计报表专用数据
// 最新列表 / 超汛限校核 / 蓄水量查询 / 时段列表 / 均值 / 洪量 / 任意时段对比
// ---------------------------------------------------------------------------
function parseDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''))
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date()
}

function fmtDay(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function rangeDays(start, end, max) {
  const s = parseDay(start)
  const e = parseDay(end)
  const total = Math.round((e.getTime() - s.getTime()) / 86400000) + 1
  if (total <= 0) return [fmtDay(s)]
  const step = Math.max(1, Math.ceil(total / (max || 12)))
  const list = []
  for (let i = 0; i < total; i += step) list.push(fmtDay(new Date(s.getTime() + i * 86400000)))
  if (list[list.length - 1] !== fmtDay(e)) list.push(fmtDay(e))
  return list
}

function tenDayLabels(start, end) {
  const labels = []
  rangeDays(start, end, 60).forEach((d) => {
    const label = `${d.slice(0, 7)}-${Number(d.slice(8, 10)) <= 10 ? '上旬' : Number(d.slice(8, 10)) <= 20 ? '中旬' : '下旬'}`
    if (labels.indexOf(label) < 0) labels.push(label)
  })
  return labels.slice(0, 18)
}

function monthLabels(start, end) {
  const labels = []
  rangeDays(start, end, 60).forEach((d) => {
    const label = d.slice(0, 7)
    if (labels.indexOf(label) < 0) labels.push(label)
  })
  return labels.slice(0, 12)
}

function parseStcds(params) {
  if (!params) return []
  const value = params.stcds || params.stcd
  if (Array.isArray(value)) return value
  if (!value) return []
  return String(value).split(',').map((s) => s.trim()).filter(Boolean)
}

function filterByStcds(list, params) {
  const stcds = parseStcds(params)
  return stcds.length ? list.filter((s) => stcds.indexOf(s.stcd) >= 0) : list
}

function categoryStations(params) {
  const category = (params && params.category) || 'all'
  let list
  if (category === 'reservoir') list = STATION_MASTER.filter((s) => s.type === '水库')
  else if (category === 'river' || category === 'rain') list = STATION_MASTER.filter((s) => s.type === '河道')
  else list = STATION_MASTER.slice()
  return filterByStcds(list, params)
}

function rainGrade(v) {
  if (v >= 50) return '大暴雨'
  if (v >= 25) return '暴雨'
  if (v >= 10) return '大雨'
  if (v >= 0.1) return '小雨'
  return '无雨'
}

// 最新列表：水库水情 / 河道水情 / 雨情共用一套字段，前端按数据对象展示对应列
export function listHydroLatest(params) {
  const day = normalize(params).day
  return categoryStations(params).map((s) => {
    const rnd = randomBy(`${s.stcd}|latest|${day}`)
    const isRsvr = s.type === '水库'
    const z = isRsvr ? null : round(s.z - 0.08 + rnd() * 0.16, 2)
    const rz = isRsvr ? round(s.rz - 0.06 + rnd() * 0.12, 2) : null
    const drp24 = round(s.drp * (0.85 + rnd() * 0.3), 1)
    return {
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      rvnm: s.rvnm,
      adnm: s.adnm,
      bsnm: s.bsnm,
      tm: timeAt(day, 8 + Math.floor(rnd() * 8), Math.floor(rnd() * 6) * 10),
      z,
      q: isRsvr ? null : round(s.q * (0.94 + rnd() * 0.12), 1),
      wrz: isRsvr ? null : s.wrz,
      grz: isRsvr ? null : s.grz,
      toWarn: isRsvr ? null : round(s.wrz - z, 2),
      toGuar: isRsvr ? null : round(s.grz - z, 2),
      rz,
      fsltdz: isRsvr ? s.fsltdz : null,
      normz: isRsvr ? s.normz : null,
      dsflz: isRsvr ? s.dsflz : null,
      ckflz: isRsvr ? s.ckflz : null,
      toFsltd: isRsvr ? round(s.fsltdz - rz, 2) : null,
      toCheck: isRsvr ? round(s.ckflz - rz, 2) : null,
      w: isRsvr ? s.w : null,
      totalW: isRsvr ? s.totalW : null,
      storageRate: isRsvr ? round(s.w / s.totalW * 100, 1) : null,
      inq: isRsvr ? s.inq : null,
      otq: isRsvr ? s.otq : null,
      drp1h: round(drp24 * 0.18 * (0.8 + rnd() * 0.4), 1),
      drp3h: round(drp24 * 0.38 * (0.8 + rnd() * 0.4), 1),
      drp6h: round(drp24 * 0.62 * (0.8 + rnd() * 0.4), 1),
      drp24h: drp24,
      rainGrade: rainGrade(drp24),
      status: stationStatus(s)
    }
  })
}

// 超汛限 / 超警戒校核：对比当前值、汛限（警戒）、设计（保证）与校核（保证）水位
export function listHydroFsltdCheck(params) {
  const day = normalize(params).day
  return categoryStations(params).map((s) => {
    const rnd = randomBy(`${s.stcd}|check|${day}`)
    const isRsvr = s.type === '水库'
    const current = isRsvr ? round(s.rz - 0.05 + rnd() * 0.1, 2) : round(s.z - 0.05 + rnd() * 0.1, 2)
    const limit = isRsvr ? s.fsltdz : s.wrz
    const check = isRsvr ? s.ckflz : s.grz
    const over = round(current - limit, 2)
    const level = s.type === '水库' ? (current >= s.ckflz ? '超校核' : over > 0 ? '超汛限' : over > -0.5 ? '接近汛限' : '正常')
      : (current >= s.grz ? '超保证' : over > 0 ? '超警戒' : over > -0.5 ? '接近警戒' : '正常')
    return {
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      rvnm: s.rvnm,
      adnm: s.adnm,
      bsnm: s.bsnm,
      tm: timeAt(day, 8 + Math.floor(rnd() * 8), Math.floor(rnd() * 6) * 10),
      current,
      limit,
      limitLabel: isRsvr ? '汛限水位' : '警戒水位',
      check,
      checkLabel: isRsvr ? '校核水位' : '保证水位',
      over,
      toCheck: round(check - current, 2),
      rate: round(current / limit * 100, 1),
      w: isRsvr ? s.w : null,
      totalW: isRsvr ? s.totalW : null,
      storageRate: isRsvr ? round(s.w / s.totalW * 100, 1) : null,
      status: { label: level, cls: level.indexOf('超') === 0 ? 'danger' : level.indexOf('接近') === 0 ? 'warn' : 'ok' },
      suggestion: level.indexOf('超') === 0 ? '加强巡查，加密测报，做好调度准备' : level.indexOf('接近') === 0 ? '关注水位变化，做好预泄准备' : '维持常规监测'
    }
  })
}

// 蓄水量查询：仅水库站，库容单位 万 m³
export function listHydroStorage(params) {
  const day = normalize(params).day
  let stations = STATION_MASTER.filter((s) => s.type === '水库')
  stations = filterByStcds(stations, params)
  return stations.map((s) => {
    const rnd = randomBy(`${s.stcd}|storage|${day}`)
    const w = round(s.w - 120 + rnd() * 260, 0)
    const fsltdW = round(s.totalW * (s.fsltdz / s.ckflz), 0)
    return {
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      rvnm: s.rvnm,
      adnm: s.adnm,
      bsnm: s.bsnm,
      tm: timeAt(day, 8 + Math.floor(rnd() * 8), 0),
      rz: round(s.rz - 0.04 + rnd() * 0.08, 2),
      fsltdz: s.fsltdz,
      normz: s.normz,
      dsflz: s.dsflz,
      ckflz: s.ckflz,
      w,
      fsltdW,
      toFsltdW: round(fsltdW - w, 0),
      totalW: s.totalW,
      available: round(s.totalW - w, 0),
      storageRate: round(w / s.totalW * 100, 1),
      fsltdRate: round(fsltdW / s.totalW * 100, 1),
      inq: round(s.inq * (0.8 + rnd() * 0.4), 1),
      otq: round(s.otq * (0.8 + rnd() * 0.4), 1)
    }
  })
}

// 时段内列表：latest 每站取时段内最新一条；all 按 02/08/14/20 时展开全时段
export function listHydroPeriodRows(params) {
  const mode = params && params.periodMode === 'all' ? 'all' : 'latest'
  const days = rangeDays(params && params.startDate, params && params.endDate, mode === 'all' ? 10 : 31)
  if (mode === 'latest') return listHydroLatest({ ...params, day: days[days.length - 1] })
  const rows = []
  days.forEach((d) => {
    ;[2, 8, 14, 20].forEach((h) => {
      listHydroLatest({ ...params, day: d }).forEach((s) => {
        const rnd = randomBy(`${s.stcd}|${d}|${h}|period`)
        rows.push({
          ...s,
          tm: timeAt(d, h, 0),
          z: s.z === null ? null : round(s.z + (rnd() - 0.5) * 0.26, 2),
          q: s.q === null ? null : round(s.q * (0.9 + rnd() * 0.2), 1),
          rz: s.rz === null ? null : round(s.rz + (rnd() - 0.5) * 0.18, 2),
          w: s.w === null ? null : round(s.w * (0.98 + rnd() * 0.04), 0)
        })
      })
    })
  })
  return rows.sort((a, b) => String(b.tm).localeCompare(String(a.tm)))
}

// 日 / 旬 / 月均值查询
export function listHydroAverage(params) {
  const gran = params && ['day', 'tenDay', 'month'].indexOf(params.granularity) >= 0 ? params.granularity : 'day'
  const labels = gran === 'day' ? rangeDays(params && params.startDate, params && params.endDate, 20)
    : gran === 'tenDay' ? tenDayLabels(params && params.startDate, params && params.endDate)
      : monthLabels(params && params.startDate, params && params.endDate)
  const stations = categoryStations(params).slice(0, 8)
  const rows = []
  stations.forEach((s) => {
    const isRsvr = s.type === '水库'
    labels.forEach((label) => {
      const rnd = randomBy(`${s.stcd}|${gran}|${label}`)
      const baseZ = isRsvr ? s.rz : s.z
      const maxZ = round(baseZ - 0.35 + rnd() * 0.75, 2)
      const minZ = round(maxZ - 0.22 - rnd() * 0.45, 2)
      const factor = gran === 'day' ? 1 : gran === 'tenDay' ? 3.2 : 8.4
      rows.push({
        period: label,
        stcd: s.stcd,
        stnm: s.stnm,
        type: s.type,
        rvnm: s.rvnm,
        adnm: s.adnm,
        bsnm: s.bsnm,
        avgZ: round((maxZ + minZ) / 2, 2),
        maxZ,
        minZ,
        avgQ: isRsvr ? round(s.inq * (0.8 + rnd() * 0.4), 1) : round(s.q * (0.8 + rnd() * 0.4), 1),
        maxQ: isRsvr ? round(s.inq * (1 + rnd() * 0.5), 1) : round(s.q * (1 + rnd() * 0.5), 1),
        avgW: isRsvr ? round(s.w * (0.96 + rnd() * 0.08), 0) : null,
        drp: round(s.drp * factor * (0.7 + rnd() * 0.6), 1),
        toWarn: round((isRsvr ? s.fsltdz : s.wrz) - maxZ, 2),
        exceedHours: maxZ > (isRsvr ? s.fsltdz : s.wrz) ? Math.ceil(rnd() * 8) : 0
      })
    })
  })
  return rows
}

// 洪量统计：按洪水场次统计洪峰、涨率、洪量与最大时段雨量
export function listHydroFloodVolume(params) {
  const days = rangeDays(params && params.startDate, params && params.endDate, 6)
  return categoryStations(params).slice(0, 10).map((s, i) => {
    const rnd = randomBy(`${s.stcd}|flood|${days[0]}`)
    const isRsvr = s.type === '水库'
    const startD = days[i % days.length]
    const hours = 18 + Math.floor(rnd() * 54)
    const peakQ = (isRsvr ? s.inq : s.q) * (1.1 + rnd() * 0.8)
    const peakZ = round((isRsvr ? s.rz : s.z) - 0.4 + rnd() * 0.5, 2)
    const startHour = 2 + Math.floor(rnd() * 6)
    return {
      eventNo: `F${String(i + 1).padStart(3, '0')}`,
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      rvnm: s.rvnm,
      adnm: s.adnm,
      bsnm: s.bsnm,
      startTm: timeAt(startD, startHour, 0),
      peakTm: timeAt(startD, startHour + Math.floor(hours / 2), 0),
      endTm: timeAt(startD, Math.min(23, startHour + hours), 0),
      durationH: hours,
      riseZ: round(0.6 + rnd() * 1.8, 2),
      peakZ,
      peakQ: round(peakQ, 1),
      volume: round(peakQ * hours * 3600 / 10000 * (0.35 + rnd() * 0.15), 0),
      maxDrp1d: round(s.drp * (0.8 + rnd() * 0.5), 1),
      maxDrp3d: round(s.drp * (1.6 + rnd() * 0.9), 1),
      level: peakQ > 500 ? '大洪水' : peakQ > 250 ? '中洪水' : '小洪水'
    }
  })
}

// 任意时段对比：水位/流量多站过程，以及雨量本期与历史同期对比
export function listHydroCompare(params) {
  const metric = params && params.metric === 'rain' ? 'rain' : 'zq'
  const days = rangeDays(params && params.startDate, params && params.endDate, 12)
  const stcds = params && params.stcds ? String(params.stcds).split(',') : null
  let stations = categoryStations(Object.assign({}, params, { stcd: '' }))
  if (stcds && stcds.length) stations = stations.filter((s) => stcds.indexOf(s.stcd) >= 0)
  stations = stations.slice(0, 5)
  const labels = days.map((d) => d.slice(5))
  const series = stations.map((s) => {
    const isRsvr = s.type === '水库'
    const baseZ = isRsvr ? s.rz : s.z
    const baseQ = isRsvr ? s.inq : s.q
    const z = []
    const q = []
    const cur = []
    const last = []
    const avg = []
    days.forEach((d, idx) => {
      const r = randomBy(`${s.stcd}|${d}|${metric}`)
      const shape = Math.sin((idx + 1) / days.length * Math.PI)
      z.push(round(baseZ - 0.5 + shape * 0.9 + (r() - 0.5) * 0.16, 2))
      q.push(round(baseQ * (0.6 + shape * 0.7) * (0.92 + r() * 0.16), 1))
      const drp = round(s.drp * (0.3 + r() * 0.9), 1)
      cur.push(drp)
      last.push(round(drp * (0.6 + r() * 0.7), 1))
      avg.push(round(drp * (0.75 + r() * 0.4), 1))
    })
    const maxZ = Math.max.apply(null, z)
    const maxQ = Math.max.apply(null, q)
    const sum = (arr) => round(arr.reduce((a, b) => a + b, 0), 1)
    return {
      stcd: s.stcd,
      stnm: s.stnm,
      type: s.type,
      rvnm: s.rvnm,
      adnm: s.adnm,
      threshold: isRsvr ? s.fsltdz : s.wrz,
      z,
      q,
      cur,
      last,
      avg,
      maxZ,
      minZ: Math.min.apply(null, z),
      avgZ: round(z.reduce((a, b) => a + b, 0) / z.length, 2),
      maxQ,
      avgQ: round(q.reduce((a, b) => a + b, 0) / q.length, 1),
      peakTime: labels[z.indexOf(maxZ)],
      total: sum(cur),
      lastTotal: sum(last),
      avgTotal: sum(avg),
      diff: round(sum(cur) - sum(last), 1),
      diffPct: sum(last) ? round((sum(cur) - sum(last)) / sum(last) * 100, 1) : 0,
      maxDay: labels[cur.indexOf(Math.max.apply(null, cur))],
      maxDayValue: Math.max.apply(null, cur)
    }
  })
  return { metric, labels, series }
}
