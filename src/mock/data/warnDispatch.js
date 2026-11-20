function pad(n) {
  return String(n).padStart(2, '0')
}

function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

export function getWarnStatusSummary() {
  return {
    red: 12,
    orange: 28,
    yellow: 64,
    blue: 142,
    emergencyLevel: 'I',
    dutyOfficer: '张副总指挥 (138****8892)'
  }
}

export function listAlertStations() {
  return [
    { id: 'st1', code: 'HS-01', name: '龙洞河上游雨量站', rain1h: 68.5, rain3h: 124.0, warnRain: 50.0, overRate: '+37.0%', town: '毛坝镇', village: '龙洞河村', status: 'red', phone: '13889214421', lng: 104.02, lat: 30.72 },
    { id: 'st2', code: 'HS-02', name: '白果村水文观测站', rain1h: 52.0, rain3h: 98.5, warnRain: 45.0, overRate: '+15.5%', town: '芭蕉乡', village: '白果村', status: 'red', phone: '13977218843', lng: 104.08, lat: 30.68 },
    { id: 'st3', code: 'HS-03', name: '和平村山洪沟口站', rain1h: 44.2, rain3h: 86.0, warnRain: 40.0, overRate: '+10.5%', town: '珠山镇', village: '和平村', status: 'orange', phone: '13766219902', lng: 104.15, lat: 30.70 },
    { id: 'st4', code: 'HS-04', name: '大水田暴雨自动站', rain1h: 38.6, rain3h: 72.0, warnRain: 38.0, overRate: '+1.5%', town: '太阳河乡', village: '大水田村', status: 'yellow', phone: '13555210049', lng: 104.20, lat: 30.62 },
    { id: 'st5', code: 'HS-05', name: '双河口上游雨量点', rain1h: 35.0, rain3h: 65.4, warnRain: 35.0, overRate: '持平', town: '长潭河乡', village: '双河村', status: 'yellow', phone: '13644211182', lng: 103.98, lat: 30.66 }
  ]
}

export function listOfficers() {
  return [
    { level: '县级', title: '县委常委、副县长', name: '陈建国', phone: '138-0012-4411', zone: '示范市全域防汛包保', status: '在线 (值班中)' },
    { level: '乡级', title: '毛坝镇党委书记', name: '向东', phone: '139-8721-4421', zone: '毛坝镇水旱灾害防御', status: '在线 (一线巡查)' },
    { level: '乡级', title: '芭蕉乡乡长', name: '李明华', phone: '137-6654-1120', zone: '芭蕉乡河道与低洼区', status: '在线 (一线巡查)' },
    { level: '村级', title: '龙洞河村党支部书记', name: '谭万春', phone: '135-4421-9988', zone: '龙洞河村1~5组', status: '在线 (大喇叭广播中)' },
    { level: '村级', title: '白果村村委会主任', name: '向小红', phone: '136-2214-7765', zone: '白果村滨河新区', status: '在线' },
    { level: '组级', title: '骨干监测员', name: '田大爷', phone: '133-8899-5544', zone: '滑坡隐患点哨所', status: '在线 (每小时报汛)' }
  ]
}

export function listDangerSpots() {
  return [
    {
      id: 'spot1',
      name: '毛坝镇龙洞河村三组滑坡隐患点',
      total: 286,
      done: 272,
      shelter: '毛坝镇第二完全小学体育馆 (容纳500人)',
      route: '沿后山水泥步道 → 经村委会广场 → 抵达安置点 (耗时15分钟)',
      officer: '谭向东 (镇武装部长 139****7721)',
      lng: 104.02,
      lat: 30.72
    },
    {
      id: 'spot2',
      name: '芭蕉乡白果村河滨低洼危险区',
      total: 410,
      done: 398,
      shelter: '芭蕉民族高中综合礼堂 (容纳800人)',
      route: '沿省道向高地避险登高 (耗时10分钟)',
      officer: '李明华 (乡长 137****1120)',
      lng: 104.08,
      lat: 30.68
    },
    {
      id: 'spot3',
      name: '珠山镇和平村山洪沟口泥石流点',
      total: 195,
      done: 180,
      shelter: '和平村日间照料中心 (容纳300人)',
      route: '经产业路横向撤离至二级平台 (耗时8分钟)',
      officer: '田国强 (村支书 138****6622)',
      lng: 104.15,
      lat: 30.70
    }
  ]
}

export function listThresholdMatrix() {
  return [
    { code: 'HS-01', name: '龙洞河村滑坡隐患点', r1: '45.2 / 68.5', r3: '90.5 / 124.0', r6: '130.0 / 145.0', r24: '180.0 / 192.0', status: 'red', text: '红色超警 (立即转移)' },
    { code: 'HS-02', name: '白果村滨河低洼区', r1: '40.0 / 52.0', r3: '82.0 / 98.5', r6: '115.0 / 122.0', r24: '160.0 / 168.0', status: 'red', text: '红色超警 (准备撤离)' },
    { code: 'HS-03', name: '和平村山洪沟口', r1: '45.0 / 44.2', r3: '85.0 / 86.0', r6: '120.0 / 118.0', r24: '170.0 / 165.0', status: 'orange', text: '橙色警戒 (严密监视)' },
    { code: 'HS-04', name: '大水田暴雨点', r1: '38.0 / 38.6', r3: '75.0 / 72.0', r6: '105.0 / 98.0', r24: '150.0 / 142.0', status: 'yellow', text: '黄色注意 (加强巡查)' }
  ]
}

export function listDispatchLogs() {
  return [
    { time: '16:24:10', type: 'red', text: '【自动触发】龙洞河上游雨量站1h降雨达68.5mm，超警戒线37%，系统自动推送红警。' },
    { time: '16:20:05', type: 'info', text: '【责任人抽查】指挥中心对毛坝镇责任人向东进行卫星电话抽查，对方已在一线到位。' },
    { time: '16:15:30', type: 'orange', text: '【预警发布】通过村村响大喇叭向白果村受威胁群众播报橙色暴雨山洪预警。' },
    { time: '16:10:00', type: 'success', text: '【人员转移】白果村低洼区已完成转移398人，完成率97%。' },
    { time: '16:05:12', type: 'info', text: '【监测同步】临界雨量矩阵完成一轮自动判别，红色超警点位 2 处。' }
  ]
}

export function listRainWaterSeries(hours = 24) {
  const n = Math.max(6, Number(hours) || 24)
  const now = new Date()
  now.setMinutes(0, 0, 0)
  const list = []
  for (let i = n - 1; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 3600 * 1000)
    const rain = Math.round(Math.max(0, 8 + Math.sin(i / 3) * 12 + (i % 4) * 1.5) * 10) / 10
    const z = Math.round((5.2 + Math.sin(i / 5) * 0.8 + rain * 0.02) * 100) / 100
    list.push({ tm: fmt(t), rain, z })
  }
  return list
}
