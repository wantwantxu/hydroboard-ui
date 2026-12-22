<template>
  <div class="wrap bg-com water-warn-panel">
    <h2><img src="/static/icon/icon_yj.png" alt="">水情超警</h2>
    <ul class="content">
      <li class="level-warn">
        <div class="ww-icon"><i class="el-icon-warning-outline"></i></div>
        <dl>
          <dt><span>{{ riverWarn }}</span><em>站</em></dt>
          <dd>河道超警戒</dd>
        </dl>
      </li>
      <li class="level-guard">
        <div class="ww-icon"><i class="el-icon-warning"></i></div>
        <dl>
          <dt><span>{{ riverGuard }}</span><em>站</em></dt>
          <dd>河道超保证</dd>
        </dl>
      </li>
      <li class="level-reservoir">
        <div class="ww-icon"><i class="el-icon-info"></i></div>
        <dl>
          <dt><span>{{ rsvrWarn }}</span><em>座</em></dt>
          <dd>水库超汛限</dd>
        </dl>
      </li>
    </ul>
  </div>
</template>

<script>
import Api from '@/api'

export default {
  data() {
    return {
      riverWarn: '--',
      riverGuard: '--',
      rsvrWarn: '--'
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    loadData() {
      Api.listOut({}).then((res) => {
        const list = (res && (res.result || res.data)) || res || []
        this.riverWarn = Array.isArray(list) ? list.length : 0
      }).catch(() => { this.riverWarn = '--' })

      Api.listOutOfGrz({}).then((res) => {
        const list = (res && (res.result || res.data)) || res || []
        this.riverGuard = Array.isArray(list) ? list.length : 0
      }).catch(() => { this.riverGuard = '--' })

      Api.listOutReservoir({}).then((res) => {
        const list = (res && (res.result || res.data)) || res || []
        this.rsvrWarn = Array.isArray(list) ? list.length : 0
      }).catch(() => { this.rsvrWarn = '--' })
    }
  }
}
</script>

<style lang="scss" scoped>
.wrap {
  padding: 0.75rem 0.875rem 0.875rem;
}
h2 {
  margin: 0 0 0.65rem;
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #cfefff;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  img { width: 1rem; height: 1rem; }

  &:before {
    content: '';
    width: 3px;
    height: 0.95rem;
    border-radius: 2px;
    background: #00fff6;
    box-shadow: 0 0 8px rgba(0, 255, 246, 0.6);
  }
}
.content {
  display: flex;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    flex: 1;
    min-width: 0;
    text-align: center;
    padding: 0.65rem 0.25rem 0.55rem;
    border: 1px solid rgba(0, 255, 246, 0.16);
    border-top: 2px solid var(--ww-accent, #00fcff);
    border-radius: 4px;
    background: linear-gradient(180deg, rgba(0, 255, 246, 0.06), rgba(0, 140, 255, 0.03));

    .ww-icon {
      color: var(--ww-accent, #00fcff);
      font-size: 0.85rem;
      line-height: 1;
      margin-bottom: 0.3rem;
      opacity: 0.9;
    }

    dt {
      line-height: 1.2;
      white-space: nowrap;

      span {
        font-family: 'hb-digit', Consolas, Monaco, monospace;
        font-size: 1.4rem;
        font-weight: 700;
        color: var(--ww-accent, #00fcff);
        text-shadow: 0 0 10px rgba(0, 255, 246, 0.2);
      }

      em {
        font-style: normal;
        font-size: 0.72rem;
        color: #9ec9e8;
        margin-left: 0.12rem;
      }
    }

    dd {
      margin: 0.35rem 0 0;
      font-size: 0.72rem;
      color: #9ec9e8;
      white-space: nowrap;
    }
  }

  .level-warn { --ww-accent: #ffee4d; }
  .level-guard { --ww-accent: #ff994a; }
  .level-reservoir { --ww-accent: #00fcff; }
}
</style>
