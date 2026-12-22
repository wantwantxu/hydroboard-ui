<template>
  <div class="content analysis-page hydro-html-theme">
    <header-area/>

    <div class="workbench">
      <aside class="workbench-aside model-sidebar">
        <div class="block-head">统计分析</div>
        <div class="cat-tree">
          <div v-for="cat in categories" :key="cat.key" class="cat-node">
            <button
              type="button"
              class="view-btn cat-btn"
              :class="{ active: form.category === cat.key }"
              @click="switchCategory(cat.key)"
            >
              <i :class="cat.icon"></i><span>{{ cat.label }}</span>
              <i :class="expandedCategory === cat.key ? 'el-icon-arrow-down' : 'el-icon-arrow-right'"></i>
            </button>
            <transition
              name="submenu"
              @before-enter="subBeforeEnter"
              @enter="subEnter"
              @after-enter="subAfterEnter"
              @before-leave="subBeforeLeave"
              @leave="subLeave"
            >
              <div v-show="expandedCategory === cat.key" class="submenu-list">
                <button
                  v-for="item in tabs"
                  :key="item.key"
                  type="button"
                  class="submenu-btn"
                  :class="{ active: activeTab === item.key }"
                  @click="switchTab(item.key)"
                >
                  <i :class="item.icon"></i><span>{{ item.label }}</span>
                </button>
              </div>
            </transition>
          </div>
        </div>
      </aside>

      <main class="workbench-main">
        <div class="scheme-bar">
          <label class="inline-field">测站
            <el-select
              v-model="selectedStcds"
              size="mini"
              multiple
              collapse-tags
              filterable
              clearable
              placeholder="全部测站（可多选）"
              popper-class="hydro-light-select"
              class="station-select"
              @change="onStationChange"
            >
              <el-option
                v-for="s in stationOptions"
                :key="s.stcd"
                :label="s.stnm + ' · ' + s.stcd"
                :value="s.stcd"
              />
            </el-select>
          </label>
          <label v-if="isHistoryTab" class="inline-field">统计要素
            <el-select v-model="form.element" size="mini" popper-class="hydro-light-select" class="short-select" @change="loadAll">
              <el-option v-for="item in elementOptions" :key="item.value" :label="item.label" :value="item.value"/>
            </el-select>
          </label>
          <label v-if="isHistoryTab" class="inline-field">统计时段
            <el-select v-model="form.scale" size="mini" popper-class="hydro-light-select" class="short-select" @change="loadAll">
              <el-option v-for="item in scaleOptions" :key="item.value" :label="item.label" :value="item.value"/>
            </el-select>
          </label>
          <label v-if="!isCompareTab" class="inline-field">统计维度
            <el-select v-model="form.dim" size="mini" popper-class="hydro-light-select" class="short-select" @change="onDimChange">
              <el-option v-for="item in dimOptions" :key="item.value" :label="item.label" :value="item.value"/>
            </el-select>
          </label>
          <label v-if="!isCompareTab" class="inline-field">分区对象
            <el-select v-model="form.group" size="mini" clearable placeholder="全部" popper-class="hydro-light-select" class="group-select" @change="loadAll">
              <el-option v-for="item in groupOptions" :key="item.code" :label="item.name" :value="item.name"/>
            </el-select>
          </label>
          <label v-if="isCompareTab" class="inline-field">对比站点
            <el-select
              v-model="form.stations"
              multiple
              collapse-tags
              size="mini"
              popper-class="hydro-light-select"
              class="compare-select"
              placeholder="选择站点（最多5个）"
              @change="loadCompareData"
            >
              <el-option v-for="s in stationOptions" :key="s.stcd" :label="s.stnm" :value="s.stcd"/>
            </el-select>
          </label>
          <label class="inline-field">{{ isCompareTab ? '分析时段' : '查询时段' }}
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              align="right"
              unlink-panels
              size="mini"
              value-format="yyyy-MM-dd"
              format="yyyy-MM-dd"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              class="date-range"
              @change="loadAll"
            />
          </label>
          <div class="scheme-actions">
            <button type="button" class="btn-primary" @click="loadAll"><i class="el-icon-search"></i>查询</button>
            <button type="button" class="btn-ghost" @click="exportCsv"><i class="el-icon-download"></i>导出报表</button>
          </div>
        </div>

        <div class="workbench-tabs">
          <button
            v-show="tabCanLeft"
            type="button"
            class="tab-scroll-arrow left"
            aria-label="向左滑动"
            title="向左滑动"
            @click="scrollTabs(-1)"
          ><i class="el-icon-arrow-left"></i></button>
          <div
            ref="tabsScrollRef"
            class="tabs-scroll"
            @scroll="updateTabArrows"
            @wheel="onTabWheel"
          >
            <div class="tabs-inner">
              <button
                v-for="tab in tabs"
                :key="tab.key"
                type="button"
                class="tab-btn"
                :class="{ active: activeTab === tab.key }"
                @click="switchTab(tab.key)"
              >
                <i :class="tab.icon"></i>{{ tab.label }}
              </button>
            </div>
          </div>
          <button
            v-show="tabCanRight"
            type="button"
            class="tab-scroll-arrow right"
            aria-label="向右滑动"
            title="向右滑动"
            @click="scrollTabs(1)"
          ><i class="el-icon-arrow-right"></i></button>
        </div>

        <div class="tab-body" :class="{ 'is-fill': isFillTableTab }">
          <!-- 单站统计（点击站点弹窗） -->
          <el-dialog
            title="单站统计分析"
            :visible.sync="stationDialogVisible"
            width="1180px"
            top="4vh"
            append-to-body
            :z-index="13000"
            custom-class="hydro-light-dialog analysis-station-dialog"
            :destroy-on-close="true"
            @opened="onStationDialogOpened"
          >
            <div class="station-dialog">
            <div class="hydro-card station-head">
              <div>
                <h3 class="card-title"><span class="bar"></span>{{ currentStation ? currentStation.stnm : '请选择测站' }}
                  <span v-if="currentStation" class="type-pill">{{ currentStation.type }}</span>
                  <span v-if="stationStat.station" class="badge" :class="stationStat.station.status.cls">{{ stationStat.station.status.label }}</span>
                </h3>
                <p class="card-sub">
                  {{ currentStation ? currentStation.stcd + ' · ' + currentStation.rvnm + ' · ' + currentStation.adnm + ' · ' + currentStation.bsnm : '在顶部查询条件中选择测站' }}
                </p>
              </div>
              <div v-if="stationStat.station" class="head-metrics">
                <span>{{ stationStat.station.thresholdLabel }} <strong>{{ stationStat.station.threshold }} m</strong></span>
                <span>{{ stationStat.station.guardLabel }} <strong>{{ stationStat.station.guardThreshold }} m</strong></span>
                <span>距警戒 <strong>{{ stationStat.station.toWarn }} m</strong></span>
              </div>
            </div>

            <div class="summary-grid six">
              <div class="hydro-card metric-card">
                <div class="s-label">时段最高水位</div>
                <div class="s-value text-danger">{{ stationStat.station ? stationStat.station.maxZ : '—' }}<small> m</small></div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">时段最低水位</div>
                <div class="s-value">{{ stationStat.station ? stationStat.station.minZ : '—' }}<small> m</small></div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">平均水位</div>
                <div class="s-value text-sky">{{ stationStat.station ? stationStat.station.avgZ : '—' }}<small> m</small></div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">最大流量 / 入库</div>
                <div class="s-value">{{ stationStat.station ? stationStat.station.maxQ : '—' }}<small> m³/s</small></div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">累计雨量</div>
                <div class="s-value text-green">{{ stationStat.station ? stationStat.station.totalDrp : '—' }}<small> mm</small></div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">超警戒时长</div>
                <div class="s-value text-warn">{{ stationStat.station ? stationStat.station.exceedHours : '—' }}<small> h</small></div>
              </div>
            </div>

            <div class="chart-grid">
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>单站水位 / 流量过程线</h3>
                <p class="card-sub">虚线为特征水位，水位超警戒时标红提示</p>
                <div ref="stationChart" class="chart-box"></div>
              </div>
              <div class="hydro-card feature-card">
                <h3 class="card-title"><span class="bar"></span>特征指标与库容</h3>
                <div v-if="stationStat.station && stationStat.station.type === '水库'" class="feature-list">
                  <div class="feature-item"><span>当前库水位</span><strong>{{ stationStat.station.z }} m</strong></div>
                  <div class="feature-item"><span>汛限水位</span><strong>{{ stationStat.station.threshold }} m</strong></div>
                  <div class="feature-item"><span>设计洪水位</span><strong>{{ stationStat.station.guardThreshold }} m</strong></div>
                  <div class="feature-item"><span>当前库容</span><strong>{{ stationStat.station.w }} 万m³</strong></div>
                  <div class="feature-item"><span>总库容</span><strong>{{ stationStat.station.totalW }} 万m³</strong></div>
                  <div class="feature-item"><span>蓄水率</span><strong>{{ stationStat.station.storageRate }} %</strong></div>
                </div>
                <div v-else-if="stationStat.station" class="feature-list">
                  <div class="feature-item"><span>当前水位</span><strong>{{ stationStat.station.z }} m</strong></div>
                  <div class="feature-item"><span>警戒水位</span><strong>{{ stationStat.station.threshold }} m</strong></div>
                  <div class="feature-item"><span>保证水位</span><strong>{{ stationStat.station.guardThreshold }} m</strong></div>
                  <div class="feature-item"><span>当前流量</span><strong>{{ stationStat.station.q }} m³/s</strong></div>
                  <div class="feature-item"><span>距警戒</span><strong>{{ stationStat.station.toWarn }} m</strong></div>
                  <div class="feature-item"><span>距保证</span><strong>{{ stationStat.station.toGuar }} m</strong></div>
                </div>
                <div v-else class="empty-tip">暂无数据</div>
              </div>
            </div>

            <div class="hydro-card">
              <h3 class="card-title"><span class="bar"></span>单站逐日统计表 <small class="card-sub">统计时段：{{ scaleLabel }}</small></h3>
              <div class="table-scroll">
                <el-table :data="stationDaily" size="mini" stripe border class="report-table" max-height="420">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="date" label="日期" width="110" align="center"/>
                  <el-table-column prop="avgZ" label="平均水位(m)" width="110" align="right"/>
                  <el-table-column prop="maxZ" label="最高水位(m)" width="110" align="right">
                    <template slot-scope="scope"><span class="text-danger">{{ scope.row.maxZ }}</span></template>
                  </el-table-column>
                  <el-table-column prop="minZ" label="最低水位(m)" width="110" align="right"/>
                  <el-table-column prop="maxQ" :label="stationIsReservoir ? '最大入库(m³/s)' : '最大流量(m³/s)'" width="130" align="right"/>
                  <el-table-column v-if="stationIsReservoir" prop="otq" label="出库流量(m³/s)" width="130" align="right"/>
                  <el-table-column prop="drp" label="日雨量(mm)" width="110" align="right"/>
                  <el-table-column prop="toWarn" label="距警戒(m)" width="110" align="right"/>
                  <el-table-column prop="exceedHours" label="超警时长(h)" width="110" align="right"/>
                </el-table>
              </div>
            </div>
            </div>
          </el-dialog>

          <!-- 多站报表 -->
          <section v-show="activeTab === 'multi'" class="tab-panel">
            <div class="summary-grid">
              <div class="hydro-card metric-card">
                <div class="s-label">统计站数</div>
                <div class="s-value">{{ multiRows.length }}</div>
                <div class="s-sub">按当前维度与分区筛选</div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">河道 / 水库</div>
                <div class="s-value">{{ multiRiverCount }} <small>/ {{ multiReservoirCount }}</small></div>
                <div class="s-sub">多站联合统计</div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">超警 / 超汛限</div>
                <div class="s-value text-danger">{{ multiWarnCount }}</div>
                <div class="s-sub">含超保证、超警戒、超汛限</div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">最高河道水位 / 库水位</div>
                <div class="s-value text-sky">{{ multiMaxRiverZ }}<small> / {{ multiMaxRsvrZ }} m</small></div>
                <div class="s-sub">分别为河道站与水库站极值</div>
              </div>
              <div class="hydro-card metric-card">
                <div class="s-label">累计雨量合计</div>
                <div class="s-value text-green">{{ multiTotalDrp }}<small> mm</small></div>
                <div class="s-sub">各站点雨量求和</div>
              </div>
            </div>

            <div class="chart-grid">
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>多站水位对比</h3>
                <p class="card-sub">柱高为当前水位，虚线为警戒/汛限水位</p>
                <div ref="multiChart" class="chart-box"></div>
              </div>
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>距警戒 / 汛限对比</h3>
                <p class="card-sub">负值表示已超阈值，按紧急程度排序</p>
                <div ref="multiWarnChart" class="chart-box"></div>
              </div>
            </div>

            <div class="hydro-card">
              <h3 class="card-title"><span class="bar"></span>多站统计分析报表 <small class="card-sub">可点击行查看单站统计</small></h3>
              <div class="table-scroll">
                <el-table :data="multiRows" size="mini" stripe border class="report-table" max-height="420" @row-click="selectStation">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="stnm" label="站名" min-width="104" align="center"/>
                  <el-table-column prop="type" label="类型" width="72" align="center"/>
                  <el-table-column prop="rvnm" label="河流" width="96" align="center"/>
                  <el-table-column prop="adnm" label="行政区" width="96" align="center"/>
                  <el-table-column prop="bsnm" label="流域" min-width="126" align="center"/>
                  <el-table-column prop="z" label="当前水位(m)" width="106" align="right"/>
                  <el-table-column prop="threshold" label="警戒/汛限(m)" width="110" align="right"/>
                  <el-table-column prop="toWarn" label="距警戒(m)" width="104" align="right">
                    <template slot-scope="scope"><span :class="{'text-danger': scope.row.toWarn < 0}">{{ scope.row.toWarn }}</span></template>
                  </el-table-column>
                  <el-table-column prop="maxZ" label="最高水位(m)" width="106" align="right"/>
                  <el-table-column prop="maxQ" label="最大流量(m³/s)" width="122" align="right"/>
                  <el-table-column prop="totalDrp" label="累计雨量(mm)" width="116" align="right"/>
                  <el-table-column prop="storageRate" label="蓄水率(%)" width="100" align="right"/>
                  <el-table-column label="状态" width="96" align="center">
                    <template slot-scope="scope"><span class="badge" :class="scope.row.status.cls">{{ scope.row.status.label }}</span></template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
          </section>

          <!-- 分区统计（按行政区 / 河流 / 流域汇总） -->
          <section v-show="activeTab === 'group'" class="tab-panel">
            <div class="summary-grid four">
              <div class="hydro-card metric-card"><div class="s-label">统计站点 / 分区</div><div class="s-value">{{ kpi.stations }}<small> 站 / {{ groupRows.length }} 个分区</small></div></div>
              <div class="hydro-card metric-card"><div class="s-label">{{ elementLabel }}平均值</div><div class="s-value text-sky">{{ kpi.avg }}<small> {{ unit }}</small></div></div>
              <div class="hydro-card metric-card"><div class="s-label">时段极值</div><div class="s-value text-warn">{{ kpi.max }}<small> {{ unit }}</small></div><div class="s-sub">{{ kpi.maxTime }}</div></div>
              <div class="hydro-card metric-card"><div class="s-label">超警 / 超常站次</div><div class="s-value text-danger">{{ kpi.exceed }}<small> 站次</small></div></div>
            </div>
            <div class="chart-grid">
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>{{ form.category === 'rain' ? '面雨量' : elementLabel }}分区对比图 <small class="card-sub">平均值 / 极值</small></h3>
                <div ref="groupChart" class="chart-box"></div>
              </div>
              <div class="hydro-card time-card">
                <h3 class="card-title"><span class="bar"></span>24 小时{{ elementLabel }}过程 <small class="card-sub">{{ form.group || '全部' }}</small></h3>
                <div ref="miniHourlyChart" class="chart-box small"></div>
              </div>
            </div>
            <div class="hydro-card">
              <h3 class="card-title"><span class="bar"></span>{{ dimLabel }}{{ form.category === 'rain' ? '面雨量' : '' }}统计报表 <small class="card-sub">统计时段：{{ scaleLabel }} ｜ 单位：{{ unit }}</small></h3>
              <div class="table-scroll">
                <el-table :data="groupRows" size="mini" stripe border class="report-table" max-height="420">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="name" :label="dimLabel" min-width="106" align="center"/>
                  <el-table-column prop="stationCount" label="站数" width="62" align="center"/>
                  <el-table-column prop="avg" label="平均值" width="88" align="right"/>
                  <el-table-column v-if="form.element === 'rainfall'" prop="total" label="累计雨量" width="100" align="right"/>
                  <el-table-column prop="max" :label="maxLabel" width="98" align="right"><template slot-scope="scope"><span class="text-warn">{{ scope.row.max }}</span></template></el-table-column>
                  <el-table-column prop="maxTime" label="出现时间" min-width="136" align="center"/>
                  <el-table-column prop="min" :label="minLabel" width="98" align="right"/>
                  <el-table-column prop="minTime" label="出现时间" min-width="136" align="center"/>
                  <el-table-column prop="range" label="变幅" width="78" align="right"/>
                  <el-table-column prop="yoy" label="同比(%)" width="88" align="right"><template slot-scope="scope"><span :class="scope.row.yoy >= 0 ? 'text-danger' : 'text-green'">{{ scope.row.yoy > 0 ? '+' : '' }}{{ scope.row.yoy }}</span></template></el-table-column>
                  <el-table-column prop="mom" label="环比(%)" width="88" align="right"><template slot-scope="scope"><span :class="scope.row.mom >= 0 ? 'text-danger' : 'text-green'">{{ scope.row.mom > 0 ? '+' : '' }}{{ scope.row.mom }}</span></template></el-table-column>
                </el-table>
              </div>
            </div>
          </section>

          <!-- 极值统计 -->
          <section v-show="activeTab === 'extreme'" class="tab-panel fill-panel">
            <div class="hydro-card fill-card">
              <h3 class="card-title"><span class="bar"></span>洪水特征值及最大时段降水量统计表 <small class="card-sub">极值出现时间以报表日期为准 ｜ 雨量单位 mm</small></h3>
              <div class="table-fill">
                <el-table :data="extremeRows" size="mini" stripe border class="report-table" :height="fillTableHeight">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="rvnm" label="河名" width="100" align="center"/>
                  <el-table-column prop="stnm" label="站名" min-width="110" align="center"/>
                  <el-table-column prop="adnm" label="行政区" width="100" align="center"/>
                  <el-table-column label="最高水位(m) / 出现时间" min-width="180" align="center">
                    <template slot-scope="scope"><span :class="{'text-danger': scope.row.isExceed}">{{ scope.row.zMax }}</span><span class="cell-time">{{ scope.row.zTime }}</span></template>
                  </el-table-column>
                  <el-table-column label="最大流量(m³/s) / 出现时间" min-width="180" align="center">
                    <template slot-scope="scope">{{ scope.row.qMax }}<span class="cell-time">{{ scope.row.qTime }}</span></template>
                  </el-table-column>
                  <el-table-column prop="p1h" label="最大1h" width="86" align="right"/>
                  <el-table-column prop="p3h" label="最大3h" width="86" align="right"/>
                  <el-table-column prop="p6h" label="最大6h" width="86" align="right"/>
                  <el-table-column prop="p1d" label="最大1日" width="90" align="right"/>
                  <el-table-column prop="p3d" label="最大3日" width="90" align="right"/>
                  <el-table-column prop="p7d" label="最大7日" width="90" align="right"/>
                </el-table>
              </div>
            </div>
          </section>

          <!-- 分小时统计 -->
          <section v-show="activeTab === 'hourly'" class="tab-panel">
            <div class="chart-grid">
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>24 小时{{ elementLabel }}过程线 <small class="card-sub">{{ form.group || groupOptions[0].name }}</small></h3>
                <div ref="hourlyChart" class="chart-box"></div>
              </div>
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>分小时统计说明</h3>
                <div class="note-list">
                  <p>1. 时段雨量按 08 时至次日 08 时统计，符合水文资料整编日界约定。</p>
                  <p>2. 水位、流量日均值按 00—24 时统计，报表极值同步挑选出现时间。</p>
                  <p>3. 河道站关注警戒水位、保证水位；水库站关注汛限水位、设计洪水位与库容。</p>
                  <p>4. 本页均为演示数据，测站、阈值和统计结果均为虚构。</p>
                </div>
              </div>
            </div>
            <div class="hydro-card">
              <h3 class="card-title"><span class="bar"></span>分小时统计表</h3>
              <div class="table-scroll">
                <el-table :data="hourlyRows" size="mini" stripe border class="report-table" max-height="420">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="hour" label="时段" width="94" align="center"/>
                  <el-table-column prop="z" label="平均水位(m)" width="118" align="right"/>
                  <el-table-column prop="q" label="平均流量(m³/s)" width="132" align="right"/>
                  <el-table-column prop="drp" label="时段雨量(mm)" width="124" align="right"><template slot-scope="scope"><span :class="{'text-warn': scope.row.drp >= 10}">{{ scope.row.drp }}</span></template></el-table-column>
                  <el-table-column prop="accum" label="累计雨量(mm)" width="124" align="right"/>
                </el-table>
              </div>
            </div>
          </section>

          <!-- 统计报表：最新列表 / 超汛限校核 / 蓄水量 / 时段列表 / 均值 / 洪量 -->
          <section v-show="isGenericReport" class="tab-panel fill-panel">
            <div class="summary-grid" :class="reportView.kpis.length === 6 ? 'six' : ''">
              <div v-for="(k, idx) in reportView.kpis" :key="idx" class="hydro-card metric-card">
                <div class="s-label">{{ k.label }}</div>
                <div class="s-value" :class="k.tone">{{ k.value }}<small> {{ k.unit }}</small></div>
                <div class="s-sub">{{ k.sub }}</div>
              </div>
            </div>

            <div class="hydro-card fill-card">
              <h3 class="card-title">
                <span class="bar"></span>{{ reportView.title }}
                <small class="card-sub">{{ reportView.subtitle }}</small>
              </h3>
              <div class="table-fill">
                <el-table :data="pagedReportRows" size="mini" stripe border class="report-table" :height="fillTableHeight">
                  <el-table-column type="index" label="序号" width="52" align="center" :index="tableIndex"/>
                  <el-table-column
                    v-for="col in reportView.columns"
                    :key="col.prop"
                    :prop="col.prop"
                    :label="col.label"
                    :width="col.width || undefined"
                    :min-width="col.minWidth || 100"
                    :align="col.align || 'right'"
                  >
                    <template slot-scope="scope">
                      <span v-if="col.type === 'status'" class="badge" :class="scope.row[col.prop] && scope.row[col.prop].cls">
                        {{ scope.row[col.prop] ? scope.row[col.prop].label : '—' }}
                      </span>
                      <span v-else-if="col.type === 'negative'" :class="{'text-danger': Number(scope.row[col.prop]) < 0}">
                        {{ scope.row[col.prop] === null || scope.row[col.prop] === undefined ? '—' : scope.row[col.prop] }}
                      </span>
                      <span v-else-if="col.type === 'warn'" class="text-warn">{{ scope.row[col.prop] }}</span>
                      <span v-else-if="col.type === 'time'" class="cell-time">{{ scope.row[col.prop] }}</span>
                      <span v-else-if="col.type === 'rate'">{{ scope.row[col.prop] }}%</span>
                      <span v-else>{{ scope.row[col.prop] === null || scope.row[col.prop] === undefined ? '—' : scope.row[col.prop] }}</span>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
              <p class="note-line">{{ reportView.tip }}</p>
              <div class="pagination-bar">
                <el-pagination
                  background
                  layout="total, sizes, prev, pager, next, jumper"
                  :current-page="pageCurrent"
                  :page-sizes="[10, 20, 50, 100]"
                  :page-size="pageSize"
                  :total="reportView.rows.length"
                  @current-change="onPageChange"
                  @size-change="onPageSizeChange"
                />
              </div>
            </div>
          </section>

          <!-- 分析图表：任意时段水位流量对比 -->
          <section v-show="activeTab === 'compareZQ'" class="tab-panel">
            <div class="summary-grid">
              <div v-for="(k, idx) in zqKpis" :key="idx" class="hydro-card metric-card">
                <div class="s-label">{{ k.label }}</div>
                <div class="s-value" :class="k.tone">{{ k.value }}<small> {{ k.unit }}</small></div>
                <div class="s-sub">{{ k.sub }}</div>
              </div>
            </div>
            <div class="chart-grid">
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>时段水位过程对比 <small class="card-sub">虚线为首个站的汛限 / 警戒水位</small></h3>
                <div ref="compareZChart" class="chart-box"></div>
              </div>
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>时段流量过程对比 <small class="card-sub">水库站为入库流量</small></h3>
                <div ref="compareQChart" class="chart-box"></div>
              </div>
            </div>
            <div class="hydro-card">
              <h3 class="card-title"><span class="bar"></span>水位流量对比统计表</h3>
              <div class="table-scroll">
                <el-table :data="zqSeries" size="mini" stripe border class="report-table" max-height="420">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="stnm" label="站名" min-width="106" align="center"/>
                  <el-table-column prop="type" label="类型" width="72" align="center"/>
                  <el-table-column prop="rvnm" label="河流" width="100" align="center"/>
                  <el-table-column prop="maxZ" label="最高水位(m)" width="110" align="right"/>
                  <el-table-column prop="peakTime" label="峰现日期" width="106" align="center"/>
                  <el-table-column prop="minZ" label="最低水位(m)" width="110" align="right"/>
                  <el-table-column prop="avgZ" label="平均水位(m)" width="110" align="right"/>
                  <el-table-column prop="maxQ" label="最大流量(m³/s)" width="126" align="right"/>
                  <el-table-column prop="avgQ" label="平均流量(m³/s)" width="126" align="right"/>
                  <el-table-column prop="threshold" label="汛限/警戒(m)" width="112" align="right"/>
                  <el-table-column label="距阈值(m)" width="100" align="right">
                    <template slot-scope="scope"><span :class="{'text-danger': scope.row.avgZ > scope.row.threshold}">{{ (scope.row.threshold - scope.row.maxZ).toFixed(2) }}</span></template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
          </section>

          <!-- 分析图表：任意时段降雨量历史对比 -->
          <section v-show="activeTab === 'compareRain'" class="tab-panel">
            <div class="summary-grid">
              <div v-for="(k, idx) in rainKpis" :key="idx" class="hydro-card metric-card">
                <div class="s-label">{{ k.label }}</div>
                <div class="s-value" :class="k.tone">{{ k.value }}<small> {{ k.unit }}</small></div>
                <div class="s-sub">{{ k.sub }}</div>
              </div>
            </div>
            <div class="chart-grid">
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>时段降雨过程 <small class="card-sub">按日累计，多站对比</small></h3>
                <div ref="compareRainProcessChart" class="chart-box"></div>
              </div>
              <div class="hydro-card">
                <h3 class="card-title"><span class="bar"></span>同期累计雨量对比 <small class="card-sub">本期 / 去年同期 / 多年平均</small></h3>
                <div ref="compareRainTotalChart" class="chart-box"></div>
              </div>
            </div>
            <div class="hydro-card">
              <h3 class="card-title"><span class="bar"></span>降雨量历史对比统计表</h3>
              <div class="table-scroll">
                <el-table :data="rainSeries" size="mini" stripe border class="report-table" max-height="420">
                  <el-table-column type="index" label="序号" width="52" align="center"/>
                  <el-table-column prop="stnm" label="站名" min-width="106" align="center"/>
                  <el-table-column prop="rvnm" label="河流" width="100" align="center"/>
                  <el-table-column prop="total" label="本期雨量(mm)" width="118" align="right"/>
                  <el-table-column prop="lastTotal" label="去年同期(mm)" width="118" align="right"/>
                  <el-table-column prop="avgTotal" label="多年平均(mm)" width="118" align="right"/>
                  <el-table-column prop="diff" label="同期差值(mm)" width="118" align="right">
                    <template slot-scope="scope"><span :class="{'text-danger': scope.row.diff > 0, 'text-green': scope.row.diff < 0}">{{ scope.row.diff }}</span></template>
                  </el-table-column>
                  <el-table-column prop="diffPct" label="同比(%)" width="96" align="right">
                    <template slot-scope="scope"><span :class="{'text-danger': scope.row.diffPct > 0, 'text-green': scope.row.diffPct < 0}">{{ scope.row.diffPct > 0 ? '+' : '' }}{{ scope.row.diffPct }}</span></template>
                  </el-table-column>
                  <el-table-column prop="maxDay" label="最大日雨量" width="112" align="center"/>
                  <el-table-column prop="maxDayValue" label="雨量(mm)" width="102" align="right"/>
                </el-table>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  </div>
</template>

<script>
import 'echarts/lib/component/grid'
import headerArea from '@/components/header'
import Api from '@/api'
import dayjs from 'dayjs'

const ELEMENT_OPTIONS = [
  { label: '水位', value: 'waterLevel', unit: 'm', max: '最高水位', min: '最低水位' },
  { label: '流量', value: 'flow', unit: 'm³/s', max: '最大流量', min: '最小流量' },
  { label: '雨量', value: 'rainfall', unit: 'mm', max: '最大雨量', min: '最小雨量' }
]

const SCALE_OPTIONS = [
  { label: '分小时', value: 'hour' },
  { label: '分日', value: 'day' },
  { label: '分旬', value: 'tenDay' },
  { label: '分月', value: 'month' }
]

const DIM_OPTIONS = [
  { label: '行政区', value: 'addvcd' },
  { label: '河流', value: 'rvnm' },
  { label: '流域', value: 'basin' }
]

const GROUP_OPTIONS = {
  addvcd: [
    { code: '510600', name: '示范市' }, { code: '510603', name: '青云区' },
    { code: '510604', name: '锦江县' }, { code: '510605', name: '望川县' },
    { code: '510606', name: '飞霞区' }
  ],
  rvnm: [
    { code: 'RV01', name: '青云河' }, { code: 'RV02', name: '锦江' },
    { code: 'RV03', name: '澄江' }, { code: 'RV04', name: '清河' },
    { code: 'RV05', name: '白鹭河' }
  ],
  basin: [
    { code: 'BS01', name: '青云河流域' }, { code: 'BS02', name: '锦江流域' },
    { code: 'BS03', name: '中游示范流域' }, { code: 'BS04', name: '下游联防区' }
  ]
}

const CATEGORIES = [
  { key: 'river', label: '河道水情', icon: 'el-icon-s-data' },
  { key: 'reservoir', label: '水库水情', icon: 'el-icon-s-marketing' },
  { key: 'rain', label: '降水量', icon: 'el-icon-sunny' }
]

const MENU_ITEMS = {
  latest: { key: 'latest', label: '最新列表', icon: 'el-icon-time' },
  fsltd: { key: 'fsltd', label: '超汛限校核', icon: 'el-icon-warning-outline' },
  storage: { key: 'storage', label: '蓄水量查询', icon: 'el-icon-s-marketing' },
  dayAvg: { key: 'dayAvg', label: '日均值查询', icon: 'el-icon-date' },
  tenDayAvg: { key: 'tenDayAvg', label: '旬均值查询', icon: 'el-icon-date' },
  monthAvg: { key: 'monthAvg', label: '月均值查询', icon: 'el-icon-s-order' },
  flood: { key: 'flood', label: '洪量统计', icon: 'el-icon-s-flag' },
  multi: { key: 'multi', label: '多站统计报表', icon: 'el-icon-s-data' },
  group: { key: 'group', label: '分区统计', icon: 'el-icon-s-grid' },
  extreme: { key: 'extreme', label: '极值统计', icon: 'el-icon-trophy' },
  hourly: { key: 'hourly', label: '分小时统计', icon: 'el-icon-timer' },
  compareZQ: { key: 'compareZQ', label: '水位流量对比分析', icon: 'el-icon-data-line' },
  compareRain: { key: 'compareRain', label: '降雨量历史对比分析', icon: 'el-icon-s-data' }
}

// 左侧按水体分类组织二级菜单（报表与对比分析不再分模块）
const SUBMENUS = {
  river: [
    { label: '最新水情', keys: ['latest'] },
    { label: '特征值校核', keys: ['fsltd'] },
    { label: '均值与洪量', keys: ['dayAvg', 'tenDayAvg', 'monthAvg', 'flood'] },
    { label: '站点与历史统计', keys: ['multi', 'group', 'extreme', 'hourly'] },
    { label: '任意时段对比', keys: ['compareZQ', 'compareRain'] }
  ],
  reservoir: [
    { label: '最新水情', keys: ['latest'] },
    { label: '汛限与蓄水', keys: ['fsltd', 'storage'] },
    { label: '均值统计', keys: ['dayAvg', 'tenDayAvg', 'monthAvg'] },
    { label: '站点与历史统计', keys: ['multi', 'group', 'extreme', 'hourly'] },
    { label: '任意时段对比', keys: ['compareZQ', 'compareRain'] }
  ],
  rain: [
    { label: '最新雨情', keys: ['latest'] },
    { label: '均值统计', keys: ['dayAvg', 'tenDayAvg', 'monthAvg'] },
    { label: '站点与历史统计', keys: ['multi', 'group', 'extreme', 'hourly'] },
    { label: '任意时段对比', keys: ['compareZQ', 'compareRain'] }
  ]
}

const GENERIC_REPORT_KEYS = [
  'latest', 'fsltd', 'storage', 'dayAvg', 'tenDayAvg', 'monthAvg', 'flood'
]

const COMPARE_COLORS = ['#0284c7', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444']

export default {
  name: 'analysisPage',
  components: { headerArea },
  data() {
    const today = dayjs().format('YYYY-MM-DD')
    const start = dayjs().subtract(6, 'day').format('YYYY-MM-DD')
    return {
      form: {
        type: 'all', category: 'river', element: 'waterLevel', scale: 'day', dim: 'addvcd', group: '',
        startDate: start, endDate: today, stations: []
      },
      categories: CATEGORIES,
      dateRange: [start, today],
      activeTab: 'latest',
      expandedCategory: 'river',
      selectedStcd: '',
      selectedStcds: [],
      pageCurrent: 1,
      pageSize: 20,
      fillTableHeight: 360,
      stationDialogVisible: false,
      elementOptions: ELEMENT_OPTIONS,
      scaleOptions: SCALE_OPTIONS,
      dimOptions: DIM_OPTIONS,
      realtimeRows: [],
      stationStat: {},
      multiRows: [],
      groupRows: [],
      extremeRows: [],
      hourlyRows: [],
      latestRows: [],
      checkRows: [],
      storageRows: [],
      dayAvgRows: [],
      tenDayAvgRows: [],
      monthAvgRows: [],
      floodRows: [],
      compare: { zq: { labels: [], series: [] }, rain: { labels: [], series: [] } },
      charts: {},
      tabCanLeft: false,
      tabCanRight: false
    }
  },
  computed: {
    menuGroups() {
      const groups = SUBMENUS[this.form.category] || []
      return groups.map((g) => ({
        label: g.label,
        items: g.keys.map((key) => {
          const item = MENU_ITEMS[key]
          if (!item) return null
          // 降水量场景下，分区雨量按行业术语称为「面雨量」
          if (key === 'group' && this.form.category === 'rain') {
            return Object.assign({}, item, { label: '面雨量统计' })
          }
          return item
        }).filter(Boolean)
      }))
    },
    tabs() {
      const list = []
      this.menuGroups.forEach((g) => g.items.forEach((i) => list.push(i)))
      return list
    },
    isCompareTab() { return this.activeTab === 'compareZQ' || this.activeTab === 'compareRain' },
    isHistoryTab() { return ['group', 'extreme', 'hourly'].indexOf(this.activeTab) >= 0 },
    isGenericReport() { return GENERIC_REPORT_KEYS.indexOf(this.activeTab) >= 0 },
    isFillTableTab() { return this.isGenericReport || this.activeTab === 'extreme' },
    stationOptions() { return this.realtimeRows.map((s) => ({ stcd: s.stcd, stnm: s.stnm })) },
    avgRows() {
      if (this.activeTab === 'tenDayAvg') return this.tenDayAvgRows
      if (this.activeTab === 'monthAvg') return this.monthAvgRows
      return this.dayAvgRows
    },
    zqSeries() { return (this.compare.zq && this.compare.zq.series) || [] },
    rainSeries() { return (this.compare.rain && this.compare.rain.series) || [] },
    zqKpis() {
      const rows = this.zqSeries
      if (!rows.length) return []
      const zs = rows.reduce((all, s) => all.concat(s.z), [])
      const qs = rows.reduce((all, s) => all.concat(s.q), [])
      return [
        this.mk('对比站点', rows.length, '站', '当前筛选站点', ''),
        this.mk('最高水位', Math.max.apply(null, zs).toFixed(2), 'm', '时段内所有站点', 'text-danger'),
        this.mk('最大流量', Math.max.apply(null, qs).toFixed(1), 'm³/s', '水库站为入库流量', 'text-sky'),
        this.mk('平均水位', (zs.reduce((a, b) => a + b, 0) / zs.length).toFixed(2), 'm', '全时段平均', ''),
        this.mk('超阈值站点', rows.filter((s) => s.maxZ > s.threshold).length, '站', '超汛限 / 超警戒', 'text-warn')
      ]
    },
    rainKpis() {
      const rows = this.rainSeries
      if (!rows.length) return []
      const sum = (key) => rows.reduce((a, s) => a + s[key], 0).toFixed(1)
      const total = Number(sum('total'))
      const last = Number(sum('lastTotal'))
      const pct = last ? ((total - last) / last * 100).toFixed(1) : '—'
      return [
        this.mk('对比站点', rows.length, '站', '当前筛选站点', ''),
        this.mk('本期累计雨量', sum('total'), 'mm', '所选时段合计', 'text-danger'),
        this.mk('去年同期雨量', sum('lastTotal'), 'mm', '上年同期合计', ''),
        this.mk('多年平均雨量', sum('avgTotal'), 'mm', '历史同期平均', 'text-sky'),
        this.mk('同比增幅', pct, '%', '相对去年同期', pct > 0 ? 'text-danger' : 'text-green')
      ]
    },
    reportView() {
      const tab = this.activeTab
      const base = [
        { label: '站名', prop: 'stnm', width: 100, align: 'center' },
        { label: '类型', prop: 'type', width: 66, align: 'center' },
        { label: '河流', prop: 'rvnm', width: 92, align: 'center' },
        { label: '行政区', prop: 'adnm', width: 92, align: 'center' },
        { label: '流域', prop: 'bsnm', minWidth: 118, align: 'center' }
      ]
      const timeCol = { label: '观测时间', prop: 'tm', width: 132, align: 'center', type: 'time' }
      const riverCols = [
        { label: '水位(m)', prop: 'z', width: 96 },
        { label: '流量(m³/s)', prop: 'q', width: 108 },
        { label: '警戒(m)', prop: 'wrz', width: 90 },
        { label: '距警戒(m)', prop: 'toWarn', width: 100, type: 'negative' },
        { label: '保证(m)', prop: 'grz', width: 90 },
        { label: '距保证(m)', prop: 'toGuar', width: 100, type: 'negative' }
      ]
      const rsvrCols = [
        { label: '库水位(m)', prop: 'rz', width: 100 },
        { label: '汛限水位(m)', prop: 'fsltdz', width: 108 },
        { label: '距汛限(m)', prop: 'toFsltd', width: 100, type: 'negative' },
        { label: '库容(万m³)', prop: 'w', width: 108 },
        { label: '蓄水率(%)', prop: 'storageRate', width: 96, type: 'rate' },
        { label: '入库(m³/s)', prop: 'inq', width: 100 },
        { label: '出库(m³/s)', prop: 'otq', width: 100 }
      ]
      const rainCols = [
        { label: '1h雨量(mm)', prop: 'drp1h', width: 106 },
        { label: '3h雨量(mm)', prop: 'drp3h', width: 106 },
        { label: '6h雨量(mm)', prop: 'drp6h', width: 106 },
        { label: '24h雨量(mm)', prop: 'drp24h', width: 112 },
        { label: '雨量等级', prop: 'rainGrade', width: 96, align: 'center' }
      ]
      const range = `${this.form.startDate} 至 ${this.form.endDate}`
      const catLabel = { reservoir: '水库水情', river: '河道水情', rain: '降水量' }[this.form.category] || '河道水情'

      if (tab === 'latest') {
        const rows = this.latestRows
        let columns = [timeCol].concat(base)
        if (this.form.category === 'reservoir') columns = columns.concat(rsvrCols)
        else if (this.form.category === 'river') columns = columns.concat(riverCols)
        else if (this.form.category === 'rain') columns = columns.concat(rainCols)
        else columns = columns.concat(riverCols, rsvrCols, rainCols)
        const zs = rows.map((r) => r.z).concat(rows.map((r) => r.rz))
          .filter((v) => v !== null && v !== undefined)
        const rsvrs = rows.filter((r) => r.type === '水库')
        const stationNote = this.selectedStcds.length ? ` ｜ 已选 ${this.selectedStcds.length} 站` : ' ｜ 全部测站'
        return {
          title: '最新水情列表',
          subtitle: `查询时段：${range} ｜ 数据对象：${catLabel}${stationNote} ｜ 共 ${rows.length} 条记录`,
          columns,
          rows,
          kpis: [
            this.mk('统计站点', rows.length, '站', '按当前筛选条件', ''),
            this.mk('超警 / 超汛限', rows.filter((r) => r.status && r.status.cls === 'danger').length, '站', '含超保证 / 超校核', 'text-danger'),
            this.mk('最高水位 / 库水位', zs.length ? Math.max.apply(null, zs).toFixed(2) : '—', 'm', '时段内极值', 'text-sky'),
            this.mk('累计雨量', rows.reduce((a, r) => a + (r.drp24h || 0), 0).toFixed(1), 'mm', '24 小时雨量合计', 'text-green'),
            this.mk('平均蓄水率', rsvrs.length ? (rsvrs.reduce((a, r) => a + r.storageRate, 0) / rsvrs.length).toFixed(1) : '—', '%', '仅需水库站', '')
          ],
          tip: '水库站记录库水位、汛限水位及库容（万 m³）；河道站记录水位、流量及警戒 / 保证水位；雨情按 08 时至次日 08 时统计日雨量。'
        }
      }

      if (tab === 'fsltd') {
        const rows = this.checkRows
        const over = rows.filter((r) => r.over > 0)
        return {
          title: '超汛限 / 超警戒校核表',
          subtitle: `校核时段：${range} ｜ 数据对象：${catLabel}`,
          columns: [timeCol].concat(base, [
            { label: '当前水位(m)', prop: 'current', width: 108 },
            { label: '汛限/警戒(m)', prop: 'limit', width: 112 },
            { label: '超幅(m)', prop: 'over', width: 96, type: 'negative' },
            { label: '校核/保证(m)', prop: 'check', width: 112 },
            { label: '距校核/保证(m)', prop: 'toCheck', width: 128, type: 'negative' },
            { label: '阈值占比(%)', prop: 'rate', width: 110, type: 'rate' },
            { label: '库容(万m³)', prop: 'w', width: 108 },
            { label: '判定', prop: 'status', width: 100, align: 'center', type: 'status' },
            { label: '处置建议', prop: 'suggestion', minWidth: 210, align: 'left' }
          ]),
          rows,
          kpis: [
            this.mk('校核站点', rows.length, '站', '按当前筛选条件', ''),
            this.mk('超汛限 / 超警戒', over.length, '站', '当前水位已超阈值', 'text-danger'),
            this.mk('接近阈值', rows.filter((r) => r.over <= 0 && r.over > -0.5).length, '站', '距阈值不足 0.5 m', 'text-warn'),
            this.mk('最大超幅', over.length ? Math.max.apply(null, over.map((r) => r.over)).toFixed(2) : '0.00', 'm', '正值表示已超', 'text-danger'),
            this.mk('最高阈值占比', rows.length ? Math.max.apply(null, rows.map((r) => r.rate)).toFixed(1) : '—', '%', '当前水位 / 阈值', 'text-sky')
          ],
          tip: '水库站以汛限水位、校核水位判定；河道站以警戒水位、保证水位判定。超幅为当前水位减阈值，正值表示已超。'
        }
      }

      if (tab === 'storage') {
        const rows = this.storageRows
        const totalW = rows.reduce((a, r) => a + r.w, 0)
        const overFsltd = rows.filter((r) => r.toFsltdW < 0).length
        return {
          title: '蓄水量查询表',
          subtitle: `统计时段：${range} ｜ 水库站 ${rows.length} 座 ｜ 库容单位：万 m³`,
          columns: [timeCol].concat(base, [
            { label: '库水位(m)', prop: 'rz', width: 100 },
            { label: '汛限水位(m)', prop: 'fsltdz', width: 108 },
            { label: '死水位(m)', prop: 'dsflz', width: 96 },
            { label: '当前库容', prop: 'w', width: 104 },
            { label: '汛限库容', prop: 'fsltdW', width: 104 },
            { label: '距汛限库容', prop: 'toFsltdW', width: 112, type: 'negative' },
            { label: '总库容', prop: 'totalW', width: 100 },
            { label: '蓄水率(%)', prop: 'storageRate', width: 96, type: 'rate' },
            { label: '可调库容', prop: 'available', width: 104 },
            { label: '入库(m³/s)', prop: 'inq', width: 100 },
            { label: '出库(m³/s)', prop: 'otq', width: 100 }
          ]),
          rows,
          kpis: [
            this.mk('统计水库', rows.length, '座', '按当前筛选条件', ''),
            this.mk('总蓄水量', totalW.toLocaleString(), '万m³', '当前库容合计', 'text-sky'),
            this.mk('平均蓄水率', rows.length ? (rows.reduce((a, r) => a + r.storageRate, 0) / rows.length).toFixed(1) : '—', '%', '当前库容 / 总库容', 'text-green'),
            this.mk('超汛限库容', overFsltd, '座', '当前库容超汛限库容', 'text-danger'),
            this.mk('可调库容', rows.reduce((a, r) => a + r.available, 0).toLocaleString(), '万m³', '总库容减当前库容', '')
          ],
          tip: '汛限库容按汛限水位与校核水位比例估算，距汛限库容为汛限库容减当前库容，负值表示当前蓄水已超汛限控制。库容单位统一为万 m³。'
        }
      }

      if (tab === 'dayAvg' || tab === 'tenDayAvg' || tab === 'monthAvg') {
        const rows = this.avgRows
        const granLabel = tab === 'dayAvg' ? '日均值' : tab === 'tenDayAvg' ? '旬均值' : '月均值'
        const periods = []
        rows.forEach((r) => { if (periods.indexOf(r.period) < 0) periods.push(r.period) })
        const zs = rows.map((r) => r.avgZ)
        return {
          title: `${granLabel}查询表`,
          subtitle: `统计时段：${range} ｜ 共 ${periods.length} 个统计周期`,
          columns: [{ label: '统计时段', prop: 'period', width: 116, align: 'center' }].concat(base, [
            { label: '平均水位(m)', prop: 'avgZ', width: 110 },
            { label: '最高水位(m)', prop: 'maxZ', width: 110 },
            { label: '最低水位(m)', prop: 'minZ', width: 110 },
            { label: '平均流量(m³/s)', prop: 'avgQ', width: 126 },
            { label: '最大流量(m³/s)', prop: 'maxQ', width: 126 },
            { label: '平均库容(万m³)', prop: 'avgW', width: 126 },
            { label: '时段雨量(mm)', prop: 'drp', width: 112 },
            { label: '距警戒(m)', prop: 'toWarn', width: 100, type: 'negative' },
            { label: '超警时长(h)', prop: 'exceedHours', width: 108 }
          ]),
          rows,
          kpis: [
            this.mk('统计周期', periods.length, '个', granLabel, ''),
            this.mk('统计站点', rows.length ? rows.length / periods.length : 0, '站', '每周期站点数', ''),
            this.mk('平均水位', zs.length ? (zs.reduce((a, b) => a + b, 0) / zs.length).toFixed(2) : '—', 'm', '全周期平均', 'text-sky'),
            this.mk('最高水位', zs.length ? Math.max.apply(null, rows.map((r) => r.maxZ)).toFixed(2) : '—', 'm', '时段内极值', 'text-danger'),
            this.mk('累计雨量', rows.reduce((a, r) => a + r.drp, 0).toFixed(1), 'mm', '各站各周期求和', 'text-green'),
            this.mk('超警站次', rows.reduce((a, r) => a + r.exceedHours, 0), '小时', '超警戒累计时长', 'text-warn')
          ],
          tip: '日均值按 00—24 时统计；旬均值分上、中、下旬；月均值按自然月统计。雨量按 08 时至次日 08 时的水文日界累计。'
        }
      }

      if (tab === 'flood') {
        const rows = this.floodRows
        return {
          title: '洪量统计表',
          subtitle: `统计时段：${range} ｜ 场次 ${rows.length} ｜ 洪量单位：万 m³`,
          columns: [{ label: '场次编号', prop: 'eventNo', width: 100, align: 'center' }].concat(base, [
            { label: '起涨时间', prop: 'startTm', width: 132, align: 'center', type: 'time' },
            { label: '峰现时间', prop: 'peakTm', width: 132, align: 'center', type: 'time' },
            { label: '洪水历时(h)', prop: 'durationH', width: 112 },
            { label: '涨率(m)', prop: 'riseZ', width: 92 },
            { label: '洪峰水位(m)', prop: 'peakZ', width: 112 },
            { label: '洪峰流量(m³/s)', prop: 'peakQ', width: 126 },
            { label: '洪水总量(万m³)', prop: 'volume', width: 132 },
            { label: '最大1日雨量', prop: 'maxDrp1d', width: 116 },
            { label: '最大3日雨量', prop: 'maxDrp3d', width: 116 },
            { label: '洪水等级', prop: 'level', width: 96, align: 'center' }
          ]),
          rows,
          kpis: [
            this.mk('洪水场次', rows.length, '场', '按站统计', ''),
            this.mk('最大洪峰流量', rows.length ? Math.max.apply(null, rows.map((r) => r.peakQ)).toFixed(1) : '—', 'm³/s', '全部场次极值', 'text-danger'),
            this.mk('洪水总量', rows.reduce((a, r) => a + r.volume, 0).toLocaleString(), '万m³', '各场次合计', 'text-sky'),
            this.mk('最大场次雨量', rows.length ? Math.max.apply(null, rows.map((r) => r.maxDrp1d)).toFixed(1) : '—', 'mm', '最大 1 日雨量', 'text-green'),
            this.mk('较大洪水', rows.filter((r) => r.level === '大洪水' || r.level === '中洪水').length, '场', '中洪水及以上', 'text-warn')
          ],
          tip: '洪量按洪峰流量与洪水历时近似计算；涨率为起涨至洪峰的水位变幅，场次雨量为对应时段内最大 1 日 / 3 日降水量。'
        }
      }

      return { title: '统计报表', subtitle: '', columns: base, rows: [], kpis: [], tip: '' }
    },
    elementConf() { return ELEMENT_OPTIONS.find((i) => i.value === this.form.element) || ELEMENT_OPTIONS[0] },
    elementLabel() { return this.elementConf.label },
    unit() { return this.elementConf.unit },
    maxLabel() { return this.elementConf.max },
    minLabel() { return this.elementConf.min },
    dimLabel() { const item = DIM_OPTIONS.find((i) => i.value === this.form.dim); return item ? item.label : '名称' },
    scaleLabel() { const item = SCALE_OPTIONS.find((i) => i.value === this.form.scale); return item ? item.label : '分日' },
    groupOptions() { return GROUP_OPTIONS[this.form.dim] || [] },
    currentStation() {
      return this.realtimeRows.find((s) => s.stcd === this.selectedStcd) ||
        (this.stationStat.station ? this.stationStat.station : null)
    },
    stationIsReservoir() { return !!(this.stationStat.station && this.stationStat.station.type === '水库') },
    stationDaily() { return this.stationStat.daily || [] },
    pagedReportRows() {
      const rows = this.reportView.rows || []
      const start = (this.pageCurrent - 1) * this.pageSize
      return rows.slice(start, start + this.pageSize)
    },
    riverCount() { return this.realtimeRows.filter((s) => s.type === '河道').length },
    reservoirCount() { return this.realtimeRows.filter((s) => s.type === '水库').length },
    riverWarnCount() { return this.realtimeRows.filter((s) => s.type === '河道' && s.z >= s.wrz).length },
    riverGuaranteeCount() { return this.realtimeRows.filter((s) => s.type === '河道' && s.z >= s.grz).length },
    reservoirWarnCount() { return this.realtimeRows.filter((s) => s.type === '水库' && s.rz > s.fsltdz).length },
    minToWarn() {
      if (!this.realtimeRows.length) return '—'
      return Math.min.apply(null, this.realtimeRows.map((s) => s.toWarn)).toFixed(2)
    },
    avgStorage() {
      const list = this.realtimeRows.filter((s) => s.type === '水库')
      if (!list.length) return '—'
      return (list.reduce((sum, s) => sum + s.storageRate, 0) / list.length).toFixed(1)
    },
    compareMetricLabel() {
      if (this.form.element === 'rainfall') return '累计雨量'
      if (this.form.element === 'flow') return '流量 / 入库流量'
      return '水位 / 库水位'
    },
    multiRiverCount() { return this.multiRows.filter((s) => s.type === '河道').length },
    multiReservoirCount() { return this.multiRows.filter((s) => s.type === '水库').length },
    multiWarnCount() { return this.multiRows.filter((s) => s.status.cls === 'danger').length },
    multiMaxRiverZ() {
      const list = this.multiRows.filter((s) => s.type === '河道')
      return list.length ? Math.max.apply(null, list.map((s) => s.maxZ)).toFixed(2) : '—'
    },
    multiMaxRsvrZ() {
      const list = this.multiRows.filter((s) => s.type === '水库')
      return list.length ? Math.max.apply(null, list.map((s) => s.maxZ)).toFixed(2) : '—'
    },
    multiTotalDrp() { return this.multiRows.reduce((sum, s) => sum + s.totalDrp, 0).toFixed(1) },
    kpi() {
      const rows = this.groupRows
      if (!rows.length) return { stations: 0, avg: '—', max: '—', maxTime: '', exceed: 0 }
      const avg = rows.reduce((sum, r) => sum + r.avg, 0) / rows.length
      const top = rows.reduce((a, b) => (b.max > a.max ? b : a), rows[0])
      return {
        stations: rows.reduce((sum, r) => sum + r.stationCount, 0),
        avg: avg.toFixed(this.form.element === 'waterLevel' ? 2 : 1),
        max: top.max,
        maxTime: top.maxTime,
        exceed: rows.reduce((sum, r) => sum + r.exceedCount, 0)
      }
    }
  },
  watch: {
    tabs() {
      this.$nextTick(() => this.updateTabArrows())
    },
    activeTab() {
      this.updateFillTableHeight()
    },
    isFillTableTab() {
      this.updateFillTableHeight()
    }
  },
  mounted() {
    const query = this.$route.query
    if (CATEGORIES.some((c) => c.key === query.category)) this.form.category = query.category
    else if (['fsltd', 'storage'].indexOf(query.tab) >= 0) this.form.category = 'reservoir'
    this.expandedCategory = this.form.category
    const keys = this.tabs.map((t) => t.key)
    this.activeTab = keys.indexOf(query.tab) >= 0 ? query.tab : keys[0]
    if (query.station) {
      this.selectedStcd = query.station
      this.selectedStcds = [query.station]
      this.stationDialogVisible = true
    }
    if (query.stcds) this.selectedStcds = String(query.stcds).split(',').filter(Boolean)
    this.loadAll()
    window.addEventListener('resize', this.resizeCharts)
    window.addEventListener('resize', this.updateTabArrows)
    window.addEventListener('resize', this.updateFillTableHeight)
    this.$nextTick(() => {
      this.updateTabArrows()
      this.updateFillTableHeight()
    })
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeCharts)
    window.removeEventListener('resize', this.updateTabArrows)
    window.removeEventListener('resize', this.updateFillTableHeight)
    Object.keys(this.charts).forEach((key) => {
      if (this.charts[key]) this.charts[key].dispose()
    })
  },
  methods: {
    updateTabArrows() {
      const el = this.$refs.tabsScrollRef
      if (!el) return
      this.tabCanLeft = el.scrollLeft > 1
      this.tabCanRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
    },
    updateFillTableHeight() {
      if (!this.isFillTableTab) return
      this.$nextTick(() => {
        const wraps = this.$el.querySelectorAll('.fill-panel .table-fill')
        let wrap = null
        for (let i = 0; i < wraps.length; i++) {
          if (wraps[i].offsetParent !== null && wraps[i].clientHeight > 0) {
            wrap = wraps[i]
            break
          }
        }
        if (!wrap) return
        const next = Math.max(160, Math.floor(wrap.clientHeight))
        if (next !== this.fillTableHeight) this.fillTableHeight = next
        this.$nextTick(() => {
          const table = wrap.querySelector('.el-table')
          const vm = table && table.__vue__
          if (vm && vm.doLayout) vm.doLayout()
        })
      })
    },
    scrollTabs(dir) {
      const el = this.$refs.tabsScrollRef
      if (!el) return
      const amount = Math.max(180, Math.round(el.clientWidth * 0.7))
      el.scrollBy({ left: dir * amount, behavior: 'smooth' })
    },
    onTabWheel(e) {
      const el = this.$refs.tabsScrollRef
      if (!el || el.scrollWidth <= el.clientWidth + 1) return
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (!delta) return
      const atLeft = el.scrollLeft <= 0
      const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
      if ((delta < 0 && atLeft) || (delta > 0 && atRight)) return
      e.preventDefault()
      el.scrollLeft += delta
    },
    subBeforeEnter(el) {
      el.style.maxHeight = '0'
      el.style.opacity = '0'
    },
    subEnter(el, done) {
      void el.offsetHeight
      el.style.maxHeight = el.scrollHeight + 'px'
      el.style.opacity = '1'
      setTimeout(done, 330)
    },
    subAfterEnter(el) {
      el.style.maxHeight = ''
      el.style.opacity = ''
    },
    subBeforeLeave(el) {
      el.style.maxHeight = el.scrollHeight + 'px'
      el.style.opacity = '1'
    },
    subLeave(el, done) {
      void el.offsetHeight
      el.style.maxHeight = '0'
      el.style.opacity = '0'
      setTimeout(done, 330)
    },
    mk(label, value, unit, sub, tone) {
      return { label, value: value === null || value === undefined ? '—' : value, unit: unit || '', sub: sub || '', tone: tone || '' }
    },
    waterPercent(s) {
      const base = s.type === '河道' ? s.wrz : s.fsltdz
      return base ? Math.round((s.z ? s.z : s.rz) / base * 100) : 0
    },
    queryParams(extra = {}) {
      return {
        element: this.form.element,
        dim: this.form.dim,
        scale: this.form.scale,
        type: this.form.category === 'reservoir' ? 'reservoir'
          : this.form.category === 'river' || this.form.category === 'rain' ? 'river' : 'all',
        category: this.form.category,
        group: this.form.group,
        stcds: this.selectedStcds.join(','),
        startDate: this.form.startDate,
        endDate: this.form.endDate,
        ...extra
      }
    },
    onDimChange() {
      this.form.group = ''
      this.loadAll()
    },
    switchCategory(key) {
      if (this.form.category === key) {
        this.expandedCategory = this.expandedCategory === key ? '' : key
        return
      }
      this.form.category = key
      this.expandedCategory = key
      this.form.stations = []
      this.selectedStcd = ''
      this.selectedStcds = []
      this.pageCurrent = 1
      const keys = this.tabs.map((t) => t.key)
      if (keys.indexOf(this.activeTab) < 0) this.activeTab = keys[0]
      this.switchTab(this.activeTab)
      this.loadAll()
    },
    onStationChange() {
      this.pageCurrent = 1
      this.loadAll()
    },
    tableIndex(index) {
      return (this.pageCurrent - 1) * this.pageSize + index + 1
    },
    onPageChange(page) {
      this.pageCurrent = page
    },
    onPageSizeChange(size) {
      this.pageSize = size
      this.pageCurrent = 1
    },
    switchTab(key) {
      this.activeTab = key
      this.pageCurrent = 1
      if (this.$router && this.$route.query.tab !== key) {
        const query = Object.assign({}, this.$route.query, { tab: key, category: this.form.category })
        const p = this.$router.replace({ query })
        if (p && p.catch) p.catch(() => {})
      }
      this.$nextTick(() => {
        this.resizeCharts()
        this.updateFillTableHeight()
        if (key === 'multi') { this.drawMultiChart(); this.drawMultiWarnChart() }
        if (key === 'group') { this.drawGroupChart(); this.drawMiniHourlyChart() }
        if (key === 'hourly') this.drawHourlyChart()
        if (key === 'compareZQ') { this.drawCompareZChart(); this.drawCompareQChart() }
        if (key === 'compareRain') { this.drawCompareRainProcessChart(); this.drawCompareRainTotalChart() }
      })
    },
    selectStation(s) {
      if (!s || !s.stcd) return
      this.selectedStcd = s.stcd
      this.stationDialogVisible = true
      this.loadStationStat()
    },
    onStationDialogOpened() {
      if (this.charts.stationChart) {
        this.charts.stationChart.dispose()
        delete this.charts.stationChart
      }
      this.$nextTick(() => this.drawStationChart())
    },
    loadAll() {
      if (Array.isArray(this.dateRange) && this.dateRange.length === 2) {
        this.form.startDate = this.dateRange[0]
        this.form.endDate = this.dateRange[1]
      }
      const params = this.queryParams()
      Api.listHydroRealtime(params).then((res) => {
        this.realtimeRows = (res && (res.result || res.data)) || []
        if (!this.form.stations.length) this.form.stations = this.realtimeRows.slice(0, 3).map((s) => s.stcd)
        this.loadCompareData()
      }).catch(() => { this.realtimeRows = []; this.loadCompareData() })

      Api.listHydroStationStat(this.queryParams({ stcd: this.selectedStcd, stcds: '' })).then((res) => {
        this.stationStat = (res && (res.result || res.data)) || {}
        this.$nextTick(() => this.drawStationChart())
      }).catch(() => { this.stationStat = {} })

      Api.listHydroMultiReport(params).then((res) => {
        this.multiRows = (res && (res.result || res.data)) || []
        this.$nextTick(() => { this.drawMultiChart(); this.drawMultiWarnChart() })
      }).catch(() => { this.multiRows = [] })

      Api.listHydroStatReport(params).then((res) => {
        this.groupRows = (res && (res.result || res.data)) || []
        this.$nextTick(() => this.drawGroupChart())
      }).catch(() => { this.groupRows = [] })

      Api.listHydroStatExtreme(params).then((res) => {
        this.extremeRows = (res && (res.result || res.data)) || []
        this.updateFillTableHeight()
      }).catch(() => { this.extremeRows = []; this.updateFillTableHeight() })

      Api.listHydroStatHourly(params).then((res) => {
        this.hourlyRows = (res && (res.result || res.data)) || []
        this.$nextTick(() => { this.drawHourlyChart(); this.drawMiniHourlyChart() })
      }).catch(() => { this.hourlyRows = [] })

      this.loadReportData(params)
    },
    loadReportData(params) {
      Api.listHydroLatest(params).then((res) => {
        this.latestRows = (res && (res.result || res.data)) || []
      }).catch(() => { this.latestRows = [] })

      Api.listHydroFsltdCheck(params).then((res) => {
        this.checkRows = (res && (res.result || res.data)) || []
      }).catch(() => { this.checkRows = [] })

      Api.listHydroStorage(params).then((res) => {
        this.storageRows = (res && (res.result || res.data)) || []
      }).catch(() => { this.storageRows = [] })

      Api.listHydroAverage(this.queryParams({ granularity: 'day' })).then((res) => {
        this.dayAvgRows = (res && (res.result || res.data)) || []
      }).catch(() => { this.dayAvgRows = [] })

      Api.listHydroAverage(this.queryParams({ granularity: 'tenDay' })).then((res) => {
        this.tenDayAvgRows = (res && (res.result || res.data)) || []
      }).catch(() => { this.tenDayAvgRows = [] })

      Api.listHydroAverage(this.queryParams({ granularity: 'month' })).then((res) => {
        this.monthAvgRows = (res && (res.result || res.data)) || []
      }).catch(() => { this.monthAvgRows = [] })

      Api.listHydroFloodVolume(params).then((res) => {
        this.floodRows = (res && (res.result || res.data)) || []
        this.updateFillTableHeight()
      }).catch(() => { this.floodRows = []; this.updateFillTableHeight() })
    },
    loadCompareData() {
      const params = this.queryParams({ stcds: this.form.stations.join(',') })
      Api.listHydroCompare(Object.assign({}, params, { metric: 'zq' })).then((res) => {
        this.compare.zq = (res && (res.result || res.data)) || { labels: [], series: [] }
        this.$nextTick(() => { this.drawCompareZChart(); this.drawCompareQChart() })
      }).catch(() => { this.compare.zq = { labels: [], series: [] } })

      Api.listHydroCompare(Object.assign({}, params, { metric: 'rain' })).then((res) => {
        this.compare.rain = (res && (res.result || res.data)) || { labels: [], series: [] }
        this.$nextTick(() => { this.drawCompareRainProcessChart(); this.drawCompareRainTotalChart() })
      }).catch(() => { this.compare.rain = { labels: [], series: [] } })
    },
    loadStationStat() {
      Api.listHydroStationStat(this.queryParams({ stcd: this.selectedStcd, stcds: '' })).then((res) => {
        this.stationStat = (res && (res.result || res.data)) || {}
        this.$nextTick(() => this.drawStationChart())
      }).catch(() => { this.stationStat = {} })
    },
    chartOf(refName) {
      if (!this.$refs[refName]) return null
      if (!this.charts[refName]) this.charts[refName] = this.$eCharts.init(this.$refs[refName])
      return this.charts[refName]
    },
    resizeCharts() {
      Object.keys(this.charts).forEach((key) => {
        if (this.charts[key]) this.charts[key].resize()
      })
    },
    axisBase(extra = {}) {
      return Object.assign({
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis', textStyle: { color: '#334155' } },
        grid: { left: 52, right: 24, top: 34, bottom: 30 },
        textStyle: { fontFamily: 'Inter, PingFang SC, Microsoft YaHei, sans-serif' }
      }, extra)
    },
    categoryAxis(data, extra = {}) {
      return Object.assign({
        type: 'category',
        data,
        axisLabel: { color: '#64748b', fontSize: 11, interval: data.length > 12 ? Math.floor(data.length / 10) : 0 },
        axisLine: { lineStyle: { color: '#cbd5e1' } }
      }, extra)
    },
    valueAxis(name, extra = {}) {
      return Object.assign({
        type: 'value', name,
        nameTextStyle: { color: '#64748b', fontSize: 11 },
        axisLabel: { color: '#64748b', fontSize: 11 },
        splitLine: { lineStyle: { color: '#e2e8f0' } }
      }, extra)
    },
    compareCommon(extra) {
      const data = this.compare.zq
      return this.axisBase(Object.assign({
        color: COMPARE_COLORS,
        legend: { data: data.series.map((s) => s.stnm), textStyle: { color: '#475569' }, right: 8, top: 0 },
        grid: { left: 54, right: 24, top: 44, bottom: 30 },
        xAxis: this.categoryAxis(data.labels),
        yAxis: this.valueAxis('')
      }, extra))
    },
    drawCompareZChart() {
      const chart = this.chartOf('compareZChart')
      const data = this.compare.zq
      if (!chart || !data || !data.series.length) return
      chart.setOption(this.compareCommon({
        yAxis: this.valueAxis('水位 (m)'),
        series: data.series.map((s, i) => ({
          name: s.stnm,
          type: 'line',
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2 },
          data: s.z,
          markLine: i === 0 ? {
            symbol: 'none',
            silent: true,
            data: [{ yAxis: s.threshold, lineStyle: { color: '#f59e0b', type: 'dashed' }, label: { formatter: '汛限/警戒 ' + s.threshold, position: 'insideEndTop', color: '#b45309' } }]
          } : undefined
        }))
      }), true)
    },
    drawCompareQChart() {
      const chart = this.chartOf('compareQChart')
      const data = this.compare.zq
      if (!chart || !data || !data.series.length) return
      chart.setOption(this.compareCommon({
        yAxis: this.valueAxis('流量 (m³/s)'),
        series: data.series.map((s) => ({
          name: s.stnm, type: 'line', smooth: true, symbol: 'none', lineStyle: { width: 2 }, data: s.q
        }))
      }), true)
    },
    drawCompareRainProcessChart() {
      const chart = this.chartOf('compareRainProcessChart')
      const data = this.compare.rain
      if (!chart || !data || !data.series.length) return
      chart.setOption(this.axisBase({
        color: COMPARE_COLORS,
        legend: { data: data.series.map((s) => s.stnm), textStyle: { color: '#475569' }, right: 8, top: 0 },
        grid: { left: 50, right: 24, top: 44, bottom: 30 },
        xAxis: this.categoryAxis(data.labels),
        yAxis: this.valueAxis('雨量 (mm)'),
        series: data.series.map((s) => ({
          name: s.stnm, type: 'line', smooth: true, symbol: 'none', lineStyle: { width: 2 }, data: s.cur,
          areaStyle: { color: 'rgba(14,165,233,0.06)' }
        }))
      }), true)
    },
    drawCompareRainTotalChart() {
      const chart = this.chartOf('compareRainTotalChart')
      const data = this.compare.rain
      if (!chart || !data || !data.series.length) return
      chart.setOption(this.axisBase({
        color: ['#0ea5e9', '#f59e0b', '#94a3b8'],
        legend: { data: ['本期', '去年同期', '多年平均'], textStyle: { color: '#475569' }, right: 8, top: 0 },
        grid: { left: 52, right: 24, top: 44, bottom: 30 },
        xAxis: this.categoryAxis(data.series.map((s) => s.stnm)),
        yAxis: this.valueAxis('累计雨量 (mm)'),
        series: [
          { name: '本期', type: 'bar', barMaxWidth: 20, data: data.series.map((s) => s.total) },
          { name: '去年同期', type: 'bar', barMaxWidth: 20, data: data.series.map((s) => s.lastTotal) },
          { name: '多年平均', type: 'bar', barMaxWidth: 20, data: data.series.map((s) => s.avgTotal) }
        ]
      }), true)
    },
    drawRealtimeChart() {
      const chart = this.chartOf('realtimeChart')
      if (!chart || !this.realtimeRows.length) return
      const rows = this.realtimeRows
      const key = this.form.element === 'rainfall' ? 'toWarn' : 'z'
      const name = this.compareMetricLabel
      chart.setOption(this.axisBase({
        color: ['#0ea5e9'],
        legend: { data: [name], textStyle: { color: '#475569' }, right: 8 },
        xAxis: this.categoryAxis(rows.map((s) => s.stnm)),
        yAxis: this.valueAxis(this.form.element === 'rainfall' ? 'm' : 'm / 万m³'),
        series: [{
          name,
          type: 'bar',
          barMaxWidth: 28,
          data: rows.map((s) => ({
            value: s[key],
            itemStyle: { color: s.status.cls === 'danger' ? '#ef4444' : s.status.cls === 'warn' ? '#f59e0b' : '#0ea5e9', borderRadius: [4, 4, 0, 0] }
          })),
          markLine: {
            symbol: 'none',
            lineStyle: { color: '#94a3b8', type: 'dashed' },
            label: { color: '#64748b', formatter: '阈值参考' },
            data: [{ yAxis: 7.5 }]
          }
        }]
      }), true)
    },
    drawStationChart() {
      const chart = this.chartOf('stationChart')
      if (!chart || !this.stationStat.series) return
      const rows = this.stationStat.series
      const st = this.stationStat.station || {}
      chart.setOption(this.axisBase({
        color: ['#0284c7', '#f59e0b'],
        legend: { data: ['水位', '流量/入库'], textStyle: { color: '#475569' }, right: 8 },
        xAxis: this.categoryAxis(rows.map((p) => p.hour)),
        yAxis: [
          this.valueAxis('水位 (m)'),
          this.valueAxis('流量 (m³/s)', { position: 'right', splitLine: { show: false } })
        ],
        series: [
          {
            name: '水位', type: 'line', smooth: true, symbol: 'none',
            lineStyle: { width: 2 },
            areaStyle: { color: 'rgba(14,165,233,0.12)' },
            data: rows.map((p) => p.z),
            markLine: {
              symbol: 'none',
              data: [
                { yAxis: st.threshold, lineStyle: { color: '#f59e0b', type: 'dashed' }, label: { formatter: (st.thresholdLabel === '汛限水位' ? '汛限 ' : '警戒 ') + st.threshold, position: 'insideEndTop', color: '#b45309' } },
                { yAxis: st.guardThreshold, lineStyle: { color: '#ef4444', type: 'dashed' }, label: { formatter: (st.guardLabel && st.guardLabel.indexOf('设计') >= 0 ? '设计 ' : '保证 ') + st.guardThreshold, position: 'insideEndTop', color: '#b91c1c' } }
              ]
            }
          },
          { name: '流量/入库', type: 'line', yAxisIndex: 1, smooth: true, symbol: 'none', lineStyle: { width: 1.6, color: '#f59e0b' }, data: rows.map((p) => p.q) }
        ]
      }), true)
    },
    drawMultiChart() {
      const chart = this.chartOf('multiChart')
      if (!chart || !this.multiRows.length) return
      const rows = this.multiRows.slice(0, 12)
      chart.setOption(this.axisBase({
        color: ['#0ea5e9'],
        legend: { data: ['当前水位', '警戒/汛限'], textStyle: { color: '#475569' }, right: 8 },
        xAxis: this.categoryAxis(rows.map((s) => s.stnm)),
        yAxis: this.valueAxis('水位 (m)'),
        series: [
          {
            name: '当前水位', type: 'bar', barMaxWidth: 26,
            data: rows.map((s) => ({ value: s.z, itemStyle: { color: s.status.cls === 'danger' ? '#ef4444' : '#0ea5e9', borderRadius: [4, 4, 0, 0] } }))
          },
          { name: '警戒/汛限', type: 'line', symbol: 'none', lineStyle: { color: '#f59e0b', type: 'dashed' }, data: rows.map((s) => s.threshold) }
        ]
      }), true)
    },
    drawMultiWarnChart() {
      const chart = this.chartOf('multiWarnChart')
      if (!chart || !this.multiRows.length) return
      const rows = this.multiRows.slice().sort((a, b) => a.toWarn - b.toWarn)
      chart.setOption(this.axisBase({
        color: ['#0ea5e9'],
        grid: { left: 86, right: 24, top: 20, bottom: 28 },
        xAxis: this.valueAxis('距离 (m)'),
        yAxis: this.categoryAxis(rows.map((s) => s.stnm)),
        series: [{
          name: '距警戒/汛限', type: 'bar', barMaxWidth: 16,
          data: rows.map((s) => ({ value: s.toWarn, itemStyle: { color: s.toWarn < 0 ? '#ef4444' : s.toWarn < 0.5 ? '#f59e0b' : '#0ea5e9', borderRadius: [0, 4, 4, 0] } })),
          label: { show: true, position: 'right', color: '#475569', fontSize: 10 }
        }]
      }), true)
    },
    drawGroupChart() {
      const chart = this.chartOf('groupChart')
      if (!chart || !this.groupRows.length) return
      const rows = this.groupRows
      chart.setOption(this.axisBase({
        color: ['#0ea5e9', '#f59e0b'],
        legend: { data: ['平均值', '极值'], textStyle: { color: '#475569' }, right: 8 },
        xAxis: this.categoryAxis(rows.map((r) => r.name)),
        yAxis: this.valueAxis(this.unit),
        series: [
          { name: '平均值', type: 'bar', barMaxWidth: 24, data: rows.map((r) => r.avg) },
          { name: '极值', type: 'bar', barMaxWidth: 24, data: rows.map((r) => r.max) }
        ]
      }), true)
    },
    hourlyOption(compact = false) {
      const rows = this.hourlyRows
      const key = this.form.element === 'waterLevel' ? 'z' : this.form.element === 'flow' ? 'q' : 'drp'
      const isRain = key === 'drp'
      return this.axisBase({
        color: ['#0ea5e9', '#f59e0b'],
        legend: { data: [this.elementLabel, '累计雨量'], textStyle: { color: '#475569' }, right: 8 },
        grid: { left: 48, right: 44, top: 30, bottom: 26 },
        xAxis: this.categoryAxis(rows.map((r) => r.hour), { boundaryGap: !isRain }),
        yAxis: [
          this.valueAxis(this.unit),
          this.valueAxis('累计(mm)', { position: 'right', splitLine: { show: false } })
        ],
        series: [
          {
            name: this.elementLabel, type: isRain ? 'bar' : 'line', smooth: true, symbol: 'none',
            barMaxWidth: 14,
            lineStyle: { color: '#0ea5e9' },
            areaStyle: isRain || compact ? undefined : { color: 'rgba(14,165,233,0.1)' },
            data: rows.map((r) => r[key])
          },
          { name: '累计雨量', type: 'line', yAxisIndex: 1, smooth: true, symbol: 'none', lineStyle: { color: '#f59e0b', width: 1.5 }, data: rows.map((r) => r.accum) }
        ]
      })
    },
    drawHourlyChart() {
      const chart = this.chartOf('hourlyChart')
      if (!chart || !this.hourlyRows.length) return
      chart.setOption(this.hourlyOption(), true)
    },
    drawMiniHourlyChart() {
      const chart = this.chartOf('miniHourlyChart')
      if (!chart || !this.hourlyRows.length) return
      chart.setOption(this.hourlyOption(true), true)
    },
    exportCsv() {
      const tab = this.activeTab
      let columns = []
      let rows = []
      let name = ''
      if (this.isGenericReport) {
        const view = this.reportView
        name = view.title
        columns = [['序号', 'index']].concat(view.columns.map((c) => [c.label, c.prop]))
        rows = view.rows
      } else if (this.isCompareTab) {
        name = tab === 'compareZQ' ? '水位流量对比分析表' : '降雨历史对比分析表'
        columns = tab === 'compareZQ'
          ? [['序号', 'index'], ['站名', 'stnm'], ['类型', 'type'], ['河流', 'rvnm'], ['最高水位(m)', 'maxZ'], ['峰现日期', 'peakTime'],
            ['最低水位(m)', 'minZ'], ['平均水位(m)', 'avgZ'], ['最大流量(m³/s)', 'maxQ'], ['平均流量(m³/s)', 'avgQ'], ['汛限/警戒(m)', 'threshold']]
          : [['序号', 'index'], ['站名', 'stnm'], ['河流', 'rvnm'], ['本期雨量(mm)', 'total'], ['去年同期(mm)', 'lastTotal'],
            ['多年平均(mm)', 'avgTotal'], ['同期差值(mm)', 'diff'], ['同比(%)', 'diffPct'], ['最大日雨量', 'maxDay'], ['雨量(mm)', 'maxDayValue']]
        rows = tab === 'compareZQ' ? this.zqSeries : this.rainSeries
      } else if (tab === 'station') {
        name = '单站逐日统计表'
        columns = [['序号', 'index'], ['日期', 'date'], ['平均水位(m)', 'avgZ'], ['最高水位(m)', 'maxZ'], ['最低水位(m)', 'minZ'],
          ['最大流量/入库(m³/s)', 'maxQ'], ['出库流量(m³/s)', 'otq'], ['日雨量(mm)', 'drp'], ['距警戒(m)', 'toWarn'], ['超警时长(h)', 'exceedHours']]
        rows = this.stationDaily
      } else if (tab === 'multi') {
        name = '多站统计分析报表'
        columns = [['序号', 'index'], ['站名', 'stnm'], ['类型', 'type'], ['河流', 'rvnm'], ['行政区', 'adnm'], ['流域', 'bsnm'],
          ['当前水位(m)', 'z'], ['警戒/汛限(m)', 'threshold'], ['距警戒(m)', 'toWarn'], ['最高水位(m)', 'maxZ'], ['最低水位(m)', 'minZ'],
          ['最大流量(m³/s)', 'maxQ'], ['累计雨量(mm)', 'totalDrp'], ['库容(万m³)', 'w'], ['蓄水率(%)', 'storageRate'], ['状态', 'statusLabel']]
        rows = this.multiRows.map((s) => ({ ...s, statusLabel: s.status.label }))
      } else if (tab === 'group') {
        name = this.form.category === 'rain' ? '面雨量统计表' : '分区统计表'
        columns = [['序号', 'index'], [this.dimLabel, 'name'], ['站数', 'stationCount'], ['平均值', 'avg'], ['最大值', 'max'],
          ['最大值出现时间', 'maxTime'], ['最小值', 'min'], ['最小值出现时间', 'minTime'], ['变幅', 'range'], ['同比(%)', 'yoy'], ['环比(%)', 'mom']]
        rows = this.groupRows
      } else if (tab === 'extreme') {
        name = '极值统计表'
        columns = [['序号', 'index'], ['河名', 'rvnm'], ['站名', 'stnm'], ['行政区', 'adnm'], ['最高水位(m)', 'zMax'], ['出现时间', 'zTime'],
          ['最大流量(m³/s)', 'qMax'], ['出现时间', 'qTime'], ['最大1h', 'p1h'], ['最大3h', 'p3h'], ['最大6h', 'p6h'],
          ['最大1日', 'p1d'], ['最大3日', 'p3d'], ['最大7日', 'p7d']]
        rows = this.extremeRows
      } else {
        name = '分小时统计表'
        columns = [['序号', 'index'], ['时段', 'hour'], ['平均水位(m)', 'z'], ['平均流量(m³/s)', 'q'], ['时段雨量(mm)', 'drp'], ['累计雨量(mm)', 'accum']]
        rows = this.hourlyRows
      }
      if (!rows || !rows.length) {
        this.$message && this.$message.warning('暂无可导出的报表数据')
        return
      }
      const csv = [
        columns.map((c) => c[0]).join(','),
        ...rows.map((row, i) => columns.map((c) => {
          const v = c[1] === 'index' ? i + 1 : (row[c[1]] === undefined || row[c[1]] === null ? '' : row[c[1]])
          return '"' + String(v).replace(/"/g, '""') + '"'
        }).join(','))
      ].join('\r\n')
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${name}_${this.form.startDate}_${this.form.endDate}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)
    }
  }
}
</script>

<style lang="scss">
@import '@/components/singleStationForecast/hydro-html-theme.scss';
@import '@/components/singleStationForecast/tabs/tab-common.scss';

.analysis-station-dialog {
  .station-dialog { display: flex; flex-direction: column; gap: 10px; }
  .station-head {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    margin-bottom: 0;
  }
  .head-metrics { display: flex; flex-wrap: wrap; gap: 8px 14px; font-size: 12px; color: #64748b;
    strong { color: #0f172a; font-family: Consolas, Monaco, monospace; font-size: 13px; margin-left: 4px; }
  }
  .summary-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; margin-bottom: 0; }
  .metric-card { min-width: 0; }
  .s-label { font-size: 12px; color: #64748b; }
  .s-value {
    margin-top: 4px; font-size: 20px; font-weight: 700; line-height: 1.3; color: #0f172a;
    font-family: Consolas, Monaco, monospace; white-space: nowrap;
    small { font-size: 12px; font-weight: 500; color: #64748b; font-family: inherit; }
  }
  .chart-grid { display: grid; grid-template-columns: minmax(0, 8fr) minmax(240px, 4fr); gap: 10px; margin-bottom: 0; }
  .chart-box { width: 100%; height: 240px; }
  .card-title {
    margin: 0; font-size: 13px; font-weight: 700; color: #0f172a;
    display: flex; align-items: center; gap: 6px;
  }
  .card-title .bar { width: 3px; height: 13px; border-radius: 1px; background: #0284c7; display: inline-block; }
  .card-sub { margin: 0; font-size: 12px; color: #64748b; font-weight: 400; }
  .hydro-card { background: #fff; border: 1px solid #d5e2ee; border-radius: 6px; padding: 10px 12px; }
  .feature-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
  .feature-item {
    display: flex; justify-content: space-between; align-items: center; gap: 10px;
    padding: 6px 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px;
    font-size: 12px; color: #64748b;
    strong { color: #0f172a; font-family: Consolas, Monaco, monospace; font-size: 13px; }
  }
  .type-pill, .badge {
    display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;
  }
  .type-pill { background: #e0f2fe; color: #0369a1; }
  .badge.danger { background: #fee2e2; color: #b91c1c; }
  .badge.warn { background: #fef3c7; color: #b45309; }
  .badge.ok { background: #dcfce7; color: #15803d; }
  .table-scroll { width: 100%; overflow-x: auto; margin-top: 8px; }
  .text-danger { color: #dc2626 !important; }
  .text-warn { color: #d97706 !important; }
  .text-sky { color: #0284c7 !important; }
  .text-green { color: #059669 !important; }
  .empty-tip { padding: 16px; text-align: center; color: #94a3b8; font-size: 12px; }
}

@media (max-width: 1400px) {
  .analysis-station-dialog .summary-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .analysis-station-dialog .chart-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>

<style lang="scss" scoped>
.analysis-page {
  --panel-gap: 0;
  --panel-top: var(--header-h, 5rem);
  --wb-ink: #0f172a;
  --wb-muted: #64748b;
  --wb-line: #d5e2ee;
  --wb-accent: #0284c7;
  --wb-canvas: #e7eef5;
  background: var(--wb-canvas);
  color: #334155;
  font-family: Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.workbench {
  position: absolute;
  z-index: 500;
  top: var(--panel-top);
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.workbench-aside {
  --hydro-side-bg: #041224;
  --hydro-side-text: #cbd5e1;
  --hydro-side-text-active: #fff;
  --hydro-side-text-strong: #e2e8f0;
  --hydro-side-muted: #94a3b8;
  --hydro-side-icon: #7dd3fc;
  --hydro-side-icon-idle: #94a3b8;
  --hydro-side-hover: rgba(14, 165, 233, 0.08);
  --hydro-side-active-bg: linear-gradient(90deg, rgba(14, 165, 233, 0.28), rgba(14, 165, 233, 0.04));
  --hydro-side-active-border: #38bdf8;
  --hydro-side-scroll-thumb: rgba(56, 189, 248, 0.35);
  --hydro-side-scroll-thumb-hover: rgba(56, 189, 248, 0.55);
  width: 15.5rem;
  flex: 0 0 15.5rem;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 0;
  box-sizing: border-box;
  background: var(--hydro-side-bg);
  color: var(--hydro-side-text);
  overflow: hidden;
}

.block-head {
  flex: 0 0 auto;
  padding: 10px 12px 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #94a3b8;
}

.view-btn {
  appearance: none; border: 0; border-left: 3px solid transparent;
  background: transparent; color: var(--hydro-side-text); cursor: pointer;
  display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; border-radius: 0; font-size: 12px; font-weight: 600; text-align: left;

  i { font-size: 13px; color: var(--hydro-side-icon); }
  &:hover { background: var(--hydro-side-hover); }
  &.active {
    background: var(--hydro-side-active-bg);
    border-left-color: var(--hydro-side-active-border);
    color: var(--hydro-side-text-active);
  }
}

.cat-tree {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 2px 0 8px;
  scrollbar-width: thin;
  scrollbar-color: var(--hydro-side-scroll-thumb) transparent;

  &::-webkit-scrollbar { width: 5px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb { background: var(--hydro-side-scroll-thumb); border-radius: 3px; }
  &::-webkit-scrollbar-thumb:hover { background: var(--hydro-side-scroll-thumb-hover); }
}
.cat-node { margin-bottom: 2px; }
.cat-btn {
  width: 100%; min-height: 32px;
  i:last-child { margin-left: auto; font-size: 12px; color: #64748b; }
}
.submenu-list {
  padding: 2px 0 6px 10px;
  max-height: 1200px; overflow: hidden;
}
.submenu-enter-active, .submenu-leave-active {
  transition: max-height 0.32s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.24s ease, padding 0.32s ease;
  overflow: hidden;
}
.submenu-btn {
  appearance: none; border: 0; border-left: 2px solid transparent; background: transparent;
  display: flex; align-items: center; gap: 8px; width: 100%; cursor: pointer;
  padding: 7px 10px; margin-bottom: 1px; border-radius: 0; font-size: 12px;
  color: var(--hydro-side-muted); text-align: left;

  i { font-size: 13px; color: var(--hydro-side-icon-idle); width: 14px; }
  &:hover { background: var(--hydro-side-hover); color: var(--hydro-side-text-strong); }
  &.active {
    background: var(--hydro-side-active-bg);
    border-left-color: var(--hydro-side-active-border);
    color: var(--hydro-side-text-active); font-weight: 700;
    i { color: var(--hydro-side-icon); }
  }
}

.workbench-main {
  flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column;
  background:
    radial-gradient(900px 280px at 0 0, rgba(14, 165, 233, 0.08), transparent 58%),
    linear-gradient(180deg, #edf3f8 0%, #e6eef5 100%);
}

.scheme-bar {
  flex: 0 0 auto;
  display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap;
  padding: 8px 14px; background: #f7fafc; border-bottom: 1px solid var(--wb-line);
  color: #475569; font-size: 12px;
}
.inline-field { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #475569; white-space: nowrap; }
.station-select { width: 216px; }
.compare-select { width: 200px; }
.short-select { width: 96px; }
.group-select { width: 118px; }
.date-range { width: 220px; }
.scheme-actions { margin-left: auto; display: flex; gap: 8px; }

.workbench-tabs {
  flex: 0 0 auto; background: #fff; border-bottom: 1px solid var(--wb-line);
  padding: 0 12px; display: flex; align-items: center; min-height: 36px;
}
.tabs-scroll {
  flex: 1 1 auto; min-width: 0; display: flex; align-items: center;
  overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}
.tabs-inner { display: flex; align-items: center; gap: 2px; width: max-content; }
.tab-scroll-arrow {
  appearance: none; flex: 0 0 auto; width: 24px; height: 24px;
  display: flex; align-items: center; justify-content: center;
  border: 1px solid #d5e2ee; border-radius: 4px;
  background: #fff; color: #475569; font-size: 12px; cursor: pointer;

  &:hover { color: #0284c7; border-color: #7dd3fc; background: #f0f9ff; }
  &.left { margin-right: 6px; }
  &.right { margin-left: 6px; }
}
.tab-btn {
  appearance: none; border: 0; border-bottom: 2px solid transparent; background: transparent;
  height: 36px; padding: 0 12px; font-size: 13px; font-weight: 500; color: #475569; cursor: pointer;
  display: flex; align-items: center; gap: 6px; white-space: nowrap;

  i { font-size: 13px; }
  &:hover { color: #0284c7; }
  &.active { color: #0284c7; font-weight: 700; border-bottom-color: #0284c7; }
}

.tab-body {
  flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden;
  scrollbar-gutter: stable;
  padding: 10px 12px 16px; box-sizing: border-box;

  &.is-fill {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding-bottom: 10px;
  }
}
.tab-panel { color: #334155; display: flex; flex-direction: column; gap: 10px; }
.fill-panel {
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
}
.fill-card {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.table-fill {
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 8px;
}
.note-line {
  flex: 0 0 auto;
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: #64748b;
}

.summary-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; margin-bottom: 0;
  &.six { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  &.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
.metric-card { min-width: 0; }
.s-label { font-size: 12px; color: #64748b; }
.s-value {
  margin-top: 4px; font-size: 20px; font-weight: 700; line-height: 1.3; color: #0f172a;
  font-family: Consolas, Monaco, monospace; white-space: nowrap;
  small { font-size: 12px; font-weight: 500; color: #64748b; font-family: inherit; }
}
.s-sub { margin-top: 2px; font-size: 11px; color: #94a3b8; }
.text-danger { color: #dc2626 !important; }
.text-warn { color: #d97706 !important; }
.text-sky { color: #0284c7 !important; }
.text-green { color: #059669 !important; }

.type-pill, .badge {
  display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;
}
.type-pill { background: #e0f2fe; color: #0369a1; }
.badge {
  &.danger { background: #fee2e2; color: #b91c1c; }
  &.warn { background: #fef3c7; color: #b45309; }
  &.ok { background: #dcfce7; color: #15803d; }
}

.chart-grid { display: grid; grid-template-columns: minmax(0, 8fr) minmax(240px, 4fr); gap: 10px; margin-bottom: 0; }
.chart-box { width: 100%; height: 240px; &.small { height: 220px; } }
.compare-card { margin-bottom: 0; }
.feature-card, .time-card { min-width: 0; }

.station-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 0; }
.head-metrics { display: flex; flex-wrap: wrap; gap: 8px 14px; font-size: 12px; color: #64748b;
  strong { color: #0f172a; font-family: Consolas, Monaco, monospace; font-size: 13px; margin-left: 4px; }
}
.feature-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
.feature-item {
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  padding: 6px 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px;
  font-size: 12px; color: #64748b;
  strong { color: #0f172a; font-family: Consolas, Monaco, monospace; font-size: 13px; }
}

.table-scroll { width: 100%; overflow-x: auto; margin-top: 8px; }
.report-table { width: 100%; font-size: 12px; }
.pagination-bar {
  flex: 0 0 auto;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  min-height: 32px;
  margin-top: auto;
  padding: 8px 2px 0;
}
.cell-time { display: block; font-size: 10px; color: #94a3b8; }
.note-list { font-size: 12px; color: #64748b; line-height: 1.7; margin: 8px 0 0; padding-left: 16px; }
.note-card { margin-top: 0;
  p { margin: 8px 0 0; font-size: 12px; line-height: 1.7; color: #475569; }
}

@media (max-width: 1400px) {
  .summary-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .summary-grid.six { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .chart-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 1100px) {
  .workbench { flex-direction: column; }
  .workbench-aside { width: 100%; flex-basis: auto; height: auto; max-height: 34vh; }
  .cat-tree { max-height: 28vh; }
}
</style>
