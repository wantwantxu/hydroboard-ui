export const DEMO_VIDEO_TREE = [
  {
    id: 'basin_qingyun',
    label: '青云河流域',
    children: [
      {
        id: 'area_upstream',
        label: '上游控制区',
        children: [
          { id: 'cam_001', label: '青云站闸前', stcd: 'CAM001', online: true, ptz: true, lat: 30.72, lng: 104.02, river: '青云河', region: '船山区' },
          { id: 'cam_002', label: '青云站库区', stcd: 'CAM002', online: true, ptz: true, lat: 30.71, lng: 104.03, river: '青云河', region: '船山区' },
          { id: 'cam_003', label: '上游雨量站周边', stcd: 'CAM003', online: false, ptz: false, lat: 30.74, lng: 104.00, river: '青云河', region: '安居区' }
        ]
      },
      {
        id: 'area_mid',
        label: '中游隐患段',
        children: [
          { id: 'cam_004', label: '锦江口大桥', stcd: 'CAM004', online: true, ptz: true, lat: 30.66, lng: 104.08, river: '锦江', region: '船山区' },
          { id: 'cam_005', label: '蓝溪桥断面', stcd: 'CAM005', online: true, ptz: false, lat: 30.64, lng: 104.10, river: '锦江', region: '安居区' },
          { id: 'cam_006', label: '堤防巡查点 A', stcd: 'CAM006', online: true, ptz: true, lat: 30.65, lng: 104.07, river: '锦江', region: '船山区' }
        ]
      }
    ]
  },
  {
    id: 'basin_danjiang',
    label: '丹江口库区',
    children: [
      {
        id: 'area_dam',
        label: '枢纽工程区',
        children: [
          { id: 'cam_007', label: '大坝坝顶', stcd: 'CAM007', online: true, ptz: true, lat: 32.70, lng: 111.50, river: '汉江', region: '蓬溪县' },
          { id: 'cam_008', label: '溢洪道入口', stcd: 'CAM008', online: true, ptz: true, lat: 32.69, lng: 111.51, river: '汉江', region: '蓬溪县' },
          { id: 'cam_009', label: '厂房进水口', stcd: 'CAM009', online: false, ptz: true, lat: 32.68, lng: 111.49, river: '汉江', region: '大英县' }
        ]
      }
    ]
  }
]

export function flattenVideoLeaves(nodes = DEMO_VIDEO_TREE, out = []) {
  nodes.forEach((n) => {
    if (n.children && n.children.length) flattenVideoLeaves(n.children, out)
    else if (n.stcd) out.push(n)
  })
  return out
}

export function listVideoCameras() {
  return flattenVideoLeaves().map((c) => ({
    ...c,
    stnm: c.label,
    status: c.online ? 'online' : 'offline',
    tm: '2026-07-18 10:00:00'
  }))
}
