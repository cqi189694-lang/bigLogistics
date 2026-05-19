<template>
  <a-card :bordered="false" class="page-card">
    <div class="page-toolbar" style="margin-bottom: 12px">
      <div>
        <h3 class="page-title" style="font-size: 18px">{{ viewMeta.title }}</h3>
      </div>
      <a-space wrap>
        <a-button @click="$emit('refresh')">刷新全部</a-button>
      </a-space>
    </div>

    <template v-if="currentView === 'overview'">
      <a-card size="small" title="查询条件" :bordered="false" style="margin-bottom: 16px">
        <a-form layout="vertical">
          <a-row :gutter="16">
            <a-col :xs="24" :md="12" :xl="6">
              <a-form-item label="库房">
                <a-select v-model:value="warehouseOverviewFilters.warehouseCode" :options="warehouseOptions" allow-clear show-search />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="6">
              <a-form-item label="库房名称 / 编码">
                <a-input v-model:value="warehouseOverviewFilters.keyword" placeholder="请输入关键字" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="6">
              <a-form-item label="月结状态">
                <a-select v-model:value="warehouseOverviewFilters.status" :options="warehouseStatusOptions" allow-clear />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="3">
              <a-form-item label="开始日期">
                <a-date-picker v-model:value="warehouseOverviewFilters.startDate" value-format="YYYY-MM-DD" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="3">
              <a-form-item label="结束日期">
                <a-date-picker v-model:value="warehouseOverviewFilters.endDate" value-format="YYYY-MM-DD" style="width: 100%" />
              </a-form-item>
            </a-col>
          </a-row>
          <div class="table-toolbar">
            <a-button @click="$emit('reset-warehouse-overview-filters')">重置</a-button>
          </div>
        </a-form>
      </a-card>

      <a-card size="small" title="库房列表" :bordered="false">
        <div class="warehouse-overview-toolbar">
          <a-space wrap>
            <a-button type="primary" :disabled="!canManageMonthly" @click="openBatchStatusDialog">批量状态操作</a-button>
            <a-button :disabled="!canConfigWarning" @click="openBatchWarningDialog">批量配置库存上下限</a-button>
          </a-space>
        </div>
        <a-table row-key="code" size="small" :pagination="false" :data-source="warehouseRows" :columns="warehouseColumns">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <a-tag :color="warehouseStatusColor(record.status)">{{ warehouseStatusLabel(record.status) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'lastMonthlyTime'">
              <span class="datetime-cell">{{ formatDateTime(record.lastMonthlyTime) }}</span>
            </template>
            <template v-else-if="column.key === 'warningCount'">
              <a-badge :count="record.warningCount" :number-style="{ backgroundColor: record.warningCount ? '#fa8c16' : '#52c41a' }" />
            </template>
            <template v-else-if="column.key === 'actions'">
              <a-space size="small" wrap>
                <a-button type="link" size="small" @click="$emit('open-warehouse-view', 'monthly', record.code)">月结</a-button>
                <a-button type="link" size="small" @click="$emit('open-warehouse-view', 'audit', record.code)">核查</a-button>
                <a-button type="link" size="small" @click="$emit('open-warehouse-view', 'alerts', record.code)">预警</a-button>
              </a-space>
            </template>
          </template>
        </a-table>
      </a-card>
    </template>

    <template v-else-if="currentView === 'monthly'">
      <a-row :gutter="16">
        <a-col :xs="24" :xl="10">
          <a-card size="small" title="月结操作区" :bordered="false">
            <a-alert
              v-if="!canReverseMonthlyAction"
              type="info"
              show-icon
              message="反月结仅超级管理员可执行"
              style="margin-bottom: 16px"
            />
            <a-alert
              v-if="monthlyGateMessage"
              :type="monthlyGateAlertType"
              show-icon
              :message="monthlyGateMessage"
              style="margin-bottom: 16px"
            />
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :span="12">
                  <a-form-item label="库房">
                    <a-select v-model:value="monthlyForm.warehouseCode" :options="warehouseOptions" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="操作类型">
                    <a-select v-model:value="monthlyForm.action" :options="availableMonthlyActionOptions" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="月份">
                    <a-date-picker v-model:value="monthlyForm.month" picker="month" value-format="YYYY-MM" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="操作说明">
                    <a-input v-model:value="monthlyForm.remark" placeholder="请输入操作说明" />
                  </a-form-item>
                </a-col>
                <a-col v-if="monthlyForm.action === 'seal'" :span="12">
                  <a-form-item label="暂封截止日期">
                    <a-date-picker v-model:value="monthlyForm.sealUntil" value-format="YYYY-MM-DD" style="width: 100%" />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button type="primary" :disabled="!canSubmitMonthlyAction" @click="$emit('submit-monthly')">执行操作</a-button>
                <a-button @click="$emit('reset-monthly-form')">取消</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>

        <a-col :xs="24" :xl="14">
          <a-card size="small" title="月结记录列表" :bordered="false">
            <div class="table-toolbar">
              <a-button @click="exportMonthlyReport">导出月结报表</a-button>
              <a-button :disabled="!selectedMonthlyRecordIds.length" @click="printMonthlyReport">打印月结报表</a-button>
            </div>
            <a-table
              row-key="id"
              size="small"
              :pagination="false"
              :data-source="monthlyRecords"
              :columns="monthlyColumns"
              :row-selection="monthlyRowSelection"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'action'">{{ modeLabel(record.action) }}</template>
                <template v-else-if="column.key === 'operateTime'">
                  <span class="datetime-cell">{{ formatDateTime(record.operateTime) }}</span>
                </template>
                <template v-else-if="column.key === 'status'">
                  <a-tag :color="record.status === 'success' ? 'green' : 'blue'">{{ statusLabel(record.status) }}</a-tag>
                </template>
                <template v-else-if="column.key === 'report'">
                  <a-button v-if="record.reportUrl" type="link" size="small" @click="openMonthlyReport(record)">查看报表</a-button>
                  <span v-else>-</span>
                </template>
              </template>
            </a-table>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else-if="currentView === 'audit'">
      <a-row :gutter="16">
        <a-col :xs="24" :xl="8">
          <a-card size="small" title="核查条件区" :bordered="false">
            <a-form layout="vertical">
              <a-form-item label="核查范围">
                <a-radio-group v-model:value="auditForm.scope">
                  <a-radio value="warehouse">当前库房</a-radio>
                  <a-radio value="all">全部业务</a-radio>
                </a-radio-group>
              </a-form-item>
              <a-form-item label="核查库房" :required="auditRequiresWarehouse">
                <a-select
                  v-model:value="auditForm.warehouseCode"
                  :options="warehouseOptions"
                  :disabled="!auditRequiresWarehouse"
                  :placeholder="auditRequiresWarehouse ? '请选择库房' : '全部业务无需选择库房'"
                  allow-clear
                  show-search
                />
              </a-form-item>
              <a-form-item label="核查类型">
                <a-select v-model:value="auditForm.checkType" :options="checkTypeOptions" />
              </a-form-item>
              <a-form-item label="核查月份">
                <a-date-picker v-model:value="auditForm.month" picker="month" value-format="YYYY-MM" style="width: 100%" />
              </a-form-item>
              <div class="table-toolbar">
                <a-button type="primary" :loading="loading" :disabled="!canRunCheckAction" @click="$emit('run-check')">
                  {{ loading ? "核查中" : "重新核查" }}
                </a-button>
                <a-button :disabled="loading || !checkReports.length" @click="exportCheckReport">导出核查报告</a-button>
                <a-button :disabled="loading || !selectedCheckReportIds.length" @click="printCheckReport">打印核查报告</a-button>
              </div>
            </a-form>
          </a-card>
        </a-col>

        <a-col :xs="24" :xl="16">
          <a-card size="small" title="核查结果区" :bordered="false">
            <a-list
              :data-source="checkReports"
              item-layout="vertical"
              :loading="loading"
              :locale="{ emptyText: auditEmptyText }"
            >
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta
                    :title="item.result === 'abnormal' ? '存在异常业务' : '核查完成'"
                    :description="`${formatDateTime(item.checkTime)} / 异常 ${item.issues?.length || 0} 条 / ${item.warehouseCode || '全部库房'}`"
                  />
                  <template #extra>
                    <a-checkbox
                      :checked="selectedCheckReportIds.includes(item.id)"
                      @change="(event) => toggleCheckReportSelection(item.id, event.target.checked)"
                    >
                      选择
                    </a-checkbox>
                  </template>
                  <div class="warehouse-audit-result">
                    <a-tag :color="item.result === 'abnormal' ? 'orange' : 'green'">
                      {{ item.result === 'abnormal' ? '异常待处理' : '核查通过' }}
                    </a-tag>
                    <div v-if="item.suggestion" class="warehouse-audit-suggestion">
                      <span class="warehouse-audit-suggestion__label">处理建议</span>
                      <span>{{ suggestionLabel(item.suggestion) }}</span>
                    </div>
                  </div>
                  <div class="warehouse-issue-list">
                    <a-button
                      v-for="issue in item.issues || []"
                      :key="`${issue.moduleKey}-${issue.orderNo}`"
                      type="link"
                      size="small"
                      class="warehouse-issue-link"
                      @click="$emit('open-issue', issue)"
                    >
                      {{ formatIssue(issue) }}
                    </a-button>
                    <span v-if="!(item.issues || []).length">未发现异常业务</span>
                  </div>
                </a-list-item>
              </template>
            </a-list>
          </a-card>
        </a-col>
      </a-row>
    </template>

    <template v-else>
      <a-tabs v-model:activeKey="warningFilters.activeTab">
        <a-tab-pane key="records" tab="预警列表">
          <a-card size="small" title="筛选条件" :bordered="false" style="margin-bottom: 16px">
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="关键字">
                    <a-input v-model:value="warningFilters.keyword" placeholder="预警ID / 物资编码 / 物资名称 / 库房" />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="状态">
                    <a-select v-model:value="warningFilters.status" :options="warningStatusOptions" allow-clear />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="库房">
                    <a-select v-model:value="warningFilters.warehouseCode" :options="warehouseOptions" allow-clear show-search />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="预警类型">
                    <a-select v-model:value="warningFilters.warningType" :options="warningTypeOptions" allow-clear />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button type="primary" :disabled="!canScanWarning" @click="$emit('run-warnings')">预警扫描</a-button>
                <a-button :disabled="!canHandleWarning" @click="$emit('mark-selected-warning-handled')">批量处理</a-button>
                <a-button :disabled="!canHandleWarning" @click="$emit('remove-selected-warning-records')">批量删除记录</a-button>
                <a-button @click="exportWarningReport">导出预警报告</a-button>
                <a-button :disabled="!selectedWarningRecordIds.length" @click="printWarningReport">打印预警报告</a-button>
                <a-button @click="$emit('reset-warning-filters')">重置</a-button>
              </div>
            </a-form>
          </a-card>

          <a-list :data-source="warningRecords" size="small">
            <template #renderItem="{ item }">
              <a-list-item>
                <a-list-item-meta
                  :title="warningRecordTitle(item)"
                  :description="warningRecordDescription(item)"
                />
                <template #extra>
                  <a-checkbox
                    :checked="selectedWarningRecordIds.includes(item.id)"
                    @change="(event) => toggleWarningRecordSelection(item.id, event.target.checked)"
                  >
                    选择
                  </a-checkbox>
                </template>
                <template #actions>
                  <a-tag :color="warningTagColor(item.warningType)">{{ warningTypeLabel(item.warningType) }}</a-tag>
                  <a-tag :color="item.status === 'handled' ? 'green' : 'orange'">{{ statusLabel(item.status) }}</a-tag>
                  <a-button v-if="item.status !== 'handled'" type="link" size="small" :disabled="!canHandleWarning" @click="$emit('mark-warning-handled', item.id)">
                    标记已处理
                  </a-button>
                  <a-button danger type="link" size="small" :disabled="!canHandleWarning" @click="$emit('remove-warning-record', item.id)">删除记录</a-button>
                </template>
              </a-list-item>
            </template>
          </a-list>
        </a-tab-pane>

        <a-tab-pane key="configs" tab="预警配置">
          <a-card size="small" title="物资查询区" :bordered="false" style="margin-bottom: 16px">
            <a-form layout="vertical">
              <a-row :gutter="16">
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="关键字">
                    <a-input v-model:value="warningFilters.keyword" placeholder="物资编码 / 物资名称" />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="筛选库房">
                    <a-select v-model:value="warningFilters.warehouseCode" :options="warehouseOptions" allow-clear show-search />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="配置库房">
                    <a-select v-model:value="warningForm.warehouseCode" :options="warehouseOptions" show-search />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="配置物资">
                    <a-select v-model:value="warningForm.materialCode" :options="materialOptions" show-search />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="最低库存">
                    <a-input-number v-model:value="warningForm.minQty" :min="0" :precision="2" style="width: 100%" />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :md="12" :xl="6">
                  <a-form-item label="最高库存">
                    <a-input-number v-model:value="warningForm.maxQty" :min="0" :precision="2" style="width: 100%" />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="table-toolbar">
                <a-button type="primary" :disabled="!canConfigWarning" @click="$emit('submit-warning-config')">保存配置</a-button>
                <a-button :disabled="!canScanWarning" @click="$emit('run-warnings')">立即扫描</a-button>
                <a-button :disabled="!canConfigWarning" @click="$emit('remove-selected-warning-configs')">批量删除配置</a-button>
                <a-button @click="$emit('reset-warning-filters')">重置</a-button>
              </div>
            </a-form>
          </a-card>

          <a-card size="small" title="物资列表" :bordered="false">
            <a-table
              row-key="id"
              size="small"
              :columns="warningConfigMaterialColumns"
              :data-source="pagedWarningConfigs"
              :row-selection="warningConfigRowSelection"
              :pagination="warningConfigPagination"
              :loading="loading"
              @change="$emit('warning-table-change', $event)"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'materialName'">
                  {{ record.materialName || resolveMaterialName(record.materialCode) }}
                </template>
                <template v-else-if="column.key === 'currentQty' || column.key === 'minQty' || column.key === 'maxQty'">
                  <div class="number-cell">{{ record[column.key] ?? "-" }}</div>
                </template>
                <template v-else-if="column.key === 'actions'">
                  <div class="warning-config-actions">
                    <a-button type="link" size="small" :disabled="!canConfigWarning" @click="selectWarningConfig(record)">配置</a-button>
                    <a-button danger type="link" size="small" :disabled="!canConfigWarning" @click="$emit('remove-warning-config', record.id)">删除</a-button>
                  </div>
                </template>
              </template>
            </a-table>
          </a-card>
        </a-tab-pane>
      </a-tabs>
    </template>
  </a-card>

  <a-modal
    v-model:open="batchStatusDialogVisible"
    title="批量状态操作"
    width="560px"
    destroy-on-close
  >
    <a-form layout="vertical">
      <a-form-item label="目标库房">
        <a-select
          v-model:value="warehouseBatchForm.warehouseCodes"
          mode="multiple"
          :options="warehouseOptions"
          placeholder="请选择库房"
          show-search
        />
      </a-form-item>
      <a-form-item label="暂封 / 解封">
        <a-radio-group v-model:value="warehouseBatchForm.action">
          <a-radio-button value="seal">批量暂封</a-radio-button>
          <a-radio-button value="unseal">批量解封</a-radio-button>
        </a-radio-group>
      </a-form-item>
      <a-alert v-if="batchStatusHint" type="warning" show-icon :message="batchStatusHint" />
    </a-form>
    <template #footer>
      <a-button @click="batchStatusDialogVisible = false">取消</a-button>
      <a-button type="primary" :disabled="!canRunBatchStatus" @click="submitBatchStatus">执行批量状态操作</a-button>
    </template>
  </a-modal>

  <a-modal
    v-model:open="batchWarningDialogVisible"
    title="批量配置库存上下限"
    width="640px"
    destroy-on-close
  >
    <a-form layout="vertical">
      <a-form-item label="目标库房">
        <a-select
          v-model:value="warehouseBatchForm.warehouseCodes"
          mode="multiple"
          :options="warehouseOptions"
          placeholder="请选择库房"
          show-search
        />
      </a-form-item>
      <a-form-item label="批量配置方式">
        <a-radio-group v-model:value="warehouseBatchForm.targetType">
          <a-radio-button value="material">按物资</a-radio-button>
          <a-radio-button value="category">按分类</a-radio-button>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="批量设置预警物资">
        <a-select
          v-if="warehouseBatchForm.targetType !== 'category'"
          v-model:value="warehouseBatchForm.materialCode"
          :options="materialOptions"
          allow-clear
          show-search
          placeholder="请选择物资"
        />
        <a-select
          v-else
          v-model:value="warehouseBatchForm.materialCategory"
          :options="materialCategoryOptions"
          allow-clear
          show-search
          placeholder="请选择物资分类"
        />
      </a-form-item>
      <a-row :gutter="12">
        <a-col :span="12">
          <a-form-item label="下限">
            <a-input-number v-model:value="warehouseBatchForm.minQty" :min="0" :precision="2" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="上限">
            <a-input-number v-model:value="warehouseBatchForm.maxQty" :min="0" :precision="2" style="width: 100%" />
          </a-form-item>
        </a-col>
      </a-row>
      <a-alert v-if="batchWarningHint" type="warning" show-icon :message="batchWarningHint" />
    </a-form>
    <template #footer>
      <a-button @click="batchWarningDialogVisible = false">取消</a-button>
      <a-button type="primary" :disabled="!canApplyBatchWarning" @click="submitBatchWarning">批量设置库存上下限</a-button>
    </template>
  </a-modal>

  <a-modal
    :open="reportPreviewVisible"
    title="月结报表预览"
    width="1040px"
    destroy-on-close
    @update:open="handleReportPreviewChange"
  >
    <a-spin :spinning="reportPreviewLoading">
      <template v-if="selectedMonthlyRecord">
        <div class="monthly-report-preview">
          <div class="master-detail-list">
            <div class="master-detail-item">
              <span>库房</span>
              <strong>{{ selectedMonthlyRecord.warehouseCode || "-" }}</strong>
            </div>
            <div class="master-detail-item">
              <span>月份</span>
              <strong>{{ selectedMonthlyRecord.month || "-" }}</strong>
            </div>
            <div class="master-detail-item">
              <span>操作类型</span>
              <strong>{{ modeLabel(selectedMonthlyRecord.action) }}</strong>
            </div>
            <div class="master-detail-item">
              <span>操作人</span>
              <strong>{{ selectedMonthlyRecord.actor || "-" }}</strong>
            </div>
            <div class="master-detail-item">
              <span>状态</span>
              <strong>{{ statusLabel(selectedMonthlyRecord.status) }}</strong>
            </div>
            <div class="master-detail-item">
              <span>操作时间</span>
              <strong>{{ formatDateTime(selectedMonthlyRecord.operateTime) }}</strong>
            </div>
            <div class="master-detail-item">
              <span>报表文件</span>
              <strong>{{ reportFileName }}</strong>
            </div>
            <div class="master-detail-item">
              <span>操作说明</span>
              <strong>{{ selectedMonthlyRecord.remark || "-" }}</strong>
            </div>
          </div>

          <a-alert v-if="reportPreviewError" type="warning" show-icon :message="reportPreviewError" />

          <div class="monthly-report-preview__filters">
            <a-select
              v-model:value="reportFilters.businessType"
              allow-clear
              placeholder="业务类型"
              :options="businessTypeFilterOptions"
              style="width: 180px"
            />
            <a-select
              v-model:value="reportFilters.categoryName"
              allow-clear
              placeholder="物资类别"
              :options="categoryFilterOptions"
              style="width: 180px"
            />
          </div>

          <div class="monthly-report-preview__metrics">
            <div v-for="item in monthlyMetricItems" :key="item.label" class="monthly-report-preview__metric">
              <span>{{ item.label }}</span>
              <strong>{{ item.value }}</strong>
            </div>
          </div>

          <section class="monthly-report-preview__section">
            <div class="monthly-report-preview__section-title">月度业务汇总</div>
            <a-table
              row-key="businessType"
              size="small"
              :pagination="false"
              :columns="businessSummaryColumns"
              :data-source="filteredBusinessSummary"
            />
          </section>

          <section class="monthly-report-preview__section">
            <div class="monthly-report-preview__section-title">库存汇总</div>
            <a-table
              row-key="materialCode"
              size="small"
              :pagination="{ pageSize: 5, showSizeChanger: false }"
              :columns="inventorySummaryColumns"
              :data-source="filteredInventorySummary"
            />
          </section>

          <section class="monthly-report-preview__section">
            <div class="monthly-report-preview__section-title">异常业务记录</div>
            <a-table
              row-key="orderNo"
              size="small"
              :pagination="{ pageSize: 5, showSizeChanger: false }"
              :columns="issueColumns"
              :data-source="reportIssues"
            />
          </section>
        </div>
      </template>
      <a-empty v-else description="暂无报表数据" />
    </a-spin>
    <template #footer>
      <a-button
        v-if="selectedMonthlyRecord?.reportUrl"
        type="primary"
        @click="$emit('download-monthly-report', selectedMonthlyRecord)"
      >
        下载报表文件
      </a-button>
      <a-button @click="closeMonthlyReport">关闭</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { formatDateTime } from "../../utils/date";

const warehouseColumns = [
  { title: "库房编码", dataIndex: "code", key: "code", width: 120 },
  { title: "库房名称", dataIndex: "name", key: "name", width: 180 },
  { title: "月结状态", key: "status", width: 120 },
  { title: "最近月结时间", dataIndex: "lastMonthlyTime", key: "lastMonthlyTime", width: 180 },
  { title: "待处理预警", key: "warningCount", width: 120 },
  { title: "操作", key: "actions", width: 180 },
];

const monthlyColumns = [
  { title: "月份", dataIndex: "month", key: "month", width: 100 },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode", width: 100 },
  { title: "操作类型", key: "action", width: 120 },
  { title: "操作人", dataIndex: "actor", key: "actor", width: 120 },
  { title: "操作时间", dataIndex: "operateTime", key: "operateTime", width: 180 },
  { title: "状态", key: "status", width: 90 },
  { title: "报表", key: "report", width: 100 },
];

const businessSummaryColumns = [
  { title: "业务类型", dataIndex: "businessType", key: "businessType", width: 110 },
  { title: "单据数", dataIndex: "orderCount", key: "orderCount", width: 90, align: "right" },
  { title: "已完成数", dataIndex: "completedCount", key: "completedCount", width: 100, align: "right" },
  { title: "未完成数", dataIndex: "pendingCount", key: "pendingCount", width: 100, align: "right" },
  { title: "总数量", dataIndex: "totalQuantity", key: "totalQuantity", width: 110, align: "right" },
  { title: "总金额", dataIndex: "totalAmount", key: "totalAmount", width: 110, align: "right" },
];

const inventorySummaryColumns = [
  { title: "物资类别", dataIndex: "categoryName", key: "categoryName", width: 130 },
  { title: "物资编码", dataIndex: "materialCode", key: "materialCode", width: 130 },
  { title: "物资名称", dataIndex: "materialName", key: "materialName", width: 160 },
  { title: "规格", dataIndex: "specification", key: "specification", width: 100 },
  { title: "单位", dataIndex: "unit", key: "unit", width: 80 },
  { title: "期末数量", dataIndex: "endingQuantity", key: "endingQuantity", width: 110, align: "right" },
  { title: "参考单价", dataIndex: "referencePrice", key: "referencePrice", width: 110, align: "right" },
  { title: "期末金额", dataIndex: "endingAmount", key: "endingAmount", width: 110, align: "right" },
];

const issueColumns = [
  { title: "业务模块", dataIndex: "moduleName", key: "moduleName", width: 120 },
  { title: "单号", dataIndex: "orderNo", key: "orderNo", width: 150 },
  { title: "状态", dataIndex: "status", key: "status", width: 100 },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode", width: 110 },
  { title: "异常原因", dataIndex: "reason", key: "reason" },
];

const warningConfigMaterialColumns = [
  { title: "物资编码", dataIndex: "materialCode", key: "materialCode", width: 140 },
  { title: "物资名称", key: "materialName", width: 180 },
  { title: "当前库存", key: "currentQty", width: 110, align: "right" },
  { title: "现有下限", key: "minQty", width: 110, align: "right" },
  { title: "现有上限", key: "maxQty", width: 110, align: "right" },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode", width: 120 },
  { title: "操作", key: "actions", width: 140 },
];

const props = defineProps({
  currentView: { type: String, default: "overview" },
  monthlyForm: { type: Object, required: true },
  warehouseOverviewFilters: { type: Object, required: true },
  warehouseBatchForm: { type: Object, required: true },
  auditForm: { type: Object, required: true },
  warningForm: { type: Object, required: true },
  warningFilters: { type: Object, required: true },
  warehouseStatusOptions: { type: Array, default: () => [] },
  checkTypeOptions: { type: Array, default: () => [] },
  warningStatusOptions: { type: Array, default: () => [] },
  warningTypeOptions: { type: Array, default: () => [] },
  warehouseOptions: { type: Array, default: () => [] },
  warehouseRows: { type: Array, default: () => [] },
  materialOptions: { type: Array, default: () => [] },
  materialCategoryOptions: { type: Array, default: () => [] },
  monthlyActionOptions: { type: Array, default: () => [] },
  warningConfigColumns: { type: Array, default: () => [] },
  pagedWarningConfigs: { type: Array, default: () => [] },
  warningConfigPagination: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  monthlyRecords: { type: Array, default: () => [] },
  warningRecords: { type: Array, default: () => [] },
  selectedMonthlyRecordIds: { type: Array, default: () => [] },
  selectedWarningRecordIds: { type: Array, default: () => [] },
  selectedWarningConfigIds: { type: Array, default: () => [] },
  selectedCheckReportIds: { type: Array, default: () => [] },
  checkReports: { type: Array, default: () => [] },
  modeLabel: { type: Function, required: true },
  statusLabel: { type: Function, required: true },
  warehouseStatusLabel: { type: Function, required: true },
  warehouseStatusColor: { type: Function, required: true },
  warningTypeLabel: { type: Function, required: true },
  canManageMonthly: { type: Boolean, default: true },
  canReverseMonthlyAction: { type: Boolean, default: false },
  canRunAudit: { type: Boolean, default: true },
  canConfigWarning: { type: Boolean, default: true },
  canScanWarning: { type: Boolean, default: true },
  canHandleWarning: { type: Boolean, default: true },
  loadMonthlyReportPreview: { type: Function, default: null },
});

const emit = defineEmits([
  "refresh",
  "submit-monthly",
  "reset-monthly-form",
  "reset-warehouse-overview-filters",
  "open-warehouse-view",
  "apply-batch-warning-config",
  "run-batch-warehouse-action",
  "run-check",
  "open-issue",
  "run-warnings",
  "submit-warning-config",
  "reset-warning-filters",
  "warning-table-change",
  "update:selected-monthly-record-ids",
  "update:selected-warning-record-ids",
  "update:selected-warning-config-ids",
  "update:selected-check-report-ids",
  "remove-warning-config",
  "remove-selected-warning-configs",
  "mark-warning-handled",
  "mark-selected-warning-handled",
  "remove-warning-record",
  "remove-selected-warning-records",
  "print-monthly-report",
  "download-monthly-report",
  "print-check-report",
  "print-warning-report",
]);

const viewMeta = computed(() => ({
  overview: {
    title: "库房总览",
  },
  monthly: {
    title: "月结管理",
  },
  audit: {
    title: "一键核查",
  },
  alerts: {
    title: "库存预警",
  },
}[props.currentView] || {
  title: "库房管理",
}));

const availableMonthlyActionOptions = computed(() =>
  (props.monthlyActionOptions || []).map((item) =>
    item.value === "reverse" && !props.canReverseMonthlyAction
      ? { ...item, disabled: true }
      : item
  )
);
const monthlyPermissionActions = new Set(["preClose", "cancelPreClose", "close", "reverse"]);
const unfinishedRestrictActions = new Set(["preClose", "close"]);
const selectedMonthlyWarehouse = computed(() =>
  (props.warehouseOptions || []).find((item) => item.value === props.monthlyForm.warehouseCode) || null
);
const monthlyActionRequiresAuth = computed(() => monthlyPermissionActions.has(props.monthlyForm.action));
const monthlyAuthBlocked = computed(() =>
  monthlyActionRequiresAuth.value && selectedMonthlyWarehouse.value && !isFlagEnabled(selectedMonthlyWarehouse.value.monthlyAuthFlag)
);
const monthlyRestrictActive = computed(() =>
  unfinishedRestrictActions.has(props.monthlyForm.action) && isFlagEnabled(selectedMonthlyWarehouse.value?.unfinishedRestrictFlag)
);
const monthlyGateMessage = computed(() => {
  if (!(props.warehouseOptions || []).length) return "请先维护启用状态的库房档案。";
  if (!props.monthlyForm.warehouseCode) return "请选择库房。";
  if (!selectedMonthlyWarehouse.value) return "所选库房不存在或已停用，请重新选择库房。";
  if (monthlyAuthBlocked.value) return "当前库房未开启月结权限，请先在库房档案中勾选“是否具有月结权限”。";
  if (monthlyRestrictActive.value) return "当前库房启用未完成业务限制，预月结或正式月结前需要先处理未完成业务。";
  return "";
});
const monthlyGateAlertType = computed(() => (monthlyAuthBlocked.value || !selectedMonthlyWarehouse.value ? "warning" : "info"));
const canSubmitMonthlyAction = computed(() =>
  props.canManageMonthly &&
  Boolean(props.monthlyForm.warehouseCode) &&
  Boolean(selectedMonthlyWarehouse.value) &&
  !monthlyAuthBlocked.value
);
const monthlyRowSelection = computed(() => ({
  selectedRowKeys: props.selectedMonthlyRecordIds || [],
  onChange: (keys) => emit("update:selected-monthly-record-ids", keys),
}));
const warningConfigRowSelection = computed(() => ({
  selectedRowKeys: props.selectedWarningConfigIds || [],
  onChange: (keys) => emit("update:selected-warning-config-ids", keys),
}));
const auditRequiresWarehouse = computed(() => props.auditForm.scope === "warehouse");
const canRunCheckAction = computed(() =>
  props.canRunAudit &&
  !props.loading &&
  (!auditRequiresWarehouse.value || Boolean(props.auditForm.warehouseCode))
);
const batchStatusDialogVisible = ref(false);
const batchWarningDialogVisible = ref(false);
const selectedBatchWarehouseCount = computed(() => (props.warehouseBatchForm.warehouseCodes || []).filter(Boolean).length);
const hasBatchWarningTarget = computed(() =>
  props.warehouseBatchForm.targetType === "category"
    ? props.warehouseBatchForm.materialCategory != null
    : Boolean(props.warehouseBatchForm.materialCode)
);
const hasBatchWarningBounds = computed(() =>
  props.warehouseBatchForm.minQty != null && props.warehouseBatchForm.maxQty != null
);
const canRunBatchStatus = computed(() => props.canManageMonthly && selectedBatchWarehouseCount.value > 0);
const canApplyBatchWarning = computed(() =>
  props.canConfigWarning &&
  selectedBatchWarehouseCount.value > 0 &&
  hasBatchWarningTarget.value &&
  hasBatchWarningBounds.value
);
const batchStatusHint = computed(() => {
  if (!props.canManageMonthly) return "当前账号没有批量状态操作权限。";
  if (!selectedBatchWarehouseCount.value) return "请选择需要处理的库房。";
  return "";
});
const batchWarningHint = computed(() => {
  if (!props.canConfigWarning) return "当前账号没有批量配置库存上下限权限。";
  if (!selectedBatchWarehouseCount.value) return "请选择需要配置的库房。";
  if (!hasBatchWarningTarget.value) return props.warehouseBatchForm.targetType === "category" ? "请选择物资分类。" : "请选择物资。";
  if (!hasBatchWarningBounds.value) return "请填写库存下限和库存上限。";
  return "";
});

const reportPreviewVisible = ref(false);
const selectedMonthlyRecord = ref(null);
const reportPreviewData = ref(null);
const reportPreviewLoading = ref(false);
const reportPreviewError = ref("");
const reportFilters = reactive({ businessType: undefined, categoryName: undefined });

const monthlyReportData = computed(() => reportPreviewData.value || selectedMonthlyRecord.value?.reportData || {});
const monthlyTotals = computed(() => monthlyReportData.value?.totals || {});
const monthlyMetricItems = computed(() => [
  { label: "入库总数量", value: monthlyTotals.value.inboundQuantity ?? 0 },
  { label: "入库总金额", value: monthlyTotals.value.inboundAmount ?? 0 },
  { label: "出库总数量", value: monthlyTotals.value.outboundQuantity ?? 0 },
  { label: "出库总金额", value: monthlyTotals.value.outboundAmount ?? 0 },
  { label: "报损总金额", value: monthlyTotals.value.lossAmount ?? 0 },
  { label: "报溢总金额", value: monthlyTotals.value.overflowAmount ?? 0 },
  { label: "期末库存数量", value: monthlyTotals.value.endingInventoryQuantity ?? 0 },
  { label: "期末库存金额", value: monthlyTotals.value.endingInventoryAmount ?? 0 },
]);
const businessTypeFilterOptions = computed(() =>
  uniqueOptions((monthlyReportData.value?.businessSummary || []).map((item) => item.businessType))
);
const categoryFilterOptions = computed(() =>
  uniqueOptions((monthlyReportData.value?.inventorySummary || []).map((item) => item.categoryName))
);
const filteredBusinessSummary = computed(() =>
  (monthlyReportData.value?.businessSummary || []).filter((item) =>
    !reportFilters.businessType || item.businessType === reportFilters.businessType
  )
);
const filteredInventorySummary = computed(() =>
  (monthlyReportData.value?.inventorySummary || []).filter((item) =>
    !reportFilters.categoryName || item.categoryName === reportFilters.categoryName
  )
);
const reportIssues = computed(() => monthlyReportData.value?.issues || []);
const reportFileName = computed(() => {
  const file = monthlyReportData.value?.reportUrl || selectedMonthlyRecord.value?.reportUrl || "";
  if (!file) return "-";
  return String(file).split(/[\\/]/).pop().replace(/\.json$/i, ".xls");
});

function uniqueOptions(values = []) {
  return Array.from(new Set(values.filter(Boolean))).map((value) => ({ label: value, value }));
}

function warningTagColor(type) {
  if (type === "low") return "red";
  if (type === "high") return "gold";
  return "blue";
}

function chineseFallback(value) {
  const text = String(value || "").trim();
  return /[\u3400-\u9fff]/.test(text) ? text : "-";
}

function isFlagEnabled(value) {
  return value === true || Number(value) === 1 || value === "1";
}

function checkTypeLabel(type) {
  return {
    "one-click-check": "一键核查",
    "pending-business": "未完成业务核查",
    "data-quality": "数据质量核查",
  }[type] || chineseFallback(type);
}

const auditEmptyText = computed(() => {
  if (props.loading) return "正在核查，请稍候";
  return "当前筛选条件下暂无核查报告，点击“重新核查”生成最新结果";
});

const ISSUE_MODULE_LABELS = {
  purchase: "采购订单",
  requisition: "科室请领",
  stockIn: "一级库入库",
  stockOut: "一级库出库",
  stockCheck: "一级库盘点",
  returnOrder: "一级库退货",
  lossOrder: "一级库报损",
  overflowOrder: "一级库报溢",
  warningConfig: "预警配置",
};

const ISSUE_REASON_LABELS = {
  "Uncompleted business exists": "存在未完成业务",
  "Business detail is missing": "业务明细缺失",
  "Business detail contains invalid material or quantity": "业务明细存在无效物资或数量",
  "Invalid stock warning threshold": "库存预警阈值无效",
  valid: "有效",
  disabled: "停用",
};

const SUGGESTION_LABELS = {
  "Please complete unfinished business and fix data quality issues before monthly close.": "请先处理未完成业务和数据质量问题，再执行月结。",
  "No pending issues.": "未发现待处理问题。",
  "No business data found in the selected scope.": "当前范围暂无业务数据。",
};

function issueModuleLabel(moduleKey) {
  const text = String(moduleKey || "").trim();
  return ISSUE_MODULE_LABELS[moduleKey] || (/[\u3400-\u9fff]/.test(text) ? text : "-");
}

function issueReasonLabel(issue) {
  const reason = String(issue?.reason || "").trim();
  if (reason) return ISSUE_REASON_LABELS[reason] || (/[\u3400-\u9fff]/.test(reason) ? reason : "-");
  return ISSUE_REASON_LABELS[issue?.status] || props.statusLabel(issue?.status);
}

function suggestionLabel(suggestion) {
  const text = String(suggestion || "").trim();
  return SUGGESTION_LABELS[suggestion] || (/[\u3400-\u9fff]/.test(text) ? text : "无处理建议");
}

function formatIssue(issue) {
  if (!issue) return "-";
  return `${issueModuleLabel(issue.moduleKey)} / ${issue.orderNo || "-"} / ${issueReasonLabel(issue)}`;
}

function resolveMaterialName(materialCode) {
  const code = String(materialCode || "").trim();
  const option = (props.materialOptions || []).find((item) => String(item.value || "").trim() === code);
  if (!option) return "-";
  const label = String(option.label || "").trim();
  return label.split("/")[0]?.trim() || label || "-";
}

function warningRecordTitle(item) {
  const materialName = item.materialName || resolveMaterialName(item.materialCode);
  return `#${item.id || "-"} / ${item.materialCode || "-"} / ${materialName} / ${props.warningTypeLabel(item.warningType)}`;
}

function warningRecordDescription(item) {
  return `库存 ${item.currentQty ?? "-"} / 库房 ${item.warehouseCode || "-"} / ${formatDateTime(item.warningTime)}`;
}

function selectWarningConfig(record) {
  props.warningForm.warehouseCode = record.warehouseCode;
  props.warningForm.materialCode = record.materialCode;
  props.warningForm.minQty = Number(record.minQty ?? 0);
  props.warningForm.maxQty = Number(record.maxQty ?? 0);
}

function openBatchStatusDialog() {
  batchStatusDialogVisible.value = true;
}

function openBatchWarningDialog() {
  batchWarningDialogVisible.value = true;
}

function submitBatchStatus() {
  if (!canRunBatchStatus.value) return;
  batchStatusDialogVisible.value = false;
  emit("run-batch-warehouse-action");
}

function submitBatchWarning() {
  if (!canApplyBatchWarning.value) return;
  batchWarningDialogVisible.value = false;
  emit("apply-batch-warning-config");
}

function exportCheckReport() {
  downloadCsv(
    `库房核查报告-${props.auditForm.month || "最新"}.csv`,
    ["核查时间", "库房", "结果", "异常数", "处理建议", "异常明细"],
    buildCheckReportRows()
  );
}

function printCheckReport() {
  emit("print-check-report");
}

function toggleCheckReportSelection(id, checked) {
  const current = new Set(props.selectedCheckReportIds || []);
  if (checked) {
    current.add(id);
  } else {
    current.delete(id);
  }
  emit("update:selected-check-report-ids", Array.from(current));
}

function toggleWarningRecordSelection(id, checked) {
  const current = new Set(props.selectedWarningRecordIds || []);
  if (checked) {
    current.add(id);
  } else {
    current.delete(id);
  }
  emit("update:selected-warning-record-ids", Array.from(current));
}

function buildCheckIssueText(report) {
  const issues = Array.isArray(report?.issues) ? report.issues : [];
  if (!issues.length) return "未发现异常";
  return issues.map((issue) => formatIssue(issue)).join("；");
}

function escapeCsvValue(value) {
  const normalized = String(value ?? "").replace(/"/g, "\"\"");
  return `"${normalized}"`;
}

function buildCheckReportRows() {
  return (props.checkReports || []).map((item) => [
    formatDateTime(item.checkTime),
    item.warehouseCode || "全部库房",
    item.result === "abnormal" ? "异常待处理" : "核查通过",
    item.issues?.length || 0,
    suggestionLabel(item.suggestion),
    buildCheckIssueText(item),
  ]);
}

function downloadCsv(fileName, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvValue(cell)).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function buildMonthlyReportRows() {
  return (props.monthlyRecords || []).map((item) => [
    item.month || "-",
    item.warehouseCode || "-",
    props.modeLabel(item.action),
    item.actor || "-",
    formatDateTime(item.operateTime),
    props.statusLabel(item.status),
    item.reportUrl || "-",
    item.remark || "-",
  ]);
}

function exportMonthlyReport() {
  downloadCsv(
    `库房月结报表-${props.monthlyForm.month || "最新"}.csv`,
    ["月份", "库房", "操作类型", "操作人", "操作时间", "状态", "报表文件", "操作说明"],
    buildMonthlyReportRows()
  );
}

function printMonthlyReport() {
  emit("print-monthly-report");
}

function buildWarningReportRows() {
  return (props.warningRecords || []).map((item) => [
    item.id || "-",
    item.materialCode || "-",
    item.materialName || resolveMaterialName(item.materialCode),
    props.warningTypeLabel(item.warningType),
    item.currentQty ?? "-",
    item.warehouseCode || "-",
    item.status === "handled" ? "已处理" : "待处理",
    formatDateTime(item.warningTime),
    item.remark || "-",
  ]);
}

function exportWarningReport() {
  downloadCsv(
    `库存预警报告-${props.warningFilters.warehouseCode || "全部库房"}.csv`,
    ["预警ID", "物资编码", "物资名称", "预警类型", "当前库存", "库房", "状态", "预警时间", "处理备注"],
    buildWarningReportRows()
  );
}

function printWarningReport() {
  emit("print-warning-report");
}

async function openMonthlyReport(record) {
  selectedMonthlyRecord.value = record;
  reportPreviewData.value = record?.reportData || null;
  reportPreviewError.value = "";
  reportFilters.businessType = undefined;
  reportFilters.categoryName = undefined;
  reportPreviewVisible.value = true;
  if (!props.loadMonthlyReportPreview || !record?.id) return;
  reportPreviewLoading.value = true;
  try {
    const data = await props.loadMonthlyReportPreview(record);
    if (selectedMonthlyRecord.value?.id !== record.id) return;
    reportPreviewData.value = data || null;
    if (data?.reportUrl) {
      selectedMonthlyRecord.value = { ...selectedMonthlyRecord.value, reportUrl: data.reportUrl };
    }
  } catch (error) {
    reportPreviewError.value = error?.message || "月结报表加载失败";
  } finally {
    reportPreviewLoading.value = false;
  }
}

function closeMonthlyReport() {
  reportPreviewVisible.value = false;
  selectedMonthlyRecord.value = null;
  reportPreviewData.value = null;
  reportPreviewError.value = "";
  reportFilters.businessType = undefined;
  reportFilters.categoryName = undefined;
}

function handleReportPreviewChange(open) {
  if (!open) {
    closeMonthlyReport();
  }
}
</script>

<style scoped>
.datetime-cell {
  white-space: nowrap;
}

.warehouse-audit-suggestion {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 8px;
}

.warehouse-audit-suggestion__label {
  color: #1677ff;
  font-weight: 600;
}

.warning-config-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.warehouse-overview-toolbar {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 12px;
}

.monthly-report-preview {
  display: grid;
  gap: 14px;
}

.monthly-report-preview__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.monthly-report-preview__metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.monthly-report-preview__metric {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #e8eefb;
  border-radius: 8px;
  background: #f8fbff;
}

.monthly-report-preview__metric span {
  display: block;
  color: #667085;
  font-size: 12px;
}

.monthly-report-preview__metric strong {
  display: block;
  margin-top: 4px;
  font-size: 18px;
}

.monthly-report-preview__section {
  display: grid;
  gap: 8px;
}

.monthly-report-preview__section-title {
  font-weight: 700;
}

@media (max-width: 960px) {
  .monthly-report-preview__metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
