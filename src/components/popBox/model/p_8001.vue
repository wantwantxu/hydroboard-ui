<template>
  <div class="pop-body">
    <div class="meta">
      <div class="item">
        <span>编码</span>
        <strong>{{ options.stcd || '—' }}</strong>
      </div>
      <div class="item">
        <span>状态</span>
        <strong :class="options.online ? 'on' : 'off'">{{ options.online ? '在线' : '离线' }}</strong>
      </div>
      <div class="item">
        <span>云台</span>
        <strong>{{ options.ptz ? '支持' : '固定镜头' }}</strong>
      </div>
    </div>

    <div class="player">
      <template v-if="options.online">
        <div class="live-mock">
          <i class="el-icon-video-play"></i>
          <p>{{ options.stnm || options.name }} · 实时预览</p>
        </div>
        <span class="badge on">LIVE</span>
      </template>
      <template v-else>
        <div class="empty">
          <img class="nosign" src="@/assets/images/nosignal.png" alt="无信号">
          <p>摄像头离线或暂无视频信号</p>
        </div>
        <span class="badge off">OFF</span>
      </template>
    </div>
  </div>
</template>

<script>
export default {
  name: 'P8001',
  props: {
    options: { type: Object, default: () => ({}) }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.pop-body {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 2px 8px;
  box-sizing: border-box;
}
.meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.item {
  background: rgba(0, 255, 246, 0.06);
  border: 1px solid rgba(0, 255, 246, 0.2);
  border-radius: 6px;
  padding: 8px 10px;
  span {
    display: block;
    font-size: 11px;
    color: rgba(155, 190, 205, 0.85);
  }
  strong {
    display: block;
    margin-top: 4px;
    font-size: 14px;
    color: #e2e8f0;
    &.on { color: #34d399; }
    &.off { color: #94a3b8; }
  }
}
.player {
  position: relative;
  flex: 1;
  min-height: 280px;
  border-radius: 8px;
  border: 1px solid rgba(0, 255, 246, 0.25);
  background: #020617;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.live-mock {
  text-align: center;
  color: #67e8f9;
  i { font-size: 42px; }
  p { margin: 10px 0 0; font-size: 14px; color: #94a3b8; }
}
.empty {
  text-align: center;
  .nosign {
    width: 180px;
    max-width: 60%;
    opacity: 0.75;
  }
  p {
    margin: 12px 0 0;
    color: rgba(255, 255, 255, 0.85);
    font-size: 14px;
  }
}
.badge {
  position: absolute;
  right: 12px;
  bottom: 12px;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 4px;
  &.on { color: #ecfdf5; background: rgba(16, 185, 129, 0.75); }
  &.off { color: #e2e8f0; background: rgba(100, 116, 139, 0.75); }
}
</style>
