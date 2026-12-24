/**
 * 驾驶舱弹窗图表构建（移植自单文件版 openCockpitChart）
 * 直接读取 mock cockpitStore，不经过后端接口
 */
import { cockpitStore } from '@/mock/data/cockpit'

function lineOpt (hours, series, unit) {
  return {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: 46, right: 16, top: 16, bottom: 40 },
    xAxis: { type: 'category', data: hours, axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value', name: unit },
    series: series.map(s => ({ name: s.name, type: 'line', smooth: true, data: s.data, itemStyle: { color: s.color }, showSymbol: false }))
  }
}

function maxBy (arr, pick) {
  if (!arr.length) return null
  return arr.reduce((m, s) => (pick(s) > pick(m) ? s : m))
}

function minBy (arr, pick) {
  if (!arr.length) return null
  return arr.reduce((m, s) => (pick(s) < pick(m) ? s : m))
}

function segMissSafe (hydro, slot) {
  return hydro.filter(s => s.reportScheme.indexOf('四段制') >= 0 && s.missedReports > slot).length
}

const TITLES = {
  rain: { line: '雨量过程线', hist: '雨情报警历史' },
  water: { line: '水位过程线', hist: '水情报警历史' },
  power: { line: '水电站流量与水位趋势', hist: '水电站报警历史' },
  drought: { compare: '枯水历史同期对比', hist: '枯水报警历史' },
  report: { line: '报讯时间轴', hist: '报讯异常历史' },
  hydraulic: { line: '水工监测变化趋势', hist: '水工报警历史' },
  device: { line: '设备电压电流历史曲线', hist: '设备报警历史' }
}

const CAT_MAP = {
  rain: '雨量报警', water: '水位报警', power: '水电站报警', drought: '枯水报警',
  report: '报讯异常', hydraulic: '水工监测报警', device: '设备运行报警'
}

/**
 * @returns {{ title: string, option: object|null, extraHtml: string, histRows: Array|null }}
 */
export function buildPopup (topic, kind) {
  const stations = cockpitStore.getStations()
  const hydro = stations.filter(s => s.type === '水文站')
  const plants = stations.filter(s => s.type === '水电站')
  const works = stations.filter(s => s.type === '水工监测点')
  const hours = (hydro[0] && hydro[0].series24h && hydro[0].series24h.hours) || []
  const title = (TITLES[topic] && TITLES[topic][kind]) || '监测详情'
  let option = null
  let extraHtml = ''
  let histRows = null

  if (kind === 'hist') {
    histRows = cockpitStore.getAlarms().filter(a => a.category === CAT_MAP[topic]).slice(0, 12)
  } else if (topic === 'rain' && kind === 'line') {
    const top = hydro.slice().sort((a, b) => b.rain1h - a.rain1h).slice(0, 3)
    option = lineOpt(hours, top.map((s, i) => ({
      name: s.name + ' 1h',
      data: s.series24h.rainArr,
      color: ['#ff4d4f', '#fa8c16', '#1890ff'][i]
    })), 'mm')
    extraHtml = `当前 1 小时雨量最大的 3 个站。最大 ${top[0] ? top[0].rain1h : '-'} mm（${top[0] ? top[0].name : ''}）`
  } else if (topic === 'water' && kind === 'line') {
    const focus = maxBy(hydro, s => s.currentWl - s.warnWl) || hydro[0]
    if (!focus) return { title, option: null, extraHtml: '暂无水文站监测数据', histRows: [] }
    option = lineOpt(hours, [
      { name: focus.name + ' 水位', data: focus.series24h.wlArr, color: '#096dd9' }
    ], 'm')
    option.series[0].markLine = {
      symbol: 'none',
      data: [
        { yAxis: focus.warnWl, name: '警戒', lineStyle: { color: '#fa8c16' } },
        { yAxis: focus.guarWl, name: '保证', lineStyle: { color: '#ff4d4f' } }
      ],
      label: { fontSize: 11 }
    }
    extraHtml = `${focus.name} · 警戒 ${focus.warnWl} m · 保证 ${focus.guarWl} m · 现时 ${focus.currentWl} m`
  } else if (topic === 'power' && kind === 'line') {
    option = {
      tooltip: { trigger: 'axis' },
      legend: { data: ['出库流量', '涨幅%'], bottom: 0 },
      grid: { left: 48, right: 48, top: 16, bottom: 40 },
      xAxis: { type: 'category', data: plants.map(s => s.name.replace('水电站', '')), axisLabel: { fontSize: 11, rotate: 20 } },
      yAxis: [
        { type: 'value', name: 'm³/s' },
        { type: 'value', name: '%' }
      ],
      series: [
        { name: '出库流量', type: 'bar', data: plants.map(s => s.currentFlow), itemStyle: { color: '#1890ff' } },
        { name: '涨幅%', type: 'line', yAxisIndex: 1, data: plants.map(s => s.flowChangePct), itemStyle: { color: '#fa8c16' } }
      ]
    }
  } else if (topic === 'drought' && kind === 'compare') {
    const rows = hydro.slice().sort((a, b) => a.droughtRatio - b.droughtRatio).slice(0, 8)
    option = {
      tooltip: { trigger: 'axis' },
      legend: { data: ['当前流量', '多年同期'], bottom: 0 },
      grid: { left: 48, right: 16, top: 16, bottom: 48 },
      xAxis: { type: 'category', data: rows.map(s => s.name), axisLabel: { fontSize: 11, rotate: 24 } },
      yAxis: { type: 'value', name: 'm³/s' },
      series: [
        { name: '当前流量', type: 'bar', data: rows.map(s => s.currentFlow), itemStyle: { color: '#0ea5e9' } },
        { name: '多年同期', type: 'bar', data: rows.map(s => s.histAvgFlow), itemStyle: { color: '#94a3b8' } }
      ]
    }
  } else if (topic === 'report' && kind === 'line') {
    const missed = stations.filter(s => s.missedReports > 0).sort((a, b) => b.missedReports - a.missedReports).slice(0, 10)
    const maxMiss = Math.max(...missed.map(s => s.missedReports), 1)
    extraHtml = missed.map(s => ({
      name: s.name,
      width: Math.min(100, s.missedReports * 16),
      color: s.missedReports >= 3 ? '#ff4d4f' : '#fa8c16',
      label: `${s.reportScheme.indexOf('四段') >= 0 ? '四段制' : (s.reportScheme.indexOf('平安') >= 0 ? '平安报' : '加报')} · 缺${s.missedReports}`,
      _max: maxMiss
    }))
    option = {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 12, top: 10, bottom: 28 },
      xAxis: { type: 'category', data: ['02时', '08时', '14时', '20时'] },
      yAxis: { type: 'value', name: '缺报站' },
      series: [{ type: 'bar', data: [segMissSafe(hydro, 0), segMissSafe(hydro, 1), segMissSafe(hydro, 2), segMissSafe(hydro, 3)], itemStyle: { color: '#1890ff' } }]
    }
  } else if (topic === 'hydraulic' && kind === 'line') {
    const rows = works.slice().sort((a, b) => b.hydraulicThrust - a.hydraulicThrust).slice(0, 8)
    option = {
      tooltip: { trigger: 'axis' },
      legend: { data: ['推力', '渗压'], bottom: 0 },
      grid: { left: 48, right: 48, top: 16, bottom: 40 },
      xAxis: { type: 'category', data: rows.map(s => s.name), axisLabel: { fontSize: 10, rotate: 20 } },
      yAxis: [{ type: 'value', name: '推力' }, { type: 'value', name: 'kPa' }],
      series: [
        { name: '推力', type: 'bar', data: rows.map(s => s.hydraulicThrust), itemStyle: { color: '#6366f1' } },
        { name: '渗压', type: 'line', yAxisIndex: 1, data: rows.map(s => s.seepagePressure), itemStyle: { color: '#0ea5e9' } }
      ]
    }
  } else if (topic === 'device' && kind === 'line') {
    const focus = minBy(hydro, s => s.voltage) || hydro[0]
    if (!focus) return { title, option: null, extraHtml: '暂无设备监测数据', histRows: [] }
    option = lineOpt(hours, [
      { name: focus.name + ' 电压', data: focus.series24h.voltArr, color: '#10b981' },
      { name: '电流示意', data: focus.series24h.voltArr.map((v, i) => Number((focus.current * (0.85 + (i % 5) * 0.03)).toFixed(2))), color: '#fa8c16' }
    ], '')
    extraHtml = `${focus.name} · 电压 ${focus.voltage} V · 电流 ${focus.current} A · 开度 ${focus.gateOpening} m · ${focus.online ? '通信正常' : '通信中断'}`
  }

  return { title, option, extraHtml, histRows }
}
