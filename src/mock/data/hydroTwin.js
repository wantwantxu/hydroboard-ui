function pad(n) {
  return String(n).padStart(2, '0')
}

function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj))
}

export const HYDRO_MODELS = {
  xaj: {
    key: 'xaj',
    name: '新安江',
    title: '新安江模型',
    desc: '三层蒸散发 · 蓄满产流 · 三水源划分',
    blurb: '适用于湿润与半湿润地区。采用三层蒸散发模式、蓄满产流抛物线计算净雨，通过自由水蓄水库划分为地表、壤中流和地下径流。',
    icon: 'el-icon-s-grid',
    tone: 'sky',
    peakMultiplier: 1.0,
    lagShift: 0,
    calibKeys: ['WUM', 'WLM', 'B', 'SM', 'KG', 'KSS'],
    paramGroups: [
      {
        groupName: '蒸散发参数 (ET)',
        params: [
          { key: 'K', name: '蒸散发能力折算系数', val: 0.92, min: 0.5, max: 2.0, step: 0.01, unit: '-', desc: '流域蒸散发能力与蒸发皿观测值之比' },
          { key: 'WUM', name: '上层张力水容量', val: 20, min: 5, max: 40, step: 1, unit: 'mm', desc: '上层土壤及植被截留蓄水容量' },
          { key: 'WLM', name: '下层张力水容量', val: 70, min: 40, max: 90, step: 1, unit: 'mm', desc: '下层张力水蓄水容量' },
          { key: 'WDM', name: '深层张力水容量', val: 45, min: 20, max: 80, step: 1, unit: 'mm', desc: '深层张力水蓄水容量；WM = WUM + WLM + WDM' },
          { key: 'C', name: '深层蒸散发系数', val: 0.16, min: 0.08, max: 0.25, step: 0.01, unit: '-', desc: '深层蒸散发占蒸散发能力的比例' }
        ]
      },
      {
        groupName: '蓄满产流参数 (Runoff Generation)',
        params: [
          { key: 'B', name: '张力水蓄水容量曲线方次', val: 0.3, min: 0.1, max: 0.6, step: 0.01, unit: '-', desc: '反映流域蓄水容量空间分布不均匀性' },
          { key: 'IMP', name: '不透水面积比例', val: 0.02, min: 0.0, max: 0.5, step: 0.005, unit: '-', desc: '水体及城镇硬化面积占全流域比' }
        ]
      },
      {
        groupName: '三水源划分参数 (Separation)',
        params: [
          { key: 'SM', name: '自由水蓄水容量', val: 32, min: 5, max: 80, step: 1, unit: 'mm', desc: '表层自由水蓄水库平均容量' },
          { key: 'EX', name: '自由水蓄水容量曲线指数', val: 1.2, min: 1.0, max: 2.0, step: 0.05, unit: '-', desc: '自由水蓄水容量空间分布不均匀性' },
          { key: 'KG', name: '地下水出流系数', val: 0.32, min: 0.05, max: 0.6, step: 0.01, unit: '-', desc: '自由水蓄水库向地下径流的出流系数' },
          { key: 'KSS', name: '壤中流出流系数', val: 0.38, min: 0.05, max: 0.6, step: 0.01, unit: '-', desc: '自由水蓄水库向壤中流的出流系数（KI/KSS）' }
        ]
      },
      {
        groupName: '汇流参数 (Routing)',
        params: [
          { key: 'CI', name: '壤中流消退系数', val: 0.82, min: 0.01, max: 0.999, step: 0.01, unit: '-', desc: '壤中流线性水库消退系数' },
          { key: 'CG', name: '地下水消退系数', val: 0.98, min: 0.05, max: 0.999, step: 0.001, unit: '-', desc: '地下径流线性水库消退系数' },
          { key: 'CS', name: '河网蓄水消退系数', val: 0.75, min: 0.01, max: 0.999, step: 0.01, unit: '-', desc: '地面径流经河网调蓄的时段消退系数' },
          { key: 'L', name: '河网汇流滞时', val: 2, min: 0, max: 10, step: 1, unit: '时段', desc: '单元内河网汇流滞时（时段数）' }
        ]
      },
      {
        kind: 'initial',
        groupName: '初始状态',
        params: [
          { key: 'WU0', name: '上层土壤含水量', val: 12, min: 0, max: 40, step: 0.5, unit: 'mm', desc: '起报时刻上层张力水蓄量，不宜超过 WUM' },
          { key: 'WL0', name: '下层土壤含水量', val: 48, min: 0, max: 90, step: 0.5, unit: 'mm', desc: '起报时刻下层张力水蓄量，不宜超过 WLM' },
          { key: 'WD0', name: '深层土壤含水量', val: 40, min: 0, max: 80, step: 0.5, unit: 'mm', desc: '起报时刻深层张力水蓄量，不宜超过 WDM' },
          { key: 'S0', name: '初始自由水蓄量', val: 8, min: 0, max: 80, step: 0.5, unit: 'mm', desc: '起报时刻产流面积上平均自由水深' },
          { key: 'FR0', name: '初始产流面积比', val: 0.25, min: 0.0, max: 1.0, step: 0.01, unit: '-', desc: '起报时刻产流面积占透水面积比例' },
          { key: 'QRSS0', name: '壤中流初始流量', val: 80, min: 0, max: 2000, step: 5, unit: 'm³/s', desc: '起报时刻壤中流成分流量' },
          { key: 'QRG0', name: '地下水初始流量', val: 120, min: 0, max: 3000, step: 5, unit: 'm³/s', desc: '起报时刻地下径流成分流量' }
        ]
      }
    ]
  },
  api: {
    key: 'api',
    name: 'API',
    title: 'API 经验降雨径流模型',
    desc: '前期影响雨量 Pa · P+Pa 经验相关',
    blurb: '逐日递推计算前期影响雨量 Pa，建立 P+Pa 与次洪净雨深 R 的经验相关，结合时段单位线推求出口流量过程。',
    icon: 'el-icon-cloudy',
    tone: 'teal',
    paramMode: 'edit',
    supportsCalibration: true,
    calibKeys: ['Ka', 'Imm', 'fc', 'UH_Tp', 'UH_Qp'],
    peakMultiplier: 0.94,
    lagShift: 1,
    paramGroups: [
      {
        groupName: '前期影响雨量递推参数 (Pa Index)',
        params: [
          { key: 'Ka', name: '前期雨量日消退系数', val: 0.88, min: 0.75, max: 0.96, step: 0.01, unit: '-', desc: '无雨日土壤含水量逐日衰减率' },
          { key: 'Pa0', name: '起报前期影响雨量', val: 42.5, min: 0, max: 120, step: 0.5, unit: 'mm', desc: '降雨开始前流域土壤蓄水折算雨量' },
          { key: 'Imm', name: '流域最大蓄水容量 Im', val: 115, min: 60, max: 180, step: 5, unit: 'mm', desc: 'Pa 递推上限值' },
          { key: 'fc', name: '稳渗率参数', val: 2.4, min: 0.5, max: 8.0, step: 0.1, unit: 'mm/h', desc: '降雨后期土壤稳定下渗损失率' }
        ]
      },
      {
        groupName: '时段单位线汇流参数 (Unit Hydrograph)',
        params: [
          { key: 'UH_Tp', name: '单位线峰现滞时', val: 6.0, min: 2.0, max: 18.0, step: 0.5, unit: 'h', desc: '10mm 净雨单位线洪峰出现时间' },
          { key: 'UH_Qp', name: '单位线峰值模数', val: 215, min: 80, max: 500, step: 5, unit: 'm³/s', desc: '10mm 单位净雨产生的洪峰流量' }
        ]
      }
    ]
  },
  giuh: {
    key: 'giuh',
    name: '地貌单位线',
    title: '地貌单位线法',
    desc: '霍顿定律 RB/RL/RA · 河网动力波速',
    blurb: '将水文汇流概率分布与流域地貌拓扑及水动力学特征波速耦合，适用于无资料或缺资料山丘区流域洪水预报。',
    icon: 'el-icon-share',
    tone: 'emerald',
    paramMode: 'upload',
    supportsCalibration: false,
    peakMultiplier: 1.06,
    lagShift: -1,
    paramGroups: [
      {
        kind: 'initial',
        groupName: '初始状态',
        params: [
          { key: 'Phi_idx', name: '平均入渗指数 φ', val: 1.85, min: 0.2, max: 6.0, step: 0.05, unit: 'mm/h', desc: '稳定入渗率，控制产流损失' },
          { key: 'Ia_loss', name: '初期降雨损失 Ia', val: 14.0, min: 2.0, max: 45.0, step: 0.5, unit: 'mm', desc: '植物截留与洼地填洼损失' }
        ]
      },
      {
        groupName: '河网参数设置 (Network Topology)',
        params: [
          { key: 'Omega', name: '最高河阶 Ω', val: 5, min: 2, max: 10, step: 1, unit: '阶', desc: 'Strahler 河网分级最高河道等级' },
          { key: 'RB', name: '分岔比 RB', val: 4.15, min: 2.5, max: 6.0, step: 0.05, unit: '-', desc: '相邻两级河道数之比 N(ω)/N(ω+1)' },
          { key: 'RL', name: '河长比 RL', val: 2.18, min: 1.5, max: 3.5, step: 0.02, unit: '-', desc: '相邻两级平均河长之比 L(ω+1)/L(ω)' },
          { key: 'RA', name: '面积比 RA', val: 4.42, min: 3.0, max: 6.5, step: 0.05, unit: '-', desc: '相邻两级平均集水面积之比 A(ω+1)/A(ω)' }
        ]
      },
      {
        groupName: '河网动力参数',
        params: [
          { key: 'V_wave', name: '特征洪水波速 V', val: 2.65, min: 0.8, max: 5.5, step: 0.05, unit: 'm/s', desc: '决定 GIUH 峰值与峰现时间' },
          { key: 'L_omega', name: '特征河长 LΩ', val: 68.5, min: 10.0, max: 250.0, step: 0.5, unit: 'km', desc: '最高级干流河道特征演进长度' }
        ]
      }
    ]
  },
  updown: {
    key: 'updown',
    name: '上下游相关',
    calibKeys: ['lagHours', 'a', 'b'],
    title: '上下游相关预报模型',
    desc: '相应水位/流量 · 传播滞时与区间合成',
    blurb: '利用上游控制站实测流量过程，考虑传播时间与坦化折减，叠加区间入流实现干流断面作业预报。',
    icon: 'el-icon-sort',
    tone: 'indigo',
    peakMultiplier: 1.02,
    lagShift: -1,
    paramGroups: [
      {
        groupName: '干流洪水波传播与坦化参数',
        params: [
          { key: 'Tau', name: '上下游平均传播时间 τ', val: 9.0, min: 2.0, max: 36.0, step: 0.5, unit: 'h', desc: '上游站洪峰传播至下游平均历时' },
          { key: 'Alpha', name: '洪峰坦化折减系数 α', val: 0.93, min: 0.70, max: 1.05, step: 0.01, unit: '-', desc: '河道槽蓄对上游洪峰的削减比例' },
          { key: 'Beta', name: '大洪水波速非线性修正 β', val: 0.15, min: 0.0, max: 0.5, step: 0.01, unit: '-', desc: '高水期波速加快修正' }
        ]
      },
      {
        groupName: '区间入流合成参数',
        params: [
          { key: 'W_int', name: '区间产流面积权重', val: 0.28, min: 0.05, max: 0.60, step: 0.01, unit: '-', desc: '未控区间面积占比' },
          { key: 'R_coef', name: '区间综合径流系数', val: 0.62, min: 0.20, max: 0.90, step: 0.02, unit: '-', desc: '区间暴雨转化为区间入流比例' }
        ]
      }
    ]
  },
  muskingum: {
    key: 'muskingum',
    name: '马斯京根',
    calibKeys: ['K', 'X'],
    title: '马斯京根河道演进模型',
    desc: '槽蓄方程 · 分段连续演进 (K, x, N)',
    blurb: '基于水量平衡与线性槽蓄方程，将长河道划分为 N 个特征河段依次演算。',
    icon: 'el-icon-data-line',
    tone: 'amber',
    peakMultiplier: 0.97,
    lagShift: 2,
    paramGroups: [
      {
        groupName: '槽蓄方程物理参数 (Storage Equation)',
        params: [
          { key: 'K', name: '蓄量常数 (传播时间 K)', val: 3.0, min: 0.5, max: 12.0, step: 0.1, unit: 'h', desc: '河段槽蓄量与蓄量流量之比' },
          { key: 'X', name: '流量比重因子 x', val: 0.24, min: 0.0, max: 0.50, step: 0.01, unit: '-', desc: '天然河道一般取 0.15~0.35' },
          { key: 'N', name: '特征河段分段数 N', val: 4, min: 1, max: 15, step: 1, unit: '段', desc: '需满足 K/N ≈ Δt 稳定性条件' },
          { key: 'Ql_coef', name: '沿程旁侧入流折算系数', val: 1.08, min: 0.80, max: 1.50, step: 0.02, unit: '-', desc: '两岸漫流补给流量修正' }
        ]
      }
    ]
  },
  cascade: {
    key: 'cascade',
    name: '梯级预报',
    title: '梯级水库联合预报模型',
    desc: '多库调蓄演算 · 防洪库容与区间叠加',
    blurb: '耦合区间产汇流与水库调洪演算，动态模拟上游控泄与区间洪水叠加演进。',
    icon: 'el-icon-office-building',
    tone: 'rose',
    peakMultiplier: 0.84,
    lagShift: 3,
    paramGroups: [
      {
        groupName: '梯级水库防洪限制与控泄参数',
        params: [
          { key: 'Z_limit_1', name: '上游龙头库汛限水位', val: 395.0, min: 370, max: 410, step: 0.5, unit: 'm', desc: '主汛期防洪限制水位' },
          { key: 'Q_spill_1', name: '上游库最大控泄流量', val: 2600, min: 800, max: 6000, step: 100, unit: 'm³/s', desc: '规程允许最大下泄流量' },
          { key: 'C_weir', name: '溢洪道堰流流量系数', val: 0.46, min: 0.35, max: 0.52, step: 0.01, unit: '-', desc: 'WES 实用堰自由泄流系数' },
          { key: 'Tau_res', name: '梯级库间河道传播滞时', val: 4.0, min: 1.0, max: 12.0, step: 0.5, unit: 'h', desc: '上游出库至下游库尾传播时间' }
        ]
      }
    ]
  }
}

export const HYDRO_MODEL_LIST = Object.values(HYDRO_MODELS)

export function createBasinsData() {
  return [
    {
      id: 'qingjiang',
      name: '清江流域 · 隔河岩断面',
      code: '60807200',
      river: '长江一级支流清江',
      area: 14430,
      length: 423.0,
      slope: 2.15,
      warnZ: 200.0,
      warnQ: 4500,
      guarQ: 6800,
      baseFlow: 460,
      selectedNodeId: 'st1',
      stations: [
        { id: 'st1', code: '60801100', name: '利川源头雨量站', type: '雨量站', elev: '1085 m', weight: 0.18, reading: '18.5 mm/h', active: true, x: 95, y: 110, targetId: 'st3', dist: 68, lag: 4.5 },
        { id: 'st2', code: '60803500', name: '宣恩忠建河站', type: '雨量站', elev: '740 m', weight: 0.16, reading: '22.0 mm/h', active: true, x: 110, y: 315, targetId: 'st3', dist: 54, lag: 3.5 },
        { id: 'st3', code: '60802300', name: '恩施干流控制站', type: '水文站', elev: '418 m', weight: 0.16, reading: '1,420 m³/s', active: true, x: 265, y: 210, targetId: 'st4', dist: 82, lag: 5.0 },
        { id: 'st4', code: '60804800', name: '水布垭龙头水库', type: '梯级水库', elev: '396.4 m', weight: 0.14, reading: '入库 2,150 m³/s', active: true, x: 435, y: 210, targetId: 'st7', dist: 76, lag: 4.0 },
        { id: 'st5', code: '60805900', name: '巴东野三关站', type: '雨量站', elev: '890 m', weight: 0.12, reading: '14.2 mm/h', active: true, x: 445, y: 80, targetId: 'st7', dist: 42, lag: 2.5 },
        { id: 'st6', code: '60806400', name: '鹤峰走马暴雨站', type: '雨量站', elev: '815 m', weight: 0.14, reading: '26.8 mm/h', active: true, x: 455, y: 345, targetId: 'st7', dist: 48, lag: 3.0 },
        { id: 'st7', code: '60807200', name: '隔河岩控制断面', type: '梯级水库', elev: '197.8 m', weight: 0.10, reading: '4,120 m³/s', active: true, x: 615, y: 210, targetId: 'st8', dist: 35, lag: 1.5 },
        { id: 'st8', code: '60808900', name: '长阳高家堰站', type: '水位站', elev: '64.25 m', weight: 0.00, reading: '64.25 m', active: true, x: 710, y: 295, targetId: '', dist: 0, lag: 0 }
      ]
    },
    {
      id: 'jinsha',
      name: '金沙江 · 溪洛渡断面',
      code: '60105400',
      river: '长江上游金沙江干流',
      area: 454400,
      length: 2290.0,
      slope: 1.42,
      warnZ: 600.0,
      warnQ: 18500,
      guarQ: 26000,
      baseFlow: 3200,
      selectedNodeId: 'js1',
      stations: [
        { id: 'js1', code: '60101200', name: '攀枝花雅砻江口', type: '水文站', elev: '985 m', weight: 0.25, reading: '4,820 m³/s', active: true, x: 110, y: 140, targetId: 'js3', dist: 145, lag: 8.0 },
        { id: 'js2', code: '60102500', name: '会东普渡河雨量站', type: '雨量站', elev: '1620 m', weight: 0.20, reading: '12.6 mm/h', active: true, x: 130, y: 310, targetId: 'js3', dist: 95, lag: 5.5 },
        { id: 'js3', code: '60103800', name: '白鹤滩梯级水库', type: '梯级水库', elev: '822.5 m', weight: 0.25, reading: '9,640 m³/s', active: true, x: 375, y: 220, targetId: 'js5', dist: 110, lag: 6.0 },
        { id: 'js4', code: '60104100', name: '昭通牛栏江雨量站', type: '雨量站', elev: '1480 m', weight: 0.15, reading: '19.4 mm/h', active: true, x: 410, y: 85, targetId: 'js5', dist: 65, lag: 3.5 },
        { id: 'js5', code: '60105400', name: '溪洛渡控制断面', type: '梯级水库', elev: '596.2 m', weight: 0.15, reading: '14,200 m³/s', active: true, x: 640, y: 220, targetId: '', dist: 0, lag: 0 }
      ]
    },
    {
      id: 'minjiang',
      name: '岷江流域 · 紫坪铺断面',
      code: '60503100',
      river: '长江上游一级支流岷江',
      area: 22662,
      length: 341.0,
      slope: 4.85,
      warnZ: 877.0,
      warnQ: 3200,
      guarQ: 4800,
      baseFlow: 380,
      selectedNodeId: 'mj1',
      stations: [
        { id: 'mj1', code: '60501100', name: '松潘源头雨量站', type: '雨量站', elev: '2850 m', weight: 0.22, reading: '15.0 mm/h', active: true, x: 115, y: 120, targetId: 'mj3', dist: 88, lag: 4.0 },
        { id: 'mj2', code: '60501800', name: '黑水河支流站', type: '水文站', elev: '1790 m', weight: 0.24, reading: '640 m³/s', active: true, x: 130, y: 310, targetId: 'mj3', dist: 62, lag: 3.0 },
        { id: 'mj3', code: '60502400', name: '汶川干流水文站', type: '水文站', elev: '1320 m', weight: 0.24, reading: '1,480 m³/s', active: true, x: 385, y: 215, targetId: 'mj5', dist: 52, lag: 2.5 },
        { id: 'mj4', code: '60502900', name: '映秀卧龙暴雨站', type: '雨量站', elev: '1540 m', weight: 0.15, reading: '24.5 mm/h', active: true, x: 420, y: 345, targetId: 'mj5', dist: 28, lag: 1.5 },
        { id: 'mj5', code: '60503100', name: '紫坪铺控制断面', type: '梯级水库', elev: '874.5 m', weight: 0.15, reading: '2,490 m³/s', active: true, x: 645, y: 215, targetId: '', dist: 0, lag: 0 }
      ]
    },
    {
      id: 'hanjiang',
      name: '汉江上游 · 丹江口断面',
      code: '61204800',
      river: '长江最大支流汉江',
      area: 95200,
      length: 925.0,
      slope: 0.95,
      warnZ: 163.5,
      warnQ: 12000,
      guarQ: 17500,
      baseFlow: 950,
      selectedNodeId: 'hj1',
      stations: [
        { id: 'hj1', code: '61201100', name: '汉中干流水文站', type: '水文站', elev: '495 m', weight: 0.22, reading: '1,650 m³/s', active: true, x: 105, y: 180, targetId: 'hj3', dist: 165, lag: 11.0 },
        { id: 'hj2', code: '61202200', name: '任河大巴山雨量站', type: '雨量站', elev: '920 m', weight: 0.20, reading: '21.2 mm/h', active: true, x: 150, y: 330, targetId: 'hj3', dist: 85, lag: 5.5 },
        { id: 'hj3', code: '61203100', name: '安康水库控制站', type: '梯级水库', elev: '328.4 m', weight: 0.23, reading: '4,280 m³/s', active: true, x: 375, y: 220, targetId: 'hj5', dist: 140, lag: 8.5 },
        { id: 'hj4', code: '61203900', name: '堵河竹山雨量站', type: '雨量站', elev: '410 m', weight: 0.18, reading: '17.8 mm/h', active: true, x: 425, y: 345, targetId: 'hj5', dist: 72, lag: 4.5 },
        { id: 'hj5', code: '61204800', name: '丹江口控制断面', type: '梯级水库', elev: '162.1 m', weight: 0.17, reading: '7,850 m³/s', active: true, x: 645, y: 220, targetId: '', dist: 0, lag: 0 }
      ]
    }
  ]
}

export function extractParamsMap(modelKey) {
  const map = {}
  const def = HYDRO_MODELS[modelKey]
  if (!def) return map
  def.paramGroups.forEach((g) => {
    g.params.forEach((p) => { map[p.key] = p.val })
  })
  return map
}

export function createSchemesStore() {
  const store = {}
  Object.keys(HYDRO_MODELS).forEach((mKey) => {
    const base = extractParamsMap(mKey)
    const high = { ...base }
    Object.keys(high).forEach((k) => {
      high[k] = Number((high[k] * 1.04).toFixed(3))
    })
    store[mKey] = [
      {
        id: `${mKey}_sch_1`,
        name: '2026汛期主用方案_V1',
        desc: '基于近10年汛期多场次洪水联合率定的生产主用参数集',
        updatedAt: '2026-07-10',
        params: base
      },
      {
        id: `${mKey}_sch_2`,
        name: '特大暴雨高水率定方案',
        desc: '针对百年一遇量级强降雨工况优化的产汇流高水参数集',
        updatedAt: '2026-07-14',
        params: high
      }
    ]
  })
  return store
}

export function buildZqCurve(basin) {
  const z0 = (basin.warnZ || 100) - 8
  const list = []
  for (let i = 0; i <= 20; i++) {
    const z = z0 + i * 0.8
    const q = Math.round((basin.warnQ || 1000) * Math.pow((z - z0) / 8, 1.7))
    list.push({ z: Number(z.toFixed(2)), q })
  }
  return list
}

export function buildForecastRainfall(hours = 72) {
  const list = []
  for (let i = 0; i < hours; i++) {
    const rain = i < 18
      ? Math.max(0, 6 + Math.sin(i / 2.2) * 10 + (i % 3) * 1.2)
      : Math.max(0, 2.2 - (i - 18) / 40 + Math.sin(i / 5) * 1.1)
    list.push(Math.round(rain * 10) / 10)
  }
  return list
}

export function buildForecastSeries(basin, modelKey, hours = 72) {
  const model = HYDRO_MODELS[modelKey] || HYDRO_MODELS.xaj
  const warnQ = basin.warnQ || 4500
  const base = basin.baseFlow || 400
  const peakMul = model.peakMultiplier || 1
  const lag = model.lagShift || 0
  const now = new Date()
  now.setMinutes(0, 0, 0)
  const list = []
  const rainfall = buildForecastRainfall(hours)
  let peakQ = 0
  let peakIdx = 0
  let overHours = 0
  let volume = 0
  for (let i = 0; i < hours; i++) {
    const t = new Date(now.getTime() + i * 3600 * 1000)
    const rain = rainfall[i]
    const waveCenter = 28 + lag
    const q = Math.round(
      (base + warnQ * 0.95 * peakMul * Math.exp(-Math.pow((i - waveCenter) / 10, 2)) + Math.sin(i / 7) * 80) * 10
    ) / 10
    const z = Math.round(((basin.warnZ || 100) - 4 + q / (warnQ / 8)) * 100) / 100
    const status = q >= (basin.guarQ || warnQ * 1.4)
      ? '超保证'
      : q >= warnQ
        ? '超警戒'
        : rain > 8
          ? '产流中'
          : '平稳'
    if (q > peakQ) {
      peakQ = q
      peakIdx = i
    }
    if (q >= warnQ) overHours += 1
    volume += q * 3600
    list.push({
      step: i + 1,
      tm: fmt(t),
      rain: Math.round(rain * 10) / 10,
      q,
      z,
      status,
      netRain: Math.round(Math.max(0, rain * 0.62) * 10) / 10
    })
  }
  const runoffDepth = Math.round((volume / ((basin.area || 1000) * 1e6) * 1000) * 10) / 10
  return {
    series: list,
    summary: {
      peakQ,
      peakTime: list[peakIdx].tm.slice(5),
      peakStep: peakIdx + 1,
      totalVol: Math.round(volume / 1e4),
      runoffDepth,
      overHours,
      warnQ,
      warnLevel: peakQ >= (basin.guarQ || warnQ * 1.4) ? '红色预警 (超保证)' : peakQ >= warnQ ? '黄色预警 (超警戒)' : '蓝色提示',
      advice: peakQ >= warnQ ? '建议提前开启泄洪底孔预泄' : '维持常规调度监视'
    }
  }
}

export function buildGiuhKernel() {
  const list = []
  for (let i = 0; i <= 24; i++) {
    const u = Math.max(0, 0.148 * Math.exp(-Math.pow((i - 5.4) / 3.2, 2)))
    list.push({ t: i, u: Math.round(u * 1000) / 1000 })
  }
  return {
    series: list,
    qp: 0.148,
    tp: 5.4
  }
}

export {
  EVENT_TAG_OPTIONS,
  cloneEvents,
  cloneSampleSets,
  buildEventSeries,
  buildCompareFromEvent
} from './hydroEvents'

import { createDefaultEvents, buildCompareFromEvent } from './hydroEvents'

/** @deprecated 兼容旧引用，优先使用场次库 state.events */
export const COMPARE_EVENTS = createDefaultEvents()
  .filter((e) => e.tags.includes('compare'))
  .map((e) => ({
    id: e.id,
    name: `${e.name} (洪峰 ${e.peakQ.toLocaleString()} m³/s)`,
    peak: e.peakQ,
    nse: e.nse,
    peakErr: e.peakErr,
    timeErr: e.timeErr,
    grade: e.grade
  }))

export function buildCompareSeries(eventId, events) {
  const list = events && events.length ? events : createDefaultEvents()
  const ev = list.find((e) => e.id === eventId) || list.find((e) => (e.tags || []).includes('compare')) || list[0]
  return buildCompareFromEvent(ev)
}

export function cloneBasins() {
  return clone(createBasinsData())
}
