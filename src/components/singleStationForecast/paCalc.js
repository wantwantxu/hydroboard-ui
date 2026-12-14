/**
 * PA（前期影响雨量）前端计算逻辑
 *
 * 严格对齐后端 com.bixww.forecast.pa.service.impl.PaCalcServiceImpl：
 *   - 初始 Pa = 最大蓄水量 Wm / 2（保留 2 位小数，四舍五入）
 *   - 逐日递推：Pa_today = (Pa_yesterday + Rain_today) × K_month
 *   - K_month 按日期月份取方案参数 k1~k12（1 月 = k1 … 12 月 = k12）
 *   - 若前一天 Pa 不存在，则采用初始 Pa
 *   - 结果保留 2 位小数，四舍五入
 *
 * 另按后端 PaValueCalcScheduler 逻辑：方案总 Pa 由各分区 Pa×权重聚合。
 * 本工具为纯函数，不依赖后端，便于本地演示；后端表就绪后可切换为接口计算。
 */

export const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

export const K_FIELD_KEYS = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9', 'k10', 'k11', 'k12']

/** 四舍五入保留 n 位（对齐 BigDecimal.setScale(n, HALF_UP)） */
function round(value, n = 2) {
  const p = Math.pow(10, n)
  return Math.round((Number(value) + Number.EPSILON) * p) / p
}

/** 安全数值：null/undefined/非数字 → 0 */
function num(value) {
  const v = Number(value)
  return Number.isFinite(v) ? v : 0
}

/**
 * 计算单测站的逐日 Pa 序列
 * @param {Object} cfg
 * @param {number} cfg.wm 最大蓄水量 Wm（mm）
 * @param {number[]} cfg.k12 12 个月 K 系数数组（索引 0=1月）
 * @param {string} cfg.startDate 起始日期 yyyy-MM-dd
 * @param {Array<{date:string,rain:number}>} cfg.rainRows 逐日雨量（08-08 制日雨量）
 * @param {number|null} cfg.initialPa 自定义初始 Pa；为空则用 Wm/2
 * @returns {{rows:Array, initialPa:number, totalRain:number, finalPa:number, maxPa:number}}
 */
export function calcStationPa(cfg) {
  const wm = num(cfg.wm)
  const k12 = Array.isArray(cfg.k12) && cfg.k12.length === 12 ? cfg.k12.map(num) : new Array(12).fill(0)
  const rainRows = Array.isArray(cfg.rainRows) ? cfg.rainRows : []

  // 后端：初始 Pa = Wm / 2；允许手动覆盖
  const initialPa = cfg.initialPa != null && cfg.initialPa !== '' ? num(cfg.initialPa) : round(wm / 2)

  const rows = []
  let yesterdayPa = initialPa
  let totalRain = 0
  let maxPa = initialPa

  rainRows.forEach((row, idx) => {
    const date = row.date || ''
    // 后端按 date.getMonthValue() 取 k1~k12
    const month = monthOf(date) || (idx % 12) + 1
    const k = k12[month - 1]
    const rain = num(row.rain)
    totalRain = round(totalRain + rain)

    // 后端核心公式：Pa_today = (Pa_yesterday + Rain) × K
    const paValue = round((yesterdayPa + rain) * k)

    rows.push({
      date,
      month,
      monthLabel: MONTH_LABELS[month - 1],
      k,
      rain,
      yesterdayPa,
      paValue,
      // 用于界面展示计算过程
      formula: `(${yesterdayPa} + ${rain}) × ${k}`
    })

    yesterdayPa = paValue
    if (paValue > maxPa) maxPa = paValue
  })

  return {
    rows,
    initialPa,
    totalRain,
    finalPa: yesterdayPa,
    maxPa
  }
}

/** 从 yyyy-MM-dd 提取月份（1~12），解析失败返回 0 */
export function monthOf(dateStr) {
  if (!dateStr) return 0
  const m = String(dateStr).match(/^\d{4}-(\d{1,2})-/)
  if (!m) return 0
  const month = Number(m[1])
  return month >= 1 && month <= 12 ? month : 0
}

/**
 * 生成默认逐日日期序列（含起始日，共 days 天）
 */
export function buildDateSeries(startDate, days) {
  const result = []
  const base = parseDate(startDate) || new Date()
  for (let i = 0; i < days; i++) {
    const d = new Date(base.getTime())
    d.setDate(d.getDate() + i)
    result.push(formatDate(d))
  }
  return result
}

/** 生成一组演示雨量（前几日有雨，后逐渐消退） */
export function demoRainSequence(days) {
  const pattern = [12.5, 8.0, 5.5, 3.0, 1.2, 0, 0, 0.6, 0, 0, 2.4, 0, 0, 0, 0]
  const result = []
  for (let i = 0; i < days; i++) result.push(pattern[i % pattern.length])
  return result
}

/**
 * 生成断面的确定性演示日雨量序列（同一断面+同一天结果恒定，便于总览对照）
 * 按断面编码做种子，构造几次降雨过程，再按 K 递推 PA
 */
function hashStr(str) {
  let h = 0
  const s = String(str || '')
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function sectionRainSeries(seedKey, dates) {
  const seed = hashStr(seedKey)
  return dates.map((date, i) => {
    const phase = (i + (seed % 7)) % 9
    let rain = 0
    if (phase === 0) rain = 7 + (seed % 11)
    else if (phase === 1) rain = 4 + (seed % 8)
    else if (phase === 2) rain = 1.5 + (seed % 4)
    else if (phase === 3) rain = 0.8
    return { date, rain: round(rain, 1) }
  })
}

/** 断面的稳定键（用于雨量覆盖 map） */
export function sectionKeyOf(basin) {
  return basin && (basin.code || basin.stcd || basin.id || basin.name) || ''
}

/**
 * 构造"流域各断面 × 每天"的 PA 总览
 * @param {Array} basins 断面列表（含 code/name/stations）
 * @param {Object} cfg { dates:string[], wm, k12, initialPa, overrides }
 *   overrides: { [sectionKey]: { [date]: rain } } 用户在首页手动改过的某天日雨量
 * @returns {Array<{id,name,code,key,rows,totalRain,finalPa,maxPa}>}
 */
export function buildSectionOverview(basins, cfg) {
  const dates = Array.isArray(cfg.dates) ? cfg.dates : []
  const wm = num(cfg.wm)
  const k12 = cfg.k12
  const overrides = cfg.overrides || {}
  return (basins || []).map((basin, bi) => {
    const key = sectionKeyOf(basin)
    const seedKey = key || bi
    const ovMap = overrides[key] || {}
    const rainRows = sectionRainSeries(seedKey, dates).map((r) =>
      Object.prototype.hasOwnProperty.call(ovMap, r.date)
        ? { date: r.date, rain: num(ovMap[r.date]) }
        : r
    )
    const result = calcStationPa({ wm, k12, rainRows, initialPa: cfg.initialPa })
    return {
      id: basin.id || basin.code,
      name: basin.name || basin.code,
      code: basin.code || '',
      key,
      rows: result.rows,
      totalRain: result.totalRain,
      finalPa: result.finalPa,
      maxPa: result.maxPa
    }
  })
}

/**
 * 分区聚合：方案总 Pa = Σ(分区 Pa × 分区权重)
 * 分区 Pa = 区内各测站当日 Pa 按测站权重加权平均（权重缺省则等权）
 * @param {Array} sections buildSectionOverview 的结果（每行一个断面/测站）
 * @param {Array} partitions [{id,name,weight,stations:[{code,weight}]}]
 * @returns {Array<{id,name,weight,rows,dayPa,finalPa}>}
 */
export function aggregatePartitions(sections, partitions) {
  const secs = sections || []
  const totalWeight = secs.reduce((s, x) => s + (x && x.code ? 1 : 0), 0)
  return (partitions || []).map((part, pi) => {
    const members = (part.stations || [])
      .map((st) => {
        const code = st.code || st.stcd
        const sec = secs.find((x) => (x.code || x.id) === code)
        return sec ? { sec, w: num(st.weight != null ? st.weight : 1) } : null
      })
      .filter(Boolean)
    const weight = num(part.weight != null ? part.weight : part.partitionWeight)
    const nDays = secs.length ? secs[0].rows.length : 0
    const rows = []
    for (let d = 0; d < nDays; d++) {
      let wsum = 0
      let paSum = 0
      let rainSum = 0
      members.forEach(({ sec, w }) => {
        const cell = sec.rows[d]
        if (!cell) return
        wsum += w
        paSum += num(cell.paValue) * w
        rainSum += num(cell.rain)
      })
      const pa = wsum > 0 ? round(paSum / wsum) : 0
      rows.push({
        date: nDays ? secs[0].rows[d].date : '',
        pa: round(pa * weight),
        rawPa: pa,
        rain: round(rainSum)
      })
    }
    return {
      id: part.id != null ? part.id : `part_${pi}`,
      name: part.name || part.partitionName || `分区 ${pi + 1}`,
      weight,
      stationCount: members.length,
      rows
    }
  })
}

/** 方案总 Pa = 各分区加权 Pa 逐日求和 */
export function aggregatePlanTotal(partAggs) {
  if (!partAggs || !partAggs.length) return []
  const nDays = partAggs[0].rows.length
  const rows = []
  for (let d = 0; d < nDays; d++) {
    let pa = 0
    let rain = 0
    partAggs.forEach((p) => {
      const c = p.rows[d]
      if (!c) return
      pa += c.pa
      rain += c.rain
    })
    rows.push({ date: partAggs[0].rows[d].date, pa: round(pa), rain: round(rain) })
  }
  return rows
}

/** 默认 12 个月 K 系数（对齐水面蒸发/消退经验值） */
export function defaultK12() {
  return [0.92, 0.90, 0.88, 0.86, 0.84, 0.82, 0.80, 0.81, 0.84, 0.87, 0.90, 0.92]
}

/** 默认分区：把断面按序分配到 2 个分区，各带一个权重 */
export function defaultPartitions(sections) {
  const secs = sections || []
  if (!secs.length) return []
  const mid = Math.ceil(secs.length / 2)
  const mk = (name, weight, list) => ({
    id: `${name}_${Date.now()}`,
    name,
    weight,
    stations: list.map((s) => ({ code: s.code || s.id, weight: 1 }))
  })
  return [
    mk('1区', 0.6, secs.slice(0, mid)),
    mk('2区', 0.4, secs.slice(mid))
  ]
}

function parseDate(str) {
  if (!str) return null
  const m = String(str).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function formatDate(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
