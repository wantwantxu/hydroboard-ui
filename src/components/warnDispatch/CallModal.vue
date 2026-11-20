<template>
  <div class="call-mask" v-if="visible" @click.self="$emit('close')">
    <div class="call-dialog bg-com">
      <div class="icon-ring"><i class="el-icon-phone"></i></div>
      <h3>正在呼叫：{{ officer.name || '责任人' }}</h3>
      <p class="phone">{{ officer.phone || '—' }} (演示专线)</p>
      <div class="hint">正在建立安全语音与视频直连通道...</div>
      <div class="actions">
        <button type="button" class="btn danger" @click="$emit('close')">挂断呼叫</button>
        <button type="button" class="btn ok" @click="forceInsert">强插大喇叭</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WarnCallModal',
  props: {
    visible: { type: Boolean, default: false },
    officer: { type: Object, default: () => ({}) }
  },
  methods: {
    forceInsert() {
      this.$emit('force-insert', this.officer)
      this.$emit('close')
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
.call-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.call-dialog {
  width: min(360px, 92vw);
  padding: 24px 20px;
  border-radius: 8px;
  border: 1px solid rgba(0, 255, 246, 0.35);
  text-align: center;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55);
}

.icon-ring {
  width: 64px;
  height: 64px;
  margin: 0 auto 12px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #00fff6;
  font-size: 24px;
  background: rgba(0, 255, 246, 0.12);
  border: 1px solid rgba(0, 255, 246, 0.4);
  animation: pulse 1.6s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(0.95); opacity: 0.9; }
  50% { transform: scale(1.08); opacity: 1; }
}

h3 {
  margin: 0;
  font-size: 16px;
  color: #fff;
}

.phone {
  margin: 6px 0 0;
  font-size: 12px;
  color: #00fff6;
  font-family: Consolas, Monaco, monospace;
}

.hint {
  margin-top: 14px;
  padding: 10px;
  border-radius: 4px;
  background: rgba(0, 18, 32, 0.6);
  border: 1px solid rgba(0, 255, 246, 0.18);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.actions {
  margin-top: 16px;
  display: flex;
  gap: 10px;
}

.btn {
  flex: 1;
  appearance: none;
  border: 0;
  border-radius: 6px;
  padding: 10px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  color: #fff;

  &.danger { background: #e11d48; }
  &.ok { background: #059669; }
}
</style>
