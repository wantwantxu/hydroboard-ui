<template>
  <div class="tab-panel pa-tab">
    <!-- ============ 顶层 TAB 切换 ============ -->
    <div class="pa-tabs">
      <button v-for="t in paTabs" :key="t.key" type="button" class="pa-tab-btn"
        :class="{ active: activeView === t.key }" @click="activeView = t.key">
        <i :class="t.icon"></i> {{ t.label }}
      </button>
      <span class="pa-tabs-spacer"></span>
      <span class="pa-tabs-hint">Pa<sub>今</sub> = (Pa<sub>昨</sub> + 日雨量) × K<sub>月</sub> · 方案总 Pa = Σ(分区 Pa × 分区权重)</span>
    </div>

    <!-- ==================== 视图1：总览报表 ==================== -->
    <div v-show="activeView === 'report'" class="view-report">
      <div class="hydro-card overview-card">
        <div class="section-hd">
          <div>
            <h3 class="card-title"><span class="bar"></span>流域断面 PA 报表</h3>
            <p class="card-sub">各断面逐日前期影响雨量 Pa 与日雨量 · 点日期格可改雨量实时重算 · 下含分区加权汇总</p>
          </div>
          <div class="section-tools">
            <label class="inline-field">起始日期
              <el-date-picker v-model="overview.startDate" type="date" size="mini" value-format="yyyy-MM-dd"
                format="yyyy-MM-dd" class="date-picker" @change="onOverviewChange" />
            </label>
            <label class="inline-field">天数
              <el-input-number v-model="overview.days" :min="1" :max="30" size="mini" class="days-input" @change="onOverviewChange" />
            </label>
            <label class="inline-field">Wm(mm)
              <el-input-number v-model="overview.wm" :min="1" :precision="1" :step="5" size="mini" class="wm-input" @change="onOverviewChange" />
            </label>
            <label class="inline-field">方案
              <el-select v-model="activePlanId" size="mini" filterable class="plan-select" @change="onActivePlanChange">
                <el-option v-for="p in plans" :key="p.id" :label="p.planName || ('方案 ' + p.id)" :value="p.id" />
              </el-select>
            </label>
            <button type="button" class="btn-ghost mini" @click="exportOverviewCsv"><i class="el-icon-download"></i> 导出</button>
          </div>
        </div>

        <div class="matrix-wrap">
          <table class="pa-matrix">
            <thead>
              <tr>
                <th class="cell-station">断面 / 日期</th>
                <th class="cell-part">分区</th>
                <th v-for="d in overview.dates" :key="d" class="cell-day">
                  {{ d.slice(5) }}<span class="weekday">{{ weekdayOf(d) }}</span>
                </th>
                <th class="cell-total">累计雨量</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="sec in overview.rows" :key="sec.id || sec.key">
                <td class="cell-station">
                  <button type="button" class="station-link" @click="openStationCalc(sec)">
                    <i class="el-icon-s-marketing"></i>
                    <span><b>{{ sec.name }}</b><em>{{ sec.code }}</em></span>
                  </button>
                </td>
                <td class="cell-part">
                  <span v-if="partitionOfStation(sec.code)" class="part-tag" :style="partitionTagStyle(partitionOfStation(sec.code))">{{ partitionOfStation(sec.code).name }}</span>
                  <span v-else class="pm-muted">未分区</span>
                </td>
                <td v-for="cell in sec.rows" :key="cell.date" class="cell-day cell-editable"
                  :class="{ 'rain-hit': cell.rain > 5, 'rain-edited': isRainEdited(sec, cell.date) }"
                  :title="'点击改 ' + sec.name + ' ' + cell.date + ' 日雨量（当前 ' + cell.rain + ' mm）'"
                  @click="openCellEdit(sec, cell)">
                  <div class="pa-num">{{ cell.paValue }}</div>
                  <div class="rain-num"><i class="el-icon-edit-outline"></i> 雨 {{ cell.rain }}<i v-if="isRainEdited(sec, cell.date)" class="edited-dot"></i></div>
                </td>
                <td class="cell-total">
                  <div class="pa-num">{{ sec.finalPa }}</div>
                  <div class="rain-num">雨 {{ sec.totalRain }}</div>
                </td>
              </tr>

              <!-- 分区加权汇总行 -->
              <tr v-for="p in partAggs" :key="'agg-' + p.id" class="agg-row">
                <td class="cell-station"><b>{{ p.name }} 汇总</b><em class="agg-meta">权重 {{ p.weight }} · {{ p.stationCount }} 站</em></td>
                <td class="cell-part"><span class="part-tag" :style="partitionTagStyle(p)">{{ p.name }}</span></td>
                <td v-for="c in p.rows" :key="'pc-' + c.date" class="cell-day">
                  <div class="pa-num agg-pa">{{ c.pa }}</div>
                  <div class="rain-num">雨 {{ c.rain }}</div>
                </td>
                <td class="cell-total">—</td>
              </tr>
              <!-- 方案总计行 -->
              <tr class="total-row">
                <td class="cell-station"><b>方案总 Pa</b></td>
                <td class="cell-part">—</td>
                <td v-for="(c, di) in planTotals" :key="'tot-' + di" class="cell-day">
                  <div class="pa-num total-pa">{{ c.pa }}</div>
                  <div class="rain-num">雨 {{ c.rain }}</div>
                </td>
                <td class="cell-total">—</td>
              </tr>
              <tr class="avg-row">
                <td class="cell-station"><b>断面均值</b></td>
                <td class="cell-part">—</td>
                <td v-for="d in overview.dates" :key="'avg-' + d" class="cell-day">
                  <div class="pa-num">{{ avgPaAt(d) }}</div>
                  <div class="rain-num">雨 {{ avgRainAt(d) }}</div>
                </td>
                <td class="cell-total">—</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="legend-bar">
          <span class="legend-dot pa"></span> 上行为 PA 值(mm)
          <span class="legend-dot rain"></span> 下行为日雨量(mm)
          <span class="legend-dot hit"></span> 雨量 &gt; 5mm 高亮
          <span class="legend-dot edited"></span> 已手动修改
          <span class="legend-dot agg"></span> 分区/方案加权汇总
          <span class="legend-sep"></span>
          <span class="data-note"><i class="el-icon-info"></i> 演示数据：真实库暂无断面测站逐日雨情与 PA 表。分区 PA = 区内测站 Pa 加权平均 × 分区权重；方案总 Pa = 各分区求和。</span>
        </div>
      </div>

      <!-- 内联改雨量编辑条（点单元格后在表上方出现，统一内联、不弹窗） -->
      <div v-if="editingCell" class="inline-editor">
        <i class="el-icon-edit"></i>
        <span class="ie-meta">{{ editingCell.sec.name }} · {{ editingCell.cell.date }} · K={{ kFor(editingCell.cell.date) }}</span>
        <span class="ie-label">日雨量(mm)</span>
        <el-input-number v-model="editingCell.rain" :min="0" :precision="2" :step="0.5" size="mini" class="ie-input" />
        <button type="button" class="btn-primary mini" @click="confirmCellRain">保存并重算</button>
        <button v-if="isRainEdited(editingCell.sec, editingCell.cell.date)" type="button" class="btn-ghost mini" @click="resetCellRain">恢复演示值</button>
        <button type="button" class="btn-ghost mini" @click="editingCell = null">取消</button>
      </div>
    </div>

    <!-- ==================== 视图2：方案管理 ==================== -->
    <div v-show="activeView === 'plan'" class="view-plan">
      <div class="plan-layout">
        <!-- 方案列表 -->
        <div class="hydro-card plan-list-card">
          <div class="section-hd">
            <h3 class="card-title"><span class="bar"></span>PA 方案</h3>
            <button type="button" class="btn-primary mini" @click="newPlan"><i class="el-icon-plus"></i> 新增</button>
          </div>
          <div class="plan-list">
            <button v-for="p in plans" :key="p.id" type="button" class="plan-item"
              :class="{ active: editPlanId === p.id }" @click="selectPlan(p)">
              <span class="pi-name">{{ p.planName || ('方案 ' + p.id) }}</span>
              <span class="pi-meta">{{ (p.partitions || []).length }} 分区 · Wm {{ p.wm }}</span>
              <i v-if="p.id === activePlanId" class="el-icon-check pi-active"></i>
            </button>
            <div v-if="!plans.length" class="pm-empty">暂无方案，点击「新增」创建</div>
          </div>
          <div class="plan-sync-hint">{{ planSyncTip }}</div>
          <button type="button" class="btn-ghost mini plan-sync-btn" @click="syncPlansFromBackend"><i class="el-icon-refresh"></i> 从后端同步</button>
        </div>

        <!-- 方案编辑（全部内联，无弹窗） -->
        <div v-if="editingPlan" class="hydro-card plan-edit-card">
          <div class="section-hd">
            <h3 class="card-title"><span class="bar"></span>{{ editingPlan.id ? '编辑方案' : '新增方案' }}</h3>
            <div class="section-tools">
              <button type="button" class="btn-primary mini" @click="submitPlan">保存方案</button>
              <button type="button" class="btn-ghost mini" @click="cancelPlanEdit">取消</button>
              <button v-if="editingPlan.id" type="button" class="btn-ghost mini danger" @click="deletePlan(editingPlan)">删除</button>
            </div>
          </div>

          <div class="pf-grid">
            <label class="field"><span>方案名称 <em>*</em></span>
              <el-input v-model="editingPlan.planName" size="mini" placeholder="如：清江流域 PA 方案" />
            </label>
            <label class="field"><span>流域ID (basinId)</span>
              <el-input v-model="editingPlan.basinId" size="mini" placeholder="对应后端 basinId" />
            </label>
            <label class="field"><span>最大蓄水量 Wm (mm)</span>
              <el-input-number v-model="editingPlan.wm" :min="0" :precision="2" :step="5" size="mini" class="field-input" />
            </label>
            <label class="field"><span>初始 Pa (mm)</span>
              <el-input-number v-model="editingPlan.initialPa" :min="0" :precision="2" :step="5" size="mini" class="field-input" :controls="false" />
              <em class="field-tip">留空 = Wm / 2</em>
            </label>
          </div>

          <!-- 每月消退系数 -->
          <div class="sub-block">
            <div class="sub-hd">
              <h4><i class="el-icon-date"></i> 每月消退系数 K（k1~k12）</h4>
              <button type="button" class="btn-ghost mini" @click="editingPlan.k12 = defaultK12()">恢复默认</button>
            </div>
            <div class="k-grid">
              <label v-for="(label, idx) in monthLabels" :key="label" class="k-cell">
                <span>{{ label }}</span>
                <el-input-number v-model="editingPlan.k12[idx]" :min="0" :max="1.5" :precision="3" :step="0.01" size="mini" :controls="false" class="k-input" />
              </label>
            </div>
          </div>

          <!-- 流域分区 -->
          <div class="sub-block">
            <div class="sub-hd">
              <h4><i class="el-icon-s-grid"></i> 流域分区（可自定义：分区名 / 系数 / 所属测站）</h4>
              <button type="button" class="btn-primary mini" @click="newPartition"><i class="el-icon-plus"></i> 新增分区</button>
            </div>
            <p class="sub-note">分区系数即权重，方案总 Pa = Σ(分区 Pa × 系数)。后端契约 ss_pa_partition{partitionName, partitionWeight}。测站多时可用「选择测站」里的搜索与断面筛选快速定位；一个测站只归属一个分区。</p>
            <div class="partition-list">
              <div v-for="(part, pi) in editingPlan.partitions" :key="part.id" class="partition-card">
                <div class="pc-hd">
                  <span class="pc-index">{{ pi + 1 }} 区</span>
                  <el-input v-model="part.name" size="mini" class="pc-name" placeholder="分区名称" />
                  <label class="pc-weight-label">分区系数
                    <el-input-number v-model="part.weight" :min="0" :precision="2" :step="0.1" size="mini" class="pc-weight" />
                  </label>
                  <span class="pc-count">已选 {{ (part.stations || []).length }} 站</span>
                  <button type="button" class="pm-op danger" @click="removePartition(pi)">删除分区</button>
                </div>
                <div class="pc-stations">
                  <div class="pc-station-tags">
                    <span v-for="st in partitionStationPreview(part)" :key="st.code" class="st-tag">{{ st.name }}</span>
                    <span v-if="(part.stations || []).length > 6" class="st-tag more">+{{ (part.stations || []).length - 6 }}</span>
                    <span v-if="!(part.stations || []).length" class="pm-muted">未选择测站</span>
                  </div>
                  <div class="pc-station-ops">
                    <button type="button" class="pm-op" @click="openStationPicker(part)"><i class="el-icon-edit-outline"></i> 选择测站</button>
                    <button v-if="(part.stations || []).length" type="button" class="pm-op danger" @click="clearPartitionStations(part)">清空</button>
                  </div>
                </div>
              </div>
              <div v-if="!editingPlan.partitions.length" class="pm-empty">暂无分区，点击「新增分区」划分流域</div>
            </div>
          </div>
        </div>
        <div v-else class="hydro-card plan-edit-card plan-empty-card">
          <i class="el-icon-document"></i>
          <p>请选择左侧方案进行编辑，或点击「新增」创建新方案</p>
        </div>
      </div>
    </div>

    <!-- ==================== 视图3：单站计算（保留原详细界面） ==================== -->
    <div v-show="activeView === 'calc'" class="view-calc">
      <div class="calc-hd">
        <h3 class="card-title"><span class="bar"></span>单站 PA 详细计算 ·
          <el-select v-model="calcStcd" size="mini" filterable class="detail-sec-select" @change="onCalcStcdChange">
            <el-option v-for="s in allStationOptions" :key="s.code" :label="s.name" :value="s.code" />
          </el-select>
        </h3>
        <button type="button" class="btn-ghost mini" @click="activeView = 'report'"><i class="el-icon-back"></i> 返回报表</button>
      </div>

      <div class="pa-config-grid">
        <div class="hydro-card config-card">
          <h3 class="card-title"><span class="bar"></span>计算对象</h3>
          <p class="card-sub">按后端方案(planId) + 测站(stcd) 维度计算前期影响雨量 Pa</p>
          <div class="form-grid">
            <label class="field">
              <span>PA 方案</span>
              <el-select v-model="form.planId" size="mini" clearable filterable @change="onPlanChange">
                <el-option v-for="p in plans" :key="p.id" :label="p.planName || ('方案 ' + p.id)" :value="p.id" />
              </el-select>
            </label>
            <label class="field">
              <span>测站</span>
              <el-select v-model="form.stcd" size="mini" clearable filterable @change="onStationChange">
                <el-option v-for="s in allStationOptions" :key="s.code" :label="s.name" :value="s.code" />
              </el-select>
            </label>
            <label class="field">
              <span>最大蓄水量 Wm (mm)</span>
              <el-input-number v-model="form.wm" :min="0" :precision="2" :step="5" size="mini" class="field-input" />
            </label>
            <label class="field">
              <span>初始 Pa (mm)</span>
              <el-input-number v-model="form.initialPa" :min="0" :precision="2" :step="5" size="mini" class="field-input" :controls="false" />
              <em class="field-tip">{{ form.initialPa === null ? '默认取 Wm / 2' : '手动指定' }}</em>
            </label>
          </div>
          <div class="formula-note">
            <i class="el-icon-info"></i>
            <span>后端公式：<b>Pa<sub>今天</sub> = (Pa<sub>昨天</sub> + 日雨量) × K<sub>月</sub></b>，首次 Pa = Wm / 2；K 按月份取方案 k1~k12。</span>
          </div>
        </div>

        <div class="hydro-card config-card">
          <h3 class="card-title"><span class="bar"></span>逐月消退系数 K</h3>
          <p class="card-sub">对应方案参数 k1~k12（1 月 → 12 月）</p>
          <div class="k-grid">
            <label v-for="(label, idx) in monthLabels" :key="label" class="k-cell">
              <span>{{ label }}</span>
              <el-input-number v-model="form.k12[idx]" :min="0" :max="1.5" :precision="3" :step="0.01" size="mini" :controls="false" class="k-input" />
            </label>
          </div>
          <div class="k-actions">
            <button type="button" class="btn-ghost mini" @click="form.k12 = defaultK12()">恢复默认</button>
            <button type="button" class="btn-ghost mini" @click="applyPlanK">按方案载入</button>
          </div>
        </div>
      </div>

      <div class="hydro-card section-card">
        <div class="section-hd">
          <div>
            <h3 class="card-title"><span class="bar"></span>逐日雨量录入</h3>
            <p class="card-sub">08-08 制日雨量，可编辑；Pa 按日期逐日递推</p>
          </div>
          <div class="section-tools">
            <label class="inline-field">起始日期
              <el-date-picker v-model="form.startDate" type="date" size="mini" value-format="yyyy-MM-dd" format="yyyy-MM-dd" class="date-picker" @change="onDateRangeChange" />
            </label>
            <label class="inline-field">天数
              <el-input-number v-model="form.days" :min="1" :max="60" size="mini" class="days-input" @change="onDateRangeChange" />
            </label>
            <button type="button" class="btn-ghost mini" @click="fillDemoRain">填入演示雨量</button>
            <button type="button" class="btn-primary" :disabled="computing" @click="calculate"><i class="el-icon-cpu"></i> 计算 Pa</button>
          </div>
        </div>
        <el-table :data="form.rainRows" size="mini" height="220" stripe class="rain-table">
          <el-table-column type="index" label="序" width="50" />
          <el-table-column prop="date" label="日期" width="130">
            <template slot-scope="scope">
              <el-date-picker v-model="form.rainRows[scope.$index].date" type="date" size="mini" value-format="yyyy-MM-dd" format="yyyy-MM-dd" class="cell-date" />
            </template>
          </el-table-column>
          <el-table-column label="月份" width="70">
            <template slot-scope="scope">{{ monthLabelOf(form.rainRows[scope.$index].date) }}</template>
          </el-table-column>
          <el-table-column label="K 系数" width="90">
            <template slot-scope="scope">{{ kFor(form.rainRows[scope.$index].date) }}</template>
          </el-table-column>
          <el-table-column label="日雨量 (mm)" min-width="140">
            <template slot-scope="scope">
              <el-input-number v-model="form.rainRows[scope.$index].rain" :min="0" :precision="2" :step="0.5" size="mini" :controls="false" class="cell-rain" />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="70">
            <template slot-scope="scope">
              <button type="button" class="row-del" title="删除该日" @click="removeRainRow(scope.$index)"><i class="el-icon-delete"></i></button>
            </template>
          </el-table-column>
        </el-table>
        <button type="button" class="add-row" @click="addRainRow"><i class="el-icon-plus"></i> 添加一天</button>
      </div>

      <template v-if="result">
        <div class="summary-grid">
          <div class="hydro-card"><div class="s-label">初始 Pa (mm)</div><div class="s-value dark">{{ result.initialPa }}</div><div class="s-sub">Wm / 2 或手动值</div></div>
          <div class="hydro-card"><div class="s-label">末期 Pa (mm)</div><div class="s-value sky">{{ result.finalPa }}</div><div class="s-sub">末日计算结果</div></div>
          <div class="hydro-card"><div class="s-label">过程最大 Pa (mm)</div><div class="s-value rose">{{ result.maxPa }}</div><div class="s-sub">全序列峰值</div></div>
          <div class="hydro-card"><div class="s-label">累计雨量 (mm)</div><div class="s-value dark">{{ result.totalRain }}</div><div class="s-sub">共 {{ result.rows.length }} 天</div></div>
        </div>
        <div class="hydro-card chart-card">
          <div class="section-hd">
            <h3 class="card-title"><span class="bar"></span>Pa 过程线与日雨量</h3>
            <button type="button" class="btn-ghost mini" @click="exportCsv"><i class="el-icon-download"></i> 导出 CSV</button>
          </div>
          <div ref="chartRef" class="pa-chart"></div>
        </div>
        <div class="hydro-card table-wrap">
          <div class="section-hd">
            <h3 class="card-title"><span class="bar"></span>逐日计算明细</h3>
            <span class="detail-hint">Pa<sub>今天</sub> = (Pa<sub>昨天</sub> + 雨量) × K</span>
          </div>
          <el-table :data="result.rows" size="mini" height="300" stripe>
            <el-table-column prop="date" label="日期" width="120" />
            <el-table-column prop="monthLabel" label="月份" width="70" />
            <el-table-column prop="yesterdayPa" label="前日 Pa" width="100" />
            <el-table-column prop="rain" label="日雨量" width="90" />
            <el-table-column prop="k" label="K" width="80" />
            <el-table-column prop="formula" label="计算式" min-width="180" />
            <el-table-column prop="paValue" label="当日 Pa" width="100">
              <template slot-scope="scope"><b class="pa-val">{{ scope.row.paValue }}</b></template>
            </el-table-column>
          </el-table>
        </div>
        <div class="save-bar">
          <span class="save-tip">{{ saveTip }}</span>
          <button type="button" class="btn-ghost mini" :disabled="saving" @click="saveToBackend"><i class="el-icon-upload"></i> {{ saving ? '保存中...' : '保存结果到后端' }}</button>
        </div>
      </template>
      <div v-else class="empty-tip">配置参数与逐日雨量后，点击「计算 Pa」查看结果</div>
    </div>

    <!-- ============ 测站选择：搜索穿梭框（站点多时按断面筛选） ============ -->
    <el-dialog :visible.sync="pickerVisible" width="780px" :close-on-click-modal="false"
      append-to-body :z-index="13000" custom-class="hydro-light-dialog pa-station-picker"
      :title="pickerPart ? ('为「' + (pickerPart.name || '分区') + '」选择测站') : '选择测站'">
      <div class="picker-toolbar">
        <label class="inline-field">按断面筛选
          <el-select v-model="pickerGroupFilter" size="mini" clearable filterable placeholder="全部断面"
            class="picker-group-select">
            <el-option v-for="g in stationGroups" :key="g.name" :label="g.name + '（' + g.stations.length + '站）'" :value="g.name" />
          </el-select>
        </label>
        <el-button size="mini" @click="pickerSelectAll"><i class="el-icon-check"></i> 选中当前列表</el-button>
        <el-button size="mini" @click="pickerAddGroup"><i class="el-icon-plus"></i> 加入当前断面</el-button>
        <el-button size="mini" @click="pickerClear"><i class="el-icon-delete"></i> 清空已选</el-button>
        <span class="picker-stat">全部 {{ allStationOptions.length }} 站 · 显示 {{ transferData.length }} 站 · 已选 {{ pickerSelected.length }} 站</span>
      </div>
      <el-transfer v-model="pickerSelected" :data="transferData"
        :titles="['可选测站', '本区测站']"
        :props="{ key: 'key', label: 'label' }" filterable filter-placeholder="搜索站名 / 编码"
        class="pa-transfer" panel-height="380" @change="onPickerChange" />
      <p class="picker-hint"><i class="el-icon-info"></i> 已选测站会自动从其他分区移出，避免重复计入方案总 Pa；站点较多时先按断面筛选，再用搜索框定位。</p>
      <span slot="footer" class="dialog-footer">
        <el-button size="mini" @click="pickerVisible = false">取消</el-button>
        <el-button size="mini" type="primary" @click="confirmStationPicker">确定</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import forecastApi from '@/api/forecast'
import {
  calcStationPa,
  buildDateSeries,
  buildSectionOverview,
  sectionKeyOf,
  demoRainSequence,
  defaultK12,
  defaultPartitions,
  aggregatePartitions,
  aggregatePlanTotal,
  monthOf,
  MONTH_LABELS
} from '../paCalc'

const PLAN_STORE_KEY = 'hydrolink_pa_plans_v2'

export default {
  name: 'PaTab',
  props: {
    stations: { type: Array, default: () => [] },
    activeStcd: { type: String, default: '' }
  },
  data() {
    const startDate = this.todayStr()
    const dates = buildDateSeries(startDate, 15)
    const rains = demoRainSequence(15)
    return {
      monthLabels: MONTH_LABELS,
      paTabs: [
        { key: 'report', label: '总览报表', icon: 'el-icon-s-data' },
        { key: 'plan', label: '方案管理', icon: 'el-icon-setting' },
        { key: 'calc', label: '单站计算', icon: 'el-icon-cpu' }
      ],
      activeView: 'report',
      plans: [],
      planSyncTip: '本地浏览器存储',
      activePlanId: null,
      editPlanId: null,
      editingPlan: null,
      // 首页总览
      overview: { startDate, days: 15, dates, wm: 80, rows: [], overrides: {} },
      editingCell: null,
      partAggs: [],
      planTotals: [],
      // 单站计算
      calcStcd: this.activeStcd || '',
      form: {
        planId: null,
        stcd: this.activeStcd || '',
        wm: 80,
        initialPa: null,
        k12: defaultK12(),
        startDate,
        days: 15,
        rainRows: dates.map((date, i) => ({ date, rain: rains[i] }))
      },
      result: null,
      chart: null,
      computing: false,
      saving: false,
      saveTip: '结果仅在本地计算；后端 PA 表就绪后可点击保存入库。',
      // 测站选择弹窗
      pickerVisible: false,
      pickerPart: null,
      pickerSelected: [],
      pickerGroupFilter: ''
    }
  },
  computed: {
    allStationOptions() {
      const opts = []
      if (this.stations && this.stations.length) {
        this.stations.forEach((b) => {
          ;(b.stations || []).forEach((s) => {
            const code = s.code || s.stcd
            if (code) opts.push({ code, name: (b.name || '') + ' / ' + (s.name || code) })
          })
        })
        if (!opts.length) {
          this.stations.forEach((b) => {
            const code = b.code || b.stcd || b.id
            if (code) opts.push({ code, name: b.name || code })
          })
        }
      }
      if (!opts.length) {
        opts.push({ code: 'A', name: 'A 站（演示）' }, { code: 'C', name: 'C 站（演示）' })
      }
      return opts
    },
    stationGroups() {
      const groups = []
      ;(this.stations || []).forEach((b) => {
        const list = (b.stations || []).map((s) => s.code || s.stcd).filter(Boolean)
        if (list.length) groups.push({ name: b.name || b.code, stations: list })
      })
      return groups
    },
    transferData() {
      const filter = this.pickerGroupFilter
      let groupCodes = null
      if (filter) {
        const g = this.stationGroups.find((x) => x.name === filter)
        groupCodes = g ? new Set(g.stations) : null
      }
      return this.allStationOptions
        .filter((st) => !groupCodes || groupCodes.has(st.code))
        .map((st) => {
          const owner = this.partitionOwnerOf(st.code)
          const label = owner && (!this.pickerPart || owner.id !== this.pickerPart.id)
            ? `${st.name}（已属 ${owner.name}）`
            : st.name
          return { key: st.code, label, code: st.code }
        })
    }
  },
  watch: {
    activeStcd(val) {
      if (val && !this.form.stcd) this.form.stcd = val
    },
    result() {
      this.$nextTick(() => this.renderChart())
    }
  },
  created() {
    this.loadPlans()
    this.buildOverview()
  },
  mounted() {
    window.addEventListener('resize', this.resize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resize)
    if (this.chart) this.chart.dispose()
  },
  methods: {
    defaultK12,
    todayStr() {
      const d = new Date()
      const p = (n) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
    },
    weekdayOf(dateStr) {
      const d = new Date(dateStr + 'T00:00:00')
      return ['日', '一', '二', '三', '四', '五', '六'][d.getDay()] || ''
    },
    // ---------- 报表 ----------
    onOverviewChange() {
      this.buildOverview()
    },
    buildOverview() {
      const dates = buildDateSeries(this.overview.startDate, this.overview.days)
      this.overview.dates = dates
      this.overview.rows = buildSectionOverview(this.stations, {
        dates,
        wm: this.overview.wm,
        k12: this.currentK12(),
        overrides: this.overview.overrides
      })
      this.rebuildAggregates()
    },
    rebuildAggregates() {
      const plan = this.plans.find((p) => String(p.id) === String(this.activePlanId))
      const parts = plan && plan.partitions ? plan.partitions : []
      this.partAggs = aggregatePartitions(this.overview.rows, parts)
      this.planTotals = aggregatePlanTotal(this.partAggs)
    },
    onActivePlanChange(id) {
      const plan = this.plans.find((p) => String(p.id) === String(id))
      if (plan) {
        this.overview.wm = plan.wm != null ? plan.wm : this.overview.wm
        this.overview.overrides = {}
      }
      this.buildOverview()
    },
    currentK12() {
      const plan = this.plans.find((p) => String(p.id) === String(this.activePlanId))
      return plan && Array.isArray(plan.k12) && plan.k12.length === 12 ? plan.k12 : defaultK12()
    },
    partitionOfStation(code) {
      const plan = this.plans.find((p) => String(p.id) === String(this.activePlanId))
      if (!plan || !plan.partitions) return null
      for (const p of plan.partitions) {
        if ((p.stations || []).some((s) => (s.code || s.stcd) === code)) return p
      }
      return null
    },
    partitionTagStyle(p) {
      const palette = [
        { bg: '#e0f2fe', fg: '#0369a1' }, { bg: '#f5f3ff', fg: '#6d28d9' },
        { bg: '#ecfdf5', fg: '#047857' }, { bg: '#fff7ed', fg: '#c2410c' }
      ]
      let h = 0
      for (const ch of String(p.name || '')) h = (h * 31 + ch.charCodeAt(0)) | 0
      const c = palette[Math.abs(h) % palette.length]
      return { background: c.bg, color: c.fg }
    },
    isRainEdited(sec, date) {
      const key = sec.key || sectionKeyOf(sec)
      const ov = this.overview.overrides[key]
      return !!(ov && Object.prototype.hasOwnProperty.call(ov, date))
    },
    openCellEdit(sec, cell) {
      this.editingCell = { sec, cell, rain: cell.rain }
    },
    confirmCellRain() {
      const { sec, cell, rain } = this.editingCell
      const key = sec.key || sectionKeyOf(sec)
      const ov = Object.assign({}, this.overview.overrides[key] || {})
      ov[cell.date] = Number(rain) || 0
      this.$set(this.overview.overrides, key, ov)
      this.buildOverview()
      this.editingCell = null
      this.$message && this.$message.success(`${sec.name} ${cell.date} 日雨量 ${rain} mm，分区与方案总 Pa 已同步重算`)
    },
    resetCellRain() {
      const { sec, cell } = this.editingCell
      const key = sec.key || sectionKeyOf(sec)
      const ov = Object.assign({}, this.overview.overrides[key] || {})
      delete ov[cell.date]
      this.$set(this.overview.overrides, key, ov)
      this.buildOverview()
      this.editingCell = null
      this.$message && this.$message.success('已恢复演示雨量')
    },
    avgPaAt(date) {
      const idx = this.overview.dates.indexOf(date)
      const rows = this.overview.rows
      if (!rows.length || idx < 0) return '—'
      const v = rows.reduce((sum, sec) => sum + (sec.rows[idx] ? sec.rows[idx].paValue : 0), 0) / rows.length
      return Math.round(v * 100) / 100
    },
    avgRainAt(date) {
      const idx = this.overview.dates.indexOf(date)
      const rows = this.overview.rows
      if (!rows.length || idx < 0) return '—'
      const v = rows.reduce((sum, sec) => sum + (sec.rows[idx] ? sec.rows[idx].rain : 0), 0) / rows.length
      return Math.round(v * 100) / 100
    },
    exportOverviewCsv() {
      const dates = this.overview.dates
      let csv = '断面,编码,分区,' + dates.map((d) => `${d} PA,${d} 雨量`).join(',') + ',累计雨量,末期PA\n'
      this.overview.rows.forEach((sec) => {
        const cells = []
        sec.rows.forEach((r) => cells.push(r.paValue, r.rain))
        const part = this.partitionOfStation(sec.code)
        csv += [sec.name, sec.code, part ? part.name : '未分区'].concat(cells, [sec.totalRain, sec.finalPa]).join(',') + '\n'
      })
      this.partAggs.forEach((p) => {
        csv += `[${p.name}汇总],,系数${p.weight},` + p.rows.map((c) => `${c.pa},${c.rain}`).join(',') + '\n'
      })
      csv += '[方案总Pa],,' + this.planTotals.map((c) => `${c.pa},${c.rain}`).join(',') + '\n'
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pa_overview_${this.overview.startDate}.csv`
      a.click()
      URL.revokeObjectURL(url)
    },
    // ---------- 方案管理（内联编辑） ----------
    readLocalPlans() {
      try {
        const raw = localStorage.getItem(PLAN_STORE_KEY)
        const arr = raw ? JSON.parse(raw) : []
        return Array.isArray(arr) ? arr : []
      } catch (e) { return [] }
    },
    writeLocalPlans() {
      try {
        localStorage.setItem(PLAN_STORE_KEY, JSON.stringify(this.plans))
        this.planSyncTip = '已保存到浏览器本地（后端 ss_pa_* 表未建时）'
      } catch (e) {
        this.planSyncTip = '本地存储失败：' + (e && e.message)
      }
    },
    loadPlans() {
      this.plans = this.readLocalPlans()
      if (!this.plans.length) {
        const sts = this.allStationOptions.slice(0, 6)
        const parts = sts.length ? defaultPartitions(sts) : []
        this.plans = [{
          id: Date.now(),
          planName: '默认 PA 方案',
          basinId: '',
          tm: this.todayStr(),
          wm: 80,
          initialPa: null,
          k12: defaultK12(),
          partitions: parts
        }]
        this.writeLocalPlans()
      }
      if (this.activePlanId == null && this.plans.length) this.activePlanId = this.plans[0].id
    },
    async syncPlansFromBackend() {
      this.planSyncTip = '正在同步...'
      try {
        const res = await forecastApi.paPlanList({ page: 1, size: 100 })
        const data = (res && (res.result || res)) || {}
        const list = data.records || data.list || (Array.isArray(data) ? data : [])
        const localIds = new Set(this.plans.map((p) => String(p.id)))
        ;(list || []).forEach((p) => {
          if (!localIds.has(String(p.id))) {
            this.plans.push({
              ...p,
              k12: p.k12 || defaultK12(),
              wm: p.wm != null ? p.wm : 80,
              partitions: p.partitions || []
            })
          }
        })
        this.planSyncTip = list && list.length ? `已从后端合并 ${list.length} 条方案` : '后端暂无方案，保留本地'
      } catch (e) {
        this.planSyncTip = '后端 PA 表可能未建，保留本地方案'
      }
    },
    newPlan() {
      this.editPlanId = null
      this.editingPlan = {
        id: null, planName: '', basinId: '', tm: this.todayStr(), wm: 80,
        initialPa: null, k12: defaultK12(), partitions: []
      }
    },
    selectPlan(p) {
      this.editPlanId = p.id
      this.editingPlan = {
        ...p,
        k12: Array.isArray(p.k12) && p.k12.length === 12 ? p.k12.slice() : defaultK12(),
        partitions: (p.partitions || []).map((x) => ({ ...x, stations: (x.stations || []).slice() }))
      }
    },
    cancelPlanEdit() {
      this.editingPlan = null
      this.editPlanId = null
    },
    submitPlan() {
      const f = this.editingPlan
      if (!String(f.planName || '').trim()) {
        this.$message && this.$message.warning('请填写方案名称')
        return
      }
      const payload = {
        ...f,
        id: f.id || Date.now(),
        planName: f.planName.trim(),
        k12: f.k12.slice(),
        partitions: (f.partitions || []).map((p, i) => ({
          ...p, id: p.id || `part_${Date.now()}_${i}`, weight: Number(p.weight) || 0,
          stations: (p.stations || []).map((s) => ({ ...s, weight: Number(s.weight) || 1 }))
        }))
      }
      if (f.id) {
        const idx = this.plans.findIndex((p) => String(p.id) === String(f.id))
        if (idx >= 0) this.$set(this.plans, idx, payload)
      } else {
        this.plans.push(payload)
        this.activePlanId = payload.id
      }
      this.writeLocalPlans()
      this.syncPlanToBackend(payload, !!f.id)
      this.editingPlan = payload
      this.editPlanId = payload.id
      this.buildOverview()
      this.$message && this.$message.success('方案已保存并生效')
    },
    deletePlan(plan) {
      this.$confirm(`确定删除方案「${plan.planName}」？`, '提示', { type: 'warning' })
        .then(() => {
          this.plans = this.plans.filter((p) => String(p.id) !== String(plan.id))
          this.writeLocalPlans()
          forecastApi.paPlanDelete({ id: plan.id }).catch(() => {})
          if (String(this.activePlanId) === String(plan.id)) this.activePlanId = this.plans.length ? this.plans[0].id : null
          this.editingPlan = null
          this.editPlanId = null
          this.buildOverview()
          this.$message && this.$message.success('方案已删除')
        })
        .catch(() => {})
    },
    async syncPlanToBackend(payload, isUpdate) {
      try {
        const base = { id: payload.id, planName: payload.planName, basinId: payload.basinId, tm: payload.tm }
        if (isUpdate) await forecastApi.paPlanUpdate(base)
        else await forecastApi.paPlanSave(base)
        for (const p of (payload.partitions || [])) {
          const partPayload = {
            id: typeof p.id === 'number' ? p.id : undefined,
            planId: payload.id, partitionName: p.name, partitionWeight: String(p.weight)
          }
          try {
            if (partPayload.id) await forecastApi.paPartitionUpdate(partPayload)
            else await forecastApi.paPartitionAdd(partPayload)
          } catch (e) { /* 静默 */ }
        }
      } catch (e) { /* 后端表未建，静默 */ }
    },
    // ---------- 分区编辑 ----------
    newPartition() {
      const idx = (this.editingPlan.partitions || []).length + 1
      if (!this.editingPlan.partitions) this.$set(this.editingPlan, 'partitions', [])
      this.editingPlan.partitions.push({
        id: `part_${Date.now()}_${idx}`,
        name: `${idx}区`,
        weight: 1,
        stations: []
      })
    },
    removePartition(pi) {
      this.editingPlan.partitions.splice(pi, 1)
    },
    isStationInPartition(part, code) {
      return (part.stations || []).some((s) => (s.code || s.stcd) === code)
    },
    partitionOwnerOf(code) {
      const parts = (this.editingPlan && this.editingPlan.partitions) || []
      for (const p of parts) {
        if ((p.stations || []).some((s) => (s.code || s.stcd) === code)) return p
      }
      return null
    },
    partitionStationPreview(part) {
      const opts = this.allStationOptions
      return (part.stations || []).slice(0, 6).map((s) => {
        const code = s.code || s.stcd
        const opt = opts.find((o) => o.code === code)
        return { code, name: opt ? opt.name : (s.name || code) }
      })
    },
    openStationPicker(part) {
      this.pickerPart = part
      this.pickerSelected = (part.stations || []).map((s) => s.code || s.stcd)
      this.pickerGroupFilter = ''
      this.pickerVisible = true
    },
    pickerSelectAll() {
      const set = new Set(this.pickerSelected)
      this.transferData.forEach((d) => set.add(d.key))
      this.pickerSelected = Array.from(set)
    },
    pickerAddGroup() {
      const g = this.stationGroups.find((x) => x.name === this.pickerGroupFilter)
      if (!g) { this.$message && this.$message.warning('请先选择断面'); return }
      const set = new Set(this.pickerSelected)
      g.stations.forEach((c) => set.add(c))
      this.pickerSelected = Array.from(set)
    },
    pickerClear() { this.pickerSelected = [] },
    onPickerChange(newVal, direction, movedKeys) {
      // 加入本区时，自动从其他分区移除，避免重复计入方案总 Pa
      if (direction !== 'right') return
      const parts = (this.editingPlan && this.editingPlan.partitions) || []
      ;(movedKeys || []).forEach((code) => {
        parts.forEach((p) => {
          if (this.pickerPart && p.id === this.pickerPart.id) return
          if (!p.stations) return
          const idx = p.stations.findIndex((s) => (s.code || s.stcd) === code)
          if (idx >= 0) p.stations.splice(idx, 1)
        })
      })
    },
    confirmStationPicker() {
      if (!this.pickerPart) return
      const part = this.pickerPart
      const old = part.stations || []
      const oldCodes = new Set(old.map((s) => s.code || s.stcd))
      const next = this.pickerSelected.map((code) => {
        const prev = old.find((s) => (s.code || s.stcd) === code)
        return { code, weight: prev && prev.weight != null ? prev.weight : 1 }
      })
      // 互斥兜底：本次新加入的站从其他分区移出（穿梭框点选、批量按钮都会走到这里）
      const added = this.pickerSelected.filter((code) => !oldCodes.has(code))
      if (added.length) {
        const parts = (this.editingPlan && this.editingPlan.partitions) || []
        parts.forEach((p) => {
          if (p.id === part.id) return
          const kept = (p.stations || []).filter((s) => added.indexOf(s.code || s.stcd) < 0)
          if (kept.length !== (p.stations || []).length) this.$set(p, 'stations', kept)
        })
      }
      this.$set(part, 'stations', next)
      this.pickerVisible = false
      this.$message && this.$message.success(`${part.name || '分区'} 已设置 ${next.length} 个测站`)
    },
    clearPartitionStations(part) {
      this.$set(part, 'stations', [])
    },
    // ---------- 单站计算 ----------
    openStationCalc(sec) {
      this.calcStcd = sec.code || sec.key
      this.form.stcd = this.calcStcd
      this.form.planId = this.activePlanId
      this.onPlanChange(this.activePlanId)
      const secRow = this.overview.rows.find((r) => (r.key || sectionKeyOf(r)) === (sec.key || sectionKeyOf(sec)))
      if (secRow) {
        this.form.startDate = this.overview.startDate
        this.form.days = this.overview.days
        this.form.wm = this.overview.wm
        this.form.rainRows = secRow.rows.map((r) => ({ date: r.date, rain: r.rain }))
      }
      this.result = null
      this.activeView = 'calc'
    },
    onCalcStcdChange(code) {
      this.form.stcd = code
      const secRow = this.overview.rows.find((r) => (r.code || r.id) === code)
      if (secRow) this.form.rainRows = secRow.rows.map((r) => ({ date: r.date, rain: r.rain }))
      this.result = null
    },
    monthLabelOf(date) {
      const m = monthOf(date)
      return m ? MONTH_LABELS[m - 1] : '-'
    },
    kFor(date) {
      const m = monthOf(date)
      return m ? this.form.k12[m - 1] : '-'
    },
    onPlanChange(id) {
      const plan = this.plans.find((p) => String(p.id) === String(id))
      if (plan) {
        if (plan.wm != null) this.form.wm = plan.wm
        if (plan.initialPa != null) this.form.initialPa = plan.initialPa
      }
      this.applyPlanK()
    },
    onStationChange() {},
    applyPlanK() {
      const plan = this.plans.find((p) => String(p.id) === String(this.form.planId))
      if (!plan) {
        this.$message && this.$message.info('当前无方案参数，使用默认 K 值')
        return
      }
      if (Array.isArray(plan.k12) && plan.k12.length === 12) {
        this.form.k12 = plan.k12.slice()
        this.$message && this.$message.success('已载入方案 K 系数')
      } else {
        this.$message && this.$message.info('该方案未携带 K 系数，保留当前值')
      }
    },
    onDateRangeChange() {
      const dates = buildDateSeries(this.form.startDate, this.form.days)
      const old = this.form.rainRows || []
      this.form.rainRows = dates.map((date, i) => ({ date, rain: old[i] ? old[i].rain : 0 }))
      this.result = null
    },
    fillDemoRain() {
      const rains = demoRainSequence(this.form.rainRows.length || this.form.days)
      this.form.rainRows.forEach((row, i) => { row.rain = rains[i] })
      this.$message && this.$message.success('已填入演示雨量')
    },
    addRainRow() {
      const last = this.form.rainRows[this.form.rainRows.length - 1]
      let nextDate = this.form.startDate
      if (last && last.date) {
        const d = new Date(last.date + 'T00:00:00')
        d.setDate(d.getDate() + 1)
        const p = (n) => String(n).padStart(2, '0')
        nextDate = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
      }
      this.form.rainRows.push({ date: nextDate, rain: 0 })
    },
    removeRainRow(idx) {
      if (this.form.rainRows.length <= 1) {
        this.$message && this.$message.warning('至少保留一行')
        return
      }
      this.form.rainRows.splice(idx, 1)
    },
    calculate() {
      if (!this.form.rainRows.length) {
        this.$message && this.$message.warning('请先录入逐日雨量')
        return
      }
      if (this.form.wm <= 0) {
        this.$message && this.$message.warning('最大蓄水量 Wm 必须大于 0')
        return
      }
      this.computing = true
      try {
        this.result = calcStationPa({
          wm: this.form.wm,
          k12: this.form.k12,
          rainRows: this.form.rainRows.map((r) => ({ date: r.date, rain: r.rain })),
          initialPa: this.form.initialPa
        })
        this.$message && this.$message.success(`计算完成，共 ${this.result.rows.length} 天`)
      } catch (e) {
        this.$message && this.$message.error('PA 计算失败：' + (e && e.message))
      } finally {
        this.computing = false
      }
    },
    renderChart() {
      if (!this.result || !this.$refs.chartRef) return
      if (!this.chart) this.chart = echarts.init(this.$refs.chartRef)
      const rows = this.result.rows
      const x = rows.map((r) => r.date && r.date.slice(5))
      const rain = rows.map((r) => r.rain)
      const pa = rows.map((r) => r.paValue)
      this.chart.setOption({
        grid: [
          { left: 54, right: 20, top: 24, height: '20%' },
          { left: 54, right: 20, top: '40%', height: '50%' }
        ],
        tooltip: { trigger: 'axis' },
        axisPointer: { link: [{ xAxisIndex: [0, 1] }] },
        legend: { data: ['日雨量', 'Pa'], right: 10, top: 0, textStyle: { fontSize: 11, color: '#64748b' } },
        xAxis: [
          { type: 'category', data: x, gridIndex: 0, show: false },
          { type: 'category', data: x, gridIndex: 1, axisLabel: { color: '#64748b', fontSize: 10, rotate: 30 } }
        ],
        yAxis: [
          { type: 'value', gridIndex: 0, name: '雨量', nameTextStyle: { fontSize: 10, color: '#94a3b8' }, axisLabel: { color: '#94a3b8', fontSize: 10 }, splitLine: { lineStyle: { color: '#e2e8f0' } } },
          { type: 'value', gridIndex: 1, name: 'Pa(mm)', nameTextStyle: { fontSize: 10, color: '#94a3b8' }, axisLabel: { color: '#94a3b8', fontSize: 10 }, splitLine: { lineStyle: { color: '#e2e8f0' } } }
        ],
        series: [
          { name: '日雨量', type: 'bar', xAxisIndex: 0, yAxisIndex: 0, data: rain, itemStyle: { color: 'rgba(56,189,248,0.7)' }, barMaxWidth: 10 },
          { name: 'Pa', type: 'line', xAxisIndex: 1, yAxisIndex: 1, data: pa, smooth: true, symbolSize: 5, lineStyle: { color: '#7c3aed', width: 2 }, itemStyle: { color: '#7c3aed' }, areaStyle: { color: 'rgba(124,58,237,0.10)' } }
        ]
      }, true)
    },
    resize() {
      if (this.chart) this.chart.resize()
    },
    exportCsv() {
      if (!this.result) return
      const header = '日期,月份,前日Pa,日雨量,K系数,计算式,当日Pa\n'
      const body = this.result.rows.map((r) =>
        [r.date, r.monthLabel, r.yesterdayPa, r.rain, r.k, '"' + r.formula + '"', r.paValue].join(',')
      ).join('\n')
      const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pa_result_${this.form.stcd || 'station'}.csv`
      a.click()
      URL.revokeObjectURL(url)
    },
    async saveToBackend() {
      if (!this.result) return
      if (!this.form.planId) {
        this.$message && this.$message.warning('请先选择 PA 方案，才能保存入库')
        return
      }
      this.saving = true
      try {
        const records = this.result.rows.map((r) => ({
          planId: Number(this.form.planId),
          stcd: this.form.stcd,
          stnm: (this.allStationOptions.find((s) => s.code === this.form.stcd) || {}).name || this.form.stcd,
          calcTime: r.date + ' 08:00:00',
          paValue: r.paValue,
          rainfall: r.rain,
          decayFactor: r.k,
          sourceType: 'manual'
        }))
        let ok = 0
        for (const rec of records) {
          try { await forecastApi.paValueAdd(rec); ok++ } catch (e) { /* 单条失败继续 */ }
        }
        this.saveTip = ok ? `已保存 ${ok}/${records.length} 条到后端` : '保存失败：后端 PA 表可能尚未创建'
        this.$message && this.$message[ok ? 'success' : 'warning'](this.saveTip)
      } catch (e) {
        this.saveTip = '保存失败：' + (e && e.message)
        this.$message && this.$message.error(this.saveTip)
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style type="text/scss" lang="scss" scoped>
@import './tab-common.scss';

/* ===== 顶层 TAB ===== */
.pa-tabs { display: flex; align-items: center; gap: 4px; border-bottom: 1px solid #e2e8f0; margin-bottom: 14px; }
.pa-tab-btn {
  appearance: none; border: 0; border-bottom: 2px solid transparent; background: transparent;
  color: #64748b; font-size: 13px; font-weight: 600; padding: 10px 16px; cursor: pointer;
  i { margin-right: 5px; }
  &:hover { color: #0284c7; }
  &.active { color: #0284c7; border-bottom-color: #0284c7; }
}
.pa-tabs-spacer { flex: 1 1 auto; }
.pa-tabs-hint { font-size: 11px; color: #94a3b8; }

/* ===== 总览矩阵 ===== */
.overview-card { margin-bottom: 14px; }
.section-hd { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.section-tools { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.inline-field { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: #475569; }
.date-picker { width: 140px; }
.days-input { width: 90px; }
.wm-input { width: 96px; }
.plan-select { width: 150px; }
.mini { padding: 5px 10px; font-size: 11px; }

.matrix-wrap { width: 100%; overflow: auto; max-height: 520px; }
.pa-matrix {
  border-collapse: separate; border-spacing: 0; width: 100%; font-size: 11px;
  thead th {
    position: sticky; top: 0; z-index: 3; background: #f8fafc;
    padding: 7px 6px; color: #475569; font-weight: 700; text-align: center;
    border-bottom: 1px solid #e2e8f0; white-space: nowrap;
  }
  th.cell-station, td.cell-station {
    position: sticky; left: 0; z-index: 2; min-width: 150px; max-width: 150px;
    text-align: left; background: #fff; border-right: 1px solid #e2e8f0;
  }
  thead th.cell-station { z-index: 4; background: #f8fafc; }
  th.cell-part, td.cell-part { min-width: 78px; max-width: 78px; background: #fff; border-right: 1px solid #e2e8f0; text-align: center; }
  thead th.cell-part { z-index: 3; background: #f8fafc; }
  th.cell-total, td.cell-total { min-width: 88px; background: #f8fafc; }
  thead th.cell-total { z-index: 3; }
  td { padding: 5px 6px; text-align: center; border-bottom: 1px solid #f1f5f9; border-right: 1px solid #f8fafc; white-space: nowrap; }
  tbody tr:hover td { background: #f0f9ff; }
  tbody tr:hover td.cell-station { background: #f0f9ff; }
  .weekday { display: block; font-size: 9px; font-weight: 400; color: #94a3b8; }
  .cell-day.rain-hit { background: #fff7ed; }
  .cell-day.cell-editable { cursor: pointer; position: relative;
    &:hover { background: #e0f2fe; box-shadow: inset 0 0 0 1px #7dd3fc; }
  }
  .cell-day.rain-edited { background: #f5f3ff; }
  .pa-num { font-family: Consolas, Monaco, monospace; font-weight: 700; color: #7c3aed; font-size: 12px; }
  .rain-num { font-family: Consolas, Monaco, monospace; color: #0284c7; font-size: 10px; margin-top: 1px;
    i.el-icon-edit-outline { font-size: 9px; opacity: .55; margin-right: 1px; }
    .edited-dot { display: inline-block; width: 5px; height: 5px; background: #f59e0b; border-radius: 50%; margin-left: 3px; vertical-align: middle; }
  }
  .avg-row td { background: #f8fafc; font-weight: 600; }
  .avg-row td.cell-station, .avg-row td.cell-part { background: #f8fafc; }
  .agg-row td { background: #faf5ff; }
  .agg-row td.cell-station, .agg-row td.cell-part { background: #faf5ff; }
  .agg-pa { color: #6d28d9; }
  .agg-meta { display: block; font-style: normal; font-size: 9px; color: #94a3b8; font-weight: 400; }
  .total-row td { background: #fff7ed; font-weight: 700; }
  .total-row td.cell-station, .total-row td.cell-part { background: #fff7ed; }
  .total-pa { color: #c2410c; font-size: 13px; }
}
.station-link {
  appearance: none; border: 0; background: transparent; cursor: pointer;
  display: flex; align-items: center; gap: 7px; padding: 0; color: inherit; text-align: left;
  i { color: #0284c7; font-size: 14px; }
  span { min-width: 0; }
  b { display: block; font-size: 11px; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  em { display: block; font-style: normal; font-size: 9px; color: #94a3b8; }
  &:hover b { color: #0284c7; text-decoration: underline; }
}
.part-tag { display: inline-block; padding: 2px 7px; border-radius: 10px; font-size: 10px; font-weight: 600; }
.legend-bar { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 10px; font-size: 10px; color: #64748b; }
.legend-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block;
  &.pa { background: #7c3aed; } &.rain { background: #0284c7; } &.hit { background: #fb923c; } &.edited { background: #f59e0b; } &.agg { background: #6d28d9; }
}
.legend-sep { width: 1px; height: 12px; background: #cbd5e1; margin: 0 3px; }
.data-note { color: #94a3b8; i { margin-right: 3px; } }

/* ===== 内联改雨量编辑条 ===== */
.inline-editor {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 10px 14px; margin: -6px 0 14px;
  background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; font-size: 12px; color: #0c4a6e;
  > i { font-size: 15px; color: #0284c7; }
  .ie-meta { font-weight: 600; }
  .ie-label { color: #475569; }
  .ie-input { width: 140px; }
}

/* ===== 方案管理 ===== */
.plan-layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 1100px) { .plan-layout { grid-template-columns: 1fr; } }
.plan-list-card { padding-bottom: 14px; }
.plan-list { display: flex; flex-direction: column; gap: 4px; max-height: 560px; overflow: auto; }
.plan-item {
  appearance: none; border: 1px solid transparent; background: #f8fafc; border-radius: 8px;
  padding: 9px 11px; cursor: pointer; text-align: left; position: relative; color: #334155;
  &:hover { background: #f0f9ff; }
  &.active { background: #e0f2fe; border-color: #7dd3fc; }
  .pi-name { display: block; font-size: 12px; font-weight: 600; }
  .pi-meta { display: block; font-size: 10px; color: #94a3b8; margin-top: 2px; }
  .pi-active { position: absolute; top: 9px; right: 9px; color: #0284c7; }
}
.plan-sync-hint { margin-top: 12px; font-size: 10px; color: #94a3b8; line-height: 1.5; }
.plan-sync-btn { margin-top: 6px; width: 100%; }
.plan-edit-card { min-height: 320px; }
.plan-empty-card { display: flex; flex-direction: column; align-items: center; justify-content: center; color: #94a3b8; gap: 8px;
  i { font-size: 36px; } p { font-size: 13px; }
}
.pf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #475569;
  em { color: #ef4444; font-style: normal; }
}
.field > span { font-weight: 600; }
.field-input, .k-input { width: 100%; }
.field-tip { font-size: 10px; color: #94a3b8; font-style: normal; }
.sub-block { margin-top: 18px; padding-top: 14px; border-top: 1px dashed #e2e8f0; }
.sub-hd { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px;
  h4 { margin: 0; font-size: 13px; color: #0f172a; i { color: #0284c7; margin-right: 5px; } }
}
.sub-note { font-size: 11px; color: #64748b; margin: 0 0 10px; line-height: 1.5; }
.k-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
.k-cell { display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #64748b; }
.partition-list { display: flex; flex-direction: column; gap: 10px; }
.partition-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; background: #fcfdff; }
.pc-hd { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.pc-index { font-size: 12px; font-weight: 700; color: #0284c7; white-space: nowrap; }
.pc-name { width: 140px; }
.pc-weight-label { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: #475569; }
.pc-weight { width: 90px; }
.pc-count { font-size: 10px; color: #94a3b8; }
.pc-stations { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.pc-station-tags { display: flex; flex-wrap: wrap; gap: 5px; flex: 1; min-width: 200px; }
.st-tag { padding: 3px 7px; border-radius: 10px; background: #e0f2fe; color: #0369a1; font-size: 10px; white-space: nowrap;
  &.more { background: #f1f5f9; color: #64748b; }
}
.pc-station-ops { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.pm-op { appearance: none; border: 0; background: transparent; color: #0284c7; cursor: pointer; font-size: 11px; padding: 2px 5px;
  &:hover { text-decoration: underline; }
  &.danger { color: #ef4444; }
}
.pm-muted { color: #94a3b8; font-size: 11px; }
.pm-empty { padding: 20px; text-align: center; color: #94a3b8; font-size: 12px; }

/* ===== 单站计算 ===== */
.calc-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 10px; }
.detail-sec-select { width: 280px; }
.pa-config-grid { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 14px; margin-bottom: 14px; }
@media (max-width: 1100px) { .pa-config-grid { grid-template-columns: 1fr; } }
.config-card { min-height: 190px; }
.formula-note { margin-top: 14px; padding: 8px 10px; border-radius: 8px; background: #f0f9ff; color: #0c4a6e; font-size: 11px; line-height: 1.6; i { margin-right: 4px; } }
.k-actions { display: flex; gap: 8px; margin-top: 14px; }
.section-card { margin-bottom: 14px; }
.rain-table { width: 100%; }
.cell-date { width: 120px; }
.row-del { appearance: none; border: 0; background: transparent; color: #94a3b8; cursor: pointer; font-size: 13px; &:hover { color: #ef4444; } }
.add-row { margin-top: 8px; appearance: none; border: 1px dashed #cbd5e1; background: #fff; color: #0284c7; border-radius: 8px; padding: 6px 12px; font-size: 12px; cursor: pointer; &:hover { border-color: #7dd3fc; background: #f0f9ff; } }
.summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
@media (max-width: 1000px) { .summary-grid { grid-template-columns: repeat(2, 1fr); } }
.s-label { font-size: 12px; color: #64748b; }
.s-value { margin-top: 6px; font-size: 24px; font-weight: 700; font-family: Consolas, Monaco, monospace;
  &.dark { color: #0f172a; } &.sky { color: #0284c7; } &.rose { color: #e11d48; }
}
.s-sub { margin-top: 4px; font-size: 11px; color: #94a3b8; }
.chart-card { margin-bottom: 14px; }
.pa-chart { height: 340px; width: 100%; }
.table-wrap { margin-bottom: 14px; }
.detail-hint { font-size: 11px; color: #94a3b8; }
.pa-val { color: #7c3aed; font-family: Consolas, Monaco, monospace; }
.save-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 4px 2px; }
.save-tip { font-size: 11px; color: #94a3b8; }
.empty-tip { padding: 40px; text-align: center; color: #94a3b8; font-size: 13px; }
</style>

<style lang="scss">
/* 选站弹窗挂到 body，必须用非 scoped 样式；外观统一复用 hydro-light-dialog */
.el-dialog__wrapper:has(.pa-station-picker) { height: 100% !important; }

.pa-station-picker {
  .inline-field { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: #475569; }
  .picker-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .picker-group-select { width: 180px; }
  .picker-stat { font-size: 11px; color: #94a3b8; margin-left: auto; }
  .pa-transfer {
    width: 100%;
    display: flex;
    align-items: center;
    .el-transfer-panel { flex: 1; width: auto; min-width: 0; }
    .el-transfer__buttons {
      flex: 0 0 52px; width: 52px; padding: 0 6px; box-sizing: border-box;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .el-transfer__button { width: 30px; height: 30px; padding: 6px; margin: 0; }
    .el-transfer__button:first-child { margin-bottom: 10px; }
  }
  .picker-hint { font-size: 11px; color: #64748b; margin: 12px 0 0; line-height: 1.6; }
  .dialog-footer { display: inline-flex; gap: 8px; }

  .el-transfer__button {
    background: #0284c7;
    border: 1px solid #0284c7;
    color: #fff;
    &:hover { background: #0369a1; border-color: #0369a1; }
    &.is-disabled,
    &.is-disabled:hover { background: #f5f7fa; border-color: #dcdfe6; color: #c0c4cc; }
  }
  .el-transfer-panel { border-color: #e2e8f0; border-radius: 8px; }
  .el-transfer-panel .el-transfer-panel__header { background: #f1f5f9; border-bottom-color: #e2e8f0; color: #334155; }
  .el-transfer-panel .el-transfer-panel__header .el-checkbox .el-checkbox__label { color: #334155; }
  .el-transfer-panel__item.el-checkbox { color: #334155; }
  .el-transfer-panel__item:hover { color: #0284c7; }
  .el-transfer-panel__filter .el-input__inner { border-radius: 8px; }
}
</style>
