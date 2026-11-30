<template>
  <div class="login-page">
    <div class="login-grid" aria-hidden="true"></div>
    <div class="login-orb is-one" aria-hidden="true"></div>
    <div class="login-orb is-two" aria-hidden="true"></div>
    <div class="login-orb is-three" aria-hidden="true"></div>

    <main class="login-shell">
      <section class="login-intro">
        <div class="login-brand">
          <span class="brand-mark" aria-hidden="true"></span>
          <span>HYDROLINK</span>
        </div>
        <h1>水情一张图</h1>
        <p>水雨情监测 · 智能预报 · 协同服务</p>
      </section>

      <section class="login-card">
        <div class="card-heading">
          <span class="eyebrow">PLATFORM ACCESS</span>
          <h2>账号登录</h2>
          <p>请使用水利平台账号访问系统</p>
        </div>

        <el-form ref="form" :model="form" :rules="rules" label-position="top" @submit.native.prevent="submit">
          <el-form-item prop="username">
            <el-input v-model="form.username" name="username" autocomplete="username" placeholder="请输入用户名" @keyup.enter.native="submit">
              <i slot="prefix" class="el-icon-user"></i>
            </el-input>
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="form.password" name="password" autocomplete="current-password" :type="passwordVisible ? 'text' : 'password'" placeholder="请输入密码" @keyup.enter.native="submit">
              <i slot="prefix" class="el-icon-lock"></i>
              <i slot="suffix" class="password-toggle" :class="passwordVisible ? 'el-icon-view' : 'el-icon-key'" @click="passwordVisible = !passwordVisible"></i>
            </el-input>
          </el-form-item>
          <el-form-item>
            <button class="login-submit" type="submit" :disabled="loading">
              <span v-if="!loading">登 录</span>
              <span v-else>正在认证...</span>
            </button>
          </el-form-item>
        </el-form>

        <div class="demo-accounts">
          <span>演示账号</span>
          <code>admin / admin123</code>
          <code>operator / operator123</code>
          <code>viewer / viewer123</code>
        </div>
      </section>
    </main>

    <footer class="login-footer">水利平台 · 认证与数据服务</footer>
  </div>
</template>

<script>
import AppService from '@/store/services/appService'

export default {
  name: 'Login',
  data() {
    return {
      loading: false,
      passwordVisible: false,
      form: {
        username: 'admin',
        password: ''
      },
      rules: {
        username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
        password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
      }
    }
  },
  methods: {
    async submit() {
      if (this.loading) return
      const valid = await this.$refs.form.validate().catch(() => false)
      if (!valid) return

      this.loading = true
      try {
        await AppService.login({
          username: this.form.username.trim(),
          password: this.form.password
        })
        const redirect = this.$route.query.redirect
        const target = typeof redirect === 'string' && redirect.startsWith('/') && redirect !== '/login'
          ? redirect
          : AppService.getFirstMenuPath()
        await this.$router.replace(target)
      } catch (error) {
        this.form.password = ''
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  position: fixed;
  inset: 0;
  z-index: 20000;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #eaffff;
  background:
    radial-gradient(circle at 18% 22%, rgba(0, 174, 255, 0.22), transparent 32%),
    radial-gradient(circle at 82% 78%, rgba(0, 255, 196, 0.16), transparent 30%),
    linear-gradient(135deg, #03111f 0%, #06283a 48%, #03121f 100%);
}

.login-grid {
  position: absolute;
  inset: 0;
  opacity: 0.22;
  background-image:
    linear-gradient(rgba(79, 225, 255, 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(79, 225, 255, 0.12) 1px, transparent 1px);
  background-size: 48px 48px;
  transform: perspective(700px) rotateX(58deg) scale(1.8) translateY(28%);
  transform-origin: center bottom;
  mask-image: linear-gradient(to top, #000 10%, transparent 78%);
}

.login-orb {
  position: absolute;
  border: 1px solid rgba(0, 255, 246, 0.24);
  border-radius: 50%;
  box-shadow: inset 0 0 60px rgba(0, 174, 255, 0.08), 0 0 80px rgba(0, 174, 255, 0.08);
  animation: float 9s ease-in-out infinite;

  &.is-one { width: 420px; height: 420px; left: -180px; top: -160px; }
  &.is-two { width: 560px; height: 560px; right: -260px; bottom: -260px; animation-delay: -3s; }
  &.is-three { width: 180px; height: 180px; right: 12%; top: 12%; animation-delay: -6s; }
}

.login-shell {
  position: relative;
  z-index: 2;
  width: min(960px, calc(100vw - 40px));
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  border: 1px solid rgba(91, 236, 255, 0.26);
  border-radius: 20px;
  overflow: hidden;
  background: rgba(3, 20, 33, 0.76);
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.42), 0 0 60px rgba(0, 174, 255, 0.08);
  backdrop-filter: blur(18px);
}

.login-intro {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 56px 48px;
  border-right: 1px solid rgba(91, 236, 255, 0.16);
  background-image:
    linear-gradient(180deg, rgba(2, 16, 28, 0.12) 0%, rgba(2, 16, 28, 0.38) 46%, rgba(2, 16, 28, 0.9) 100%),
    linear-gradient(90deg, rgba(2, 16, 28, 0.38), transparent 70%),
    url('../../assets/images/login-water-reservoir.png');
  background-position: center;
  background-size: cover;

  h1 {
    margin: 28px 0 12px;
    font-size: 42px;
    line-height: 1.15;
    letter-spacing: 0.08em;
    text-shadow: 0 4px 24px rgba(0, 0, 0, 0.38);
    background: linear-gradient(180deg, #fff 20%, #83fff4);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  p { margin: 0; color: rgba(225, 248, 255, 0.82); letter-spacing: 0.08em; }
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #6ffef2;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.24em;
}

.brand-mark {
  width: 5px;
  height: 24px;
  border-radius: 2px;
  background: #00fff6;
  box-shadow: 0 0 16px rgba(0, 255, 246, 0.8);
}

.login-card {
  padding: 64px 52px;
  background: rgba(1, 12, 22, 0.52);

  ::v-deep .el-form-item { margin-bottom: 24px; }
  ::v-deep .el-input__inner {
    height: 48px;
    padding: 0 40px;
    color: #eaffff;
    border: 1px solid rgba(91, 236, 255, 0.24);
    background: rgba(0, 28, 43, 0.72);
    box-shadow: none;
  }
  ::v-deep .el-input__inner:focus { border-color: #00fff6; }
  ::v-deep .el-input__prefix,
  ::v-deep .el-input__suffix {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 20px;
    width: 20px;
    height: 100%;
    color: #53cbd8;
    line-height: 1;
  }
  ::v-deep .el-input__prefix { left: 12px; }
  ::v-deep .el-input__suffix { right: 12px; }
  ::v-deep .el-input__suffix-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }
  ::v-deep .el-input__prefix i,
  ::v-deep .el-input__suffix i {
    display: block;
    width: 1em;
    height: 1em;
    font-size: 18px;
    line-height: 1;
  }
}

.card-heading {
  margin-bottom: 34px;

  .eyebrow { color: #00d9ff; font-size: 11px; letter-spacing: 0.22em; }
  h2 { margin: 10px 0 8px; font-size: 28px; font-weight: 600; }
  p { margin: 0; color: rgba(207, 245, 255, 0.58); font-size: 13px; }
}

.password-toggle { cursor: pointer; }

.login-submit {
  width: 100%;
  height: 48px;
  border: 1px solid rgba(111, 255, 244, 0.7);
  border-radius: 6px;
  color: #03212b;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.2em;
  cursor: pointer;
  background: linear-gradient(100deg, #00d5ff, #63ffdc);
  box-shadow: 0 8px 28px rgba(0, 213, 255, 0.24);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 12px 34px rgba(0, 213, 255, 0.34); }
  &:disabled { cursor: wait; opacity: 0.7; }
}

.demo-accounts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding-top: 22px;
  border-top: 1px solid rgba(91, 236, 255, 0.12);
  color: rgba(207, 245, 255, 0.52);
  font-size: 11px;

  code { color: rgba(143, 255, 245, 0.78); }
}

.login-footer {
  position: absolute;
  bottom: 22px;
  z-index: 2;
  color: rgba(191, 239, 255, 0.42);
  font-size: 12px;
  letter-spacing: 0.12em;
}

@keyframes float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -18px, 0); }
}

@media (max-width: 760px) {
  .login-shell { grid-template-columns: 1fr; }
  .login-intro { display: none; }
  .login-card { padding: 42px 28px; }
}
</style>
