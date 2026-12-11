/**
 * 综合驾驶舱 Mock 数据层（纯前端，不依赖后端接口）
 * 移植自单文件版水文综合值班监控平台 DataStore + RuleEngine
 * 130 个测站（100 水文站 + 10 水电站 + 20 水工监测点）+ 规则引擎实时报警
 */

// 四级报警字典
export const LEVEL_META = {
  red: { key: 'red', name: '红色报警', tag: '红色·特急', icon: '🔴', color: '#FF4D4F', rank: 4 },
  orange: { key: 'orange', name: '橙色报警', tag: '橙色·严重', icon: '🟠', color: '#FA8C16', rank: 3 },
  yellow: { key: 'yellow', name: '黄色报警', tag: '黄色·较重', icon: '🟡', color: '#EAB308', rank: 2 },
  blue: { key: 'blue', name: '蓝色报警', tag: '蓝色·一般', icon: '🔵', color: '#1890FF', rank: 1 },
  normal: { key: 'normal', name: '正常运行', tag: '正常', icon: '🟢', color: '#10B981', rank: 0 }
}

// 5大流域（围绕长江中游及两湖水系）
export const BASINS = [
  { id: 'B01', name: '长江干流中游', color: '#1890FF', center: [30.45, 113.5], bounds: [[31.1, 110.8], [31.2, 115.6], [29.7, 115.7], [29.8, 110.9]], riverPath: [[30.82, 111.28], [30.45, 111.9], [30.28, 112.9], [29.95, 113.7], [30.58, 114.3], [30.15, 115.1], [29.73, 115.98]] },
  { id: 'B02', name: '汉江流域', color: '#00B4D8', center: [31.85, 112.4], bounds: [[32.9, 110.5], [32.8, 113.8], [30.7, 114.2], [30.8, 111.4]], riverPath: [[32.56, 111.51], [32.02, 112.14], [31.35, 112.58], [30.88, 113.35], [30.58, 114.28]] },
  { id: 'B03', name: '洞庭湖水系', color: '#10B981', center: [29.25, 112.6], bounds: [[29.9, 111.3], [29.8, 113.6], [28.4, 113.5], [28.5, 111.2]], riverPath: [[29.38, 113.11], [29.15, 112.75], [28.92, 112.35], [28.75, 111.85]] },
  { id: 'B04', name: '鄱阳湖水系', color: '#6366F1', center: [29.15, 116.1], bounds: [[29.9, 115.4], [29.8, 116.9], [28.4, 116.8], [28.5, 115.3]], riverPath: [[29.73, 116.02], [29.42, 116.15], [29.05, 116.25], [28.72, 116.08]] },
  { id: 'B05', name: '清江流域', color: '#8B5CF6', center: [30.35, 110.2], bounds: [[30.8, 109.2], [30.7, 111.4], [29.9, 111.3], [30.0, 109.1]], riverPath: [[30.30, 109.48], [30.44, 110.35], [30.46, 111.12], [30.40, 111.45]] }
]

// 8个行政区域
const REGIONS = [
  { id: 'R01', name: '武汉市', lat: 30.59, lng: 114.30, basin: '长江干流中游' },
  { id: 'R02', name: '宜昌市', lat: 30.69, lng: 111.28, basin: '长江干流中游' },
  { id: 'R03', name: '襄阳市', lat: 32.01, lng: 112.12, basin: '汉江流域' },
  { id: 'R04', name: '荆州市', lat: 30.33, lng: 112.24, basin: '长江干流中游' },
  { id: 'R05', name: '岳阳市', lat: 29.36, lng: 113.13, basin: '洞庭湖水系' },
  { id: 'R06', name: '九江市', lat: 29.70, lng: 116.00, basin: '鄱阳湖水系' },
  { id: 'R07', name: '恩施州', lat: 30.28, lng: 109.49, basin: '清江流域' },
  { id: 'R08', name: '十堰市', lat: 32.63, lng: 110.79, basin: '汉江流域' }
]

// 报警规则（数据驱动）
const ALARM_RULES = [
  { id: 'RULE-001', code: 'RAIN_1H_RED', name: '1小时特大暴雨红色预警', category: '雨量报警', subType: '雨量1小时报警', stationType: '水文站', metric: 'rain1h', metricLabel: '1小时雨量(mm)', operator: '>=', threshold: 50, level: 'red', enabled: true, groupId: 'ALL', desc: '测站1小时累计降雨量达到或超过50mm，极易引发山洪与城市内涝。', advice: '立即通知下游防汛责任人，加密雨量报汛频次至15分钟/次，核查水位上涨趋势。' },
  { id: 'RULE-002', code: 'RAIN_3H_ORG', name: '3小时强降雨橙色报警', category: '雨量报警', subType: '雨量3小时报警', stationType: '水文站', metric: 'rain3h', metricLabel: '3小时雨量(mm)', operator: '>=', threshold: 75, level: 'orange', enabled: true, groupId: 'ALL', desc: '连续3小时降雨量超过75mm，流域产流明显增强。', advice: '关注中小河流涨水过程，检查雨量计翻斗工作状态。' },
  { id: 'RULE-003', code: 'RAIN_BASIN_YEL', name: '流域面雨量超阈值黄色报警', category: '雨量报警', subType: '流域面雨量报警', stationType: '水文站', metric: 'basinRain', metricLabel: '流域面雨量(mm)', operator: '>=', threshold: 45, level: 'yellow', enabled: true, groupId: 'ALL', desc: '子流域6小时平均面雨量超过45mm，需启动洪水预报模型滚动计算。', advice: '联系水文预报室开展产汇流演算，做好水库预泄准备。' },
  { id: 'RULE-004', code: 'WL_GUAR_RED', name: '水位超保证水位红色报警', category: '水位报警', subType: '水位超保证报警', stationType: '水文站', metric: 'overGuarantee', metricLabel: '超保证水位差值(m)', operator: '>', threshold: 0, level: 'red', enabled: true, groupId: 'ALL', desc: '实测河道/湖泊水位已突破保证水位，防洪工程处于高风险状态。', advice: '立即上报省市防指及水利部值班室，启动堤防巡查抢险应急响应。' },
  { id: 'RULE-005', code: 'WL_WARN_ORG', name: '水位超警戒水位橙色报警', category: '水位报警', subType: '水位超警戒报警', stationType: '水文站', metric: 'overWarning', metricLabel: '超警戒水位差值(m)', operator: '>', threshold: 0, level: 'orange', enabled: true, groupId: 'ALL', desc: '实测水位超过警戒水位，河道进入警戒防汛状态。', advice: '通知沿线堤防管理单位上堤巡查，加密水位人工比测。' },
  { id: 'RULE-006', code: 'WL_CHG_YEL', name: '水位1小时涨幅超阈值黄色报警', category: '水位报警', subType: '水位1小时涨幅报警', stationType: '水文站', metric: 'wlChange1h', metricLabel: '1小时水位变幅(m)', operator: 'increase', threshold: 0.45, level: 'yellow', enabled: true, groupId: 'ALL', desc: '1小时内水位上涨幅度超过0.45m，存在暴涨风险。', advice: '核对上游来水与电站下泄流量，排除水位计漂浮物卡阻。' },
  { id: 'RULE-007', code: 'HP_FLOW_SURGE', name: '水电站出库流量骤增橙色报警', category: '水电站报警', subType: '流量上涨幅度异常', stationType: '水电站', metric: 'flowChangePct', metricLabel: '流量变化百分比(%)', operator: 'pct_change', threshold: 35, level: 'orange', enabled: true, groupId: 'ALL', desc: '水电站1小时内下泄流量增幅超过35%，可能导致下游河道水位快速抬升。', advice: '立即与水电站中控室核实机组开停机及泄洪闸门调整计划。' },
  { id: 'RULE-008', code: 'HP_FLOW_LIMIT', name: '水电站泄流超允许上限红色报警', category: '水电站报警', subType: '流量超限', stationType: '水电站', metric: 'flowOverLimit', metricLabel: '超允许最大流量(m³/s)', operator: '>', threshold: 0, level: 'red', enabled: true, groupId: 'ALL', desc: '水电站当前下泄流量超过汛期调度规程允许上限。', advice: '立即向流域联合调度中心报告，核查下游河道行洪安全。' },
  { id: 'RULE-009', code: 'DR_RED_SEVERE', name: '河道特枯流量红色报警', category: '枯水报警', subType: '枯水红色报警', stationType: '水文站', metric: 'droughtRatio', metricLabel: '占多年同期均值比例(%)', operator: 'hist_compare', threshold: 45, level: 'red', enabled: true, groupId: 'ALL', desc: '当前实测流量低于多年同期平均流量的45%且低于枯水基准，影响城乡供水与航运。', advice: '启动枯水期水量应急调度预案，协调上游水库加大生态补水下泄。' },
  { id: 'RULE-010', code: 'DR_ORG_MOD', name: '河道严重偏枯橙色报警', category: '枯水报警', subType: '枯水橙色报警', stationType: '水文站', metric: 'droughtRatio', metricLabel: '占多年同期均值比例(%)', operator: 'hist_compare', threshold: 60, level: 'orange', enabled: true, groupId: 'ALL', desc: '当前流量仅为多年同期均值的45%~60%，处于显著偏枯状态。', advice: '密切监测取水口水位，发布枯水期水情专报。' },
  { id: 'RULE-011', code: 'DR_YEL_LIGHT', name: '河道轻度偏枯黄色报警', category: '枯水报警', subType: '偏枯监测', stationType: '水文站', metric: 'droughtRatio', metricLabel: '占多年同期均值比例(%)', operator: 'hist_compare', threshold: 75, level: 'yellow', enabled: true, groupId: 'ALL', desc: '当前流量为多年同期均值的60%~75%，进入偏枯预警区间。', advice: '跟踪上游来水变化，做好抗旱水源储备分析。' },
  { id: 'RULE-012', code: 'TEL_MISS_CONT', name: '报讯连续缺报橙色报警', category: '报讯异常', subType: '连续缺报', stationType: '水文站', metric: 'missedReports', metricLabel: '连续缺报段次(次)', operator: 'consecutive', threshold: 3, level: 'orange', enabled: true, groupId: 'ALL', desc: '测站已连续3个报讯段次（含四段制/平安报）未收到有效报文。', advice: '检查北斗/4G双信道通信链路，联系测站驻守人员人工召测补报。' },
  { id: 'RULE-013', code: 'TEL_JUMP_BLUE', name: '水文要素数据跳变蓝色提示', category: '报讯异常', subType: '数据跳变', stationType: '水文站', metric: 'dataJumpFlag', metricLabel: '数据突变异常指数', operator: '>=', threshold: 1, level: 'blue', enabled: true, groupId: 'ALL', desc: '单次报文水位或雨量出现物理上不合理的阶跃跳变，系统已自动标记疑误。', advice: '进行人工质量控制复核，必要时执行数据插补修正。' },
  { id: 'RULE-014', code: 'HYD_THRUST_RED', name: '水工建筑物推流及渗压超限红色报警', category: '水工监测报警', subType: '水工推流报警', stationType: '水工监测点', metric: 'hydraulicThrust', metricLabel: '水工推流荷载指数(kN/m)', operator: '>=', threshold: 88, level: 'red', enabled: true, groupId: 'ALL', desc: '大坝/水闸水工推流荷载或扬压力系数突破设计安全阈值。', advice: '立即通知水工安全专家组与工程管理单位现场核查大坝廊道渗流与位移。' },
  { id: 'RULE-015', code: 'DEV_VOLT_LOW', name: '遥测终端蓄电池低电压黄色报警', category: '设备运行报警', subType: '低电压报警', stationType: '水文站', metric: 'voltage', metricLabel: '终端供电电压(V)', operator: '<', threshold: 11.4, level: 'yellow', enabled: true, groupId: 'ALL', desc: 'RTU遥测终端蓄电池电压低于11.4V，阴雨天存在断电停报风险。', advice: '安排运维人员巡检太阳能充电板及蓄电池组。' },
  { id: 'RULE-016', code: 'DEV_GATE_ORG', name: '闸门开度超调度指令阈值橙色报警', category: '设备运行报警', subType: '闸门开度超阈值', stationType: '水工监测点', metric: 'gateOpening', metricLabel: '闸门实际开度(m)', operator: '>', threshold: 4.5, level: 'orange', enabled: true, groupId: 'ALL', desc: '弧形工作闸门实际开度超过当前调度指令上限（4.5m）。', advice: '立即核查闸门现地PLC控制柜及开度传感器编码器状态。' }
]

// 站名池
const HYDRO_STATION_NAMES = [
  '汉口水文站', '宜昌水文站', '沙市水文站', '监利水文站', '螺山水文站', '城陵矶水文站', '九江水文站', '湖口水文站', '武穴水文站', '黄石水文站',
  '枝城水文站', '石首水文站', '莲花塘水文站', '新厂水文站', '调关水文站', '嘉鱼水文站', '汉川水文站', '仙桃水文站', '潜江水文站', '沙洋水文站',
  '皇庄水文站', '襄阳水文站', '宜城水文站', '老河口水文站', '白河水文站', '郧阳水文站', '丹江口坝下站', '唐河口水文站', '南河口水文站', '随州水文站',
  '安陆水文站', '孝感水文站', '黄陂水文站', '新洲水文站', '阳逻水位站', '蔡甸水文站', '赤壁水文站', '崇阳水文站', '通山雨量站', '咸宁水文站',
  '岳阳水文站', '湘阴水文站', '沅江水文站', '南咀水文站', '小河咀水文站', '津市水文站', '石门水文站', '桃源水文站', '常德水文站', '益阳水文站',
  '华容水文站', '临湘雨量站', '平江水文站', '汨罗水文站', '星子水文站', '都昌水文站', '康山水文站', '棠荫水文站', '永修水文站', '德安水文站',
  '瑞昌雨量站', '彭泽水文站', '修水水文站', '武宁水文站', '恩施水文站', '宣恩水文站', '咸丰雨量站', '来凤水文站', '鹤峰水文站', '巴东水文站',
  '建始水文站', '利川水文站', '长阳水文站', '五峰水文站', '秭归水文站', '兴山水文站', '远安水文站', '当阳水文站', '枝江水文站', '松滋水文站',
  '公安水文站', '洪湖水文站', '天门水文站', '京山水文站', '钟祥水文站', '南漳水文站', '保康雨量站', '谷城水文站', '房县水文站', '竹山水文站',
  '竹溪水文站', '郧西水文站', '神农架雨量站', '麻城水文站', '红安水文站', '罗田雨量站', '英山水文站', '浠水水文站', '蕲春水文站', '黄梅水文站'
]

const HYDROPOWER_NAMES = [
  { name: '三峡水利枢纽电站', basin: '长江干流中游', region: '宜昌市', lat: 30.823, lng: 111.003, maxFlow: 48000 },
  { name: '葛洲坝水电站', basin: '长江干流中游', region: '宜昌市', lat: 30.731, lng: 111.275, maxFlow: 46000 },
  { name: '丹江口水电站', basin: '汉江流域', region: '十堰市', lat: 32.558, lng: 111.492, maxFlow: 12500 },
  { name: '隔河岩水电站', basin: '清江流域', region: '宜昌市', lat: 30.464, lng: 111.128, maxFlow: 6200 },
  { name: '水布垭水电站', basin: '清江流域', region: '恩施州', lat: 30.436, lng: 110.352, maxFlow: 5400 },
  { name: '高坝洲水电站', basin: '清江流域', region: '宜昌市', lat: 30.402, lng: 111.412, maxFlow: 5800 },
  { name: '王甫洲水电站', basin: '汉江流域', region: '襄阳市', lat: 32.352, lng: 111.712, maxFlow: 8500 },
  { name: '崔家营航电枢纽', basin: '汉江流域', region: '襄阳市', lat: 31.935, lng: 112.225, maxFlow: 8800 },
  { name: '柘林水电站', basin: '鄱阳湖水系', region: '九江市', lat: 29.215, lng: 115.505, maxFlow: 4200 },
  { name: '江垭水电站', basin: '洞庭湖水系', region: '岳阳市', lat: 29.532, lng: 111.482, maxFlow: 3900 }
]

const HYDRAULIC_POINT_NAMES = [
  '三峡左岸大坝14#坝段推流测点', '三峡泄洪深孔坝段渗压测点', '葛洲坝二江泄水闸推流监测点', '丹江口大坝右岸帷幕渗流点',
  '荆江大堤观音矶险段位移点', '城陵矶七里山防洪闸推流点', '九江长江大堤永安段渗压点', '汉口龙王庙防洪墙监测点',
  '杜家台分蓄洪区进洪闸推流点', '隔河岩大坝拱肩推力监测点', '水布垭面板堆石坝沉降测点', '鄱阳湖康山大堤管涌监测点',
  '洞庭湖钱粮湖垸涵闸推流点', '汉江皇庄险段护岸推流点', '宜昌南津关水文缆道锚碇测点', '监利尺八口堤防渗压测点',
  '武穴田家镇防洪闸开度监测点', '黄石棋盘洲闸站水工推流点', '襄阳鱼梁洲护岸水工监测点', '恩施大龙潭大坝推流监测点'
]

// 确定性伪随机（保证刷新前后数据一致）
let seed = 20261211
function rand() {
  seed = (seed * 9301 + 49297) % 233280
  return seed / 233280
}
function randRange(min, max, decimals = 2) {
  const val = min + rand() * (max - min)
  return Number(val.toFixed(decimals))
}

let stations = []
let alarms = []

const dutyRoster = {
  shiftName: '2026年12月11日 白班 (08:00 - 20:00)',
  currentChief: '陈建国（高级工程师）',
  currentDeputy: '林晓燕（水文工程师）'
}

const handovers = [
  {
    id: 'HO-260510',
    time: '2026-12-11 08:00:00',
    fromOfficers: '周志强 / 赵明宇',
    toOfficers: '陈建国 / 林晓燕',
    unresolvedCount: 121,
    summary: '夜班交接：流域面雨量持续偏大，请白班重点关注汉江流域涨水过程。'
  }
]

function generate24hSeries(latestWl, latestRain, latestFlow, latestVolt) {
  const hours = []
  const wlArr = []
  const rainArr = []
  const flowArr = []
  const voltArr = []
  for (let i = 23; i >= 0; i--) {
    const h = (15 - i + 24) % 24
    hours.push(`${String(h).padStart(2, '0')}:00`)
    const factor = (24 - i) / 24
    wlArr.push(Number((latestWl - (1 - factor) * randRange(0.2, 1.1, 2) + (rand() - 0.5) * 0.12).toFixed(2)))
    rainArr.push(i < 4 ? Number((latestRain * randRange(0.4, 1.1, 2)).toFixed(1)) : Number((rand() < 0.35 ? randRange(0.5, 6.5, 1) : 0)))
    flowArr.push(Number((latestFlow * (0.85 + factor * 0.15 + (rand() - 0.5) * 0.06)).toFixed(1)))
    voltArr.push(Number((latestVolt + (rand() - 0.4) * 0.25).toFixed(2)))
  }
  wlArr[23] = latestWl
  rainArr[23] = latestRain
  flowArr[23] = latestFlow
  voltArr[23] = latestVolt
  return { hours, wlArr, rainArr, flowArr, voltArr }
}

function initStations() {
  stations = []
  // 1. 100个水文站
  HYDRO_STATION_NAMES.forEach((name, idx) => {
    const regionObj = REGIONS[idx % REGIONS.length]
    const basinObj = BASINS.find(b => b.name === regionObj.basin) || BASINS[0]
    const lat = Number((regionObj.lat + (rand() - 0.5) * 0.95).toFixed(4))
    const lng = Number((regionObj.lng + (rand() - 0.5) * 1.15).toFixed(4))

    const baseWl = randRange(18, 42, 2)
    const warnWl = Number((baseWl + randRange(1.2, 3.8, 2)).toFixed(2))
    const guarWl = Number((warnWl + randRange(1.5, 2.8, 2)).toFixed(2))

    let currentWl = Number((baseWl + randRange(-0.8, 2.2, 2)).toFixed(2))
    if (idx === 0 || idx === 5 || idx === 12) currentWl = Number((guarWl + randRange(0.15, 0.65, 2)).toFixed(2))
    else if (idx === 1 || idx === 3 || idx === 6 || idx === 18 || idx === 22) currentWl = Number((warnWl + randRange(0.2, 1.1, 2)).toFixed(2))

    let rain1h = randRange(0, 14, 1)
    if (idx === 2 || idx === 14 || idx === 38) rain1h = randRange(52, 68, 1)
    else if (idx === 7 || idx === 19 || idx === 41 || idx === 65) rain1h = randRange(28, 44, 1)

    const rain3h = Number((rain1h * randRange(1.4, 2.3, 2)).toFixed(1))
    const rain6h = Number((rain3h * randRange(1.15, 1.6, 2)).toFixed(1))
    const basinRain = Number((rain6h * randRange(0.65, 0.92, 2)).toFixed(1))

    const wlChange1h = (idx === 4 || idx === 15) ? randRange(0.48, 0.72, 2) : randRange(-0.12, 0.25, 2)
    const wlChange2h = Number((wlChange1h * randRange(1.5, 1.9, 2)).toFixed(2))
    const wlChange3h = Number((wlChange1h * randRange(2.0, 2.5, 2)).toFixed(2))

    const histAvgFlow = randRange(450, 6800, 1)
    let droughtRatio = randRange(78, 115, 1)
    if (idx === 9 || idx === 24) droughtRatio = randRange(36, 43, 1)
    else if (idx === 16 || idx === 29 || idx === 48) droughtRatio = randRange(48, 58, 1)
    else if (idx === 21 || idx === 33 || idx === 55) droughtRatio = randRange(63, 73, 1)
    const currentFlow = Number((histAvgFlow * droughtRatio / 100).toFixed(1))
    const droughtBaseFlow = Number((histAvgFlow * 0.65).toFixed(1))

    const flowRise1h = (idx === 4 || idx === 15 || idx === 41) ? Number((currentFlow * randRange(0.045, 0.07, 3)).toFixed(0)) : Number((currentFlow * randRange(-0.01, 0.025, 3)).toFixed(0))
    const flowRise2h = Number((flowRise1h * randRange(1.5, 1.9, 2)).toFixed(0))
    const flowRise3h = Number((flowRise1h * randRange(2.0, 2.5, 2)).toFixed(0))

    const reportScheme = idx % 3 === 0 ? '四段制(08/14/20/02)' : (idx % 3 === 1 ? '八段制+加报' : '每日08时平安报')
    let missedReports = 0
    if (idx === 8 || idx === 27 || idx === 61 || idx === 83) missedReports = Math.floor(randRange(3, 6, 0))
    else if (idx % 17 === 0) missedReports = 1

    const voltage = (idx === 11 || idx === 34 || idx === 72) ? randRange(10.4, 11.2, 2) : randRange(12.2, 13.8, 2)
    const current = randRange(0.35, 1.85, 2)
    const gateOpening = randRange(0, 2.5, 2)
    const series24h = generate24hSeries(currentWl, rain1h, currentFlow, voltage)

    stations.push({
      id: `ST-${String(idx + 1).padStart(3, '0')}`,
      code: `6010${1000 + idx}`,
      name,
      type: '水文站',
      basin: basinObj.name,
      basinId: basinObj.id,
      region: regionObj.name,
      lat,
      lng,
      online: missedReports < 4,
      reportScheme,
      missedReports,
      dataJumpFlag: (idx === 13 || idx === 44) ? 1 : 0,
      rain1h,
      rain3h,
      rain6h,
      basinRain,
      currentWl,
      warnWl,
      guarWl,
      overWarning: Number((currentWl - warnWl).toFixed(2)),
      overGuarantee: Number((currentWl - guarWl).toFixed(2)),
      wlChange1h,
      wlChange2h,
      wlChange3h,
      flowRise1h,
      flowRise2h,
      flowRise3h,
      currentFlow,
      histAvgFlow,
      droughtBaseFlow,
      droughtRatio,
      droughtDays: droughtRatio < 75 ? Math.floor(randRange(6, 28, 0)) : 0,
      hydraulicThrust: randRange(30, 62, 1),
      voltage,
      current,
      gateOpening,
      series24h
    })
  })

  // 2. 10座水电站
  HYDROPOWER_NAMES.forEach((hp, idx) => {
    const isSurge = idx === 1 || idx === 4
    const isOverLimit = idx === 0
    const prevFlow = randRange(3200, hp.maxFlow * 0.72, 0)
    let currentFlow = isSurge ? Number((prevFlow * 1.44).toFixed(0)) : Number((prevFlow * randRange(0.94, 1.12, 2)).toFixed(0))
    if (isOverLimit) currentFlow = hp.maxFlow + 1850
    const flowChangePct = Number((((currentFlow - prevFlow) / prevFlow) * 100).toFixed(1))
    const currentWl = randRange(65, 174, 2)
    const warnWl = Number((currentWl + 2.5).toFixed(2))
    const guarWl = Number((warnWl + 2.0).toFixed(2))
    const voltage = randRange(220, 232, 1)

    stations.push({
      id: `HP-${String(idx + 1).padStart(2, '0')}`,
      code: `6080${2000 + idx}`,
      name: hp.name,
      type: '水电站',
      basin: hp.basin,
      basinId: (BASINS.find(b => b.name === hp.basin) || {}).id || 'B01',
      region: hp.region,
      lat: hp.lat,
      lng: hp.lng,
      online: true,
      reportScheme: '水调自动化15分钟报',
      missedReports: 0,
      dataJumpFlag: 0,
      rain1h: randRange(0, 8, 1),
      rain3h: randRange(0, 18, 1),
      rain6h: randRange(2, 25, 1),
      basinRain: randRange(5, 22, 1),
      currentWl,
      warnWl,
      guarWl,
      overWarning: Number((currentWl - warnWl).toFixed(2)),
      overGuarantee: Number((currentWl - guarWl).toFixed(2)),
      wlChange1h: randRange(-0.15, 0.35, 2),
      wlChange2h: randRange(-0.2, 0.5, 2),
      wlChange3h: randRange(-0.25, 0.65, 2),
      flowRise1h: 0,
      flowRise2h: 0,
      flowRise3h: 0,
      currentFlow,
      prevFlow,
      flowChangePct,
      maxAllowFlow: hp.maxFlow,
      flowOverLimit: Number((currentFlow - hp.maxFlow).toFixed(0)),
      histAvgFlow: Number((hp.maxFlow * 0.45).toFixed(0)),
      droughtRatio: 96,
      droughtDays: 0,
      hydraulicThrust: randRange(45, 76, 1),
      voltage,
      current: randRange(12, 45, 1),
      gateOpening: idx === 0 ? 5.2 : randRange(1.0, 3.8, 2),
      series24h: generate24hSeries(currentWl, 2, currentFlow, voltage)
    })
  })

  // 3. 20个水工监测点
  HYDRAULIC_POINT_NAMES.forEach((ptName, idx) => {
    const regionObj = REGIONS[idx % REGIONS.length]
    const basinObj = BASINS.find(b => b.name === regionObj.basin) || BASINS[0]
    const isThrustRed = idx === 0 || idx === 5 || idx === 11
    const thrust = isThrustRed ? randRange(90.5, 98.2, 1) : randRange(42, 79, 1)
    const gateOpen = (idx === 2 || idx === 16) ? randRange(4.8, 5.6, 2) : randRange(0.5, 3.2, 2)
    const voltage = randRange(23.6, 24.4, 2)

    stations.push({
      id: `HY-${String(idx + 1).padStart(2, '0')}`,
      code: `6090${3000 + idx}`,
      name: ptName,
      type: '水工监测点',
      basin: basinObj.name,
      basinId: basinObj.id,
      region: regionObj.name,
      lat: Number((regionObj.lat + (rand() - 0.5) * 0.4).toFixed(4)),
      lng: Number((regionObj.lng + (rand() - 0.5) * 0.4).toFixed(4)),
      online: true,
      reportScheme: '大坝安全自动化30分钟报',
      missedReports: 0,
      dataJumpFlag: 0,
      rain1h: 0,
      rain3h: 0,
      rain6h: 0,
      basinRain: 0,
      currentWl: randRange(25, 145, 2),
      warnWl: 150,
      guarWl: 155,
      overWarning: -5,
      overGuarantee: -10,
      wlChange1h: 0.02,
      wlChange2h: 0.03,
      wlChange3h: 0.05,
      flowRise1h: 0,
      flowRise2h: 0,
      flowRise3h: 0,
      currentFlow: randRange(120, 950, 1),
      histAvgFlow: 500,
      droughtRatio: 100,
      droughtDays: 0,
      hydraulicThrust: thrust,
      seepagePressure: randRange(120, 285, 1),
      voltage,
      current: randRange(1.2, 4.8, 2),
      gateOpening: gateOpen,
      series24h: generate24hSeries(50, 0, 300, voltage)
    })
  })
}

// —— 规则引擎 ——
function checkCondition(val, rule) {
  if (val === undefined || val === null || Number.isNaN(Number(val))) return false
  const v = Number(val)
  const t = Number(rule.threshold)
  switch (rule.operator) {
    case '>': return v > t
    case '>=': return v >= t
    case '<': return v < t
    case '<=': return v <= t
    case 'pct_change': return Math.abs(v) >= Math.abs(t)
    case 'hist_compare': return v <= t
    default: return v >= t
  }
}

function evaluateAllStations(sts, rules, nowStr) {
  const generated = []
  rules.filter(r => r.enabled).forEach(rule => {
    sts.forEach(st => {
      if (rule.stationType && rule.stationType !== 'ALL' && st.type !== rule.stationType) return
      const metricVal = st[rule.metric]
      if (checkCondition(metricVal, rule)) {
        generated.push({
          id: `ALM-${rule.code}-${st.id}-${Math.floor(rand() * 900 + 100)}`,
          ruleId: rule.id,
          level: rule.level,
          category: rule.category,
          subType: rule.subType || rule.name,
          stationId: st.id,
          stationName: st.name,
          stationType: st.type,
          basin: st.basin,
          region: st.region,
          currentVal: `${metricVal} (${rule.metricLabel})`,
          thresholdVal: `${rule.operator} ${rule.threshold}`,
          occurTime: nowStr,
          duration: '32分钟',
          status: '未确认',
          handler: '待认领',
          desc: `${st.name} 触发规则【${rule.name}】：当前 ${rule.metricLabel} = ${metricVal}，满足条件 (${rule.operator} ${rule.threshold})。${rule.desc || ''}`,
          advice: rule.advice || '请值班人员核实测站实时数据并按规程处置。',
          records: [
            { time: nowStr, actor: '规则引擎自动评估', action: '触发报警', note: `规则[${rule.code}]匹配成功，实测值=${metricVal}` }
          ]
        })
      }
    })
  })
  return generated
}

function initAlarms() {
  alarms = []
  alarms.push(...evaluateAllStations(stations, ALARM_RULES, '2026-12-11 14:45:00'))

  // 补充历史及业务覆盖报警
  const extraTemplates = [
    { cat: '雨量报警', sub: '雨量6小时报警', lvl: 'yellow', unit: 'mm', val: 62.5, thr: 50 },
    { cat: '雨量报警', sub: '雨量异常报警', lvl: 'blue', unit: 'mm', val: 0.0, thr: 0.5 },
    { cat: '水位报警', sub: '水位2小时变化报警', lvl: 'yellow', unit: 'm', val: 0.72, thr: 0.6 },
    { cat: '水位报警', sub: '水位3小时变化报警', lvl: 'orange', unit: 'm', val: 1.08, thr: 0.9 },
    { cat: '水位报警', sub: '水位超限报警', lvl: 'red', unit: 'm', val: 34.85, thr: 34.5 },
    { cat: '水电站报警', sub: '流量下降幅度异常', lvl: 'yellow', unit: '%', val: -32.4, thr: -30 },
    { cat: '水电站报警', sub: '水位超限', lvl: 'orange', unit: 'm', val: 175.4, thr: 175.0 },
    { cat: '枯水报警', sub: '枯水监测', lvl: 'blue', unit: '%', val: 78.5, thr: 80 },
    { cat: '枯水报警', sub: '枯水黄色报警', lvl: 'yellow', unit: '%', val: 66.2, thr: 70 },
    { cat: '报讯异常', sub: '四段制缺报', lvl: 'yellow', unit: '次', val: 2, thr: 1 },
    { cat: '报讯异常', sub: '缺平安报', lvl: 'blue', unit: '次', val: 1, thr: 1 },
    { cat: '报讯异常', sub: '报讯延迟', lvl: 'blue', unit: '分钟', val: 24, thr: 15 },
    { cat: '报讯异常', sub: '数据中断', lvl: 'red', unit: '次', val: 6, thr: 5 },
    { cat: '水工监测报警', sub: '水工监测数据异常', lvl: 'yellow', unit: 'kN/m', val: 82.4, thr: 80 },
    { cat: '水工监测报警', sub: '水工参数超限', lvl: 'orange', unit: 'kPa', val: 278.5, thr: 260 },
    { cat: '设备运行报警', sub: '电压超阈值', lvl: 'orange', unit: 'V', val: 15.6, thr: 14.8 },
    { cat: '设备运行报警', sub: '电流超阈值', lvl: 'yellow', unit: 'A', val: 3.45, thr: 3.0 },
    { cat: '设备运行报警', sub: '设备通信异常', lvl: 'orange', unit: '分钟', val: 45, thr: 30 }
  ]
  const statuses = ['未确认', '已确认', '处置中', '已办结', '已办结', '已办结', '误报']
  const handlers = ['陈建国', '林晓燕', '周志强', '赵明宇', '王海涛']

  for (let i = 0; i < 205; i++) {
    const tpl = extraTemplates[i % extraTemplates.length]
    const st = stations[(i * 7 + 3) % stations.length]
    const isRecentUnresolved = i < 24
    const status = isRecentUnresolved ? (i % 3 === 0 ? '未确认' : (i % 3 === 1 ? '已确认' : '处置中')) : statuses[i % statuses.length]
    const dayOffset = isRecentUnresolved ? 0 : Math.floor(i / 8)
    const hour = String(Math.floor(rand() * 24)).padStart(2, '0')
    const min = String(Math.floor(rand() * 60)).padStart(2, '0')
    const dayNum = Math.max(1, 11 - (dayOffset % 10))
    const occurTime = `2026-12-${String(dayNum).padStart(2, '0')} ${hour}:${min}:00`
    const durationMin = Math.floor(randRange(12, 340, 0))

    const historyLogs = [
      { time: occurTime, actor: '系统规则引擎', action: '触发自动报警', note: `监测指标 [${tpl.sub}] 实测 ${tpl.val}${tpl.unit}，触发阈值 ${tpl.thr}${tpl.unit}` }
    ]
    if (status !== '未确认') {
      historyLogs.push({ time: `2026-12-${String(dayNum).padStart(2, '0')} ${hour}:${String(Math.min(59, Number(min) + 6)).padStart(2, '0')}:00`, actor: handlers[i % handlers.length], action: '值班确认', note: '已收到报警通知，正在核实测站遥测报文及现场工况。' })
    }
    if (status === '已办结') {
      historyLogs.push({ time: `2026-12-${String(dayNum).padStart(2, '0')} ${hour}:${String(Math.min(59, Number(min) + 28)).padStart(2, '0')}:00`, actor: handlers[i % handlers.length], action: '处置办结', note: '已完成下游提醒及数据复核，指标趋于平稳，予以办结归档。' })
    }

    alarms.push({
      id: `ALM-202612-${String(1000 + alarms.length + 1)}`,
      ruleId: ALARM_RULES[i % ALARM_RULES.length].id,
      level: tpl.lvl,
      category: tpl.cat,
      subType: tpl.sub,
      stationId: st.id,
      stationName: st.name,
      stationType: st.type,
      basin: st.basin,
      region: st.region,
      currentVal: `${tpl.val} ${tpl.unit}`,
      thresholdVal: `${tpl.thr} ${tpl.unit}`,
      occurTime,
      duration: durationMin >= 60 ? `${Math.floor(durationMin / 60)}小时${durationMin % 60}分` : `${durationMin}分钟`,
      status,
      handler: status === '未确认' ? '待认领' : handlers[i % handlers.length],
      desc: `${st.name}（${st.basin}）发生${tpl.sub}，实测值 ${tpl.val}${tpl.unit}，超出设定阈值 ${tpl.thr}${tpl.unit}。`,
      advice: '请值班人员结合上下游水情及气象雷达回波综合研判，必要时电话联系测站管理人员。',
      records: historyLogs
    })
  }
}

initStations()
initAlarms()

function getStationHighestLevel(stationId) {
  const stAlarms = alarms.filter(a => a.stationId === stationId && a.status !== '已办结' && a.status !== '误报')
  if (!stAlarms.length) return 'normal'
  let best = 'normal'
  stAlarms.forEach(a => {
    if (LEVEL_META[a.level].rank > LEVEL_META[best].rank) best = a.level
  })
  return best
}

function formatNow() {
  const d = new Date()
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

export const cockpitStore = {
  LEVEL_META,
  BASINS,
  getStations: () => stations,
  getAlarms: () => alarms,
  getRoster: () => dutyRoster,
  /** 值班人员联系表（主/副班随交接联动） */
  getDutyTeam: () => [
    { role: '带班领导', name: '王建华', phone: '13907110001' },
    { role: '主班', name: dutyRoster.currentChief.split('（')[0], phone: '13907110002' },
    { role: '副班', name: dutyRoster.currentDeputy.split('（')[0], phone: '13907110003' },
    { role: '司机', name: '刘长顺', phone: '13907110004' }
  ],
  getHandovers: () => handovers,
  /** 值班交接：登记交接档案并切换当班人员 */
  submitHandover({ fromOfficers, toOfficers, nextShift, summary }) {
    const unresolved = alarms.filter(a => a.status !== '已办结' && a.status !== '误报')
    const record = {
      id: `HO-${Date.now().toString().slice(-6)}`,
      time: formatNow(),
      fromOfficers,
      toOfficers,
      unresolvedCount: unresolved.length,
      summary
    }
    handovers.unshift(record)
    const parts = String(toOfficers).split('/')
    dutyRoster.prevChief = dutyRoster.currentChief.split('（')[0]
    dutyRoster.prevDeputy = dutyRoster.currentDeputy.split('（')[0]
    dutyRoster.currentChief = (parts[0] || '周志强').trim() + '（高级工程师）'
    dutyRoster.currentDeputy = (parts[1] || '赵明宇').trim() + '（水文工程师）'
    dutyRoster.shiftName = nextShift || dutyRoster.shiftName
    return record
  },
  getStationHighestLevel,
  /** 值班处置登记：变更状态并追加处置记录 */
  disposeAlarm(alarmId, action, handler, note) {
    const alarm = alarms.find(a => a.id === alarmId)
    if (!alarm) return null
    alarm.status = action
    alarm.handler = handler || alarm.handler
    alarm.records.push({
      time: formatNow(),
      actor: handler || '值班员',
      action: action === '已办结' ? '处置办结' : action,
      note: note || '值班处置登记。'
    })
    return alarm
  },
  /** 一键发送通知：最高等级的 n 条未确认报警通知值班人员，置为处置中 */
  dispatchTopAlarms(n = 5) {
    const chief = dutyRoster.currentChief.split('（')[0]
    const deputy = dutyRoster.currentDeputy.split('（')[0]
    const targets = alarms
      .filter(a => a.status === '未确认')
      .sort((a, b) => LEVEL_META[b.level].rank - LEVEL_META[a.level].rank || String(b.occurTime).localeCompare(String(a.occurTime)))
      .slice(0, n)
    targets.forEach(alarm => {
      alarm.status = '处置中'
      alarm.handler = chief
      alarm.records.push({
        time: formatNow(),
        actor: '值班室',
        action: '发送通知',
        session: true, // 本次会话实时产生，通知动态中优先展示
        note: `已通知带班领导王建华、主班${chief}、副班${deputy}（模拟短信+平台消息）。`
      })
    })
    return targets.length
  }
}

export default cockpitStore
