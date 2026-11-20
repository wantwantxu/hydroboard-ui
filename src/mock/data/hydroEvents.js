/** 场次洪水 / 样本集 mock（单站预报） */

export const EVENT_TAG_OPTIONS = [
  { value: 'calib', label: '率定' },
  { value: 'valid', label: '检验' },
  { value: 'compare', label: '对比' }
]

export function createDefaultEvents() {
  return [
    {
      id: '20200818',
      name: '2020.08 流域性特大暴雨洪水',
      basinId: 'qingjiang',
      startAt: '2020-08-15 08:00',
      endAt: '2020-08-20 08:00',
      peakQ: 6850,
      peakTime: '2020-08-18 14:00',
      tags: ['calib', 'compare'],
      grade: '甲级',
      nse: 0.91,
      peakErr: 3.2,
      timeErr: 1,
      remark: '全流域致灾暴雨，控制站超保证',
      enabled: true
    },
    {
      id: '20230722',
      name: '2023.07 局地强暴雨洪水',
      basinId: 'qingjiang',
      startAt: '2023-07-20 08:00',
      endAt: '2023-07-24 08:00',
      peakQ: 4920,
      peakTime: '2023-07-22 06:00',
      tags: ['calib', 'compare'],
      grade: '乙级',
      nse: 0.86,
      peakErr: 5.8,
      timeErr: 2,
      remark: '支流暴雨叠加区间入流',
      enabled: true
    },
    {
      id: '20240615',
      name: '2024.06 梅雨期复式双峰洪水',
      basinId: 'qingjiang',
      startAt: '2024-06-12 08:00',
      endAt: '2024-06-18 08:00',
      peakQ: 5460,
      peakTime: '2024-06-15 22:00',
      tags: ['valid', 'compare'],
      grade: '乙级',
      nse: 0.88,
      peakErr: 4.1,
      timeErr: 1,
      remark: '梅雨期复式过程，用于独立检验',
      enabled: true
    },
    {
      id: '20210812',
      name: '2021.08 秋季连阴雨过程',
      basinId: 'minjiang',
      startAt: '2021-08-10 08:00',
      endAt: '2021-08-16 08:00',
      peakQ: 3180,
      peakTime: '2021-08-12 18:00',
      tags: ['calib'],
      grade: '乙级',
      nse: 0.84,
      peakErr: 6.5,
      timeErr: 2,
      remark: '中小洪水率定补充样本',
      enabled: true
    },
    {
      id: '20250903',
      name: '2025.09 台风暴雨洪水',
      basinId: 'hanjiang',
      startAt: '2025-09-01 08:00',
      endAt: '2025-09-05 08:00',
      peakQ: 9720,
      peakTime: '2025-09-03 11:00',
      tags: ['valid', 'compare'],
      grade: '甲级',
      nse: 0.9,
      peakErr: 2.8,
      timeErr: 0,
      remark: '近年独立检验样本',
      enabled: true
    }
  ]
}

export function createDefaultSampleSets() {
  return [
    {
      id: 'set_calib_main',
      name: '2018~2024 汛期联合率定样本',
      purpose: 'calib',
      eventIds: ['20200818', '20230722', '20210812'],
      remark: '率定主用样本集'
    },
    {
      id: 'set_calib_high',
      name: '高水大洪水率定样本',
      purpose: 'calib',
      eventIds: ['20200818', '20230722'],
      remark: '侧重高水位量级'
    },
    {
      id: 'set_valid_main',
      name: '近年独立检验样本',
      purpose: 'valid',
      eventIds: ['20240615', '20250903'],
      remark: '检验期验证'
    },
    {
      id: 'set_valid_single',
      name: '梅雨双峰专项检验',
      purpose: 'valid',
      eventIds: ['20240615'],
      remark: '复式过程专项'
    }
  ]
}

export function cloneEvents() {
  return JSON.parse(JSON.stringify(createDefaultEvents()))
}

export function cloneSampleSets() {
  return JSON.parse(JSON.stringify(createDefaultSampleSets()))
}

export function buildEventSeries(event) {
  const peak = (event && event.peakQ) || 4000
  const list = []
  for (let i = 0; i < 48; i++) {
    const obs = Math.round(peak * 0.2 + peak * 0.8 * Math.exp(-Math.pow((i - 20) / 8, 2)) + Math.sin(i / 4) * 40)
    const sim = Math.round(obs * (1 + Math.sin(i / 3) * 0.04))
    list.push({ step: i + 1, obs, sim })
  }
  return list
}

export function buildCompareFromEvent(event) {
  const ev = event || createDefaultEvents()[0]
  return {
    event: ev,
    series: buildEventSeries(ev),
    metrics: {
      nse: ev.nse != null ? ev.nse : 0.85,
      peakErr: ev.peakErr != null ? ev.peakErr : 5,
      timeErr: ev.timeErr != null ? ev.timeErr : 1,
      kge: Math.round(((ev.nse != null ? ev.nse : 0.85) - 0.03) * 1000) / 1000,
      grade: ev.grade || '乙级'
    }
  }
}
