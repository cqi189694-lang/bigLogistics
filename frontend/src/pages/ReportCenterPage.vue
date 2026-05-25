<template>
  <div class="page-shell">
    <a-row :gutter="16">
      <a-col :xs="24" :xl="24">
        <template v-if="currentView === 'query'">
          <ReportFilterForm
            :form="form"
            :date-range="dateRange"
            :range-preset="rangePreset"
            :current-group="currentGroup"
            :report-options="currentQueryReportOptions"
            :document-status-options="documentStatusOptions"
            :inventory-status-options="inventoryStatusOptions"
            :invoice-type-options="invoiceTypeOptions"
            :temporary-status-options="temporaryStatusOptions"
            :material-category-options="materialCategoryOptions"
            :stock-movement-options="stockMovementOptions"
            :warehouse-options="warehouseOptions"
            :material-options="materialOptions"
            @select-report-type="handleReportSelect"
            @query="runQuery"
            @reset="resetFilters"
            @apply-range-preset="applyRangePreset"
            @mark-range-custom="markRangeCustom"
          />

          <div v-if="permissionHint" class="page-inline-notice">
            <a-alert type="error" show-icon :message="permissionHint" />
          </div>
          <a-alert
            v-if="error"
            type="error"
            show-icon
            :message="error"
            closable
            @close="error = ''"
          />

          <a-card :bordered="false" class="page-card">
            <div class="page-toolbar">
              <div>
                <h3 class="page-title" style="font-size: 18px">报表数据展示区</h3>
              </div>
              <div class="report-table-toolbar__actions">
                <a-input
                  v-model:value="tableKeyword"
                  allow-clear
                  placeholder="筛选当前页关键字"
                  class="report-table-toolbar__search"
                />
                <a-space wrap>
                  <a-button v-if="canExportReports" @click="openExportModal">
                    <DownloadOutlined />
                    导出
                  </a-button>
                  <a-button v-if="canPrintReports" type="primary" @click="openPrintModal">
                    <PrinterOutlined />
                    打印
                  </a-button>
                  <a-dropdown v-if="canDesignTemplates || canManageTemplates" trigger="click">
                    <a-button>
                      <EllipsisOutlined />
                      更多
                    </a-button>
                    <template #overlay>
                      <a-menu @click="handleReportMoreAction">
                        <a-menu-item v-if="canDesignTemplates" key="designer">模板设计</a-menu-item>
                        <a-menu-item v-if="canManageTemplates" key="templates">模板管理</a-menu-item>
                      </a-menu>
                    </template>
                  </a-dropdown>
                </a-space>
              </div>
            </div>

            <a-table
              row-key="__rowKey"
              :columns="tableColumns"
              :data-source="tableDataSource"
              :pagination="tablePaginationConfig"
              :loading="loading.table"
              :scroll="{ x: 'max-content' }"
              @change="handleTableChange"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'reportActions'">
                  <a-button
                    v-if="drillTarget(record)"
                    type="link"
                    size="small"
                    @click="openBusinessDocument(record)"
                  >
                    业务单据
                  </a-button>
                </template>
                <template v-else>
                  {{ formatCellValue(column.key, record[column.key]) }}
                </template>
              </template>
              <template #summary>
                <a-table-summary-row v-if="tableSummaryCells.length">
                  <a-table-summary-cell
                    v-for="cell in tableSummaryCells"
                    :key="cell.key"
                    :index="cell.index"
                    :align="cell.align"
                  >
                    <strong v-if="cell.isLabel">{{ cell.value }}</strong>
                    <template v-else>{{ cell.value }}</template>
                  </a-table-summary-cell>
                </a-table-summary-row>
              </template>
            </a-table>
          </a-card>

          <ReportResultPreview v-if="previewResult" :content="previewResult" />
        </template>

        <template v-else-if="currentView === 'templates'">
          <a-alert
            v-if="error"
            type="error"
            show-icon
            :message="error"
            closable
            @close="error = ''"
          />

          <template v-if="templateMode === 'list'">
            <a-card :bordered="false" class="page-card">
              <div class="page-toolbar" style="margin-bottom: 12px">
                <div>
                  <h2 class="page-title">模板管理</h2>
                </div>
                <a-space wrap>
                  <a-button @click="loadTemplates">刷新模板</a-button>
                  <a-button v-if="canDesignTemplates" type="primary" @click="openDesignerForCreate">新增模板设计</a-button>
                  <a-button
                    v-if="canManageTemplates"
                    danger
                    :disabled="selectedTemplateIds.length === 0"
                    @click="removeSelectedTemplates"
                  >
                    批量删除
                  </a-button>
                </a-space>
              </div>

              <a-form layout="vertical">
                <a-row :gutter="16">
                  <a-col :xs="24" :md="12" :xl="8">
                    <a-form-item label="模板名称">
                      <a-input
                        v-model:value="templateFilters.keyword"
                        allow-clear
                        placeholder="输入模板名称"
                      />
                    </a-form-item>
                  </a-col>
                  <a-col :xs="24" :md="12" :xl="8">
                    <a-form-item label="报表类型">
                      <a-select
                        v-model:value="templateFilters.reportType"
                        allow-clear
                        placeholder="全部类型"
                        :options="templateTypeOptions"
                      />
                    </a-form-item>
                  </a-col>
                </a-row>
              </a-form>

              <a-table
                row-key="id"
                :columns="managerColumns"
                :data-source="filteredTemplates"
                :pagination="managerPaginationConfig"
                :row-selection="templateRowSelection"
                :loading="loading.templates"
                :scroll="{ x: 960 }"
                @change="handleManagerTableChange"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'reportType'">
                    {{ reportTypeLabel(getTemplateType(record)) }}
                  </template>
                  <template v-else-if="column.key === 'createTime'">
                    {{ formatDateTime(record.createTime) }}
                  </template>
                  <template v-else-if="column.key === 'isDefault'">
                    <a-tag :color="record.isDefault === 1 ? 'green' : 'default'">
                      {{ record.isDefault === 1 ? "默认" : "普通" }}
                    </a-tag>
                  </template>
                  <template v-else-if="column.key === 'actions'">
                    <a-space wrap>
                      <a-button type="link" size="small" @click="previewTemplate(record.id)">
                        预览
                      </a-button>
                      <a-button v-if="canDesignTemplates" type="link" size="small" @click="openDesignerFromTemplate(record.id)">
                        编辑
                      </a-button>
                      <a-button v-if="canManageTemplates" type="link" size="small" :disabled="!isSuperAdmin" @click="makeDefault(record.id)">
                        设为默认
                      </a-button>
                      <a-button v-if="canManageTemplates" danger type="link" size="small" @click="removeTemplate(record.id)">
                        删除
                      </a-button>
                    </a-space>
                  </template>
                </template>
              </a-table>
            </a-card>
          </template>

          <template v-else>
            <a-card :bordered="false" class="page-card">
              <div class="page-toolbar">
                <div>
                  <h2 class="page-title">模板设计</h2>
                </div>
                <a-space wrap>
                  <a-button @click="returnToTemplateList">返回列表</a-button>
                  <a-button :disabled="designerHistory.length === 0" @click="undoDesignerChange">撤销</a-button>
                  <a-button :disabled="designerFuture.length === 0" @click="redoDesignerChange">重做</a-button>
                  <a-button @click="previewDesigner">预览模板</a-button>
                  <a-button v-if="canManageTemplates || canDesignTemplates" type="primary" @click="saveDesigner">保存模板</a-button>
                  <a-button
                    v-if="canManageTemplates"
                    :disabled="!designer.templateId || !isSuperAdmin"
                    @click="setDesignerDefault"
                  >
                    设为默认
                  </a-button>
                </a-space>
              </div>
            </a-card>

            <a-row :gutter="16">
              <a-col :xs="24" :xl="6">
                <a-card :bordered="false" class="page-card" title="字段组件区">
                  <a-select
                    v-model:value="designerSelectedFieldKey"
                    class="designer-field-select"
                    allow-clear
                    show-search
                    placeholder="选择字段或组件"
                    :options="designerFieldSelectOptions"
                    :filter-option="filterDesignerFieldOption"
                    @select="handleDesignerFieldSelect"
                  />
                </a-card>
              </a-col>

              <a-col :xs="24" :xl="10">
                <a-card :bordered="false" class="page-card" title="模板编辑区">
                  <div class="designer-canvas">
                    <div class="designer-canvas__meta">
                      <span>{{ reportTypeLabel(activeTemplateType) }}</span>
                      <span>{{ printModal.paperSize }}</span>
                      <span>{{ printOrientationLabel(printModal.orientation) }}</span>
                    </div>
                    <div class="designer-drop-hint">
                      先点击分区，再从左侧添加字段；当前所选分区会高亮显示。
                    </div>

                    <section
                      v-for="zone in designerZones"
                      :key="zone.key"
                      :class="['designer-zone', designer.activeZone === zone.key ? 'is-active' : '']"
                      @click="designer.activeZone = zone.key"
                      @dragover.prevent
                      @drop="handleDesignerZoneDrop(zone.key)"
                    >
                      <div class="designer-zone__header">
                        <div>
                          <div class="designer-zone__title">{{ zone.label }}</div>
                          <div class="designer-zone__caption">{{ zone.description }}</div>
                        </div>
                        <a-tag color="blue">{{ (designer.layout[zone.key] || []).length }} 项</a-tag>
                      </div>
                      <div class="designer-zone__body">
                        <div
                          v-if="!(designer.layout[zone.key] || []).length"
                          class="designer-zone__empty"
                        >
                          暂无组件，点击左侧字段即可添加到当前分区。
                        </div>

                        <button
                          v-for="block in designer.layout[zone.key]"
                          :key="block.id"
                          type="button"
                          draggable="true"
                          :class="['designer-canvas__block', designer.selectedBlockId === block.id ? 'is-active' : '']"
                          :style="{ color: block.color, opacity: block.hidden ? 0.55 : 1 }"
                          @click.stop="designer.selectedBlockId = block.id"
                          @dragstart="handleBlockDragStart(zone.key, block.id)"
                          @dragend="clearDesignerDragPayload"
                        >
                          <div class="designer-canvas__block-header">
                            <div>
                              <div class="designer-canvas__block-title">{{ block.label }}</div>
                              <div v-if="block.content" class="designer-canvas__block-content">
                                {{ block.content }}
                              </div>
                              <div class="designer-canvas__block-meta">
                                {{ alignLabel(block.align) }} / {{ block.fontSize }}px
                                <span v-if="block.hidden"> / 隐藏</span>
                              </div>
                            </div>
                            <a-space size="small" wrap>
                              <a-button
                                size="small"
                                :disabled="(designer.layout[zone.key] || []).findIndex((item) => item.id === block.id) === 0"
                                @click.stop="moveDesignerBlock(zone.key, block.id, -1)"
                              >
                                上移
                              </a-button>
                              <a-button
                                size="small"
                                :disabled="(designer.layout[zone.key] || []).findIndex((item) => item.id === block.id) === (designer.layout[zone.key] || []).length - 1"
                                @click.stop="moveDesignerBlock(zone.key, block.id, 1)"
                              >
                                下移
                              </a-button>
                              <a-button
                                danger
                                size="small"
                                @click.stop="removeDesignerBlock(zone.key, block.id)"
                              >
                                删除
                              </a-button>
                            </a-space>
                          </div>
                        </button>
                      </div>
                    </section>
                  </div>
                </a-card>
              </a-col>

              <a-col :xs="24" :xl="8">
                <a-card :bordered="false" class="page-card" title="属性设置区">
                  <a-form layout="vertical">
                    <a-form-item label="报表类型">
                      <a-select
                        v-model:value="designerReportType"
                        :options="templateTypeOptions"
                        placeholder="请选择报表类型"
                      />
                    </a-form-item>
                    <a-form-item label="模板名称">
                      <a-input v-model:value="designer.templateName" />
                    </a-form-item>
                    <a-form-item label="页面标题">
                      <a-input v-model:value="designer.pageTitle" />
                    </a-form-item>
                    <a-form-item label="页脚备注">
                      <a-textarea v-model:value="designer.footerNote" :rows="3" />
                    </a-form-item>
                    <a-form-item label="水印文字">
                      <a-input v-model:value="designer.watermark" />
                    </a-form-item>
                  </a-form>

                  <template v-if="selectedDesignerBlock">
                    <a-divider style="margin: 12px 0" />
                    <a-form layout="vertical">
                      <a-form-item label="字段标题">
                        <a-input v-model:value="selectedDesignerBlock.label" />
                      </a-form-item>
                      <a-form-item label="内容补充">
                        <a-textarea v-model:value="selectedDesignerBlock.content" :rows="3" />
                      </a-form-item>
                      <a-form-item label="字体大小">
                        <a-slider v-model:value="selectedDesignerBlock.fontSize" :min="10" :max="24" />
                      </a-form-item>
                      <a-form-item label="对齐方式">
                        <a-radio-group v-model:value="selectedDesignerBlock.align">
                          <a-radio-button value="left">左</a-radio-button>
                          <a-radio-button value="center">中</a-radio-button>
                          <a-radio-button value="right">右</a-radio-button>
                        </a-radio-group>
                      </a-form-item>
                      <a-form-item label="是否加粗">
                        <a-switch v-model:checked="selectedDesignerBlock.bold" />
                      </a-form-item>
                      <a-form-item label="是否斜体">
                        <a-switch v-model:checked="selectedDesignerBlock.italic" />
                      </a-form-item>
                      <a-form-item label="隐藏字段">
                        <a-switch v-model:checked="selectedDesignerBlock.hidden" />
                      </a-form-item>
                      <a-form-item label="文字颜色">
                        <a-input v-model:value="selectedDesignerBlock.color" type="color" />
                      </a-form-item>
                      <a-row :gutter="12">
                        <a-col :span="12">
                          <a-form-item label="宽度">
                            <a-input-number v-model:value="selectedDesignerBlock.width" :min="40" :max="1000" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                        <a-col :span="12">
                          <a-form-item label="高度">
                            <a-input-number v-model:value="selectedDesignerBlock.height" :min="20" :max="800" style="width: 100%" />
                          </a-form-item>
                        </a-col>
                      </a-row>
                    </a-form>
                  </template>
                </a-card>
              </a-col>
            </a-row>

            <ReportResultPreview v-if="previewResult" :content="previewResult" />
          </template>
        </template>

        <template v-else>
          <a-card :bordered="false" class="page-card">
            <div class="page-toolbar" style="margin-bottom: 12px">
              <div>
                <h2 class="page-title">报表操作日志</h2>
              </div>
              <a-space wrap>
                <a-select
                  v-model:value="logFilters.action"
                  allow-clear
                  placeholder="全部操作"
                  style="width: 180px"
                  :options="logActionOptions"
                />
                <a-input
                  v-model:value="logFilters.operator"
                  allow-clear
                  placeholder="操作人 / 用户名"
                  style="width: 180px"
                />
                <a-range-picker
                  v-model:value="logFilters.timeRange"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  show-time
                  style="width: 320px"
                />
                <a-radio-group v-model:value="logFilters.scope" button-style="solid">
                  <a-radio-button value="current">当前报表</a-radio-button>
                  <a-radio-button value="all">全部报表</a-radio-button>
                </a-radio-group>
                <a-button @click="resetLogFilters">重置筛选</a-button>
                <a-button @click="loadLogs">刷新日志</a-button>
              </a-space>
            </div>

            <a-table
              row-key="id"
              :columns="logColumns"
              :data-source="filteredLogs"
              :pagination="logPaginationConfig"
              :loading="loading.logs"
              :scroll="{ x: 960 }"
              @change="handleLogTableChange"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'action'">
                  <a-tag :color="logActionColor(record.action)">
                    {{ logActionLabel(record.action) }}
                  </a-tag>
                </template>
                <template v-else-if="column.key === 'reportType'">
                  {{ reportTypeLabel(record.reportType) }}
                </template>
                <template v-else-if="column.key === 'ipAddress'">
                  {{ formatIpAddress(record.ipAddress) }}
                </template>
                <template v-else-if="column.key === 'operateTime'">
                  {{ formatDateTime(record.operateTime) }}
                </template>
                <template v-else-if="column.key === 'operateResult'">
                  <a-tag :color="operationResultColor(record.operateResult)">
                    {{ operationResultLabel(record.operateResult) }}
                  </a-tag>
                </template>
                <template v-else-if="column.key === 'detail'">
                  <a-button type="link" size="small" @click="openLogDetail(record)">
                    查看详情
                  </a-button>
                </template>
              </template>
            </a-table>
          </a-card>

          <ReportResultPreview v-if="previewResult" :content="previewResult" />
        </template>
      </a-col>
    </a-row>

    <ExportSettingsModal
      :open="exportModal.visible"
      :state="exportModal"
      @update:open="exportModal.visible = $event"
      @confirm="runExport"
    />
    <UnifiedPrintDialog
      :open="unifiedPrintDialog.visible"
      title="报表打印"
      module-key="report-center"
      :load-templates="loadReportPrintTemplates"
      :build-payload="buildPrintPayload"
      @update:open="handleUnifiedPrintDialogChange"
    />
    <a-modal
      v-model:open="templatePreviewModal.visible"
      title="模板预览"
      width="1180px"
      :footer="null"
      destroy-on-close
    >
      <ReportResultPreview v-if="previewResult" :content="previewResult" />
    </a-modal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import {
  DownloadOutlined,
  EllipsisOutlined,
  PrinterOutlined,
} from "@ant-design/icons-vue";
import { message, Modal } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import {
  isPermissionDenied,
  pageErrorMessage,
  permissionDeniedMessage,
} from "../api/http";
import { fetchBusinessOverview } from "../api/business";
import {
  createTemplate,
  deleteTemplate,
  exportReport,
  fetchReportLogs,
  fetchReportPreference,
  fetchTemplates,
  previewReport,
  queryReport,
  setDefaultTemplate,
  updateTemplate,
} from "../api/prd";
import UnifiedPrintDialog from "../components/print/UnifiedPrintDialog.vue";
import ExportSettingsModal from "../components/report/ExportSettingsModal.vue";
import ReportFilterForm from "../components/report/ReportFilterForm.vue";
import ReportResultPreview from "../components/report/ReportResultPreview.vue";
import { reportPermissions } from "../config/reportPermissions";
import { useAuth } from "../composables/useAuth";
import {
  formatDate as sharedFormatDate,
  formatDateTime as sharedFormatDateTime,
  parseDateTimeValue as sharedParseDateTimeValue,
} from "../utils/date";
import { formatIpAddress, formatLogDetail } from "../utils/logDisplay";

const route = useRoute();
const router = useRouter();
const { currentUser, hasPermission, isSuperAdmin } = useAuth();

const reportGroups = [
  {
    key: "finance",
    label: "财务类报表",
    children: [
      { value: "finance-psi", label: "进销存月报" },
      { value: "finance-stockin", label: "入库汇总月报" },
      { value: "finance-stockout", label: "出库汇总月报" },
      { value: "finance-temporary", label: "暂估统计报表" },
      { value: "finance-invoice", label: "发票统计报表" },
    ],
  },
  {
    key: "inventory",
    label: "库存类报表",
    children: [
      { value: "inventory-current", label: "库存现存量" },
      { value: "inventory-ledger", label: "库存台账" },
      { value: "inventory-flow", label: "出入库流水" },
      { value: "inventory-detail", label: "出入库明细" },
      { value: "inventory-purchase-ledger", label: "采购订单台账" },
    ],
  },
];

const designerFields = [
  { key: "title", label: "报表标题", group: "基础信息" },
  { key: "dateRange", label: "统计日期", group: "基础信息" },
  { key: "summary", label: "汇总字段", group: "统计数据" },
  { key: "operator", label: "操作人", group: "统计数据" },
  { key: "remark", label: "备注字段", group: "备注信息" },
];

const designerZones = [
  { key: "header", label: "页眉区", description: "标题、日期、操作人等基础信息" },
  { key: "summary", label: "汇总区", description: "统计口径与汇总字段" },
  { key: "table", label: "明细表区", description: "报表主体列与明细信息" },
  { key: "footer", label: "页脚区", description: "备注、页脚与水印信息" },
];

const documentStatusOptions = [
  { label: "草稿", value: "draft" },
  { label: "审核中", value: "submitted" },
  { label: "已审核", value: "approved" },
  { label: "已驳回", value: "rejected" },
];

const inventoryStatusOptions = [
  { label: "正常", value: "normal" },
  { label: "不足", value: "shortage" },
  { label: "超额", value: "excess" },
];

const invoiceTypeOptions = [
  { label: "增值税专票", value: "special" },
  { label: "增值税普票", value: "normal" },
  { label: "电子发票", value: "electronic" },
];

const temporaryStatusOptions = [
  { label: "未暂估", value: "pending" },
  { label: "暂估中", value: "processing" },
  { label: "已完成", value: "completed" },
];

const materialCategoryOptions = [
  { label: "药品", value: "medicine" },
  { label: "耗材", value: "consumable" },
  { label: "器械", value: "equipment" },
];

const stockMovementOptions = [
  { label: "入库", value: "stockIn" },
  { label: "出库", value: "stockOut" },
  { label: "退货", value: "returnOrder" },
  { label: "报损", value: "lossOrder" },
  { label: "报溢", value: "overflowOrder" },
];

const logActionOptions = [
  { label: "查询", value: "query" },
  { label: "导出", value: "export" },
  { label: "打印", value: "print" },
  { label: "模板新建", value: "templateCreate" },
  { label: "模板更新", value: "templateUpdate" },
  { label: "设为默认", value: "templateSetDefault" },
  { label: "模板删除", value: "templateDelete" },
];

const reportTypeLabelMap = reportGroups.reduce((result, group) => {
  group.children.forEach((item) => {
    result[item.value] = item.label;
  });
  return result;
}, {});

const reportGroupMap = reportGroups.reduce((result, group) => {
  group.children.forEach((item) => {
    result[item.value] = group.key;
  });
  return result;
}, {});

const columnLabelMap = {
  month: "月份",
  materialCode: "物资编码",
  materialName: "物资名称",
  stockInQty: "入库数量",
  stockInAmount: "入库金额",
  stockOutQty: "出库数量",
  stockOutAmount: "出库金额",
  endingQty: "期末数量",
  endingAmount: "期末金额",
  inventoryCode: "库存编码",
  category: "分类",
  materialCategory: "物资分类",
  orderCount: "单据数",
  totalQuantity: "总数量",
  totalAmount: "总金额",
  code: "物资编码",
  name: "物资名称",
  specification: "规格型号",
  unit: "单位",
  stockQty: "当前库存",
  stockAmount: "当前库存金额",
  asOfDate: "统计截止日期",
  minQty: "最低库存",
  maxQty: "最高库存",
  inventoryStatus: "库存状态",
  operateTime: "操作时间",
  changeType: "变动类型",
  changeQuantity: "变动数量",
  changeAmount: "变动金额",
  warehouseCode: "库房编码",
  warehouseName: "库房名称",
  relatedOrderType: "关联单据类型",
  relatedOrderId: "关联单据号",
  relatedOrderNo: "关联单据号",
  sourceOrderNo: "来源单据号",
  targetOrderNo: "目标单据号",
  orderNo: "单据号",
  orderType: "单据类型",
  operateDate: "业务日期",
  quantity: "数量",
  unitPrice: "单价",
  amount: "金额",
  reason: "原因",
  lossReason: "报损原因",
  overflowReason: "报溢原因",
  returnReason: "退货原因",
  checkReason: "盘点原因",
  operator: "操作人",
  operateUser: "操作人",
  createUser: "创建人",
  person: "人员",
  returnPerson: "退货人",
  lossPerson: "报损人",
  overflowPerson: "报溢人",
  checker: "盘点人",
  storekeeper: "库管员",
  approvalStatus: "审核状态",
  auditStatus: "审核状态",
  bizStatus: "审核状态",
  purchaseDept: "采购部门",
  purchaseUser: "采购员",
  supplierCode: "供应商",
  arrivalDeadline: "到货期限",
  status: "状态",
  source: "来源",
  pendingPurchaseAmount: "待入账采购金额",
  pendingStockInAmount: "待入账入库金额",
};

const reportColumnKeysByType = {
  "finance-psi": ["month", "materialCode", "materialName", "warehouseCode", "warehouseName", "stockInQty", "stockInAmount", "stockOutQty", "stockOutAmount", "endingQty", "endingAmount"],
  "finance-stockin": ["month", "category", "materialCategory", "orderCount", "totalQuantity", "totalAmount"],
  "finance-stockout": ["month", "category", "materialCategory", "orderCount", "totalQuantity", "totalAmount"],
  "finance-temporary": ["month", "pendingPurchaseAmount", "pendingStockInAmount"],
  "finance-invoice": ["source", "orderCount", "totalAmount"],
  "inventory-current": ["code", "name", "warehouseCode", "warehouseName", "specification", "unit", "stockQty", "stockAmount", "asOfDate", "minQty", "maxQty", "inventoryStatus"],
  "inventory-ledger": ["operateTime", "inventoryCode", "materialCode", "materialName", "warehouseCode", "changeType", "changeQuantity", "changeAmount", "relatedOrderType", "relatedOrderNo"],
  "inventory-flow": ["operateTime", "changeType", "materialCode", "changeQuantity", "changeAmount"],
  "inventory-detail": ["orderNo", "orderType", "operateDate", "warehouseCode", "materialCode", "materialName", "quantity", "unitPrice", "amount"],
  "inventory-purchase-ledger": ["orderNo", "purchaseDept", "purchaseUser", "supplierCode", "arrivalDeadline", "status", "totalQuantity", "totalAmount"],
};

const reportRowKeyFields = [
  "id",
  "orderNo",
  "warehouseCode",
  "warehouseName",
  "materialCode",
  "code",
  "materialName",
  "name",
  "month",
  "category",
  "materialCategory",
  "operateTime",
  "operateDate",
  "inventoryCode",
  "changeType",
  "changeQuantity",
  "changeAmount",
  "relatedOrderType",
  "relatedOrderNo",
  "relatedOrderId",
  "source",
  "orderType",
  "quantity",
  "unitPrice",
  "amount",
  "totalQuantity",
  "totalAmount",
  "pendingPurchaseAmount",
  "pendingStockInAmount",
  "purchaseDept",
  "purchaseUser",
  "supplierCode",
  "arrivalDeadline",
  "status",
  "asOfDate",
  "specification",
  "unit",
  "stockQty",
  "stockAmount",
  "minQty",
  "maxQty",
  "inventoryStatus",
];

const orderTypeRouteMap = {
  purchaseorder: { label: "采购订单", path: "/operations/purchase-orders" },
  purchaseorders: { label: "采购订单", path: "/operations/purchase-orders" },
  stockin: { label: "入库单", path: "/operations/stock-in" },
  stockout: { label: "出库单", path: "/operations/stock-out" },
  stockcheck: { label: "盘点单", path: "/operations/stock-check" },
  stockchecks: { label: "盘点单", path: "/operations/stock-check" },
  returnorder: { label: "退货单", path: "/operations/return-orders" },
  lossorder: { label: "报损单", path: "/operations/loss-orders" },
  overfloworder: { label: "报溢单", path: "/operations/overflow-orders" },
  requisition: { label: "请领单", path: "/operations/requisitions" },
};

const loading = reactive({
  table: false,
  templates: false,
  logs: false,
});

const error = ref("");
const permissionHint = ref("");
const previewResult = ref(null);
const templates = ref([]);
const reportLogs = ref([]);
const rows = ref({ reportType: "", columns: [], data: [] });
const selectedTemplateIds = ref([]);
const tableKeyword = ref("");
const warehouseOptions = ref([]);
const materialOptions = ref([]);
const rangePreset = ref("last-30-days");
const hasLoadedFilterOptions = ref(false);
let autoRefreshTimer = null;

const summary = reactive({
  totalRows: 0,
  generatedAt: "",
});

const form = reactive({
  reportType: "finance-psi",
  warehouse: [],
  material: [],
  userId: "",
  templateId: undefined,
  documentStatus: undefined,
  inventoryStatus: undefined,
  invoiceType: undefined,
  temporaryStatus: undefined,
  materialCategory: undefined,
  stockMovementType: undefined,
});

function formatDateOnly(value) {
  return sharedFormatDate(value);
}

function parseDateTimeValue(value) {
  return sharedParseDateTimeValue(value);
}

function buildRangeByPreset(preset) {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (preset === "today") {
    return {
      start: formatDateOnly(end),
      end: formatDateOnly(end),
    };
  }

  if (preset === "yesterday") {
    const yesterday = new Date(end);
    yesterday.setDate(yesterday.getDate() - 1);
    return {
      start: formatDateOnly(yesterday),
      end: formatDateOnly(yesterday),
    };
  }

  if (preset === "this-week") {
    const start = new Date(end);
    const day = start.getDay() || 7;
    start.setDate(start.getDate() - day + 1);
    return {
      start: formatDateOnly(start),
      end: formatDateOnly(end),
    };
  }

  if (preset === "last-month") {
    const start = new Date(end.getFullYear(), end.getMonth() - 1, 1);
    const last = new Date(end.getFullYear(), end.getMonth(), 0);
    return {
      start: formatDateOnly(start),
      end: formatDateOnly(last),
    };
  }

  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return {
    start: formatDateOnly(start),
    end: formatDateOnly(end),
  };
}

function resolveRangePreset(start, end) {
  const normalizedStart = formatDateOnly(start);
  const normalizedEnd = formatDateOnly(end);
  const presetList = ["today", "yesterday", "this-week", "last-month", "last-30-days"];
  const matched = presetList.find((preset) => {
    const range = buildRangeByPreset(preset);
    return range.start === normalizedStart && range.end === normalizedEnd;
  });
  return matched || "custom";
}

function normalizeSelectionValues(values) {
  if (Array.isArray(values)) {
    return values
      .map((item) => String(item || "").trim())
      .filter(Boolean)
      .slice(0, 10);
  }
  const text = String(values || "").trim();
  return text ? [text] : [];
}

function resetQueryFilters() {
  form.warehouse = [];
  form.material = [];
  form.userId = "";
  form.documentStatus = undefined;
  form.inventoryStatus = undefined;
  form.invoiceType = undefined;
  form.temporaryStatus = undefined;
  form.materialCategory = undefined;
  form.stockMovementType = undefined;
  const nextRange = buildRangeByPreset("last-30-days");
  dateRange.start = nextRange.start;
  dateRange.end = nextRange.end;
  rangePreset.value = "last-30-days";
  tableKeyword.value = "";
  previewResult.value = null;
}

function clearIrrelevantReportFilters(reportType = form.reportType) {
  const group = reportGroupMap[reportType] || "finance";
  const keepsMaterialCategory = ["finance-stockin", "finance-stockout"].includes(reportType);
  if (group === "inventory") {
    form.documentStatus = undefined;
    form.invoiceType = undefined;
    form.temporaryStatus = undefined;
    return;
  }
  form.inventoryStatus = undefined;
  if (!keepsMaterialCategory) {
    form.materialCategory = undefined;
  }
  form.stockMovementType = undefined;
}

function applySavedFilters(filters = {}) {
  form.warehouse = normalizeSelectionValues(filters.warehouse);
  form.material = normalizeSelectionValues(filters.material);
  form.userId = String(filters.userId || "").trim();
  form.documentStatus = filters.documentStatus || undefined;
  form.inventoryStatus = filters.inventoryStatus || undefined;
  form.invoiceType = filters.invoiceType || undefined;
  form.temporaryStatus = filters.temporaryStatus || undefined;
  form.materialCategory = filters.materialCategory || undefined;
  form.stockMovementType = filters.stockMovementType || undefined;
  clearIrrelevantReportFilters();

  const startDate = String(filters.startDate || "").trim();
  const endDate = String(filters.endDate || "").trim();
  if (startDate && endDate) {
    dateRange.start = startDate;
    dateRange.end = endDate;
    rangePreset.value = resolveRangePreset(startDate, endDate);
    return;
  }

  const nextRange = buildRangeByPreset("last-30-days");
  dateRange.start = nextRange.start;
  dateRange.end = nextRange.end;
  rangePreset.value = "last-30-days";
}

const dateRange = reactive({
  ...buildRangeByPreset("last-30-days"),
});

const exportModal = reactive({
  visible: false,
  format: "excel",
  scope: "all",
});

const printModal = reactive({
  visible: false,
  templateId: undefined,
  orientation: "portrait",
  paperSize: "A4",
  margin: "normal",
});
const unifiedPrintDialog = reactive({
  visible: false,
});
const templatePreviewModal = reactive({
  visible: false,
});

const tablePagination = reactive({
  current: 1,
  pageSize: 20,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50", "100"],
});
const tableSortState = reactive({
  field: "",
  order: "",
});

const managerPagination = reactive({
  current: 1,
  pageSize: 20,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50", "100"],
});

const logPagination = reactive({
  current: 1,
  pageSize: 20,
  showSizeChanger: true,
  pageSizeOptions: ["10", "20", "50", "100"],
});

const templateFilters = reactive({
  keyword: "",
  reportType: undefined,
});

const logFilters = reactive({
  action: undefined,
  operator: "",
  scope: "current",
  timeRange: [],
});

const designer = reactive({
  templateId: undefined,
  templateName: "",
  pageTitle: "",
  footerNote: "",
  watermark: "",
  activeZone: "header",
  layout: emptyDesignerLayout(),
  selectedBlockId: "",
});
const designerHistory = ref([]);
const designerFuture = ref([]);
const designerDragPayload = ref(null);
const designerSelectedFieldKey = ref(undefined);

const currentView = computed(() => {
  if (["/reports/template-manager", "/reports/template-designer"].includes(route.path)) return "templates";
  if (route.path === "/reports/operation-logs") return "logs";
  return "query";
});

const templateMode = computed(() =>
  route.path === "/reports/template-designer" || route.query.mode === "designer" ? "designer" : "list"
);

const currentGroup = computed(() => reportGroupMap[form.reportType] || "finance");
const activeReportLabel = computed(() => reportTypeLabel(form.reportType));
const activeTemplateType = computed(
  () => normalizeReportType(route.query.reportType) || templateFilters.reportType || form.reportType
);
const designerReportType = computed({
  get: () => activeTemplateType.value,
  set: (value) => handleDesignerReportTypeChange(value),
});
const currentQueryReportOptions = computed(
  () =>
    queryReportGroups.value.find((group) => group.key === currentGroup.value)?.children ||
    queryReportGroups.value[0]?.children ||
    []
);
const queryReportGroups = computed(() => {
  if (route.path === "/reports/financial") {
    return reportGroups.filter((group) => group.key === "finance");
  }
  if (route.path === "/reports/inventory") {
    return reportGroups.filter((group) => group.key === "inventory");
  }
  return reportGroups;
});

const canQueryReports = computed(() =>
  hasAnyPermission([reportPermissions.query, reportPermissions.manage])
);
const canExportReports = computed(() =>
  hasAnyPermission([reportPermissions.export, reportPermissions.manage])
);
const canPrintReports = computed(() =>
  hasAnyPermission([reportPermissions.print, reportPermissions.manage])
);
const canDesignTemplates = computed(() =>
  hasAnyPermission([
    reportPermissions.templateDesign,
    reportPermissions.templateManage,
    reportPermissions.manage,
  ])
);
const canManageTemplates = computed(() =>
  hasAnyPermission([reportPermissions.templateManage, reportPermissions.manage])
);
const canViewReportLogs = computed(() =>
  hasAnyPermission([reportPermissions.logView, reportPermissions.manage])
);

function fallbackReportColumns(reportType) {
  return (reportColumnKeysByType[reportType] || []).map((key) => ({
    key,
    label: columnLabelMap[key] || key,
  }));
}

const reportColumnDesignerFields = computed(() => {
  const hasCurrentReportColumns = rows.value.reportType === activeTemplateType.value && rows.value.columns?.length;
  const sourceColumns = hasCurrentReportColumns ? rows.value.columns : fallbackReportColumns(activeTemplateType.value);
  const seen = new Set();
  return sourceColumns
    .filter((column) => column?.key && !seen.has(column.key) && seen.add(column.key))
    .map((column) => ({
      key: `field:${column.key}`,
      fieldKey: column.key,
      label: displayColumnLabel(column),
      group: "报表字段",
    }));
});

const designerAvailableFields = computed(() => {
  const layoutFields = [
    { key: "logo", label: "Logo/图片", group: "版式元素" },
    { key: "pageNumber", label: "页码", group: "版式元素" },
    { key: "customText", label: "自定义文本", group: "版式元素" },
  ];
  return [...designerFields, ...reportColumnDesignerFields.value, ...layoutFields];
});

const designerFieldLookup = computed(() => {
  const lookup = new Map();
  for (const field of designerAvailableFields.value) {
    lookup.set(field.key, field);
  }
  return lookup;
});

const designerFieldSelectOptions = computed(() => {
  const groups = new Map();
  for (const field of designerAvailableFields.value) {
    if (!groups.has(field.group)) groups.set(field.group, []);
    groups.get(field.group).push({
      label: field.label,
      value: field.key,
      group: field.group,
    });
  }
  return [...groups.entries()].map(([label, options]) => ({ label, options }));
});

const filteredRows = computed(() => {
  const keyword = String(tableKeyword.value || "").trim().toLowerCase();
  if (!keyword) return rows.value.data || [];
  return (rows.value.data || []).filter((item) =>
    JSON.stringify(item).toLowerCase().includes(keyword)
  );
});

const sortedRows = computed(() => {
  if (!tableSortState.field || !tableSortState.order) return filteredRows.value;
  const direction = tableSortState.order === "descend" ? -1 : 1;
  return [...filteredRows.value].sort((left, right) =>
    compareReportValues(left[tableSortState.field], right[tableSortState.field], tableSortState.field) * direction
  );
});

function reportRowPrintKey(row = {}, index = 0, reportType = form.reportType) {
  const parts = reportRowKeyFields
    .filter((key) => row[key] !== undefined && row[key] !== null && row[key] !== "")
    .map((key) => `${key}=${String(row[key])}`);
  return parts.length ? parts.join("::") : `${reportType}-${index}`;
}

const tableDataSource = computed(() =>
  sortedRows.value.map((item, index) => ({
    ...item,
    __rowKey: reportRowPrintKey(item, index),
  }))
);

const tableColumns = computed(() => {
  const columns = (rows.value.columns || []).map((column) => ({
    title: displayColumnLabel(column),
    dataIndex: column.key,
    key: column.key,
    ellipsis: true,
    align: isNumericColumn(column.key) ? "right" : "left",
    sorter: (a, b) => compareReportValues(a[column.key], b[column.key], column.key),
    sortOrder: tableSortState.field === column.key ? tableSortState.order : null,
  }));
  if (filteredRows.value.some((item) => Boolean(drillTarget(item)))) {
    columns.push({
      title: "操作",
      key: "reportActions",
      width: 120,
      fixed: "right",
    });
  }
  return columns;
});

const tableSummaryCells = computed(() => {
  const columns = tableColumns.value;
  if (!filteredRows.value.length || !columns.length) return [];
  const hasNumericColumn = columns.some((column) => column.key !== "reportActions" && isNumericColumn(column.key));
  if (!hasNumericColumn) return [];
  return columns.map((column, index) => {
    if (column.key === "reportActions") {
      return { key: column.key, index, align: "left", value: "" };
    }
    if (index === 0) {
      return { key: column.key, index, align: "left", value: "合计", isLabel: true };
    }
    if (!isNumericColumn(column.key)) {
      return { key: column.key, index, align: column.align || "left", value: "" };
    }
    const total = filteredRows.value.reduce((sum, item) => {
      const value = Number(item[column.key]);
      return Number.isFinite(value) ? sum + value : sum;
    }, 0);
    return {
      key: column.key,
      index,
      align: "right",
      value: formatNumber(Number(total.toFixed(2))),
    };
  });
});

const tablePaginationConfig = computed(() => ({
  current: tablePagination.current,
  pageSize: tablePagination.pageSize,
  total: filteredRows.value.length,
  showSizeChanger: true,
  pageSizeOptions: tablePagination.pageSizeOptions,
  showTotal: (total) => `共 ${total} 条`,
}));

const templateTypeOptions = computed(() =>
  reportGroups.flatMap((group) => group.children).map((item) => ({
    label: item.label,
    value: item.value,
  }))
);

const filteredTemplates = computed(() => {
  const keyword = String(templateFilters.keyword || "").trim().toLowerCase();
  const reportType = templateFilters.reportType;
  return templates.value.filter((item) => {
    if (reportType && getTemplateType(item) !== reportType) return false;
    if (keyword && !String(item.templateName || "").toLowerCase().includes(keyword)) {
      return false;
    }
    return true;
  });
});

const managerColumns = [
  { title: "模板名称", dataIndex: "templateName", key: "templateName", ellipsis: true },
  { title: "报表类型", key: "reportType", width: 180 },
  { title: "创建人", dataIndex: "createUser", key: "createUser", width: 120 },
  { title: "创建时间", dataIndex: "createTime", key: "createTime", width: 180 },
  { title: "默认", key: "isDefault", width: 100 },
  { title: "操作", key: "actions", width: 280 },
];

const managerPaginationConfig = computed(() => ({
  current: managerPagination.current,
  pageSize: managerPagination.pageSize,
  total: filteredTemplates.value.length,
  showSizeChanger: true,
  pageSizeOptions: managerPagination.pageSizeOptions,
  showTotal: (total) => `共 ${total} 条`,
}));

const templateRowSelection = computed(() => ({
  selectedRowKeys: selectedTemplateIds.value,
  onChange: (keys) => {
    selectedTemplateIds.value = keys;
  },
}));

const templateOptions = computed(() =>
  templates.value
    .filter((item) => getTemplateType(item) === form.reportType)
    .map((item) => ({
      label: item.isDefault === 1 ? `${item.templateName}（默认）` : item.templateName,
      value: item.id,
    }))
);

const filteredLogs = computed(() =>
  reportLogs.value.filter((item) => {
    if (logFilters.scope === "current" && item.reportType !== form.reportType) return false;
    if (logFilters.action && item.action !== logFilters.action) return false;
    if (
      logFilters.operator &&
      !String(item.operateUser || "").toLowerCase().includes(String(logFilters.operator).trim().toLowerCase())
    ) {
      return false;
    }
    const [startTime, endTime] = Array.isArray(logFilters.timeRange) ? logFilters.timeRange : [];
    const operateTime = parseDateTimeValue(item.operateTime);
    if (startTime && operateTime && operateTime < parseDateTimeValue(startTime)) return false;
    if (endTime && operateTime && operateTime > parseDateTimeValue(endTime)) return false;
    return true;
  })
);

const logColumns = [
  { title: "操作类型", key: "action", width: 120 },
  { title: "报表类型", key: "reportType", width: 180 },
  { title: "操作人", dataIndex: "operateUser", key: "operateUser", width: 120 },
  { title: "IP 地址", dataIndex: "ipAddress", key: "ipAddress", width: 140 },
  { title: "结果", key: "operateResult", width: 100 },
  { title: "操作时间", key: "operateTime", width: 180 },
  { title: "详情", key: "detail", width: 120 },
];

const logPaginationConfig = computed(() => ({
  current: logPagination.current,
  pageSize: logPagination.pageSize,
  total: filteredLogs.value.length,
  showSizeChanger: true,
  pageSizeOptions: logPagination.pageSizeOptions,
  showTotal: (total) => `共 ${total} 条`,
}));

const selectedDesignerBlock = computed(() =>
  allDesignerBlocks().find((item) => item.id === designer.selectedBlockId) || null
);

function emptyDesignerLayout() {
  return {
    header: [],
    summary: [],
    table: [],
    footer: [],
  };
}

function snapshotDesignerState() {
  return JSON.parse(
    JSON.stringify({
      templateId: designer.templateId,
      templateName: designer.templateName,
      pageTitle: designer.pageTitle,
      footerNote: designer.footerNote,
      watermark: designer.watermark,
      activeZone: designer.activeZone,
      layout: designer.layout,
      selectedBlockId: designer.selectedBlockId,
    })
  );
}

function restoreDesignerState(snapshot) {
  if (!snapshot) return;
  designer.templateId = snapshot.templateId;
  designer.templateName = snapshot.templateName;
  designer.pageTitle = snapshot.pageTitle;
  designer.footerNote = snapshot.footerNote;
  designer.watermark = snapshot.watermark;
  designer.activeZone = snapshot.activeZone || "header";
  designer.layout = snapshot.layout || emptyDesignerLayout();
  designer.selectedBlockId = snapshot.selectedBlockId || "";
}

function pushDesignerHistory() {
  designerHistory.value = [...designerHistory.value.slice(-29), snapshotDesignerState()];
  designerFuture.value = [];
}

function clearDesignerHistory() {
  designerHistory.value = [];
  designerFuture.value = [];
}

function undoDesignerChange() {
  if (!designerHistory.value.length) return;
  designerFuture.value = [snapshotDesignerState(), ...designerFuture.value];
  const previous = designerHistory.value[designerHistory.value.length - 1];
  designerHistory.value = designerHistory.value.slice(0, -1);
  restoreDesignerState(previous);
}

function redoDesignerChange() {
  if (!designerFuture.value.length) return;
  designerHistory.value = [...designerHistory.value, snapshotDesignerState()].slice(-30);
  const [next, ...rest] = designerFuture.value;
  designerFuture.value = rest;
  restoreDesignerState(next);
}

function filterDesignerFieldOption(input, option) {
  const keyword = String(input || "").trim().toLowerCase();
  if (!keyword) return true;
  return `${option?.label || ""} ${option?.value || ""} ${option?.group || ""}`
    .toLowerCase()
    .includes(keyword);
}

function handleDesignerFieldSelect(value) {
  const field = designerFieldLookup.value.get(value);
  if (!field) return;
  addDesignerBlock(field);
  designerSelectedFieldKey.value = undefined;
}

function handleBlockDragStart(zoneKey, blockId) {
  designerDragPayload.value = { type: "block", zoneKey, blockId };
}

function clearDesignerDragPayload() {
  designerDragPayload.value = null;
}

function handleDesignerZoneDrop(zoneKey) {
  const payload = designerDragPayload.value;
  clearDesignerDragPayload();
  if (!payload) return;
  if (payload.type === "field") {
    addDesignerBlock(payload.field, zoneKey);
    return;
  }
  if (payload.type !== "block") return;
  const sourceBlocks = [...(designer.layout[payload.zoneKey] || [])];
  const sourceIndex = sourceBlocks.findIndex((item) => item.id === payload.blockId);
  if (sourceIndex < 0) return;
  pushDesignerHistory();
  const [moved] = sourceBlocks.splice(sourceIndex, 1);
  const targetZone = normalizeDesignerTargetZone(moved, zoneKey);
  designer.layout[payload.zoneKey] = sourceBlocks;
  designer.layout[targetZone] = [...(designer.layout[targetZone] || []), moved];
  designer.activeZone = targetZone;
  designer.selectedBlockId = moved.id;
}

function normalizeReportType(value) {
  const key = String(value || "").trim();
  return reportTypeLabelMap[key] ? key : "";
}

function reportTypeLabel(value) {
  return reportTypeLabelMap[value] || value || "-";
}

function handleDesignerReportTypeChange(value) {
  const nextType = normalizeReportType(value);
  if (!nextType || nextType === activeTemplateType.value) return;
  const previousType = activeTemplateType.value;
  const previousLabel = reportTypeLabel(previousType);
  const nextLabel = reportTypeLabel(nextType);
  templateFilters.reportType = nextType;
  form.reportType = nextType;
  clearIrrelevantReportFilters(nextType);
  if (!designer.templateName || designer.templateName === `${previousLabel}模板`) {
    designer.templateName = `${nextLabel}模板`;
  }
  if (!designer.pageTitle || designer.pageTitle === `${previousLabel}打印模板`) {
    designer.pageTitle = `${nextLabel}打印模板`;
  }
  for (const block of allDesignerBlocks()) {
    if (block.key === "title" && (!block.content || block.content === previousLabel)) {
      block.content = nextLabel;
    }
  }
  router.replace({
    path: "/reports/template-designer",
    query: {
      ...route.query,
      reportType: nextType,
    },
  });
}

function displayColumnLabel(column) {
  return columnLabelMap[column.key] || column.label || column.key;
}

function isNumericColumn(key) {
  return /(qty|amount|price|count|quantity|stock)/i.test(String(key || ""));
}

function compareReportValues(left, right, key) {
  if (isNumericColumn(key)) {
    const leftNumber = Number(left);
    const rightNumber = Number(right);
    if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
      return leftNumber - rightNumber;
    }
  }
  return String(left ?? "").localeCompare(String(right ?? ""), "zh-CN", {
    numeric: true,
    sensitivity: "base",
  });
}

function normalizeOrderType(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, "");
}

function translateValue(key, value) {
  if (value === undefined || value === null || value === "") return "-";

  const textMaps = {
    action: {
      query: "查询",
      export: "导出",
      print: "打印",
      templateCreate: "模板新建",
      templateUpdate: "模板更新",
      templateSetDefault: "设为默认",
      templateDelete: "模板删除",
    },
    source: {
      purchaseOrders: "采购订单",
      returnOrders: "退货单",
    },
    status: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      approvaling: "审核中",
      inApproval: "审核中",
      pendingApproval: "审核中",
      reviewing: "审核中",
      auditing: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      success: "成功",
      failed: "失败",
      cancelled: "已取消",
      canceled: "已取消",
      normal: "正常",
      warning: "预警",
      locked: "冻结",
    },
    documentStatus: {
      approved: "已审核",
      submitted: "审核中",
      approving: "审核中",
      pending: "待处理",
      draft: "草稿",
      rejected: "已驳回",
      completed: "已完成",
      cancelled: "已取消",
    },
    inventoryStatus: {
      normal: "正常",
      shortage: "不足",
      excess: "超额",
    },
    orderType: {
      stockIn: "入库单",
      stockOut: "出库单",
      returnOrder: "退货单",
      lossOrder: "报损单",
      overflowOrder: "报溢单",
      purchaseOrder: "采购订单",
    },
    relatedOrderType: {
      stockIn: "入库单",
      stockOut: "出库单",
      returnOrder: "退货单",
      lossOrder: "报损单",
      overflowOrder: "报溢单",
      purchaseOrder: "采购订单",
      stockCheck: "盘点单",
      requisition: "请领单",
    },
    changeType: {
      stockIn: "入库",
      stockOut: "出库",
      returnOrder: "退货",
      lossOrder: "报损",
      overflowOrder: "报溢",
      stockCheck: "盘点",
      inventoryOpening: "期初库存",
      opening: "期初库存",
      purchase: "采购",
      requisition: "请领",
    },
    category: {
      manual: "手工",
      purchase: "采购",
      requisition: "请领",
      stockIn: "入库",
      stockOut: "出库",
      fromPurchase: "参照采购",
      fromRequisition: "参照请领",
      fromStockIn: "参照入库",
      clone: "克隆创建",
      fromHistory: "参照历史",
    },
  };

  if (textMaps[key]?.[value] !== undefined) {
    return textMaps[key][value];
  }

  const normalizedValue = normalizeOrderType(value);
  const normalizedStatusMap = {
    approved: "已审核",
    submitted: "审核中",
    approving: "审核中",
    approvaling: "审核中",
    inapproval: "审核中",
    pendingapproval: "审核中",
    reviewing: "审核中",
    auditing: "审核中",
    pending: "待处理",
    draft: "草稿",
    rejected: "已驳回",
    completed: "已完成",
    success: "成功",
    failed: "失败",
    cancelled: "已取消",
    canceled: "已取消",
    normal: "正常",
    warning: "预警",
    locked: "冻结",
  };
  const normalizedMovementMap = {
    stockin: "入库",
    inbound: "入库",
    stockout: "出库",
    outbound: "出库",
    returnorder: "退货",
    return: "退货",
    lossorder: "报损",
    loss: "报损",
    overfloworder: "报溢",
    overflow: "报溢",
    stockcheck: "盘点",
    check: "盘点",
    inventoryopening: "期初库存",
    opening: "期初库存",
    purchase: "采购",
    purchaseorder: "采购订单",
    requisition: "请领",
  };
  const normalizedCategoryMap = {
    manual: "手工",
    purchase: "采购",
    requisition: "请领",
    stockin: "入库",
    stockout: "出库",
    frompurchase: "参照采购",
    fromstockin: "参照入库",
    fromrequisition: "参照请领",
    clone: "克隆创建",
    fromhistory: "参照历史",
  };
  if (["status", "documentStatus", "bizStatus", "auditStatus"].includes(key)) {
    return normalizedStatusMap[normalizedValue] || value;
  }
  if (["changeType", "orderType", "relatedOrderType", "stockMovementType"].includes(key)) {
    return normalizedMovementMap[normalizedValue] || value;
  }
  if (key === "category") {
    return normalizedCategoryMap[normalizedValue] || value;
  }

  if (String(key).toLowerCase().includes("time") || String(key).toLowerCase().includes("date")) {
    return formatDateTime(value);
  }

  if (typeof value === "number" && isNumericColumn(key)) {
    return formatNumber(value);
  }

  return value;
}

function formatCellValue(key, value) {
  return translateValue(key, value);
}

function formatDateTime(value) {
  return sharedFormatDateTime(value);
}

function formatNumber(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return value;
  return Number.isInteger(number)
    ? number.toLocaleString("zh-CN")
    : number.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function hasAnyPermission(codes) {
  return codes.some((code) => hasPermission(code));
}

function handlePermissionDenied(err, resetFn) {
  if (!isPermissionDenied(err)) return false;
  permissionHint.value = permissionDeniedMessage(err);
  error.value = "";
  resetFn?.();
  return true;
}

function buildReportFilters(reportType = form.reportType) {
  const group = reportGroupMap[reportType] || "finance";
  const supportsMaterialCategory =
    group === "inventory" ||
    ["finance-stockin", "finance-stockout"].includes(reportType);
  return {
    startDate: dateRange.start,
    endDate: dateRange.end,
    warehouse: [...form.warehouse],
    material: [...form.material],
    userId: form.userId,
    documentStatus: group === "finance" ? form.documentStatus : undefined,
    inventoryStatus: group === "inventory" ? form.inventoryStatus : undefined,
    invoiceType: group === "finance" ? form.invoiceType : undefined,
    temporaryStatus: group === "finance" ? form.temporaryStatus : undefined,
    materialCategory: supportsMaterialCategory ? form.materialCategory : undefined,
    stockMovementType: group === "inventory" ? form.stockMovementType : undefined,
  };
}

function buildPayload(reportType = form.reportType) {
  return {
    reportType,
    userId: currentUser.value?.id || 0,
    operator: currentUser.value?.username || "admin",
    templateId: form.templateId || printModal.templateId || null,
    filters: buildReportFilters(reportType),
  };
}

function buildDesignerPreviewPayload() {
  return {
    reportType: activeTemplateType.value,
    userId: currentUser.value?.id || 0,
    operator: currentUser.value?.username || "admin",
    filters: buildReportFilters(activeTemplateType.value),
    orientation: printModal.orientation,
    paperSize: printModal.paperSize,
    margin: printModal.margin,
    templateContent: designerContent(),
  };
}

function applyQueryResult(data) {
  rows.value = {
    reportType: data.reportType || form.reportType,
    columns: data.columns || [],
    data: data.rows || [],
  };
  summary.totalRows = data.summary?.totalRows ?? (data.rows || []).length;
  summary.generatedAt = data.summary?.generatedAt || "";
  tablePagination.current = 1;
}

function clearReportDataState() {
  rows.value = { reportType: "", columns: [], data: [] };
  summary.totalRows = 0;
  summary.generatedAt = "";
}

function clearTemplateState() {
  templates.value = [];
  selectedTemplateIds.value = [];
}

function clearLogState() {
  reportLogs.value = [];
}

function buildResultCard({
  title,
  description,
  status = "success",
  statusText = "已完成",
  metrics = [],
  items = [],
  preview = null,
}) {
  return {
    title,
    description,
    status,
    statusText,
    metrics,
    items,
    preview,
  };
}

function resolveRouteReportType() {
  const routeReportType = normalizeReportType(route.query.reportType);
  if (route.path === "/reports/financial") {
    return reportGroupMap[routeReportType] === "finance" ? routeReportType : "finance-psi";
  }
  if (route.path === "/reports/inventory") {
    return reportGroupMap[routeReportType] === "inventory" ? routeReportType : "inventory-current";
  }
  return (
    routeReportType ||
    form.reportType ||
    "finance-psi"
  );
}

function handleReportSelect(key) {
  const nextType = normalizeReportType(key);
  if (!nextType) return;
  form.reportType = nextType;
  clearIrrelevantReportFilters(nextType);
  const nextGroup = reportGroupMap[nextType];
  previewResult.value = null;
  tableKeyword.value = "";
  router.push({
    path: nextGroup === "inventory" ? "/reports/inventory" : "/reports/financial",
    query: { reportType: nextType },
  });
}

function handleReportMoreAction({ key }) {
  if (key === "designer") {
    if (!canDesignTemplates.value) {
      message.warning("当前账号无模板设计权限");
      return;
    }
    openDesignerForCurrentReport();
    return;
  }
  if (key === "templates") {
    if (!canManageTemplates.value) {
      message.warning("当前账号无模板管理权限");
      return;
    }
    openTemplateManager();
  }
}

function handleTableChange(pagination, _filters, sorter) {
  tablePagination.current = pagination.current;
  tablePagination.pageSize = pagination.pageSize;
  const activeSorter = Array.isArray(sorter) ? sorter[0] : sorter;
  tableSortState.field = activeSorter?.field || activeSorter?.columnKey || "";
  tableSortState.order = activeSorter?.order || "";
}

function handleManagerTableChange(pagination) {
  managerPagination.current = pagination.current;
  managerPagination.pageSize = pagination.pageSize;
}

function handleLogTableChange(pagination) {
  logPagination.current = pagination.current;
  logPagination.pageSize = pagination.pageSize;
}

function responseFileName(response, fallback) {
  const disposition = response?.headers?.["content-disposition"] || "";
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match) return decodeURIComponent(utf8Match[1]);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  return plainMatch ? decodeURIComponent(plainMatch[1]) : fallback;
}

function downloadBlobResponse(response, fallbackName) {
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = responseFileName(response, fallbackName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function currentPageReportRowKeys() {
  const start = (tablePagination.current - 1) * tablePagination.pageSize;
  return sortedRows.value
    .slice(start, start + tablePagination.pageSize)
    .map((item, index) => reportRowPrintKey(item, start + index));
}

function buildExportPayload() {
  const payload = {
    ...buildPayload(),
    format: exportModal.format,
    scope: exportModal.scope,
    tableKeyword: tableKeyword.value,
    page: tablePagination.current,
    pageSize: tablePagination.pageSize,
  };
  if (exportModal.scope === "current" || exportModal.scope === "currentPage") {
    const rowKeys = currentPageReportRowKeys();
    if (!rowKeys.length) throw new Error("当前页暂无可导出的报表数据");
    payload.rowKeys = rowKeys;
  }
  return payload;
}

function openExportModal() {
  if (!canExportReports.value) {
    message.warning("当前账号无报表导出权限");
    return;
  }
  exportModal.visible = true;
}

function openPrintModal() {
  if (!canPrintReports.value) {
    message.warning("当前账号无报表打印权限");
    return;
  }
  syncCurrentTemplateSelection();
  printModal.templateId = form.templateId;
  unifiedPrintDialog.visible = true;
}

function openTemplateManager() {
  if (!canManageTemplates.value) return;
  router.push({
    path: "/reports/template-manager",
    query: { reportType: form.reportType },
  });
}

function openDesignerForCurrentReport() {
  if (!canDesignTemplates.value) return;
  router.push({
    path: "/reports/template-designer",
    query: { reportType: form.reportType },
  });
}

function openDesignerForCreate() {
  if (!canDesignTemplates.value) return;
  router.push({
    path: "/reports/template-designer",
    query: { reportType: activeTemplateType.value || form.reportType },
  });
}

function openDesignerFromTemplate(id) {
  if (!canDesignTemplates.value) return;
  const template = templates.value.find((item) => String(item.id) === String(id));
  router.push({
    path: "/reports/template-designer",
    query: {
      templateId: String(id),
      reportType: getTemplateType(template) || activeTemplateType.value || form.reportType,
    },
  });
}

async function previewTemplate(id) {
  error.value = "";
  const template = templates.value.find((item) => String(item.id) === String(id));
  if (!template) {
    message.warning("模板不存在或已被删除");
    return;
  }
  const reportType = getTemplateType(template) || activeTemplateType.value || form.reportType;
  try {
    const data = await previewReport({
      ...buildPayload(reportType),
      templateId: template.id,
      templateName: template.templateName,
      useSystemDefault: false,
    });
    previewResult.value = buildResultCard({
      title: "模板预览已生成",
      description: "当前模板已按报表中心自定义打印链路生成预览。",
      statusText: "可预览",
      preview: data.preview,
      metrics: [{ label: "预览行数", value: data.preview?.summary?.totalRows ?? 0 }],
      items: [
        { label: "报表类型", value: reportTypeLabel(reportType) },
        { label: "模板名称", value: template.templateName || "-" },
      ],
    });
    templatePreviewModal.visible = true;
    message.success("模板预览已生成");
  } catch (err) {
    error.value = pageErrorMessage(err);
  }
}

function returnToTemplateList() {
  router.push({
    path: "/reports/template-manager",
    query: activeTemplateType.value ? { reportType: activeTemplateType.value } : {},
  });
}

function resetFilters() {
  resetQueryFilters();
}

function applyRangePreset(preset) {
  rangePreset.value = preset || "last-30-days";
  if (rangePreset.value === "custom") return;
  const nextRange = buildRangeByPreset(rangePreset.value);
  dateRange.start = nextRange.start;
  dateRange.end = nextRange.end;
}

function markRangeCustom() {
  rangePreset.value = "custom";
}

async function loadFilterOptions() {
  if (hasLoadedFilterOptions.value) return;
  try {
    const data = await fetchBusinessOverview();
    warehouseOptions.value = (data.warehouses || []).map((item) => ({
      label: `${item.code} / ${item.name}`,
      value: item.code,
      searchText: `${item.code} ${item.name}`,
    }));
    materialOptions.value = (data.materials || []).map((item) => ({
      label: `${item.code} / ${item.name}`,
      value: item.code,
      searchText: `${item.code} ${item.name} ${item.specification || ""}`,
    }));
    hasLoadedFilterOptions.value = true;
  } catch (err) {
    if (isPermissionDenied(err)) {
      warehouseOptions.value = [];
      materialOptions.value = [];
      hasLoadedFilterOptions.value = true;
      return;
    }
    throw err;
  }
}

async function runQuery() {
  error.value = "";
  permissionHint.value = "";
  if (!canQueryReports.value) {
    permissionHint.value = "当前账号无报表查询权限";
    clearReportDataState();
    return;
  }
  loading.table = true;
  try {
    const data = await queryReport(buildPayload());
    applyQueryResult(data);
    previewResult.value = null;
  } catch (err) {
    if (!handlePermissionDenied(err, clearReportDataState)) {
      error.value = pageErrorMessage(err);
    }
  } finally {
    loading.table = false;
  }
}

async function runExport() {
  error.value = "";
  if (!canExportReports.value) {
    error.value = "当前账号无报表导出权限";
    return;
  }
  try {
    const response = await exportReport(buildExportPayload());
    const fallbackName = `${reportTypeLabel(form.reportType)}_${dateRange.start || "全部"}_${dateRange.end || "全部"}.${exportModal.format === "pdf" ? "pdf" : "xlsx"}`;
    const fileName = responseFileName(response, fallbackName);
    downloadBlobResponse(response, fallbackName);
    exportModal.visible = false;
    previewResult.value = buildResultCard({
      title: "导出文件已生成",
      description: "系统已根据当前筛选条件生成并下载报表文件。",
      items: [
        { label: "报表类型", value: reportTypeLabel(form.reportType) },
        { label: "导出格式", value: String(exportModal.format || "").toUpperCase() || "-" },
        { label: "文件名", value: fileName || "-" },
      ],
    });
    message.success("导出文件已下载");
  } catch (err) {
    error.value = pageErrorMessage(err);
  }
}

function buildPrintPayload() {
  const rowKeys = currentPageReportRowKeys();
  return {
    ...buildPayload(),
    scope: "currentPage",
    tableKeyword: tableKeyword.value,
    page: tablePagination.current,
    pageSize: tablePagination.pageSize,
    rowKeys,
  };
}

async function loadReportPrintTemplates() {
  if (!templates.value.length) {
    await loadTemplates();
  }
  return templates.value.filter((item) => getTemplateType(item) === form.reportType);
}

function handleUnifiedPrintDialogChange(open) {
  unifiedPrintDialog.visible = open;
}

async function loadLogs() {
  error.value = "";
  permissionHint.value = "";
  if (!canViewReportLogs.value) {
    permissionHint.value = "当前账号无报表日志查看权限";
    clearLogState();
    return;
  }
  loading.logs = true;
  try {
    const [startTime, endTime] = Array.isArray(logFilters.timeRange) ? logFilters.timeRange : [];
    reportLogs.value = await fetchReportLogs({
      reportType: logFilters.scope === "current" ? form.reportType : undefined,
      action: logFilters.action,
      operator: String(logFilters.operator || "").trim() || undefined,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
    });
    logPagination.current = 1;
  } catch (err) {
    if (!handlePermissionDenied(err, clearLogState)) {
      error.value = pageErrorMessage(err);
    }
  } finally {
    loading.logs = false;
  }
}

function resetLogFilters() {
  logFilters.action = undefined;
  logFilters.operator = "";
  logFilters.scope = "current";
  logFilters.timeRange = [];
  loadLogs();
}

async function loadTemplates() {
  error.value = "";
  permissionHint.value = "";
  if (!canDesignTemplates.value && !canManageTemplates.value && !canPrintReports.value) {
    permissionHint.value = "当前账号无报表模板访问权限";
    clearTemplateState();
    return;
  }
  loading.templates = true;
  try {
    templates.value = await fetchTemplates("report-center");
    syncCurrentTemplateSelection();
    managerPagination.current = 1;
  } catch (err) {
    if (!handlePermissionDenied(err, clearTemplateState)) {
      error.value = pageErrorMessage(err);
    }
  } finally {
    loading.templates = false;
  }
}

function getTemplateType(template) {
  return normalizeReportType(
    template?.templateType || template?.content?.reportType || template?.content?.templateType
  );
}

function syncCurrentTemplateSelection() {
  const currentTemplates = templates.value.filter(
    (item) => getTemplateType(item) === form.reportType
  );
  const currentIds = currentTemplates.map((item) => String(item.id));
  if (!currentIds.includes(String(form.templateId || ""))) {
    form.templateId = currentTemplates.find((item) => item.isDefault === 1)?.id;
  }
  if (!currentIds.includes(String(printModal.templateId || ""))) {
    printModal.templateId = form.templateId;
  }
}

async function makeDefault(id) {
  error.value = "";
  if (!canManageTemplates.value) {
    message.warning("当前账号无模板管理权限");
    return;
  }
  if (!isSuperAdmin.value) {
    message.warning("仅管理员可设置默认模板");
    return;
  }
  try {
    await setDefaultTemplate("report-center", id);
    await loadTemplates();
    if (String(designer.templateId || "") === String(id)) {
      designer.templateId = id;
    }
    message.success("默认模板已更新");
  } catch (err) {
    error.value = pageErrorMessage(err);
  }
}

function removeTemplate(id) {
  if (!canManageTemplates.value) {
    message.warning("当前账号无模板管理权限");
    return;
  }
  Modal.confirm({
    title: "确认删除该模板？",
    content: "删除后不可恢复，请确认是否继续。",
    async onOk() {
      error.value = "";
      try {
        await deleteTemplate("report-center", id);
        selectedTemplateIds.value = selectedTemplateIds.value.filter(
          (item) => String(item) !== String(id)
        );
        if (String(designer.templateId || "") === String(id)) {
          returnToTemplateList();
        }
        await loadTemplates();
        message.success("模板已删除");
      } catch (err) {
        error.value = pageErrorMessage(err);
      }
    },
  });
}

function removeSelectedTemplates() {
  if (!canManageTemplates.value) {
    message.warning("当前账号无模板管理权限");
    return;
  }
  if (!selectedTemplateIds.value.length) {
    message.warning("请先选择需要删除的模板");
    return;
  }
  Modal.confirm({
    title: "确认批量删除已选模板？",
    content: `已选择 ${selectedTemplateIds.value.length} 个模板，删除后不可恢复。`,
    async onOk() {
      error.value = "";
      try {
        await Promise.all(
          selectedTemplateIds.value.map((id) => deleteTemplate("report-center", id))
        );
        selectedTemplateIds.value = [];
        await loadTemplates();
        message.success("模板已批量删除");
      } catch (err) {
        error.value = pageErrorMessage(err);
      }
    },
  });
}

function createBlock(field) {
  return {
    id: `${field.key}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    key: field.key,
    fieldKey: field.fieldKey || (String(field.key || "").startsWith("field:") ? String(field.key).slice(6) : ""),
    label: field.label,
    group: field.group,
    content: defaultBlockContent(field),
    align: "left",
    fontSize: field.key === "title" ? 18 : 14,
    bold: field.key === "title",
    italic: false,
    hidden: false,
    color: "#111827",
    width: 160,
    height: 32,
  };
}

function defaultBlockContent(field) {
  if (field.key === "title") return reportTypeLabel(activeTemplateType.value);
  if (field.key === "dateRange") return `${dateRange.start} 至 ${dateRange.end}`;
  if (field.key === "logo") return "Logo / 图片占位";
  if (field.key === "pageNumber") return "第 1 页 / 共 1 页";
  if (field.key === "customText") return field.label || "自定义文本";
  return "";
}

function cloneBlock(block) {
  return {
    id: `${block.key || "block"}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    key: block.key || "custom",
    fieldKey: block.fieldKey || (String(block.key || "").startsWith("field:") ? String(block.key).slice(6) : ""),
    label: block.label || "字段",
    group: block.group || "自定义",
    content: block.content || "",
    align: block.align || "left",
    fontSize: Number(block.fontSize || 14),
    bold: Boolean(block.bold),
    italic: Boolean(block.italic),
    hidden: Boolean(block.hidden),
    color: block.color || "#111827",
    width: Number(block.width || 160),
    height: Number(block.height || 32),
  };
}

function normalizeBlocks(blocks, fallbackField) {
  if (!Array.isArray(blocks) || !blocks.length) {
    return fallbackField ? [createBlock(fallbackField)] : [];
  }
  return blocks.map((item) => cloneBlock(item));
}

function reportTableFieldKey(block = {}) {
  return block.fieldKey || (String(block.key || "").startsWith("field:") ? String(block.key).slice(6) : "");
}

function isValidReportTableBlock(block = {}, reportType = activeTemplateType.value) {
  const fieldKey = reportTableFieldKey(block);
  return Boolean(fieldKey && reportColumnKeysByType[reportType]?.includes(fieldKey));
}

function defaultDesignerZoneForField(field) {
  if (field.group === "报表字段") return "table";
  if (field.key === "logo") return "header";
  if (field.key === "pageNumber") return "footer";
  if (field.key === "customText") return "footer";
  if (field.group.includes("基础")) return "header";
  if (field.group.includes("备注")) return "footer";
  if (["summary", "operator"].includes(field.key)) return "summary";
  return "table";
}

function isReportDesignerField(field = {}) {
  return Boolean(field.fieldKey) || String(field.key || "").startsWith("field:");
}

function normalizeDesignerTargetZone(field, zoneKey) {
  const fallbackZone = defaultDesignerZoneForField(field);
  if (zoneKey === "table" && !isReportDesignerField(field)) return fallbackZone === "table" ? "footer" : fallbackZone;
  return zoneKey || fallbackZone;
}

function normalizeDesignerLayout(layout = {}, reportType = activeTemplateType.value) {
  const normalized = {
    header: normalizeBlocks(layout.header, designerFields[0]),
    summary: normalizeBlocks(layout.summary, designerFields[2]),
    table: [],
    footer: normalizeBlocks(layout.footer),
  };
  normalizeBlocks(layout.table).forEach((block) => {
    if (isValidReportTableBlock(block, reportType)) {
      normalized.table.push(block);
      return;
    }
    if (isReportDesignerField(block)) return;
    const targetZone = normalizeDesignerTargetZone(block, "table");
    if (targetZone !== "table") {
      normalized[targetZone] = [...(normalized[targetZone] || []), block];
    }
  });
  return normalized;
}

function resetDesigner(reportType = activeTemplateType.value || form.reportType) {
  clearDesignerHistory();
  designer.templateId = undefined;
  designer.templateName = `${reportTypeLabel(reportType)}模板`;
  designer.pageTitle = `${reportTypeLabel(reportType)}打印模板`;
  designer.footerNote = "请确认打印内容与当前筛选条件一致。";
  designer.watermark = "医院后勤";
  designer.activeZone = "header";
  designer.layout = emptyDesignerLayout();
  designer.layout.header = [createBlock(designerFields[0]), createBlock(designerFields[1])];
  designer.layout.summary = [createBlock(designerFields[2])];
  designer.selectedBlockId = designer.layout.header[0]?.id || "";
  previewResult.value = null;
}

function allDesignerBlocks() {
  return designerZones.flatMap((zone) => designer.layout[zone.key] || []);
}

function loadDesignerTemplate(id) {
  const template = templates.value.find((item) => String(item.id) === String(id));
  if (!template) {
    resetDesigner(activeTemplateType.value);
    return;
  }
  clearDesignerHistory();
  const content = template.content || {};
  const pageConfig = content.pageConfig || {};
  const reportType = getTemplateType(template) || activeTemplateType.value || form.reportType;
  designer.templateId = template.id;
  designer.templateName = template.templateName || `${reportTypeLabel(reportType)}模板`;
  designer.pageTitle =
    pageConfig.pageTitle || content.pageTitle || `${reportTypeLabel(reportType)}打印模板`;
  designer.footerNote =
    pageConfig.footerNote || content.footerNote || "请确认打印内容与当前筛选条件一致。";
  designer.watermark = pageConfig.watermark || content.watermark || "医院后勤";
  designer.activeZone = "header";
  designer.layout = normalizeDesignerLayout(content.layout || {}, reportType);
  if (!allDesignerBlocks().length) {
    designer.layout.header = [createBlock(designerFields[0])];
  }
  designer.selectedBlockId = allDesignerBlocks()[0]?.id || "";
  previewResult.value = null;
}

function designerContent() {
  return {
    version: 2,
    reportType: activeTemplateType.value,
    pageConfig: {
      pageTitle: designer.pageTitle.trim() || `${reportTypeLabel(activeTemplateType.value)}打印模板`,
      footerNote: designer.footerNote.trim(),
      watermark: designer.watermark.trim(),
    },
    layout: designerZones.reduce((result, zone) => {
      const blocks = zone.key === "table"
        ? (designer.layout[zone.key] || []).filter((item) => isValidReportTableBlock(item))
        : designer.layout[zone.key] || [];
      result[zone.key] = blocks.map((item) => ({
        key: item.key,
        fieldKey: item.fieldKey,
        label: item.label,
        group: item.group,
        content: item.content,
        align: item.align,
        fontSize: item.fontSize,
        bold: item.bold,
        italic: item.italic,
        hidden: item.hidden,
        color: item.color,
        width: item.width,
        height: item.height,
      }));
      return result;
    }, {}),
  };
}

function addDesignerBlock(field, zoneKey = designer.activeZone || defaultDesignerZoneForField(field)) {
  const targetZone = normalizeDesignerTargetZone(field, zoneKey);
  pushDesignerHistory();
  const block = createBlock(field);
  designer.layout[targetZone] = [...(designer.layout[targetZone] || []), block];
  designer.activeZone = targetZone;
  designer.selectedBlockId = block.id;
}

function moveDesignerBlock(zoneKey, blockId, offset) {
  const blocks = [...(designer.layout[zoneKey] || [])];
  const index = blocks.findIndex((item) => item.id === blockId);
  const targetIndex = index + offset;
  if (index < 0 || targetIndex < 0 || targetIndex >= blocks.length) return;
  pushDesignerHistory();
  const [moved] = blocks.splice(index, 1);
  blocks.splice(targetIndex, 0, moved);
  designer.layout[zoneKey] = blocks;
  designer.selectedBlockId = moved.id;
}

function removeDesignerBlock(zoneKey, blockId) {
  pushDesignerHistory();
  designer.layout[zoneKey] = (designer.layout[zoneKey] || []).filter(
    (item) => item.id !== blockId
  );
  if (designer.selectedBlockId === blockId) {
    designer.selectedBlockId = allDesignerBlocks()[0]?.id || "";
  }
}

async function previewDesigner(options = {}) {
  const { openModal = true } = options;
  error.value = "";
  try {
    const data = await previewReport(buildDesignerPreviewPayload());
    previewResult.value = buildResultCard({
      title: "模板预览已生成",
      description: "当前模板配置已通过后端预览接口生成打印效果。",
      statusText: "可预览",
      preview: data.preview,
      metrics: [{ label: "字段数", value: allDesignerBlocks().length }],
      items: [
        { label: "报表类型", value: reportTypeLabel(activeTemplateType.value) },
        { label: "模板名称", value: designer.templateName || "未命名模板" },
      ],
    });
    if (openModal) templatePreviewModal.visible = true;
    message.success("模板预览已生成");
  } catch (err) {
    error.value = pageErrorMessage(err);
  }
}

async function saveDesigner() {
  error.value = "";
  if (!canManageTemplates.value && !canDesignTemplates.value) {
    message.warning("当前账号无模板保存权限");
    return;
  }
  const templateName = String(designer.templateName || "").trim();
  if (!templateName) {
    message.warning("请输入模板名称");
    return;
  }
  const duplicated = templates.value.find(
    (item) =>
      item.templateName === templateName && String(item.id) !== String(designer.templateId || "")
  );
  if (duplicated) {
    message.warning("模板名称已存在，请调整后再保存");
    return;
  }
  try {
    const payload = {
      templateName,
      isDefault: 0,
      createUser: currentUser.value?.username || "admin",
      templateType: activeTemplateType.value,
      content: designerContent(),
    };
    if (designer.templateId) {
      await updateTemplate("report-center", designer.templateId, payload);
      message.success("模板已更新");
    } else {
      const created = await createTemplate("report-center", payload);
      designer.templateId = created.id;
      message.success("模板已保存");
      router.replace({
        path: "/reports/template-designer",
        query: {
          templateId: String(created.id),
          reportType: activeTemplateType.value,
        },
      });
    }
    await loadTemplates();
    await previewDesigner({ openModal: false });
  } catch (err) {
    error.value = pageErrorMessage(err);
  }
}

async function setDesignerDefault() {
  if (!canManageTemplates.value) {
    message.warning("当前账号无模板管理权限");
    return;
  }
  if (!designer.templateId) {
    await saveDesigner();
    if (!designer.templateId) return;
  }
  await makeDefault(designer.templateId);
}

function alignLabel(value) {
  return {
    left: "左对齐",
    center: "居中",
    right: "右对齐",
  }[value] || value || "-";
}

function printOrientationLabel(value) {
  return value === "landscape" ? "横向" : "纵向";
}

function logActionLabel(value) {
  return {
    query: "查询",
    export: "导出",
    print: "打印",
    templateCreate: "模板新建",
    templateUpdate: "模板更新",
    templateSetDefault: "设为默认",
    templateDelete: "模板删除",
  }[value] || value || "-";
}

function logActionColor(value) {
  return {
    query: "blue",
    export: "green",
    print: "purple",
    templateCreate: "cyan",
    templateUpdate: "gold",
    templateSetDefault: "geekblue",
    templateDelete: "red",
  }[value] || "default";
}

function operationResultLabel(value) {
  return {
    success: "成功",
    failed: "失败",
    error: "异常",
  }[value] || value || "成功";
}

function operationResultColor(value) {
  return {
    success: "green",
    failed: "red",
    error: "orange",
  }[value] || "default";
}

function drillTarget(record) {
  const orderNo = record.orderNo || record.relatedOrderNo || record.sourceOrderNo || record.targetOrderNo;
  const orderId = record.relatedOrderId || record.orderId || "";
  const orderType = normalizeOrderType(record.orderType || record.relatedOrderType || record.source);
  if ((!orderNo && !orderId) || !orderTypeRouteMap[orderType]) return null;
  return {
    orderNo,
    orderId,
    label: orderTypeRouteMap[orderType].label,
    path: orderTypeRouteMap[orderType].path,
  };
}

function openBusinessDocument(record) {
  const target = drillTarget(record);
  if (!target) return;
  message.info(`正在定位 ${target.label}：${target.orderNo || target.orderId}`);
  const query = {};
  if (target.orderNo) query.inspectOrderNo = target.orderNo;
  if (target.orderId) query.inspectOrderId = target.orderId;
  router.push({
    path: target.path,
    query,
  });
}

function openLogDetail(record) {
  previewResult.value = buildResultCard({
    title: "日志详情",
    description: `${logActionLabel(record.action)} / ${reportTypeLabel(record.reportType)}`,
    status: "info",
    statusText: "详情",
    items: [
      { label: "操作类型", value: logActionLabel(record.action) },
      { label: "报表类型", value: reportTypeLabel(record.reportType) },
      { label: "操作人", value: record.operateUser || "-" },
      { label: "IP 地址", value: formatIpAddress(record.ipAddress) },
      { label: "操作结果", value: operationResultLabel(record.operateResult) },
      { label: "操作时间", value: formatDateTime(record.operateTime) },
      {
        label: "明细",
        value: formatLogDetail(record.detail),
      },
    ],
  });
}

function stopAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function startAutoRefresh() {
  stopAutoRefresh();
  if (currentView.value !== "query") return;
  autoRefreshTimer = setInterval(() => {
    if (currentView.value === "query") {
      runQuery();
    }
  }, 5 * 60 * 1000);
}

async function loadReportPreferenceForCurrentType() {
  if (!currentUser.value?.id) {
    resetQueryFilters();
    return;
  }
  try {
    const data = await fetchReportPreference({
      userId: currentUser.value.id,
      reportType: form.reportType,
    });
    if (data?.filters) {
      applySavedFilters(data.filters);
      return;
    }
  } catch (err) {
    if (!isPermissionDenied(err)) {
      error.value = pageErrorMessage(err);
    }
  }
  resetQueryFilters();
}

async function syncPageByRoute() {
  const reportType = resolveRouteReportType();
  if (reportType && form.reportType !== reportType) {
    form.reportType = reportType;
  }
  clearIrrelevantReportFilters();

  if (currentView.value === "query") {
    await loadFilterOptions();
    await loadTemplates();
    await loadReportPreferenceForCurrentType();
    await runQuery();
    return;
  }

  if (currentView.value === "templates") {
    if (!templateFilters.reportType && normalizeReportType(route.query.reportType)) {
      templateFilters.reportType = normalizeReportType(route.query.reportType);
    }
    await loadTemplates();
    if (templateMode.value === "designer") {
      if (route.query.templateId) {
        loadDesignerTemplate(route.query.templateId);
      } else {
        resetDesigner(activeTemplateType.value);
      }
    } else {
      previewResult.value = null;
    }
    return;
  }

  if (currentView.value === "logs") {
    previewResult.value = null;
    await loadLogs();
  }
}

watch(
  () => [route.path, route.query.reportType, route.query.mode, route.query.templateId, currentUser.value?.id],
  () => {
    syncPageByRoute();
  },
  { immediate: true }
);

watch(
  currentView,
  () => {
    startAutoRefresh();
  },
  { immediate: true }
);

watch(
  () => form.reportType,
  () => {
    clearIrrelevantReportFilters();
    syncCurrentTemplateSelection();
    if (currentView.value === "templates" && templateMode.value === "designer" && !route.query.templateId) {
      resetDesigner(activeTemplateType.value);
    }
  }
);

watch(
  filteredRows,
  () => {
    tablePagination.current = 1;
  }
);

watch(
  filteredTemplates,
  () => {
    managerPagination.current = 1;
  }
);

watch(
  filteredLogs,
  () => {
    logPagination.current = 1;
  }
);

onBeforeUnmount(() => {
  stopAutoRefresh();
});
</script>
