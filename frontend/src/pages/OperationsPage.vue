<template>
  <div class="page-shell">
    <OperationsHeader
      v-if="showWorkbench"
      :stat-cards="statCards"
      :show-refresh="false"
      :show-create="false"
      :create-label="currentCreateLabel"
      @refresh="reloadCurrentView"
      @create="openCreate"
    />

    <a-alert
      v-if="error"
      type="error"
      show-icon
      :message="error"
      closable
      @close="error = ''"
    />

    <OperationsWorkbench
      v-if="showWorkbench"
      :tabs="tabs"
      :current-module="currentModule"
      :filters="filters"
      :query-fields="currentQueryFields"
      :table-columns="currentTableColumns"
      :action-actor="actionActor"
      :status-options="currentStatusOptions"
      :mode-options="currentModeOptions"
      :paged-orders="pagedOrders"
      :order-pagination="orderPagination"
      :loading-orders="loading.orders"
      :workflow-columns="workflowColumns"
      :workflow="workflow"
      :workflow-mode-options="workflowModeOptions"
      :workflow-approver-options="workflowApproverOptions"
      :logs="logs"
      :loading-logs="loading.logs"
      :route-summary="routeSummary"
      :selected-order-label="selectedOrderLabel"
      :selected-order-route-results="selectedOrderRouteResults"
      :selected-order-detail="selectedOrderDetail"
      :detail-summary-items="detailSummaryItems"
      :timeline-data="timelineData"
      :format-order-cell="formatOrderCell"
      :status-color="statusColor"
      :status-label="statusLabel"
      :status-tips="statusTips"
      :can-edit="canEditOrder"
      :can-submit="canSubmitOrder"
      :can-approve="canApproveOrder"
      :can-reject="canRejectOrder"
      :can-remove="canRemoveOrder"
      :approval-unavailable-tip="approvalUnavailableTip"
      :can-create="canManageCurrentModule"
      :create-label="currentCreateLabel"
      :can-export="canReadCurrentModule"
      :can-print="canReadCurrentModule"
      :can-download-template="canReadCurrentModule"
      :supports-template-design="currentModuleSupportsTemplateDesign && canManageCurrentModule"
      :can-manage-workflow="canManageWorkflowForCurrentModule"
      :can-view-logs="canReadCurrentModule"
      @switch-module="handleWorkbenchModuleChange"
      @query="loadOrders"
      @reset="resetFilters"
      @refresh="reloadCurrentView"
      @create="openCreate"
      @export="openExportDialog"
      @print="openPrintDialog"
      @download-template="downloadTemplateFile"
      @open-template-designer="openTemplateDesigner"
      @open-template-manager="openTemplateManager"
      @refresh-logs="loadLogs"
      @table-change="handleOrderTableChange"
      @edit="openEdit"
      @submit-order="submitOrder"
      @approve-order="approveOrder"
      @reject-order="rejectOrder"
      @timeline="showTimeline"
      @remove-order="removeOrder"
      @update-approvers="updateApprovers"
      @search-approvers="searchWorkflowApprovers"
      @add-workflow-node="addWorkflowNode"
      @remove-workflow-node="removeWorkflowNode"
      @save-workflow="saveWorkflow"
      @update:actionActor="setActionActor"
      @inspect-order="inspectOrder"
    />

    <WarehouseManagementSection
      v-if="showWarehouse"
      :current-view="currentWarehouseView"
      :monthly-form="monthlyForm"
      :warehouse-overview-filters="warehouseOverviewFilters"
      :warehouse-batch-form="warehouseBatchForm"
      :audit-form="auditForm"
      :warning-form="warningForm"
      :warning-filters="warningFilters"
      :warehouse-status-options="warehouseStatusOptions"
      :check-type-options="checkTypeOptions"
      :warning-status-options="warningStatusOptions"
      :warning-type-options="warningTypeOptions"
      :warehouse-options="warehouseOptions"
      :warehouse-rows="warehouseRows"
      :material-options="materialOptions"
      :material-category-options="materialCategoryOptions"
      :monthly-action-options="monthlyActionOptions"
      :warning-config-columns="warningConfigColumns"
      :paged-warning-configs="pagedWarningConfigs"
      :warning-config-pagination="warningConfigPagination"
      :loading="loading.warehouse"
      :monthly-records="filteredMonthlyRecords"
      :selected-monthly-record-ids="selectedMonthlyRecordIds"
      :warning-records="filteredWarningRecords"
      :selected-warning-record-ids="selectedWarningRecordIds"
      :selected-warning-config-ids="selectedWarningConfigIds"
      :selected-check-report-ids="selectedCheckReportIds"
      :check-reports="filteredCheckReports"
      :mode-label="modeLabel"
      :status-label="statusLabel"
      :warehouse-status-label="warehouseStatusLabel"
      :warehouse-status-color="warehouseStatusColor"
      :warning-type-label="warningTypeLabel"
      :can-manage-monthly="canManageMonthly"
      :can-reverse-monthly-action="canReverseMonthlyAction"
      :can-run-audit="canRunAudit"
      :can-config-warning="canConfigWarning"
      :can-scan-warning="canScanWarning"
      :can-handle-warning="canHandleWarning"
      :load-monthly-report-preview="loadWarehouseMonthlyReportPreview"
      @refresh="reloadCurrentView"
      @submit-monthly="submitMonthlyAction"
      @reset-monthly-form="resetMonthlyForm"
      @reset-warehouse-overview-filters="resetWarehouseOverviewFilters"
      @open-warehouse-view="openWarehouseView"
      @apply-batch-warning-config="applyBatchWarningConfig"
      @run-batch-warehouse-action="runBatchWarehouseAction"
      @run-check="runCheck"
      @open-issue="openAuditIssue"
      @run-warnings="runWarnings"
      @submit-warning-config="submitWarningConfig"
      @reset-warning-filters="resetWarningFilters"
      @warning-table-change="handleWarningConfigTableChange"
      @update:selected-monthly-record-ids="updateSelectedMonthlyRecordIds"
      @update:selected-warning-record-ids="updateSelectedWarningRecordIds"
      @update:selected-warning-config-ids="updateSelectedWarningConfigIds"
      @update:selected-check-report-ids="updateSelectedCheckReportIds"
      @remove-warning-config="removeWarningConfig"
      @remove-selected-warning-configs="removeSelectedWarningConfigs"
      @mark-warning-handled="markWarningHandled"
      @mark-selected-warning-handled="markSelectedWarningsHandled"
      @remove-warning-record="removeWarningRecord"
      @remove-selected-warning-records="removeSelectedWarningRecords"
      @print-monthly-report="openMonthlyPrintDialog"
      @download-monthly-report="downloadWarehouseMonthlyReport"
      @print-check-report="openCheckPrintDialog"
      @print-warning-report="openWarningPrintDialog"
    />

    <OrderEditorModal
      :state="modal"
      :error-message="modalError"
      :required-field-keys="currentRequiredFieldKeys"
      :required-line-keys="currentRequiredLineKeys"
      :current-label="currentLabel"
      :current-mode-options="currentModeOptions"
      :primary-field-label="primaryFieldLabel"
      :primary-field-key="primaryFieldKey"
      :secondary-field-label="secondaryFieldLabel"
      :secondary-field-key="secondaryFieldKey"
      :date-field-label="dateFieldLabel"
      :date-field-key="dateFieldKey"
      :contact-field-label="contactFieldLabel"
      :contact-field-key="contactFieldKey"
      :reason-field-label="reasonFieldLabel"
      :reason-field-key="reasonFieldKey"
      :extra-fields="currentExtraFields"
      :related-fields="currentRelatedFields"
      :uses-supplier="usesSupplier"
      :uses-warehouse="usesWarehouse"
      :warehouse-options="warehouseOptions"
      :supplier-options="supplierOptions"
      :material-options="editorMaterialOptions"
      :material-select-disabled="materialSelectDisabled"
      :field-options="editorFieldOptions"
      :line-columns="currentLineColumns"
      :line-rows="lineRows"
      :line-quantity-key="lineQuantityKey"
      :line-price-key="linePriceKey"
      :line-amount-key="lineAmountKey"
      :line-material-text="lineMaterialText"
      @submit="submitModal"
      @submit-and-submit="submitModalAndSubmit"
      @close="closeOrderEditor"
      @sync-supplier-contact="syncSupplierContact"
      @sync-line-material="syncLineMaterial"
      @recalculate-line="recalculateLine"
      @remove-line="removeLine"
      @add-line="addLine"
      @field-change="handleEditorFieldChange"
    />
    <a-modal
      :open="exportDialog.visible"
      title="导出设置"
      destroy-on-close
      @update:open="(open) => { if (!open) exportDialog.visible = false; }"
      @ok="confirmExport"
    >
      <a-form layout="vertical">
        <a-form-item label="导出格式">
          <a-radio-group v-model:value="exportDialog.format">
            <a-radio-button value="excel">Excel</a-radio-button>
            <a-radio-button value="pdf">PDF</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="导出范围">
          <a-radio-group v-model:value="exportDialog.scope">
            <a-radio value="all">全部数据</a-radio>
            <a-radio value="currentPage">当前页数据</a-radio>
          </a-radio-group>
        </a-form-item>
      </a-form>
    </a-modal>

    <a-drawer v-model:open="templateDrawer.visible" title="业务作业打印模板设计器" width="1220" destroy-on-close>
      <div class="master-template-layout">
        <div class="master-template-layout__sidebar">
          <div class="master-template-panel">
            <strong>模板列表</strong>
            <a-select
              v-model:value="templateDrawer.templateId"
              allow-clear
              class="master-template-select"
              style="margin-top: 12px"
              :options="templateOptions"
              :popup-match-select-width="320"
              @change="loadSelectedTemplate"
            >
              <template #option="{ label }">
                <a-tooltip :title="label">
                  <span class="master-template-option-label">{{ label }}</span>
                </a-tooltip>
              </template>
            </a-select>
            <a-input
              v-model:value="templateDrawer.templateName"
              class="master-template-name-input"
              style="margin-top: 12px"
              placeholder="请输入模板名称"
              :title="templateDrawer.templateName"
            />
          </div>
          <div class="master-template-panel">
            <strong>字段面板</strong>
            <div class="master-template-fields master-template-fields--stack">
              <button
                v-for="field in templateFields"
                :key="field.key"
                type="button"
                class="master-template-palette"
                draggable="true"
                @click="appendTemplateField(field)"
                @dragstart="handlePaletteDragStart(field)"
                @dragend="clearTemplateDragState"
              >
                <strong>{{ field.label }}</strong>
              </button>
            </div>
          </div>
        </div>

        <div class="master-template-layout__canvas">
          <div class="master-template-panel">
            <div class="master-template-canvas__toolbar">
              <div>
                <strong>拖拽画布</strong>
              </div>
              <a-space>
                <a-button size="small" @click="previewTemplate">预览提示</a-button>
                <a-button size="small" danger :disabled="!selectedTemplateBlock" @click="removeTemplateField">删除字段</a-button>
              </a-space>
            </div>
            <div class="master-template-canvas" @dragover.prevent @drop.prevent="handleTemplateDrop(templateDrawer.blocks.length)">
              <div class="master-template-drop-slot" :class="{ 'is-active': templateDrawer.dropIndex === 0 }" @dragover.prevent="setTemplateDropIndex(0)" @dragleave="clearTemplateDropIndex(0)" @drop.prevent="handleTemplateDrop(0)">
                <span>{{ templateDrawer.blocks.length ? '拖到这里插入到顶部' : '拖拽字段到这里开始设计' }}</span>
              </div>
              <template v-for="(block, index) in templateDrawer.blocks" :key="block.id">
                <div class="master-template-block" :class="{ 'is-active': block.id === templateDrawer.selectedBlockId }" draggable="true" @click="templateDrawer.selectedBlockId = block.id" @dragstart="handleBlockDragStart(block.id)" @dragend="clearTemplateDragState">
                  <div class="master-template-block__meta">
                    <strong>{{ block.label }}</strong>
                    <span>{{ block.bold ? '加粗' : '常规' }}</span>
                  </div>
                  <div class="master-template-block__config">
                    <span>{{ templateAlignLabel(block.align) }}</span>
                    <span>{{ block.fontSize }}px</span>
                  </div>
                </div>
                <div class="master-template-drop-slot" :class="{ 'is-active': templateDrawer.dropIndex === index + 1 }" @dragover.prevent="setTemplateDropIndex(index + 1)" @dragleave="clearTemplateDropIndex(index + 1)" @drop.prevent="handleTemplateDrop(index + 1)">
                  <span>拖到这里继续插入</span>
                </div>
              </template>
              <a-empty v-if="!templateDrawer.blocks.length" description="当前模板还没有字段，先从左侧拖入需要展示的字段。" />
            </div>
          </div>
        </div>

        <div class="master-template-layout__props">
          <div class="master-template-panel">
            <strong>模板配置</strong>
            <a-form layout="vertical" style="margin-top: 12px">
              <a-form-item label="页面标题"><a-input v-model:value="templateDrawer.pageTitle" /></a-form-item>
              <a-form-item label="页脚备注"><a-textarea v-model:value="templateDrawer.footerNote" :rows="4" /></a-form-item>
            </a-form>
          </div>
          <div v-if="selectedTemplateBlock" class="master-template-panel">
            <strong>字段配置</strong>
            <a-form layout="vertical" style="margin-top: 12px">
              <a-form-item label="显示名称"><a-input v-model:value="selectedTemplateBlock.label" /></a-form-item>
              <a-form-item label="对齐方式"><a-select v-model:value="selectedTemplateBlock.align" :options="templateAlignOptions" /></a-form-item>
              <a-form-item label="显示宽度"><a-input v-model:value="selectedTemplateBlock.width" /></a-form-item>
              <a-form-item label="字号"><a-input-number v-model:value="selectedTemplateBlock.fontSize" :min="12" :max="32" style="width: 100%" /></a-form-item>
              <a-form-item label="字重"><a-select v-model:value="selectedTemplateBlock.bold" :options="templateBoldOptions" /></a-form-item>
            </a-form>
          </div>
          <div class="master-template-panel">
            <div class="master-detail-list" style="margin-top: 12px">
              <div v-for="preview in templatePreviewEntries" :key="preview.label" class="master-detail-item">
                <span>{{ preview.label }}</span>
                <strong>{{ preview.value }}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <a-space>
          <a-button @click="templateDrawer.visible = false">关闭</a-button>
          <a-button :disabled="!templateDrawer.templateId" @click="setTemplateDefault">设为默认</a-button>
          <a-button type="primary" @click="saveTemplate">保存模板</a-button>
        </a-space>
      </template>
    </a-drawer>

    <UnifiedPrintDialog
      :open="unifiedPrintDialog.visible"
      :title="unifiedPrintDialog.title"
      :module-key="unifiedPrintDialog.moduleKey"
      :load-templates="unifiedPrintDialog.loadTemplates"
      :build-payload="unifiedPrintDialog.buildPayload"
      @update:open="handleUnifiedPrintDialogChange"
      @closed="resetUnifiedPrintDialog"
    />
  </div>
</template>

<script setup>
import { computed, h, nextTick, onMounted, reactive, ref, watch } from "vue";
import { Input, message, Modal } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import OperationsHeader from "../components/operations/OperationsHeader.vue";
import OperationsWorkbench from "../components/operations/OperationsWorkbench.vue";
import OrderEditorModal from "../components/operations/OrderEditorModal.vue";
import UnifiedPrintDialog from "../components/print/UnifiedPrintDialog.vue";
import WarehouseManagementSection from "../components/operations/WarehouseManagementSection.vue";
import { useAuth } from "../composables/useAuth";
import { businessModulePermissions } from "../config/businessPermissions";
import { formatDate, formatDateTime } from "../utils/date";
import { DICTIONARY_TYPES, buildDictionaryOptionMap } from "../utils/dictionaryOptions";
import {
  approveBusinessOrder,
  createBusinessPrintTemplate,
  createBusinessOrder,
  deleteBusinessOrder,
  deleteWarningConfig,
  deleteWarningRecord,
  downloadBusinessTemplate,
  downloadMonthlyReport,
  exportBusinessOrders,
  fetchBusinessLogs,
  fetchBusinessOrderDetail,
  fetchBusinessOrders,
  fetchBusinessOverview,
  fetchBusinessPrintTemplates,
  fetchMonthlyReportPreview,
  fetchBusinessTimeline,
  fetchBusinessWorkflow,
  fetchCheckReports,
  fetchCurrentStock,
  fetchWarehouseStockMaterials,
  fetchMonthlyRecords,
  fetchWorkflowApprovers,
  fetchWarningConfigs,
  fetchWarningRecords,
  handleWarningRecord,
  rejectBusinessOrder,
  runMonthlyAction,
  runOneClickCheck,
  runWarningScan,
  saveBusinessWorkflow,
  saveWarningConfig,
  setDefaultBusinessPrintTemplate,
  submitBusinessOrder,
  updateBusinessPrintTemplate,
  updateBusinessOrder,
} from "../api/business";
import { warehousePermissions } from "../config/warehousePermissions";

const route = useRoute();
const router = useRouter();
const { currentUser, hasPermission, isSuperAdmin } = useAuth();
const canManageMonthly = computed(() => hasPermission(warehousePermissions.monthlyManage));
const canReverseMonthlyAction = computed(() =>
  isSuperAdmin.value && hasPermission(warehousePermissions.monthlyReverse)
);
const canRunAudit = computed(() => hasPermission(warehousePermissions.auditRun));
const canConfigWarning = computed(() => hasPermission(warehousePermissions.warningConfig));
const canScanWarning = computed(() => hasPermission(warehousePermissions.warningScan));
const canHandleWarning = computed(() => hasPermission(warehousePermissions.warningHandle));

const routeModuleMap = {
  "/operations/purchase-orders": "purchase",
  "/operations/requisitions": "requisition",
  "/operations/stock-in": "stockIn",
  "/operations/stock-out": "stockOut",
  "/operations/stock-check": "stockCheck",
  "/operations/return-orders": "returnOrder",
  "/operations/loss-orders": "lossOrder",
  "/operations/overflow-orders": "overflowOrder",
};

const moduleRouteMap = {
  purchase: "/operations/purchase-orders",
  requisition: "/operations/requisitions",
  stockIn: "/operations/stock-in",
  stockOut: "/operations/stock-out",
  stockCheck: "/operations/stock-check",
  returnOrder: "/operations/return-orders",
  lossOrder: "/operations/loss-orders",
  overflowOrder: "/operations/overflow-orders",
};

const businessTemplateConfigs = {
  purchase: { templateType: "operation-purchase", label: "采购订单打印模板" },
  requisition: { templateType: "operation-requisition", label: "科室请领打印模板" },
  stockIn: { templateType: "operation-stock-in", label: "一级库入库打印模板" },
  stockOut: { templateType: "operation-stock-out", label: "一级库出库打印模板" },
  stockCheck: { templateType: "operation-stock-check", label: "一级库盘点打印模板" },
  returnOrder: { templateType: "operation-return", label: "一级库退货打印模板" },
  lossOrder: { templateType: "operation-loss", label: "一级库报损打印模板" },
  overflowOrder: { templateType: "operation-overflow", label: "一级库报溢打印模板" },
};

const warehousePaths = [
  "/warehouse/overview",
  "/warehouse/monthly-closing",
  "/warehouse/audit",
  "/warehouse/inventory-alerts",
];
const warehouseViewMap = {
  "/warehouse/overview": "overview",
  "/warehouse/monthly-closing": "monthly",
  "/warehouse/audit": "audit",
  "/warehouse/inventory-alerts": "alerts",
};

const tabs = [
  { key: "purchase", label: "采购订单" },
  { key: "requisition", label: "科室请领" },
  { key: "stockIn", label: "一级库入库" },
  { key: "stockOut", label: "一级库出库" },
  { key: "stockCheck", label: "一级库盘点" },
  { key: "returnOrder", label: "一级库退货" },
  { key: "lossOrder", label: "一级库报损" },
  { key: "overflowOrder", label: "一级库报溢" },
];

const filterDefaults = {
  keyword: "",
  status: undefined,
  mode: undefined,
  startDate: "",
  endDate: "",
  purchaseDept: "",
  requestDept: "",
  useDept: "",
  supplierCode: undefined,
  warehouseCode: undefined,
  requisitionType: "",
  outboundType: "",
  relatedNo: "",
  deliveryNo: "",
  requestUser: "",
  storekeeper: "",
  checker: "",
  returnPerson: "",
  lossPerson: "",
  overflowPerson: "",
};
const MY_APPROVAL_STATUS = "__my_approval__";

const statusOptions = [
  { label: "待我审批", value: MY_APPROVAL_STATUS },
  { label: "草稿", value: "draft" },
  { label: "审核中", value: "approving" },
  { label: "已审核", value: "approved" },
  { label: "驳回", value: "rejected" },
  { label: "已完成", value: "completed" },
  { label: "已取消", value: "cancelled" },
  { label: "库存同步异常", value: "inventorySyncError" },
];

const stockCheckStatusOptions = [
  { label: "待我审批", value: MY_APPROVAL_STATUS },
  { label: "草稿", value: "draft" },
  { label: "已盘点待审核", value: "approving" },
  { label: "已审核", value: "approved" },
  { label: "驳回", value: "rejected" },
  { label: "已取消", value: "cancelled" },
  { label: "库存同步异常", value: "inventorySyncError" },
];

const currentStatusOptions = computed(() =>
  currentModule.value === "stockCheck" ? stockCheckStatusOptions : statusOptions
);

const workflowModeOptions = [
  { label: "串行/或签", value: "serial" },
  { label: "并行/会签", value: "parallel" },
];

const monthlyActionOptions = [
  { label: "预月结", value: "preClose" },
  { label: "取消预月结", value: "cancelPreClose" },
  { label: "正式月结", value: "close" },
  { label: "反月结", value: "reverse" },
  { label: "暂封", value: "seal" },
  { label: "解除暂封", value: "unseal" },
];
const monthlyPermissionActions = new Set(["preClose", "cancelPreClose", "close", "reverse"]);

const workflowColumns = [
  { title: "节点", key: "node", width: 80 },
  { title: "名称", key: "name", width: 180 },
  { title: "审批人", key: "approvers", width: 280 },
  { title: "模式", key: "mode", width: 140 },
  { title: "时限(h)", key: "approvalTimeLimit", width: 120 },
  { title: "操作", key: "actions", width: 90 },
];

const warningConfigColumns = [
  { title: "物资", dataIndex: "materialCode", key: "materialCode" },
  { title: "库房", dataIndex: "warehouseCode", key: "warehouseCode" },
  { title: "下限", key: "minQty", width: 100 },
  { title: "上限", key: "maxQty", width: 100 },
  { title: "操作", key: "actions", width: 90 },
];

const baseLineColumns = [
  { title: "物资", key: "materialCode", width: 220 },
  { title: "规格", key: "specification", width: 140 },
  { title: "单位", key: "unit", width: 90 },
  { title: "数量", key: "quantity", width: 120 },
  { title: "单价", key: "price", width: 120 },
  { title: "金额", key: "amount", width: 120 },
  { title: "备注", key: "remark" },
  { title: "操作", key: "actions", width: 80 },
];

const purchaseReferenceLineColumns = [
  { title: "物资", key: "materialCode", width: 220 },
  { title: "规格", key: "specification", width: 140 },
  { title: "单位", key: "unit", width: 90 },
  { title: "需求数量", key: "requestedQuantity", width: 120 },
  { title: "采购数量", key: "quantity", width: 120 },
  { title: "单价", key: "price", width: 120 },
  { title: "金额", key: "amount", width: 120 },
  { title: "备注", key: "remark" },
  { title: "操作", key: "actions", width: 80 },
];

const stockCheckLineColumns = [
  { title: "物资", key: "materialCode", width: 220 },
  { title: "规格", key: "specification", width: 140 },
  { title: "单位", key: "unit", width: 90 },
  { title: "账面数量", key: "bookQuantity", width: 110 },
  { title: "实盘数量", key: "quantity", width: 110 },
  { title: "实盘单价", key: "price", width: 110 },
  { title: "实盘金额", key: "amount", width: 120 },
  { title: "差异数量", key: "diffQuantity", width: 110 },
  { title: "备注", key: "remark" },
  { title: "操作", key: "actions", width: 80 },
];

const inventoryLineColumns = [
  { title: "物资", key: "materialCode", width: 220 },
  { title: "规格", key: "specification", width: 140 },
  { title: "单位", key: "unit", width: 90 },
  { title: "当前库存", key: "stockQuantity", width: 110 },
  { title: "数量", key: "quantity", width: 120 },
  { title: "单价", key: "price", width: 120 },
  { title: "金额", key: "amount", width: 120 },
  { title: "备注", key: "remark" },
  { title: "操作", key: "actions", width: 80 },
];

const moduleConfigs = {
  purchase: {
    primary: ["采购部门", "purchaseDept"],
    secondary: ["采购人员", "purchaseUser"],
    date: ["到货截止日期", "arrivalDeadline"],
    supplier: true,
    contact: ["联系方式", "contactInfo"],
    requiredFields: ["mode", "purchaseDept", "purchaseUser", "supplierCode", "contactInfo", "arrivalDeadline"],
    extraFields: [],
    relatedFields: (form) => (form.mode === "fromRequisition" ? [{ label: "关联请领单号", key: "relatedRequisitionNo" }] : []),
  },
  requisition: {
    primary: ["申请部门", "requestDept"],
    secondary: ["申请人", "requestUser"],
    date: ["申请日期", "requestTime"],
    extraFields: [
      { label: "请领类型", key: "requisitionType" },
      { label: "上级库房", key: "parentWarehouse" },
    ],
    requiredFields: ["mode", "requisitionType", "requestDept", "parentWarehouse", "requestUser", "requestTime"],
    relatedFields: (form) => (["clone", "fromHistory"].includes(form.mode) ? [{ label: "关联历史单号", key: "relatedHistoryNo" }] : []),
  },
  stockIn: {
    primary: ["采购部门", "purchaseDept"],
    secondary: ["库管员", "storekeeper"],
    date: ["入库日期", "inboundTime"],
    supplier: true,
    warehouse: true,
    contact: ["收货人", "receiver"],
    extraFields: [
      { label: "采购员", key: "purchaser" },
      { label: "送货单号", key: "deliveryNo" },
    ],
    requiredFields: ["mode", "purchaseDept", "storekeeper", "purchaser", "supplierCode", "warehouseCode", "inboundTime"],
    relatedFields: (form) => (form.mode === "fromPurchase" ? [{ label: "关联采购单号", key: "relatedPurchaseNo" }] : []),
  },
  stockOut: {
    primary: ["领用部门", "useDept"],
    secondary: ["领用人", "useUser"],
    date: ["出库日期", "outboundTime"],
    warehouse: true,
    extraFields: [{ label: "出库方式", key: "outboundType" }],
    requiredFields: ["mode", "outboundType", "useDept", "useUser", "warehouseCode", "outboundTime"],
    relatedFields: (form) => {
      if (form.mode === "fromStockIn") return [{ label: "关联入库单号", key: "relatedStockInNo" }];
      if (form.mode === "fromRequisition") return [{ label: "关联请领单号", key: "relatedRequisitionNo" }];
      return [];
    },
  },
  stockCheck: {
    primary: ["盘点人", "checker"],
    secondary: ["盘点编号", "checkNo"],
    date: ["盘点日期", "checkDate"],
    warehouse: true,
    requiredFields: ["warehouseCode", "checker", "checkDate"],
    extraFields: [],
    relatedFields: [],
  },
  returnOrder: {
    primary: ["采购部门", "purchaseDept"],
    secondary: ["退货人", "returnPerson"],
    date: ["退货日期", "returnDate"],
    supplier: true,
    warehouse: true,
    extraFields: [{ label: "退货单号", key: "returnNo" }],
    requiredFields: ["mode", "purchaseDept", "returnPerson", "supplierCode", "warehouseCode", "returnDate"],
    relatedFields: (form) => (form.mode === "fromStockIn" ? [{ label: "关联入库单号", key: "relatedStockInNo" }] : []),
  },
  lossOrder: {
    primary: ["报损人", "lossPerson"],
    secondary: ["报损编号", "lossNo"],
    date: ["报损日期", "lossDate"],
    reason: ["报损原因", "reason"],
    warehouse: true,
    requiredFields: ["warehouseCode", "lossPerson", "lossDate", "reason"],
    extraFields: [],
    relatedFields: [],
  },
  overflowOrder: {
    primary: ["报溢人", "overflowPerson"],
    secondary: ["报溢编号", "overflowNo"],
    date: ["报溢日期", "overflowDate"],
    reason: ["报溢原因", "reason"],
    warehouse: true,
    requiredFields: ["warehouseCode", "overflowPerson", "overflowDate", "reason"],
    extraFields: [],
    relatedFields: [],
  },
};

const currentStockModuleKeys = new Set(["stockOut", "stockCheck", "returnOrder", "lossOrder", "overflowOrder"]);
const warehouseScopedMaterialModuleKeys = new Set(["stockOut", "stockCheck", "returnOrder", "lossOrder", "overflowOrder"]);

const currentModule = ref("purchase");
const filters = reactive({ ...filterDefaults });
const actionActor = ref("");
const timelineData = ref(null);
const error = ref("");

const loading = reactive({ orders: false, logs: false, warehouse: false });

const overview = reactive({
  materials: [],
  suppliers: [],
  warehouses: [],
  users: [],
  organizations: [],
  dictionaries: [],
  stats: {
    purchaseCount: 0,
    requisitionCount: 0,
    stockInCount: 0,
    stockOutCount: 0,
    stockCheckCount: 0,
    returnCount: 0,
    lossCount: 0,
    overflowCount: 0,
    warningCount: 0,
  },
});

const orders = ref([]);
const purchaseReferenceOrders = ref([]);
const requisitionReferenceOrders = ref([]);
const stockInReferenceOrders = ref([]);
const logs = ref([]);
const currentStockCache = reactive({});
const warehouseStockMaterialCache = reactive({});
const workflow = ref([]);
const workflowApprovers = ref([]);
const warningConfigs = ref([]);
const warningRecords = ref([]);
const monthlyRecords = ref([]);
const checkReports = ref([]);
const selectedOrderDetail = ref(null);

const orderPagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });
const warningConfigPagination = reactive({ current: 1, pageSize: 5, total: 0, showSizeChanger: true });

const modal = reactive({ visible: false, mode: "create", editId: null, form: {} });
const modalError = ref("");
const exportDialog = reactive({ visible: false, format: "excel", scope: "all" });
const templateDrawer = reactive({
  visible: false,
  templateId: undefined,
  templateName: "",
  pageTitle: "",
  footerNote: "",
  templates: [],
  blocks: [],
  selectedBlockId: undefined,
  dragging: null,
  dropIndex: null,
});
const unifiedPrintDialog = reactive({
  visible: false,
  title: "统一打印",
  moduleKey: "",
  loadTemplates: null,
  buildPayload: null,
});
const selectedMonthlyRecordIds = ref([]);
const selectedCheckReportIds = ref([]);
const selectedWarningRecordIds = ref([]);
const selectedWarningConfigIds = ref([]);
const templateAlignOptions = [{ label: "左对齐", value: "left" }, { label: "居中", value: "center" }, { label: "右对齐", value: "right" }];
const templateBoldOptions = [{ label: "常规", value: false }, { label: "加粗", value: true }];

const monthlyForm = reactive({
  warehouseCode: undefined,
  action: "preClose",
  month: new Date().toISOString().slice(0, 7),
  remark: "",
  sealUntil: "",
});

const warehouseOverviewFilters = reactive({
  warehouseCode: undefined,
  keyword: "",
  status: undefined,
  startDate: "",
  endDate: "",
});

const warehouseBatchForm = reactive({
  warehouseCodes: [],
  action: "seal",
  targetType: "material",
  materialCode: undefined,
  materialCategory: undefined,
  minQty: 10,
  maxQty: 100,
});

const auditForm = reactive({
  warehouseCode: undefined,
  month: new Date().toISOString().slice(0, 7),
  scope: "all",
  checkType: "one-click-check",
});

const warningForm = reactive({
  warehouseCode: undefined,
  materialCode: undefined,
  minQty: 10,
  maxQty: 100,
});

const warningFilters = reactive({
  activeTab: "records",
  keyword: "",
  status: undefined,
  warehouseCode: undefined,
  warningType: undefined,
});

const supplierLookup = computed(() =>
  Object.fromEntries((overview.suppliers || []).map((item) => [item.code, item]))
);
const materialLookup = computed(() => {
  const entries = [];
  (overview.materials || []).forEach((item) => {
    entries.push([item.code, item]);
    const trimmedCode = String(item.code || "").trim();
    if (trimmedCode) entries.push([trimmedCode, { ...item, code: trimmedCode }]);
  });
  return Object.fromEntries(entries);
});
const currentConfig = computed(() => moduleConfigs[currentModule.value] || {});
const currentTemplateConfig = computed(() => businessTemplateConfigs[currentModule.value] || null);
const currentBusinessTemplateType = computed(() => currentTemplateConfig.value?.templateType || currentModule.value);
const currentModuleSupportsTemplateDesign = computed(() => !!currentTemplateConfig.value);
const currentModulePermission = computed(() => businessModulePermissions[currentModule.value] || {});
const canReadCurrentModule = computed(() =>
  Object.values(currentModulePermission.value).some((code) => hasPermission(code))
);
const canManageCurrentModule = computed(() =>
  Boolean(currentModulePermission.value.manage && hasPermission(currentModulePermission.value.manage))
);
const canApproveCurrentModule = computed(() =>
  Boolean(currentModulePermission.value.approve && hasPermission(currentModulePermission.value.approve))
);
const canManageWorkflowForCurrentModule = computed(() =>
  Boolean(currentModulePermission.value.workflow && hasPermission(currentModulePermission.value.workflow))
);
const currentUsername = computed(() => currentUser.value?.username || "");
const workflowApproverOptions = computed(() => {
  const options = new Map();
  workflowApprovers.value.forEach((user) => {
    const value = user.value || user.username;
    if (!value) return;
    options.set(value, {
      value,
      label: user.label || `${user.realName || value} / ${value}${user.orgName ? ` / ${user.orgName}` : ""}`,
    });
  });
  workflow.value.forEach((node) => {
    normalizeApproverSelection(node).forEach((username) => {
      if (!options.has(username)) options.set(username, { value: username, label: username });
    });
  });
  return Array.from(options.values());
});
const currentLabel = computed(() => tabs.find((item) => item.key === currentModule.value)?.label || "");
const showWarehouse = computed(() => warehousePaths.includes(route.path));
const showWorkbench = computed(() => !showWarehouse.value);

const statCards = computed(() => [
  { label: "采购订单", value: overview.stats.purchaseCount, note: "采购模块单据量" },
  { label: "科室请领", value: overview.stats.requisitionCount, note: "请领业务流转量" },
  { label: "入库 / 出库", value: `${overview.stats.stockInCount} / ${overview.stats.stockOutCount}`, note: "库存流转概览" },
  { label: "盘点 / 预警", value: `${overview.stats.stockCheckCount} / ${overview.stats.warningCount}`, note: "盘点与预警任务" },
]);

const currentCreateLabel = computed(() => `${currentLabel.value || "业务作业"}新增`);
const currentWarehouseView = computed(() => warehouseViewMap[route.path] || "overview");
const warehouseStatusOptions = [
  { label: "未月结", value: "unclosed" },
  { label: "预月结", value: "preClosed" },
  { label: "已月结", value: "closed" },
  { label: "暂封", value: "sealed" },
];
const checkTypeOptions = [
  { label: "一键核查", value: "one-click-check" },
  { label: "未完成业务核查", value: "pending-business" },
  { label: "数据质量核查", value: "data-quality" },
];
const warningStatusOptions = [
  { label: "待处理", value: "open" },
  { label: "已处理", value: "handled" },
];
const warningTypeOptions = [
  { label: "低库存", value: "low" },
  { label: "超上限", value: "high" },
];
const fallbackRequisitionTypeOptions = [
  { label: "备货物资", value: "备货物资" },
  { label: "库存充足物资", value: "库存充足物资" },
  { label: "非备货物资", value: "非备货物资" },
];
const businessDictionaryOptions = computed(() =>
  buildDictionaryOptionMap(
    overview.dictionaries,
    { requisitionTypeOptions: DICTIONARY_TYPES.requisitionType },
    { requisitionTypeOptions: fallbackRequisitionTypeOptions }
  )
);
const requisitionTypeOptions = computed(() => businessDictionaryOptions.value.requisitionTypeOptions);
const outboundTypeOptions = [
  { label: "科室领用", value: "科室领用" },
  { label: "参照请领", value: "参照请领" },
  { label: "参照入库", value: "参照入库" },
];
const warehouseOptions = computed(() =>
  (overview.warehouses || [])
    .filter(isEnabledRecord)
    .map((item) => ({
      label: `${item.code} / ${item.name}`,
      value: item.code,
      receiveConfirmFlag: item.receiveConfirmFlag,
      monthlyAuthFlag: item.monthlyAuthFlag,
      unfinishedRestrictFlag: item.unfinishedRestrictFlag,
      userPermissionFlag: item.userPermissionFlag,
    }))
);
const activeWarehouseCodeSet = computed(
  () => new Set(warehouseOptions.value.map((item) => item.value).filter(Boolean))
);
function isEnabledRecord(item) {
  return Number(item?.enabled ?? item?.status ?? 1) === 1;
}

function isActiveWarehouseCode(code, allowEmpty = false) {
  const value = String(code || "").trim();
  if (!value) return allowEmpty;
  return activeWarehouseCodeSet.value.has(value);
}

const supplierOptions = computed(() =>
  (overview.suppliers || [])
    .filter(isEnabledRecord)
    .map((item) => ({ label: `${item.code} / ${item.name}`, value: item.code }))
);
const materialOptions = computed(() =>
  (overview.materials || [])
    .filter(isEnabledRecord)
    .map((item) => {
      const code = String(item.code || "").trim();
      return { label: `${item.name} / ${code}`, value: code };
    })
);

function clearStockCaches() {
  Object.keys(currentStockCache).forEach((key) => delete currentStockCache[key]);
  Object.keys(warehouseStockMaterialCache).forEach((key) => delete warehouseStockMaterialCache[key]);
}

function materialOptionLabel(item, currentQty = null) {
  const base = `${item.name || item.materialName || "-"} / ${item.code || item.materialCode || "-"}`;
  return currentQty == null ? base : `${base} / 库存 ${currentQty}`;
}

function selectedLineMaterialCodes() {
  return new Set((modal.form?.lines || []).map((line) => line?.materialCode).filter(Boolean));
}

const editorMaterialOptions = computed(() => {
  if (!warehouseScopedMaterialModuleKeys.has(currentModule.value)) return materialOptions.value;
  const warehouseCode = modal.form?.warehouseCode;
  if (!warehouseCode) return [];

  const rows = warehouseStockMaterialCache[warehouseCode] || [];
  const selectedCodes = selectedLineMaterialCodes();
  const optionMap = new Map();

  rows.forEach((item) => {
    optionMap.set(item.materialCode, {
      label: materialOptionLabel(item, item.currentQty),
      value: item.materialCode,
      currentQty: item.currentQty,
    });
  });

  selectedCodes.forEach((code) => {
    if (optionMap.has(code)) return;
    const material = materialLookup.value[code];
    if (!material || !isEnabledRecord(material)) return;
    optionMap.set(code, { label: materialOptionLabel(material), value: code });
  });

  return Array.from(optionMap.values());
});
const activeUserOptions = computed(() =>
  (overview.users || [])
    .filter((item) => Number(item.status ?? 1) === 1)
    .map((item) => ({
      label: `${item.realName || item.username} / ${item.username}${item.orgName ? ` / ${item.orgName}` : ""}`,
      value: item.realName || item.username,
      roleNames: item.roleNames || [],
    }))
);
function roleMatchedUserOptions(keywords) {
  const matched = activeUserOptions.value.filter((item) =>
    (item.roleNames || []).some((roleName) => keywords.some((keyword) => String(roleName || "").includes(keyword)))
  );
  return matched.length ? matched : activeUserOptions.value;
}

const storekeeperOptions = computed(() => roleMatchedUserOptions(["库管"]));
const purchaserOptions = computed(() => roleMatchedUserOptions(["采购"]));
const receiverOptions = computed(() => activeUserOptions.value);
const departmentOptions = computed(() =>
  (overview.organizations || []).map((item) => ({
    label: `${item.orgName}${item.orgCode ? ` / ${item.orgCode}` : ""}`,
    value: item.orgName,
  }))
);
function canReferencePurchaseOrder(order) {
  return ["approved", "completed"].includes(String(order?.status || ""));
}

const purchaseOrderOptions = computed(() =>
  (purchaseReferenceOrders.value || [])
    .filter(canReferencePurchaseOrder)
    .map((item) => ({
      label: `${item.orderNo} / ${item.purchaseDept || "-"} / ${supplierLabel(item.supplierCode)}`,
      value: item.orderNo,
    }))
);
function canReferenceRequisition(order) {
  return order?.orderNo && !["completed", "cancelled"].includes(String(order?.status || ""));
}

const requisitionOrderOptions = computed(() =>
  (requisitionReferenceOrders.value || [])
    .filter(canReferenceRequisition)
    .map((item) => ({
      label: `${item.orderNo} / ${item.requestDept || "-"} / ${item.requestUser || "-"}`,
      value: item.orderNo,
    }))
);
const requisitionHistoryOrderOptions = computed(() =>
  (requisitionReferenceOrders.value || [])
    .filter((item) => item?.orderNo && item.status !== "cancelled")
    .map((item) => ({
      label: `${item.orderNo} / ${item.requestDept || "-"} / ${item.requestUser || "-"}`,
      value: item.orderNo,
    }))
);
function canReferenceStockIn(order) {
  return (
    order?.orderNo &&
    ["approved", "completed"].includes(String(order?.status || "")) &&
    warehouseOptions.value.some((item) => item.value === order.warehouseCode)
  );
}

const stockInOrderOptions = computed(() =>
  (stockInReferenceOrders.value || [])
    .filter(canReferenceStockIn)
    .map((item) => ({
      label: `${item.orderNo} / ${item.warehouseCode || "-"} / ${item.inboundTime || "-"}`,
      value: item.orderNo,
    }))
);
const editorFieldOptions = computed(() => {
  if (currentModule.value === "purchase") {
    return {
      purchaseDept: { options: departmentOptions.value, showSearch: true },
      purchaseUser: { options: purchaserOptions.value, showSearch: true },
      relatedRequisitionNo: { options: requisitionOrderOptions.value, showSearch: true },
    };
  }
  if (currentModule.value === "requisition") {
    return {
      requestDept: { options: departmentOptions.value, showSearch: true },
      requestUser: { options: activeUserOptions.value, showSearch: true },
      requisitionType: { options: requisitionTypeOptions.value, showSearch: true },
      parentWarehouse: { options: warehouseOptions.value, showSearch: true },
      relatedHistoryNo: { options: requisitionHistoryOrderOptions.value, showSearch: true },
    };
  }
  if (currentModule.value === "stockOut") {
    return {
      useDept: { options: departmentOptions.value, showSearch: true },
      useUser: { options: activeUserOptions.value, showSearch: true },
      outboundType: { options: outboundTypeOptions, showSearch: true },
      relatedRequisitionNo: { options: requisitionOrderOptions.value, showSearch: true },
      relatedStockInNo: { options: stockInOrderOptions.value, showSearch: true },
    };
  }
  if (currentModule.value === "stockCheck") {
    return {
      checker: { options: activeUserOptions.value, showSearch: true },
    };
  }
  if (currentModule.value === "returnOrder") {
    return {
      purchaseDept: { options: departmentOptions.value, showSearch: true },
      returnPerson: { options: activeUserOptions.value, showSearch: true },
      relatedStockInNo: { options: stockInOrderOptions.value, showSearch: true },
    };
  }
  if (currentModule.value === "lossOrder") {
    return {
      lossPerson: { options: activeUserOptions.value, showSearch: true },
    };
  }
  if (currentModule.value === "overflowOrder") {
    return {
      overflowPerson: { options: activeUserOptions.value, showSearch: true },
    };
  }
  if (currentModule.value !== "stockIn") return {};
  return {
    purchaseDept: { options: departmentOptions.value, showSearch: true },
    storekeeper: { options: storekeeperOptions.value, showSearch: true },
    purchaser: { options: purchaserOptions.value, showSearch: true },
    receiver: { options: receiverOptions.value, showSearch: true, allowClear: true },
    relatedPurchaseNo: { options: purchaseOrderOptions.value, showSearch: true },
  };
});
const materialCategoryOptions = computed(() =>
  Array.from(
    new Map(
      (overview.materials || [])
        .filter((item) => item.category)
        .map((item) => [
          String(item.category),
          {
            label: item.categoryName || `分类 ${item.category}`,
            value: String(item.category),
          },
        ])
    ).values()
  )
);
const currentQueryFields = computed(() => {
  if (currentModule.value === "purchase") {
    return [
      { key: "purchaseDept", label: "采购部门" },
      { key: "supplierCode", label: "供应商", type: "select", options: supplierOptions.value, showSearch: true },
    ];
  }
  if (currentModule.value === "requisition") {
    return [
      { key: "requestDept", label: "请领部门" },
      { key: "requisitionType", label: "请领类型", type: "select", options: requisitionTypeOptions.value, showSearch: true },
      { key: "requestUser", label: "请领人" },
    ];
  }
  if (currentModule.value === "stockIn") {
    return [
      { key: "warehouseCode", label: "入库库房", type: "select", options: warehouseOptions.value, showSearch: true },
      { key: "purchaseDept", label: "采购部门" },
      { key: "supplierCode", label: "供应商", type: "select", options: supplierOptions.value, showSearch: true },
      { key: "deliveryNo", label: "送货单号" },
      { key: "storekeeper", label: "库管员" },
    ];
  }
  if (currentModule.value === "stockOut") {
    return [
      { key: "warehouseCode", label: "出库库房", type: "select", options: warehouseOptions.value, showSearch: true },
      { key: "useDept", label: "领用部门" },
      { key: "outboundType", label: "出库方式" },
      { key: "relatedNo", label: "关联单号" },
    ];
  }
  if (currentModule.value === "stockCheck") {
    return [
      { key: "warehouseCode", label: "盘点库房", type: "select", options: warehouseOptions.value, showSearch: true },
      { key: "checker", label: "盘点人" },
    ];
  }
  if (currentModule.value === "returnOrder") {
    return [
      { key: "purchaseDept", label: "采购部门" },
      { key: "supplierCode", label: "供应商", type: "select", options: supplierOptions.value, showSearch: true },
      { key: "warehouseCode", label: "退货库房", type: "select", options: warehouseOptions.value, showSearch: true },
      { key: "relatedNo", label: "关联入库单号" },
    ];
  }
  if (currentModule.value === "lossOrder") {
    return [
      { key: "warehouseCode", label: "报损库房", type: "select", options: warehouseOptions.value, showSearch: true },
      { key: "lossPerson", label: "报损人", type: "select", options: activeUserOptions.value, showSearch: true },
    ];
  }
  return [
    { key: "warehouseCode", label: "报溢库房", type: "select", options: warehouseOptions.value, showSearch: true },
    { key: "overflowPerson", label: "报溢人", type: "select", options: activeUserOptions.value, showSearch: true },
  ];
});

const currentTableColumns = computed(() => {
  if (currentModule.value === "purchase") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "采购部门", key: "purchaseDept", width: 120 },
      { title: "采购人员", key: "purchaseUser", width: 120 },
      { title: "供应商", key: "supplierCode", width: 180 },
      { title: "到货截止", key: "arrivalDeadline", width: 120 },
      { title: "金额", key: "totalAmount", width: 100 },
      { title: "状态", key: "status", width: 110 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  if (currentModule.value === "requisition") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "请领类型", key: "requisitionType", width: 120 },
      { title: "请领部门", key: "requestDept", width: 120 },
      { title: "请领人", key: "requestUser", width: 120 },
      { title: "请领日期", key: "requestTime", width: 120 },
      { title: "总数量", key: "totalQuantity", width: 100 },
      { title: "流转结果", key: "routeProgress", width: 140 },
      { title: "状态", key: "status", width: 110 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  if (currentModule.value === "stockIn") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "入库库房", key: "warehouseCode", width: 120 },
      { title: "采购部门", key: "purchaseDept", width: 120 },
      { title: "供应商", key: "supplierCode", width: 180 },
      { title: "库管员", key: "storekeeper", width: 110 },
      { title: "采购员", key: "purchaser", width: 110 },
      { title: "送货单号", key: "deliveryNo", width: 140 },
      { title: "入库日期", key: "inboundTime", width: 120 },
      { title: "入库总数量", key: "totalQuantity", width: 120 },
      { title: "入库总金额", key: "totalAmount", width: 120 },
      { title: "状态", key: "status", width: 110 },
      { title: "审核进度", key: "approvalProgress", width: 150 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  if (currentModule.value === "stockOut") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "出库库房", key: "warehouseCode", width: 120 },
      { title: "出库方式", key: "outboundType", width: 120 },
      { title: "领用部门", key: "useDept", width: 120 },
      { title: "领用人", key: "useUser", width: 120 },
      { title: "出库日期", key: "outboundTime", width: 120 },
      { title: "关联单号", key: "relatedNo", width: 160 },
      { title: "出库总数量", key: "totalQuantity", width: 110 },
      { title: "出库总金额", key: "totalAmount", width: 120 },
      { title: "状态", key: "status", width: 110 },
      { title: "审核进度", key: "approvalProgress", width: 150 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  if (currentModule.value === "stockCheck") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "盘点库房", key: "warehouseCode", width: 120 },
      { title: "盘点人", key: "checker", width: 120 },
      { title: "盘点日期", key: "checkDate", width: 120 },
      { title: "盘点结果", key: "checkResult", width: 120 },
      { title: "盘点物资总数量", key: "totalQuantity", width: 140 },
      { title: "差异金额", key: "differenceAmount", width: 110 },
      { title: "状态", key: "status", width: 110 },
      { title: "审核进度", key: "approvalProgress", width: 150 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  if (currentModule.value === "returnOrder") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "供应商", key: "supplierCode", width: 180 },
      { title: "采购部门", key: "purchaseDept", width: 120 },
      { title: "退货库房", key: "warehouseCode", width: 120 },
      { title: "退货人", key: "returnPerson", width: 120 },
      { title: "退货日期", key: "returnDate", width: 120 },
      { title: "关联入库单", key: "relatedNo", width: 150 },
      { title: "退货总数量", key: "totalQuantity", width: 120 },
      { title: "退货总金额", key: "totalAmount", width: 120 },
      { title: "状态", key: "status", width: 110 },
      { title: "审核进度", key: "approvalProgress", width: 150 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  if (currentModule.value === "lossOrder") {
    return [
      { title: "单号", key: "orderNo", width: 160 },
      { title: "报损库房", key: "warehouseCode", width: 120 },
      { title: "报损人", key: "lossPerson", width: 120 },
      { title: "报损日期", key: "lossDate", width: 120 },
      { title: "报损原因", key: "reason", width: 160 },
      { title: "报损总数量", key: "totalQuantity", width: 120 },
      { title: "报损总金额", key: "totalAmount", width: 120 },
      { title: "状态", key: "status", width: 110 },
      { title: "审核进度", key: "approvalProgress", width: 150 },
      { title: "操作", key: "actions", width: 240 },
    ];
  }
  return [
    { title: "单号", key: "orderNo", width: 160 },
    { title: "报溢库房", key: "warehouseCode", width: 120 },
    { title: "报溢人", key: "overflowPerson", width: 120 },
    { title: "报溢日期", key: "overflowDate", width: 120 },
    { title: "报溢原因", key: "reason", width: 160 },
    { title: "报溢总数量", key: "totalQuantity", width: 120 },
    { title: "报溢总金额", key: "totalAmount", width: 120 },
    { title: "状态", key: "status", width: 110 },
    { title: "审核进度", key: "approvalProgress", width: 150 },
    { title: "操作", key: "actions", width: 240 },
  ];
});

function businessTemplateBelongsToCurrentModule(item = {}) {
  if (!item || item.scope === "system" || !item.id) return false;
  const itemType = item.templateType || item.content?.templateType || item.content?.moduleKey || currentBusinessTemplateType.value;
  const itemModuleKey = item.content?.moduleKey || currentModule.value;
  return itemType === currentBusinessTemplateType.value && itemModuleKey === currentModule.value;
}

const currentModuleTemplateRows = computed(() =>
  templateDrawer.templates.filter((item) => businessTemplateBelongsToCurrentModule(item))
);

const templateOptions = computed(() =>
  currentModuleTemplateRows.value.map((item) => ({
    label: Number(item.isDefault) === 1 || item.isDefault ? `${item.templateName || item.name}（默认）` : item.templateName || item.name,
    value: item.id,
  }))
);

const businessTemplateOrderFields = {
  purchase: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "purchaseDept", label: "采购科室" },
    { key: "purchaseUser", label: "采购人" },
    { key: "supplierCode", label: "供应商" },
    { key: "contactInfo", label: "联系方式" },
    { key: "arrivalDeadline", label: "到货截止" },
    { key: "relatedRequisitionNo", label: "关联请领单号" },
    { key: "relatedNo", label: "关联单号" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  requisition: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "requisitionType", label: "请领类型" },
    { key: "requestDept", label: "请领科室" },
    { key: "parentWarehouse", label: "上级库房" },
    { key: "requestUser", label: "请领人" },
    { key: "requestTime", label: "请领日期" },
    { key: "relatedHistoryNo", label: "关联历史单号" },
    { key: "relatedNo", label: "关联单号" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  stockIn: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "purchaseDept", label: "采购科室" },
    { key: "storekeeper", label: "库管员" },
    { key: "purchaser", label: "采购员" },
    { key: "supplierCode", label: "供应商" },
    { key: "warehouseCode", label: "入库库房" },
    { key: "receiver", label: "收货人" },
    { key: "deliveryNo", label: "送货单号" },
    { key: "inboundTime", label: "入库日期" },
    { key: "relatedPurchaseNo", label: "关联采购单号" },
    { key: "relatedNo", label: "关联单号" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  stockOut: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "outboundType", label: "出库类型" },
    { key: "useDept", label: "领用科室" },
    { key: "useUser", label: "领用人" },
    { key: "warehouseCode", label: "出库库房" },
    { key: "outboundTime", label: "出库日期" },
    { key: "relatedRequisitionNo", label: "关联请领单号" },
    { key: "relatedStockInNo", label: "关联入库单号" },
    { key: "relatedNo", label: "关联单号" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  stockCheck: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "checkNo", label: "盘点单号" },
    { key: "warehouseCode", label: "盘点库房" },
    { key: "checker", label: "盘点人" },
    { key: "checkDate", label: "盘点日期" },
    { key: "checkResult", label: "盘点结果" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "differenceAmount", label: "差异金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  returnOrder: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "returnNo", label: "退货单号" },
    { key: "supplierCode", label: "供应商" },
    { key: "purchaseDept", label: "采购科室" },
    { key: "warehouseCode", label: "退货库房" },
    { key: "returnPerson", label: "退货人" },
    { key: "returnDate", label: "退货日期" },
    { key: "relatedStockInNo", label: "关联入库单号" },
    { key: "relatedNo", label: "关联单号" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  lossOrder: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "lossNo", label: "报损单号" },
    { key: "warehouseCode", label: "报损库房" },
    { key: "lossPerson", label: "报损人" },
    { key: "lossDate", label: "报损日期" },
    { key: "reason", label: "报损原因" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
  overflowOrder: [
    { key: "orderNo", label: "单号" },
    { key: "mode", label: "来源方式" },
    { key: "overflowNo", label: "报溢单号" },
    { key: "warehouseCode", label: "报溢库房" },
    { key: "overflowPerson", label: "报溢人" },
    { key: "overflowDate", label: "报溢日期" },
    { key: "reason", label: "报溢原因" },
    { key: "routeProgress", label: "流转结果" },
    { key: "approvalProgress", label: "审核进度" },
    { key: "status", label: "状态" },
    { key: "totalQuantity", label: "总数量" },
    { key: "totalAmount", label: "总金额" },
    { key: "orderRemark", label: "单据备注" },
    { key: "createTime", label: "创建时间" },
    { key: "businessDate", label: "业务日期" },
    { key: "subject", label: "主体信息" },
  ],
};

const templateOrderFields = computed(() => {
  return businessTemplateOrderFields[currentModule.value] || [];
});

const standardTemplateDetailFields = [
  { key: "materialCode", label: "物资编码" },
  { key: "materialName", label: "明细物资" },
  { key: "specification", label: "规格" },
  { key: "unit", label: "单位" },
  { key: "quantity", label: "数量" },
  { key: "unitPrice", label: "单价" },
  { key: "amount", label: "金额" },
  { key: "remark", label: "明细备注" },
];

const inventoryTemplateDetailFields = [
  ...standardTemplateDetailFields.slice(0, 7),
  { key: "stockQuantity", label: "当前库存" },
  standardTemplateDetailFields[7],
];

const stockCheckTemplateDetailFields = [
  { key: "materialCode", label: "物资编码" },
  { key: "materialName", label: "明细物资" },
  { key: "specification", label: "规格" },
  { key: "unit", label: "单位" },
  { key: "bookQuantity", label: "账面数量" },
  { key: "bookPrice", label: "账面单价" },
  { key: "bookAmount", label: "账面金额" },
  { key: "actualQuantity", label: "实盘数量" },
  { key: "actualPrice", label: "实盘单价" },
  { key: "actualAmount", label: "实盘金额" },
  { key: "diffQuantity", label: "差异数量" },
  { key: "diffAmount", label: "差异金额" },
  { key: "result", label: "明细盘点结果" },
  { key: "remark", label: "明细备注" },
];

const templateDetailFields = computed(() => {
  if (currentModule.value === "stockCheck") return stockCheckTemplateDetailFields;
  if (["returnOrder", "lossOrder", "overflowOrder"].includes(currentModule.value)) return inventoryTemplateDetailFields;
  return standardTemplateDetailFields;
});

const templateFields = computed(() => {
  const fields = [
    ...templateOrderFields.value,
    ...currentTableColumns.value
      .filter((column) => column.key && column.key !== "actions")
      .map((column) => ({ key: column.key, label: column.title })),
    { key: "businessDate", label: "业务日期" },
    { key: "relatedNo", label: "关联单号" },
    { key: "subject", label: "主体信息" },
    ...templateDetailFields.value,
  ];
  return fields.filter((field, index, source) => source.findIndex((item) => item.key === field.key) === index);
});

const selectedTemplateBlock = computed(() => templateDrawer.blocks.find((item) => item.id === templateDrawer.selectedBlockId) || null);

const templatePreviewSource = computed(() => selectedOrderDetail.value || pagedOrders.value[0] || orders.value[0] || {});
const templatePreviewLine = computed(() => templatePreviewSource.value?.lines?.[0] || {});
const templateDetailFieldKeys = computed(() => new Set(templateDetailFields.value.map((field) => field.key)));

function templatePreviewValue(block) {
  const key = block.fieldKey || block.key;
  if (key === "result") return checkResultLabel(templatePreviewLine.value?.result);
  if (templateDetailFieldKeys.value.has(key)) return templatePreviewLine.value?.[key] ?? "-";
  if (key === "orderRemark") return templatePreviewSource.value?.remark || "-";
  return formatOrderCell(templatePreviewSource.value, { key, dataIndex: key });
}

const templatePreviewEntries = computed(() =>
  templateDrawer.blocks.slice(0, 6).map((block) => ({
    label: block.label,
    value: templatePreviewValue(block),
  }))
);

const pagedOrders = computed(() => {
  orderPagination.total = filteredOrders.value.length;
  const start = (orderPagination.current - 1) * orderPagination.pageSize;
  return filteredOrders.value.slice(start, start + orderPagination.pageSize);
});

const pagedWarningConfigs = computed(() => {
  warningConfigPagination.total = filteredWarningConfigs.value.length;
  const start = (warningConfigPagination.current - 1) * warningConfigPagination.pageSize;
  return filteredWarningConfigs.value.slice(start, start + warningConfigPagination.pageSize);
});

const lineRows = computed(() =>
  (modal.form.lines || []).map((item, index) => {
    item.__index = index;
    return item;
  })
);
const filteredOrders = computed(() =>
  orders.value.filter((item) => {
    if (filters.status === MY_APPROVAL_STATUS && !pendingApproversForRecord(item).includes(currentUsername.value)) return false;
    if (filters.mode && item.mode !== filters.mode) return false;
    const dateValue = orderDateValue(item);
    if (filters.startDate && dateValue && dateValue < filters.startDate) return false;
    if (filters.endDate && dateValue && dateValue > filters.endDate) return false;
    if (currentModule.value === "purchase") {
      if (!matchIncludes(item.purchaseDept, filters.purchaseDept)) return false;
      if (!matchEquals(item.supplierCode, filters.supplierCode)) return false;
    }
    if (currentModule.value === "requisition") {
      if (!matchIncludes(item.requestDept, filters.requestDept)) return false;
      if (!matchIncludes(item.requisitionType, filters.requisitionType)) return false;
      if (!matchIncludes(item.requestUser, filters.requestUser)) return false;
    }
    if (currentModule.value === "stockIn") {
      if (!matchIncludes(item.purchaseDept, filters.purchaseDept)) return false;
      if (!matchEquals(item.supplierCode, filters.supplierCode)) return false;
      if (!matchIncludes(item.deliveryNo, filters.deliveryNo)) return false;
      if (!matchIncludes(item.storekeeper, filters.storekeeper)) return false;
    }
    if (currentModule.value === "stockOut") {
      if (!matchEquals(item.warehouseCode, filters.warehouseCode)) return false;
      if (!matchIncludes(item.useDept, filters.useDept)) return false;
      if (!matchIncludes(outboundTypeLabel(item.outboundType, item.mode), filters.outboundType)) return false;
      if (!matchIncludes(getRelatedOrderNo(item), filters.relatedNo)) return false;
    }
    if (currentModule.value === "stockCheck") {
      if (!matchEquals(item.warehouseCode, filters.warehouseCode)) return false;
      if (!matchIncludes(item.checker, filters.checker)) return false;
    }
    if (currentModule.value === "returnOrder") {
      if (!matchIncludes(item.purchaseDept, filters.purchaseDept)) return false;
      if (!matchEquals(item.supplierCode, filters.supplierCode)) return false;
      if (!matchEquals(item.warehouseCode, filters.warehouseCode)) return false;
      if (!matchIncludes(getRelatedOrderNo(item), filters.relatedNo)) return false;
    }
    if (currentModule.value === "lossOrder") {
      if (!matchEquals(item.warehouseCode, filters.warehouseCode)) return false;
      if (!matchIncludes(item.lossPerson, filters.lossPerson)) return false;
    }
    if (currentModule.value === "overflowOrder") {
      if (!matchEquals(item.warehouseCode, filters.warehouseCode)) return false;
      if (!matchIncludes(item.overflowPerson, filters.overflowPerson)) return false;
    }
    return true;
  })
);
const warehouseRows = computed(() => {
  const warningCountMap = warningRecords.value.reduce((result, item) => {
    const key = item.warehouseCode || "";
    result[key] = (result[key] || 0) + (item.status !== "handled" ? 1 : 0);
    return result;
  }, {});

  return (overview.warehouses || []).filter((item) => {
    if (!isEnabledRecord(item)) return false;
    if (!matchEquals(item.code, warehouseOverviewFilters.warehouseCode)) return false;
    if (!matchIncludes(`${item.code} ${item.name}`, warehouseOverviewFilters.keyword)) return false;
    if (!matchEquals(item.status, warehouseOverviewFilters.status)) return false;
    const dateValue = String(item.lastMonthlyTime || "").slice(0, 10);
    if (warehouseOverviewFilters.startDate && dateValue && dateValue < warehouseOverviewFilters.startDate) return false;
    if (warehouseOverviewFilters.endDate && dateValue && dateValue > warehouseOverviewFilters.endDate) return false;
    return true;
  }).map((item) => ({
    ...item,
    warningCount: warningCountMap[item.code] || 0,
  }));
});

function syncWarehouseSelections() {
  const codes = new Set(warehouseOptions.value.map((item) => item.value).filter(Boolean));
  [monthlyForm, auditForm, warningForm].forEach((form) => {
    if (form.warehouseCode && !codes.has(form.warehouseCode)) {
      form.warehouseCode = undefined;
    }
  });
  warehouseBatchForm.warehouseCodes = warehouseBatchForm.warehouseCodes.filter((code) => codes.has(code));
  if (warehouseOverviewFilters.warehouseCode && !codes.has(warehouseOverviewFilters.warehouseCode)) {
    warehouseOverviewFilters.warehouseCode = undefined;
  }
  if (warningFilters.warehouseCode && !codes.has(warningFilters.warehouseCode)) {
    warningFilters.warehouseCode = undefined;
  }
}

function isFlagEnabled(value) {
  return value === true || Number(value) === 1 || value === "1";
}

const filteredWarningRecords = computed(() =>
  warningRecords.value.filter((item) => {
    if (!isActiveWarehouseCode(item.warehouseCode)) return false;
    const materialName = item.materialName || materialLookup.value[item.materialCode]?.name || "";
    if (!matchIncludes(`${item.id} ${item.materialCode} ${materialName} ${item.warehouseCode}`, warningFilters.keyword)) return false;
    if (!matchEquals(item.status, warningFilters.status)) return false;
    if (!matchEquals(item.warehouseCode, warningFilters.warehouseCode)) return false;
    if (!matchEquals(item.warningType, warningFilters.warningType)) return false;
    return true;
  })
);

const filteredWarningConfigs = computed(() =>
  warningConfigs.value.filter((item) => {
    if (!isActiveWarehouseCode(item.warehouseCode)) return false;
    const materialName = item.materialName || materialLookup.value[item.materialCode]?.name || "";
    if (!matchIncludes(`${item.materialCode} ${materialName} ${item.warehouseCode}`, warningFilters.keyword)) return false;
    if (!matchEquals(item.warehouseCode, warningFilters.warehouseCode)) return false;
    return true;
  })
);

const filteredCheckReports = computed(() =>
  checkReports.value.filter((item) => {
    if (!isActiveWarehouseCode(item.warehouseCode, item.scope === "all")) return false;
    if (auditForm.scope === "warehouse" && !matchEquals(item.warehouseCode, auditForm.warehouseCode)) return false;
    if (auditForm.scope === "all" && item.scope !== "all") return false;
    if (!matchIncludes(item.checkType, auditForm.checkType)) return false;
    const reportMonth = item.month || String(item.checkTime || "").slice(0, 7);
    if (auditForm.month && reportMonth !== auditForm.month) return false;
    return true;
  })
);

const filteredMonthlyRecords = computed(() =>
  monthlyRecords.value.filter((item) => isActiveWarehouseCode(item.warehouseCode))
);

const currentModeOptions = computed(
  () =>
    ({
      purchase: [
        { label: "手工录入", value: "manual" },
        { label: "参照请领", value: "fromRequisition" },
      ],
      requisition: [
        { label: "手工录入", value: "manual" },
        { label: "克隆创建", value: "clone" },
        { label: "参照历史", value: "fromHistory" },
      ],
      stockIn: [
        { label: "手工录入", value: "manual" },
        { label: "参照采购", value: "fromPurchase" },
      ],
      stockOut: [
        { label: "手工录入", value: "manual" },
        { label: "参照请领", value: "fromRequisition" },
        { label: "参照入库", value: "fromStockIn" },
      ],
      returnOrder: [
        { label: "手工录入", value: "manual" },
        { label: "参照入库", value: "fromStockIn" },
      ],
    }[currentModule.value] || [{ label: "手工录入", value: "manual" }])
);

const primaryFieldLabel = computed(() => currentConfig.value.primary?.[0] || "主字段");
const primaryFieldKey = computed(() => currentConfig.value.primary?.[1] || "primaryField");
const secondaryFieldLabel = computed(() => currentConfig.value.secondary?.[0] || "次字段");
const secondaryFieldKey = computed(() => currentConfig.value.secondary?.[1] || "secondaryField");
const dateFieldLabel = computed(() => currentConfig.value.date?.[0] || "日期");
const dateFieldKey = computed(() => currentConfig.value.date?.[1] || "dateField");
const contactFieldLabel = computed(() => currentConfig.value.contact?.[0] || "");
const contactFieldKey = computed(() => currentConfig.value.contact?.[1] || "");
const reasonFieldLabel = computed(() => currentConfig.value.reason?.[0] || "");
const reasonFieldKey = computed(() => currentConfig.value.reason?.[1] || "");
const currentExtraFields = computed(() => currentConfig.value.extraFields || []);
const currentRelatedFields = computed(() => {
  const relatedFields = currentConfig.value.relatedFields;
  return typeof relatedFields === "function" ? relatedFields(modal.form || {}) : relatedFields || [];
});
const currentRequiredFieldKeys = computed(() => {
  const keys = new Set(currentConfig.value.requiredFields || []);
  currentRelatedFields.value.forEach((field) => keys.add(field.key));
  return Array.from(keys);
});
const currentRequiredLineKeys = computed(() => ["materialCode", "quantity", "price"]);
const usesSupplier = computed(() => !!currentConfig.value.supplier);
const usesWarehouse = computed(() => !!currentConfig.value.warehouse);
const materialSelectDisabled = computed(() =>
  warehouseScopedMaterialModuleKeys.has(currentModule.value) && !modal.form?.warehouseCode
);
const currentLineColumns = computed(() => {
  if (currentModule.value === "purchase" && modal.form?.mode === "fromRequisition") return purchaseReferenceLineColumns;
  if (currentModule.value === "stockCheck") return stockCheckLineColumns;
  if (["stockOut", "returnOrder", "lossOrder", "overflowOrder"].includes(currentModule.value)) {
    return inventoryLineColumns;
  }
  return baseLineColumns;
});
const lineQuantityKey = computed(() => (currentModule.value === "stockCheck" ? "actualQuantity" : "quantity"));
const linePriceKey = computed(() => (currentModule.value === "stockCheck" ? "actualPrice" : "unitPrice"));
const lineAmountKey = computed(() => (currentModule.value === "stockCheck" ? "actualAmount" : "amount"));
const statusTips = computed(() => {
  const counts = filteredOrders.value.reduce(
    (result, item) => {
      result[item.status] = (result[item.status] || 0) + 1;
      return result;
    },
    {}
  );
  return [
    { title: "待审核单据", description: `当前共有 ${(counts.approving || 0) + (counts.pending || 0)} 条待处理单据。` },
    { title: "已完成流转", description: `已审核或已完成共 ${(counts.approved || 0) + (counts.completed || 0)} 条。` },
    { title: "异常与驳回", description: `驳回或库存同步异常共 ${(counts.rejected || 0) + (counts.inventorySyncError || 0)} 条。` },
  ];
});
const routeSummary = computed(() => {
  const result = { total: 0, stockOut: 0, purchase: 0 };
  if (currentModule.value !== "requisition") return result;
  for (const item of orders.value) {
    const routeResult = Array.isArray(item.routeResult) ? item.routeResult : [];
    if (!routeResult.length) continue;
    result.total += 1;
    result.stockOut += routeResult.filter((entry) => entry.type === "stockOut").length;
    result.purchase += routeResult.filter((entry) => entry.type === "purchase").length;
  }
  return result;
});
const selectedOrderRouteResults = computed(() => selectedOrderDetail.value?.routeResult || []);
const selectedOrderLabel = computed(() => selectedOrderDetail.value?.orderNo || "");
const detailSummaryItems = computed(() => buildDetailSummaryItems(selectedOrderDetail.value));

function syncRouteState() {
  const moduleKey = routeModuleMap[route.path];
  if (moduleKey) {
    currentModule.value = moduleKey;
  }
}

function resetFilterState() {
  Object.assign(filters, { ...filterDefaults });
}

function matchIncludes(value, expected) {
  const needle = String(expected || "").trim().toLowerCase();
  if (!needle) return true;
  return String(value || "").toLowerCase().includes(needle);
}

function matchEquals(value, expected) {
  if (expected === undefined || expected === null || expected === "") return true;
  return String(value || "") === String(expected);
}

function supplierLabel(code) {
  if (!code) return "-";
  return supplierLookup.value[code]?.name ? `${code} / ${supplierLookup.value[code].name}` : code;
}

function statusColor(status) {
  return {
    draft: "default",
    pending: "blue",
    approving: "blue",
    approved: "green",
    completed: "green",
    rejected: "red",
    cancelled: "red",
    inventorySyncError: "orange",
  }[status] || "default";
}

function chineseFallback(value) {
  const text = String(value || "").trim();
  return /[\u3400-\u9fff]/.test(text) ? text : "-";
}

function statusLabel(status) {
  if (currentModule.value === "stockCheck" && status === "approving") return "已盘点待审核";
  return {
    draft: "草稿",
    Draft: "草稿",
    pending: "未审核",
    approving: "审核中",
    Approving: "审核中",
    approved: "已审核",
    Approved: "已审核",
    completed: "已完成",
    Completed: "已完成",
    rejected: "驳回",
    Rejected: "驳回",
    cancelled: "已取消",
    Cancelled: "已取消",
    inventorySyncError: "库存同步异常",
    purchaseCreated: "已生成采购单",
    handled: "已处理",
    open: "待处理",
    success: "成功",
    failed: "失败",
    reversed: "已反月结",
    unclosed: "未月结",
    normal: "正常",
    preClosed: "预月结",
    closed: "已月结",
    sealed: "暂封",
    valid: "有效",
    disabled: "停用",
    low: "低库存",
    high: "超上限",
    countedPendingApproval: "盘点待审核",
  }[status] || chineseFallback(status);
}

function modeLabel(mode) {
  return {
    manual: "手工录入",
    clone: "克隆创建",
    fromHistory: "参照历史",
    fromPurchase: "参照采购",
    fromRequisition: "参照请领",
    fromStockIn: "参照入库",
    serial: "串行审批",
    parallel: "并行审批",
    preClose: "预月结",
    cancelPreClose: "取消预月结",
    close: "正式月结",
    reverse: "反月结",
    seal: "暂封",
    unseal: "解除暂封",
  }[mode] || chineseFallback(mode);
}

function outboundTypeLabel(type, mode) {
  const value = String(type || "").trim();
  const fallback = String(mode || "").trim();
  return {
    requisition: "参照请领",
    fromRequisition: "参照请领",
    stockIn: "参照入库",
    fromStockIn: "参照入库",
    manual: "科室领用",
  }[value || fallback] || chineseFallback(value || fallback);
}

function warehouseStatusLabel(status) {
  return {
    unclosed: "未月结",
    normal: "正常",
    preClosed: "预月结",
    closed: "已月结",
    sealed: "暂封",
  }[status] || chineseFallback(status);
}

function warehouseStatusColor(status) {
  return {
    unclosed: "default",
    normal: "green",
    preClosed: "gold",
    closed: "blue",
    sealed: "red",
  }[status] || "default";
}

function warningTypeLabel(type) {
  return {
    low: "低库存",
    high: "超上限",
  }[type] || chineseFallback(type);
}

function getRelatedOrderNo(order) {
  return order.relatedRequisitionNo || order.relatedStockInNo || order.relatedPurchaseNo || order.relatedHistoryNo || "-";
}

function checkResultValue(order) {
  if (order?.checkResult) return order.checkResult;
  const lines = Array.isArray(order?.lines) ? order.lines : [];
  if (!lines.length) return "unCounted";
  const results = new Set(lines.map((line) => line.result).filter(Boolean));
  if (!results.size || results.has("unCounted")) return "unCounted";
  if (results.size === 1 && results.has("normal")) return "normal";
  return "abnormal";
}

function checkResultLabel(value) {
  return {
    unCounted: "未盘点",
    normal: "正常",
    abnormal: "异常",
    overflow: "盘盈",
    loss: "盘亏",
  }[value] || chineseFallback(value);
}

function routeProgressLabel(order) {
  const result = Array.isArray(order.routeResult) ? order.routeResult : [];
  if (!result.length) return order.status === "approved" ? "待生成下游单据" : "-";
  return result.map((item) => `${item.type === "stockOut" ? "出库" : "采购"}:${item.orderNo}`).join(" / ");
}

function approvalProgressLabel(order) {
  if (order.status === "approved" || order.status === "completed") return "已审核";
  if (order.status === "rejected") return "已驳回";
  if (order.status === "approving") {
    const approvers = Array.isArray(order.pendingApprovers) ? order.pendingApprovers.filter(Boolean) : [];
    const nodeText = order.pendingApprovalNodeName || (order.pendingApprovalNode ? `节点${order.pendingApprovalNode}` : "待审核");
    return approvers.length ? `${nodeText} / ${approvers.join("、")}` : nodeText;
  }
  return "-";
}

function formatOrderCell(record, column) {
  if (column.key === "supplierCode") return supplierLabel(record.supplierCode);
  if (column.key === "mode") return modeLabel(record.mode);
  if (column.key === "outboundType") return outboundTypeLabel(record.outboundType, record.mode);
  if (column.key === "routeProgress") return routeProgressLabel(record);
  if (column.key === "approvalProgress") return approvalProgressLabel(record);
  if (column.key === "relatedNo") return getRelatedOrderNo(record);
  if (column.key === "checkResult") return checkResultLabel(checkResultValue(record));
  if (column.key === "orderRemark") return record.remark || "-";
  if (column.key === "createTime") return formatDateTime(record[column.dataIndex || column.key]);
  if (/time|date/i.test(String(column.key || ""))) return formatDate(record[column.dataIndex || column.key]);
  if (column.key === "differenceAmount") return record.differenceAmount ?? record.totalAmount ?? "-";
  if (column.key === "totalQuantity" || column.key === "totalAmount") return record[column.key] ?? "-";
  return record[column.dataIndex || column.key] ?? "-";
}

function orderDateValue(order) {
  const keys = [
    "arrivalDeadline",
    "requestTime",
    "inboundTime",
    "outboundTime",
    "checkDate",
    "returnDate",
    "lossDate",
    "overflowDate",
    "createTime",
  ];
  const matched = keys.find((key) => order[key]);
  return matched ? String(order[matched]).slice(0, 10) : "";
}

function normalizeApproverSelection(value) {
  const source = Array.isArray(value?.approvers)
    ? value.approvers
    : String(value?.approversText || value || "").split(",");
  return source.map((item) => String(item || "").trim()).filter(Boolean);
}

function defaultWorkflowNodeName(index) {
  return `节点 ${index + 1}`;
}

function normalizeWorkflowNodeName(value, index) {
  const text = String(value || "").trim();
  if (!text) return defaultWorkflowNodeName(index);
  return text.replace(/^鑺傜偣/, "节点");
}

function workflowViewModel(nodes) {
  return (nodes || []).map((node, index) => ({
    ...node,
    node: node.node || index + 1,
    name: normalizeWorkflowNodeName(node.name, index),
    approvers: normalizeApproverSelection(node),
    approversText: normalizeApproverSelection(node).join(", "),
    approvalTimeLimit:
      node.approvalTimeLimit == null || node.approvalTimeLimit === ""
        ? null
        : Number(node.approvalTimeLimit),
  }));
}

function createEmptyLine(moduleKey = currentModule.value) {
  const base = { materialCode: undefined, quantity: 1, unitPrice: 1, amount: 1, stockQuantity: null, remark: "" };
  if (moduleKey === "stockCheck") {
    return { ...base, bookQuantity: null, bookPrice: 1, actualQuantity: 0, actualPrice: 1, actualAmount: 0, diffQuantity: 0 };
  }
  return base;
}

function defaultForm() {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const common = { mode: "manual", remark: "", lines: [createEmptyLine()] };
  if (currentModule.value === "purchase") return { ...common, purchaseDept: "", purchaseUser: "", supplierCode: undefined, contactInfo: "", arrivalDeadline: tomorrow, relatedRequisitionNo: "" };
  if (currentModule.value === "requisition") {
    return { ...common, requisitionType: "", requestDept: "", parentWarehouse: undefined, requestUser: "", requestTime: today, relatedHistoryNo: "" };
  }
  if (currentModule.value === "stockIn") {
    return { ...common, purchaseDept: "", storekeeper: "", purchaser: "", supplierCode: undefined, warehouseCode: undefined, receiver: "", deliveryNo: "", inboundTime: today, relatedPurchaseNo: "" };
  }
  if (currentModule.value === "stockOut") {
    return { ...common, outboundType: "", useDept: "", useUser: "", warehouseCode: undefined, outboundTime: today, relatedRequisitionNo: "", relatedStockInNo: "" };
  }
  if (currentModule.value === "stockCheck") return { warehouseCode: undefined, checker: "", checkNo: "", checkDate: today, remark: "", lines: [createEmptyLine("stockCheck")] };
  if (currentModule.value === "returnOrder") return { ...common, returnNo: "", purchaseDept: "", returnPerson: "", warehouseCode: undefined, supplierCode: undefined, returnDate: today, relatedStockInNo: "" };
  if (currentModule.value === "lossOrder") return { ...common, warehouseCode: undefined, lossPerson: "", lossNo: "", lossDate: today, reason: "" };
  return { ...common, warehouseCode: undefined, overflowPerson: "", overflowNo: "", overflowDate: today, reason: "" };
}

function isBlank(value) {
  return value == null || String(value).trim() === "";
}

function roundCurrency(value) {
  return Number((Number(value || 0)).toFixed(2));
}

function expectedLineAmount(line) {
  return roundCurrency(Number(line.quantity || 0) * Number(line.unitPrice || 0));
}

function normalizedLineAmount(line) {
  if (line.amount == null || line.amount === "") return expectedLineAmount(line);
  return roundCurrency(line.amount);
}

function stockInAmountMismatchRows() {
  if (currentModule.value !== "stockIn") return [];
  return (modal.form.lines || [])
    .map((line, index) => {
      const amount = normalizedLineAmount(line);
      const expected = expectedLineAmount(line);
      return {
        rowNo: index + 1,
        amount,
        expected,
        mismatch: Math.abs(amount - expected) > 0.009,
      };
    })
    .filter((item) => item.mismatch);
}

function findDeliveryNoConflict(rows, deliveryNo) {
  const target = String(deliveryNo || "").trim().toLowerCase();
  if (!target) return null;
  return (rows || []).find((item) => {
    const sameDeliveryNo = String(item.deliveryNo || "").trim().toLowerCase() === target;
    const sameOrderId = modal.editId != null && Number(item.id) === Number(modal.editId);
    const sameOrderNo = modal.form.orderNo && item.orderNo === modal.form.orderNo;
    return sameDeliveryNo && !sameOrderId && !sameOrderNo;
  });
}

async function validateStockInDeliveryNoUnique() {
  if (currentModule.value !== "stockIn") return "";
  const deliveryNo = String(modal.form.deliveryNo || "").trim();
  if (!deliveryNo) return "";

  const rows = await fetchBusinessOrders("stockIn", { deliveryNo });
  const conflict = findDeliveryNoConflict(rows, deliveryNo);
  return conflict ? `送货单号已关联入库单 ${conflict.orderNo}，请更换后再保存` : "";
}

function confirmStockInAmountMismatchIfNeeded() {
  const mismatchRows = stockInAmountMismatchRows();
  if (!mismatchRows.length) return Promise.resolve(false);

  const preview = mismatchRows
    .slice(0, 3)
    .map((item) => `第 ${item.rowNo} 行：当前金额 ${item.amount.toFixed(2)}，应为 ${item.expected.toFixed(2)}`)
    .join("；");

  return new Promise((resolve) => {
    Modal.confirm({
      title: "确认修改入库金额？",
      content: h("div", { class: "operations-review-dialog" }, [
        h("p", "入库金额与“数量 × 单价”不一致，确认后将按手工金额生效。"),
        h("p", { class: "page-description", style: "margin-top: 8px;" }, preview),
      ]),
      okText: "确认生效",
      cancelText: "返回修改",
      onOk: () => resolve(true),
      onCancel: () => resolve(null),
    });
  });
}

function currentFieldLabel(key) {
  const fields = [
    { key: "mode", label: "来源方式" },
    { key: primaryFieldKey.value, label: primaryFieldLabel.value },
    { key: secondaryFieldKey.value, label: secondaryFieldLabel.value },
    { key: dateFieldKey.value, label: dateFieldLabel.value },
    { key: contactFieldKey.value, label: contactFieldLabel.value },
    { key: reasonFieldKey.value, label: reasonFieldLabel.value },
    { key: "supplierCode", label: "供应商" },
    { key: "warehouseCode", label: "库房" },
    ...currentExtraFields.value,
    ...currentRelatedFields.value,
  ];
  return fields.find((field) => field.key === key)?.label || key;
}

function lineColumnLabel(key) {
  return currentLineColumns.value.find((column) => column.key === key)?.title || key;
}

function findSavedOrder(savedOrder) {
  if (!savedOrder) return null;
  return (
    orders.value.find((item) => savedOrder.orderNo && item.orderNo === savedOrder.orderNo) ||
    orders.value.find((item) => Number(item.id) === Number(savedOrder.id)) ||
    savedOrder
  );
}

function validateModalForm() {
  for (const key of currentRequiredFieldKeys.value) {
    if (isBlank(modal.form[key])) return `请填写/选择${currentFieldLabel(key)}`;
  }

  const lines = modal.form.lines || [];
  if (!lines.length) return "请至少新增一条明细";

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const rowNo = index + 1;
    if (isBlank(line.materialCode)) return `请在明细第 ${rowNo} 行选择物资`;

    const quantity = line[lineQuantityKey.value];
    if (currentModule.value === "stockCheck") {
      if (isBlank(quantity) || Number(quantity) < 0) return `请在明细第 ${rowNo} 行填写不小于 0 的${lineColumnLabel("quantity")}`;
    } else if (!(Number(quantity) > 0)) {
      return `请在明细第 ${rowNo} 行填写大于 0 的${lineColumnLabel("quantity")}`;
    }
    if (
      currentModule.value === "purchase" &&
      modal.form.mode === "fromRequisition" &&
      line.requestedQuantity != null &&
      Number(quantity) < Number(line.requestedQuantity)
    ) {
      return `明细第 ${rowNo} 行采购数量不能小于需求数量`;
    }

    const price = line[linePriceKey.value];
    if (!(Number(price) > 0)) return `请在明细第 ${rowNo} 行填写大于 0 的${lineColumnLabel("price")}`;

    if (currentModule.value === "stockIn") {
      const amount = normalizedLineAmount(line);
      if (!(amount > 0)) return `请在明细第 ${rowNo} 行填写大于 0 的${lineColumnLabel("amount")}`;
    }
  }

  return "";
}

function resetFilters() {
  resetFilterState();
  loadOrders();
}

function canEditOrder(record) {
  return canManageCurrentModule.value && ["draft", "rejected"].includes(record.status);
}

function canSubmitOrder(record) {
  return canManageCurrentModule.value && ["draft", "rejected"].includes(record.status);
}

function pendingApproversForRecord(record) {
  return Array.isArray(record?.pendingApprovers) ? record.pendingApprovers : [];
}

function canApproveOrder(record) {
  return canApproveCurrentModule.value && record.status === "approving" && pendingApproversForRecord(record).includes(currentUsername.value);
}

function canRejectOrder(record) {
  return canApproveCurrentModule.value && record.status === "approving" && pendingApproversForRecord(record).includes(currentUsername.value);
}

function approvalUnavailableTip(record) {
  if (record.status !== "approving" || canApproveOrder(record)) return "";
  if (!canApproveCurrentModule.value) return "当前账号没有该模块审批权限";
  const pendingApprovers = pendingApproversForRecord(record);
  if (!pendingApprovers.length) return "当前单据没有待审批人，请检查审批配置后重新提交";
  return `当前节点待审批人：${pendingApprovers.join(", ")}，当前账号 ${currentUsername.value || "-"} 不在待审名单`;
}

function canRemoveOrder(record) {
  return canManageCurrentModule.value && ["draft", "rejected"].includes(record.status);
}

function setActionActor(value) {
  actionActor.value = value;
}

function openTemplateDesigner() {
  openTemplateDrawer();
}

function openTemplateManager() {
  openTemplateDrawer();
}

function resetTemplateDrawerState({ close = false } = {}) {
  if (close) templateDrawer.visible = false;
  templateDrawer.templateId = undefined;
  templateDrawer.templateName = "";
  templateDrawer.pageTitle = "";
  templateDrawer.footerNote = "";
  templateDrawer.templates = [];
  templateDrawer.blocks = [];
  templateDrawer.selectedBlockId = undefined;
  templateDrawer.dragging = null;
  templateDrawer.dropIndex = null;
}

async function openTemplateDrawer() {
  if (!currentTemplateConfig.value) return;
  resetTemplateDrawerState();
  templateDrawer.visible = true;
  templateDrawer.templateName = `${currentLabel.value || currentModule.value}-模板-${Date.now()}`;
  templateDrawer.pageTitle = `${currentLabel.value || "业务作业"}打印模板`;
  templateDrawer.footerNote = "请确认模板字段与当前业务规则保持一致。";
  try {
    const rows = await fetchBusinessPrintTemplates(currentModule.value);
    templateDrawer.templates = rows.filter((item) => businessTemplateBelongsToCurrentModule(item));
  } catch (err) {
    templateDrawer.templates = [];
    error.value = err.message || "模板加载失败";
  }
}

function loadSelectedTemplate(templateId) {
  const template = currentModuleTemplateRows.value.find((item) => String(item.id) === String(templateId));
  if (!template || template.scope === "system") return;
  const content = template.content || {};
  const pageConfig = content.pageConfig || {};
  const blocks = Array.isArray(content.layout?.table)
    ? content.layout.table
    : Array.isArray(content.blocks)
      ? content.blocks
      : [];

  templateDrawer.templateId = template.id;
  templateDrawer.templateName = template.templateName || template.name || "";
  templateDrawer.pageTitle = pageConfig.pageTitle || content.pageTitle || templateDrawer.pageTitle;
  templateDrawer.footerNote = pageConfig.footerNote || content.footerNote || templateDrawer.footerNote;
  templateDrawer.blocks = blocks.map((item, index) => normalizeTemplateBlock(item, `${template.id}-${index + 1}`));
  templateDrawer.selectedBlockId = templateDrawer.blocks[0]?.id;
  templateDrawer.dragging = null;
  templateDrawer.dropIndex = null;
}

function buildTemplateBlock(field) {
  return {
    id: `${field.key}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    key: `field:${field.key}`,
    fieldKey: field.key,
    label: field.label,
    align: "left",
    width: "auto",
    fontSize: 14,
    bold: false,
  };
}

function normalizeTemplateBlock(item, fallbackId) {
  const key = String(item.key || "");
  const fieldKey = item.fieldKey || (key.startsWith("field:") ? key.slice(6) : key);
  return {
    id: item.id || fallbackId,
    key: key.startsWith("field:") ? key : `field:${fieldKey}`,
    fieldKey,
    label: item.label || templateFields.value.find((field) => field.key === fieldKey)?.label || fieldKey,
    align: item.align || "left",
    width: item.width || "auto",
    fontSize: Number(item.fontSize || 14),
    bold: Boolean(item.bold),
  };
}

function appendTemplateField(field) {
  const block = buildTemplateBlock(field);
  templateDrawer.blocks.push(block);
  templateDrawer.selectedBlockId = block.id;
}

function removeTemplateField() {
  if (!templateDrawer.selectedBlockId) return;
  templateDrawer.blocks = templateDrawer.blocks.filter((item) => item.id !== templateDrawer.selectedBlockId);
  templateDrawer.selectedBlockId = templateDrawer.blocks[0]?.id;
}

function handlePaletteDragStart(field) {
  templateDrawer.dragging = { type: "palette", field };
}

function handleBlockDragStart(blockId) {
  templateDrawer.dragging = { type: "block", blockId };
  templateDrawer.selectedBlockId = blockId;
}

function setTemplateDropIndex(index) {
  templateDrawer.dropIndex = index;
}

function clearTemplateDropIndex(index) {
  if (templateDrawer.dropIndex === index) templateDrawer.dropIndex = null;
}

function clearTemplateDragState() {
  templateDrawer.dragging = null;
  templateDrawer.dropIndex = null;
}

function handleTemplateDrop(insertIndex) {
  if (!templateDrawer.dragging) return;
  if (templateDrawer.dragging.type === "palette") {
    const block = buildTemplateBlock(templateDrawer.dragging.field);
    templateDrawer.blocks.splice(insertIndex, 0, block);
    templateDrawer.selectedBlockId = block.id;
  }
  if (templateDrawer.dragging.type === "block") {
    const fromIndex = templateDrawer.blocks.findIndex((item) => item.id === templateDrawer.dragging.blockId);
    if (fromIndex !== -1) {
      const [block] = templateDrawer.blocks.splice(fromIndex, 1);
      const nextIndex = fromIndex < insertIndex ? insertIndex - 1 : insertIndex;
      templateDrawer.blocks.splice(nextIndex, 0, block);
      templateDrawer.selectedBlockId = block.id;
    }
  }
  clearTemplateDragState();
}

function templateAlignLabel(value) {
  return templateAlignOptions.find((item) => item.value === value)?.label || value;
}

function previewTemplate() {
  message.success(`模板画布已准备完成，当前共 ${templateDrawer.blocks.length} 个字段块。`);
}

function buildTemplatePayload() {
  const tableBlocks = templateDrawer.blocks.map((item) => ({
    key: item.key,
    fieldKey: item.fieldKey,
    label: item.label,
    align: item.align,
    width: item.width,
    fontSize: item.fontSize,
    bold: item.bold,
  }));

  return {
    templateName: String(templateDrawer.templateName || "").trim(),
    templateType: currentBusinessTemplateType.value,
    createUser: currentUser.value?.username || "admin",
    content: {
      version: 2,
      moduleKey: currentModule.value,
      pageConfig: {
        pageTitle: String(templateDrawer.pageTitle || "").trim(),
        footerNote: String(templateDrawer.footerNote || "").trim(),
      },
      layout: {
        header: [],
        summary: [],
        table: tableBlocks,
        footer: [],
      },
      fields: templateFields.value,
    },
  };
}

async function saveTemplate() {
  try {
    const payload = buildTemplatePayload();
    if (!payload.templateName) throw new Error("请输入模板名称");
    if (!payload.content.layout.table.length) throw new Error("请先拖入至少一个字段");
    if (templateDrawer.templateId) {
      await updateBusinessPrintTemplate(currentModule.value, templateDrawer.templateId, payload);
    } else {
      const created = await createBusinessPrintTemplate(currentModule.value, payload);
      templateDrawer.templateId = created.id;
    }
    const rows = await fetchBusinessPrintTemplates(currentModule.value);
    templateDrawer.templates = rows.filter((item) => businessTemplateBelongsToCurrentModule(item));
    message.success("模板已保存");
  } catch (err) {
    error.value = err.message || "模板保存失败";
  }
}

async function setTemplateDefault() {
  try {
    if (!templateDrawer.templateId) return;
    const template = currentModuleTemplateRows.value.find((item) => String(item.id) === String(templateDrawer.templateId));
    if (!template) throw new Error("请选择当前业务模块下的模板");
    await setDefaultBusinessPrintTemplate(currentModule.value, templateDrawer.templateId);
    const rows = await fetchBusinessPrintTemplates(currentModule.value);
    templateDrawer.templates = rows.filter((item) => businessTemplateBelongsToCurrentModule(item));
    message.success("已设为默认模板");
  } catch (err) {
    error.value = err.message || "设置默认模板失败";
  }
}

function handleOrderTableChange(pagination) {
  orderPagination.current = pagination.current;
  orderPagination.pageSize = pagination.pageSize;
}

function handleWarningConfigTableChange(pagination) {
  warningConfigPagination.current = pagination.current;
  warningConfigPagination.pageSize = pagination.pageSize;
}

function resetWarehouseOverviewFilters() {
  Object.assign(warehouseOverviewFilters, {
    warehouseCode: undefined,
    keyword: "",
    status: undefined,
    startDate: "",
    endDate: "",
  });
}

function resetWarningFilters() {
  Object.assign(warningFilters, {
    activeTab: warningFilters.activeTab || "records",
    keyword: "",
    status: undefined,
    warehouseCode: undefined,
    warningType: undefined,
  });
  warningConfigPagination.current = 1;
}

function resetMonthlyForm() {
  monthlyForm.action = "preClose";
  monthlyForm.month = new Date().toISOString().slice(0, 7);
  monthlyForm.remark = "";
  monthlyForm.sealUntil = "";
}

function updateSelectedWarningRecordIds(ids) {
  selectedWarningRecordIds.value = Array.isArray(ids) ? ids : [];
}

function updateSelectedMonthlyRecordIds(ids) {
  selectedMonthlyRecordIds.value = Array.isArray(ids) ? ids : [];
}

function updateSelectedCheckReportIds(ids) {
  selectedCheckReportIds.value = Array.isArray(ids) ? ids : [];
}

function updateSelectedWarningConfigIds(ids) {
  selectedWarningConfigIds.value = Array.isArray(ids) ? ids : [];
}

function openWarehouseView(targetView, warehouseCode = "") {
  if (warehouseCode) {
    monthlyForm.warehouseCode = warehouseCode;
    auditForm.warehouseCode = warehouseCode;
    if (targetView === "audit") {
      auditForm.scope = "warehouse";
    }
    warningForm.warehouseCode = warehouseCode;
    warningFilters.warehouseCode = warehouseCode;
  }

  const path = {
    monthly: "/warehouse/monthly-closing",
    audit: "/warehouse/audit",
    alerts: "/warehouse/inventory-alerts",
  }[targetView];

  if (path) {
    router.push(path);
  }
}

async function openAuditIssue(issue) {
  if (!issue?.moduleKey || !issue?.orderNo) return;

  const targetPath = moduleRouteMap[issue.moduleKey];
  if (!targetPath) {
    message.warning("当前异常业务暂不支持跳转");
    return;
  }

  if (route.path === targetPath) {
    await inspectOrderByRoute(issue.orderNo);
    return;
  }

  router.push({
    path: targetPath,
    query: {
      ...route.query,
      inspectOrderNo: issue.orderNo,
    },
  });
}

function handleWorkbenchModuleChange(moduleKey) {
  resetFilterState();
  selectedOrderDetail.value = null;
  timelineData.value = null;
  resetUnifiedPrintDialog();
  resetTemplateDrawerState({ close: true });
  const targetPath = moduleRouteMap[moduleKey];
  if (targetPath && route.path !== targetPath) {
    router.push(targetPath);
    return;
  }
  currentModule.value = moduleKey;
}

async function loadOverview() {
  clearStockCaches();
  const data = await fetchBusinessOverview();
  overview.materials = data.materials || [];
  overview.suppliers = data.suppliers || [];
  overview.warehouses = data.warehouses || [];
  overview.users = data.users || [];
  overview.organizations = data.organizations || [];
  overview.dictionaries = data.dictionaries || [];
  overview.stats = data.stats || overview.stats;
  syncWarehouseSelections();
}

async function loadPurchaseReferences(force = false) {
  if (!force && purchaseReferenceOrders.value.length) return;
  purchaseReferenceOrders.value = await fetchBusinessOrders("purchase", {});
}

async function loadRequisitionReferences(force = false) {
  if (!force && requisitionReferenceOrders.value.length) return;
  requisitionReferenceOrders.value = await fetchBusinessOrders("requisition", {});
}

async function loadStockInReferences(force = false) {
  if (!force && stockInReferenceOrders.value.length) return;
  stockInReferenceOrders.value = await fetchBusinessOrders("stockIn", {});
}

async function loadOrders() {
  if (!showWorkbench.value) return;
  loading.orders = true;
  try {
    const query = {
      ...filters,
      status: filters.status === MY_APPROVAL_STATUS ? "approving" : filters.status,
    };
    orders.value = await fetchBusinessOrders(currentModule.value, query);
    orderPagination.current = 1;
    const currentId = selectedOrderDetail.value?.id;
    if (currentId && orders.value.some((item) => item.id === currentId)) {
      await inspectOrder(currentId);
      return;
    }
    selectedOrderDetail.value = null;
    timelineData.value = null;
  } finally {
    loading.orders = false;
  }
}

async function loadLogs() {
  loading.logs = true;
  try {
    logs.value = await fetchBusinessLogs();
  } finally {
    loading.logs = false;
  }
}

async function loadWarehouseData() {
  loading.warehouse = true;
  try {
    const [configs, records, monthly, reports] = await Promise.all([
      fetchWarningConfigs(),
      fetchWarningRecords(),
      fetchMonthlyRecords(),
      fetchCheckReports(),
    ]);
    warningConfigs.value = configs;
    warningRecords.value = records;
    monthlyRecords.value = monthly;
    checkReports.value = reports;
    const configIdSet = new Set((configs || []).map((item) => item.id));
    const recordIdSet = new Set((records || []).map((item) => item.id));
    const monthlyIdSet = new Set((monthly || []).map((item) => item.id));
    const checkReportIdSet = new Set((reports || []).map((item) => item.id));
    selectedMonthlyRecordIds.value = selectedMonthlyRecordIds.value.filter((id) => monthlyIdSet.has(id));
    selectedCheckReportIds.value = selectedCheckReportIds.value.filter((id) => checkReportIdSet.has(id));
    selectedWarningConfigIds.value = selectedWarningConfigIds.value.filter((id) => configIdSet.has(id));
    selectedWarningRecordIds.value = selectedWarningRecordIds.value.filter((id) => recordIdSet.has(id));
  } finally {
    loading.warehouse = false;
  }
}

async function loadWorkflow() {
  if (!showWorkbench.value || !canManageWorkflowForCurrentModule.value) {
    workflow.value = [];
    workflowApprovers.value = [];
    return;
  }
  const [data] = await Promise.all([
    fetchBusinessWorkflow(currentModule.value),
    loadWorkflowApprovers(),
  ]);
  workflow.value = workflowViewModel(data);
}

async function loadWorkflowApprovers(keyword = "") {
  if (!showWorkbench.value || !canManageWorkflowForCurrentModule.value) {
    workflowApprovers.value = [];
    return [];
  }
  const data = await fetchWorkflowApprovers({ keyword, limit: 100 });
  workflowApprovers.value = Array.isArray(data) ? data : [];
  return workflowApprovers.value;
}

function searchWorkflowApprovers(keyword = "") {
  loadWorkflowApprovers(keyword).catch((err) => {
    error.value = err.message;
  });
}

async function reloadCurrentView() {
  error.value = "";
  syncRouteState();
  try {
    if (showWorkbench.value) {
      await Promise.all([loadOverview(), loadOrders(), loadLogs(), loadWorkflow()]);
      if (route.query.inspectOrderNo || route.query.inspectOrderId) {
        await inspectOrderByRoute(
          route.query.inspectOrderNo ? String(route.query.inspectOrderNo) : "",
          route.query.inspectOrderId ? String(route.query.inspectOrderId) : ""
        );
      }
      return;
    }
    await Promise.all([loadOverview(), loadWarehouseData()]);
  } catch (err) {
    error.value = err.message;
  }
}

async function openCreate() {
  if (!showWorkbench.value) return;
  error.value = "";
  modalError.value = "";
  clearStockCaches();
  if (["purchase", "requisition", "stockOut"].includes(currentModule.value)) {
    try {
      await loadRequisitionReferences();
    } catch (err) {
      message.warning(`请领单关联选项加载失败：${err.message}`);
    }
  }
  if (["stockOut", "returnOrder"].includes(currentModule.value)) {
    try {
      await loadStockInReferences();
    } catch (err) {
      message.warning(`入库单关联选项加载失败：${err.message}`);
    }
  }
  if (currentModule.value === "stockIn") {
    try {
      await loadPurchaseReferences();
    } catch (err) {
      message.warning(`采购单关联选项加载失败：${err.message}`);
    }
  }
  modal.mode = "create";
  modal.editId = null;
  modal.form = defaultForm();
  modal.visible = true;
}

async function openEdit(order) {
  error.value = "";
  modalError.value = "";
  try {
    clearStockCaches();
    if (["purchase", "requisition", "stockOut"].includes(currentModule.value)) await loadRequisitionReferences();
    if (["stockOut", "returnOrder"].includes(currentModule.value)) await loadStockInReferences();
    if (currentModule.value === "stockIn") await loadPurchaseReferences();
    const detail = await fetchBusinessOrderDetail(currentModule.value, order.id);
    modal.visible = true;
    modal.mode = "edit";
    modal.editId = order.id;
    modal.form = JSON.parse(JSON.stringify(detail));
    if (!modal.form.lines?.length) modal.form.lines = [createEmptyLine()];
  } catch (err) {
    error.value = err.message;
  }
}

function closeOrderEditor() {
  modal.visible = false;
  modal.editId = null;
  modal.form = {};
  modalError.value = "";
}

async function inspectOrder(id) {
  error.value = "";
  try {
    const [detail, timeline] = await Promise.all([
      fetchBusinessOrderDetail(currentModule.value, id),
      fetchBusinessTimeline(currentModule.value, id),
    ]);
    selectedOrderDetail.value = detail;
    timelineData.value = timeline;
  } catch (err) {
    error.value = err.message;
  }
}

async function inspectOrderByRoute(orderNo, orderId = "") {
  if ((!orderNo && !orderId) || !showWorkbench.value) return;

  try {
    const matchedOrder = orders.value.find(
      (item) => item.orderNo === orderNo || String(item.id || "") === String(orderId || "")
    );
    if (matchedOrder?.id != null) {
      await inspectOrder(matchedOrder.id);
      await clearInspectOrderQuery();
      return;
    }

    const rows = await fetchBusinessOrders(currentModule.value, orderNo ? { keyword: orderNo } : {});
    const targetOrder = (rows || []).find(
      (item) => item.orderNo === orderNo || String(item.id || "") === String(orderId || "")
    );
    if (!targetOrder?.id) {
      message.warning(`未找到单据：${orderNo || orderId}`);
      await clearInspectOrderQuery();
      return;
    }

    orders.value = rows;
    orderPagination.current = 1;
    await inspectOrder(targetOrder.id);
    await clearInspectOrderQuery();
  } catch (err) {
    error.value = err.message;
  }
}

async function clearInspectOrderQuery() {
  if (!route.query.inspectOrderNo && !route.query.inspectOrderId) return;
  const nextQuery = { ...route.query };
  delete nextQuery.inspectOrderNo;
  delete nextQuery.inspectOrderId;
  await router.replace({ path: route.path, query: nextQuery });
}

function addLine() {
  modal.form.lines.push(createEmptyLine(currentModule.value));
}

function removeLine(index) {
  modal.form.lines.splice(index, 1);
}

function addWorkflowNode() {
  workflow.value.push({
    node: workflow.value.length + 1,
    name: defaultWorkflowNodeName(workflow.value.length),
    approvers: [],
    approversText: "",
    mode: "serial",
    approvalTimeLimit: null,
  });
}

function reindexWorkflowNodes() {
  workflow.value.forEach((node, index) => {
    node.node = index + 1;
    node.name = normalizeWorkflowNodeName(node.name, index);
  });
}

function removeWorkflowNode(index) {
  if (workflow.value.length <= 1) {
    message.warning("至少保留一个审批节点");
    return;
  }
  Modal.confirm({
    title: "确认删除该审批节点？",
    content: "删除后需要点击“保存流程”才会写入配置。",
    okText: "删除",
    okType: "danger",
    cancelText: "取消",
    onOk() {
      workflow.value.splice(index, 1);
      reindexWorkflowNodes();
    },
  });
}

function updateApprovers(index, value) {
  const node = workflow.value[index];
  if (!node) return;
  node.approvers = normalizeApproverSelection(value);
  node.approversText = node.approvers.join(", ");
}

function syncSupplierContact() {
  if (!modal.form.supplierCode || !contactFieldKey.value) return;
  const supplier = supplierLookup.value[modal.form.supplierCode];
  if (supplier && !modal.form[contactFieldKey.value]) modal.form[contactFieldKey.value] = supplier.contactInfo || "";
}

function isActiveSupplierCode(code) {
  return (overview.suppliers || []).some((item) => item.code === code && isEnabledRecord(item));
}

function isActiveMaterialCode(code) {
  return (overview.materials || []).some((item) => item.code === code && isEnabledRecord(item));
}

function cacheWarehouseStockMaterials(warehouseCode, rows = []) {
  const normalizedWarehouseCode = String(warehouseCode || "").trim();
  if (!normalizedWarehouseCode) return;
  warehouseStockMaterialCache[normalizedWarehouseCode] = Array.isArray(rows) ? rows : [];
  warehouseStockMaterialCache[normalizedWarehouseCode].forEach((item) => {
    const materialCode = String(item?.materialCode || "").trim();
    if (!materialCode) return;
    currentStockCache[currentStockCacheKey(materialCode, normalizedWarehouseCode)] = Number(item.currentQty || 0);
  });
}

async function loadWarehouseStockMaterials(warehouseCode, force = false) {
  const normalizedWarehouseCode = String(warehouseCode || "").trim();
  if (!normalizedWarehouseCode) return [];
  if (!force && warehouseStockMaterialCache[normalizedWarehouseCode]) return warehouseStockMaterialCache[normalizedWarehouseCode];
  const rows = await fetchWarehouseStockMaterials({ warehouseCode: normalizedWarehouseCode });
  cacheWarehouseStockMaterials(normalizedWarehouseCode, rows);
  return warehouseStockMaterialCache[normalizedWarehouseCode];
}

function clearUnavailableLineMaterial(line) {
  line.materialCode = undefined;
  line.stockQuantity = null;
  if (currentModule.value === "stockCheck") {
    line.bookQuantity = null;
    line.actualQuantity = 0;
    line.diffQuantity = 0;
    line.actualAmount = 0;
  }
}

function clearUnavailableWarehouseMaterials(rows) {
  if (!warehouseScopedMaterialModuleKeys.has(currentModule.value)) return;
  const allowedCodes = new Set((rows || []).map((item) => item.materialCode).filter(Boolean));
  let clearedCount = 0;
  for (const line of modal.form.lines || []) {
    if (!line?.materialCode || allowedCodes.has(line.materialCode)) continue;
    clearUnavailableLineMaterial(line);
    clearedCount += 1;
  }
  if (clearedCount) message.warning("已移除不属于当前库房库存的物资，请重新选择");
}

async function refreshWarehouseScopedMaterials(force = false) {
  if (!modal.visible || !warehouseScopedMaterialModuleKeys.has(currentModule.value)) return;
  const warehouseCode = modal.form?.warehouseCode;
  if (!warehouseCode) {
    (modal.form.lines || []).forEach((line) => {
      if (line?.materialCode) clearUnavailableLineMaterial(line);
    });
    return;
  }
  const rows = await loadWarehouseStockMaterials(warehouseCode, force);
  if (modal.form?.warehouseCode !== warehouseCode) return;
  clearUnavailableWarehouseMaterials(rows);
}

function currentStockCacheKey(materialCode, warehouseCode) {
  return `${warehouseCode || ""}::${materialCode || ""}`;
}

function cachedWarehouseStockQuantity(materialCode, warehouseCode) {
  const rows = warehouseStockMaterialCache[String(warehouseCode || "").trim()] || [];
  const row = rows.find((item) => String(item.materialCode || "") === String(materialCode || ""));
  if (!row) return null;
  const quantity = Number(row.currentQty);
  return Number.isFinite(quantity) ? quantity : 0;
}

async function resolveCurrentStockQuantity(materialCode, warehouseCode) {
  if (!materialCode || !warehouseCode) return null;
  const key = currentStockCacheKey(materialCode, warehouseCode);
  const warehouseCachedQty = cachedWarehouseStockQuantity(materialCode, warehouseCode);
  if (warehouseCachedQty != null) {
    currentStockCache[key] = warehouseCachedQty;
    return warehouseCachedQty;
  }
  if (Object.prototype.hasOwnProperty.call(currentStockCache, key)) return currentStockCache[key];
  const data = await fetchCurrentStock({ materialCode, warehouseCode });
  const quantity = Number(data.currentQty || 0);
  currentStockCache[key] = quantity;
  return quantity;
}

async function syncLineStockQuantity(line) {
  const materialCode = line?.materialCode;
  const warehouseCode = modal.form.warehouseCode;
  if (!materialCode) return;
  if (!warehouseCode) {
    line.stockQuantity = null;
    return;
  }
  const quantity = await resolveCurrentStockQuantity(materialCode, warehouseCode);
  if (line.materialCode !== materialCode || modal.form.warehouseCode !== warehouseCode) return;
  line.stockQuantity = quantity == null ? null : quantity;
}

async function syncAllLineStockQuantities() {
  await Promise.all((modal.form.lines || []).map((line) => syncLineStockQuantity(line)));
}

async function refreshEditorCurrentStockQuantities() {
  if (!modal.visible || !currentStockModuleKeys.has(currentModule.value)) return;
  if (!modal.form?.warehouseCode) return;
  if (!(modal.form.lines || []).some((line) => line?.materialCode)) return;
  try {
    await syncAllLineStockQuantities();
  } catch (err) {
    modalError.value = `当前库存刷新失败：${err.message}`;
  }
}

function purchaseReferenceByNo(orderNo) {
  return (purchaseReferenceOrders.value || []).find((item) => item.orderNo === orderNo);
}

function requisitionReferenceByNo(orderNo) {
  return (requisitionReferenceOrders.value || []).find((item) => item.orderNo === orderNo);
}

function stockInReferenceByNo(orderNo) {
  return (stockInReferenceOrders.value || []).find((item) => item.orderNo === orderNo);
}

function buildRequisitionLineFromHistory(line, orderNo) {
  const material = materialLookup.value[line.materialCode] || {};
  const quantity = Number(line.quantity || 1);
  const unitPrice = Number(line.unitPrice || material.price || 1);
  return {
    materialCode: line.materialCode,
    quantity,
    unitPrice,
    amount: Number((quantity * unitPrice).toFixed(2)),
    stockQuantity: material.stockQty || 0,
    remark: line.remark || `参照请领单 ${orderNo}`,
  };
}

function applyRequisitionHistoryReference(orderNo) {
  const source = requisitionReferenceByNo(orderNo);
  if (!source) return;

  modal.form.requisitionType = source.requisitionType || modal.form.requisitionType || "";
  modal.form.requestDept = source.requestDept || modal.form.requestDept || "";
  modal.form.requestUser = source.requestUser || modal.form.requestUser || "";
  modal.form.parentWarehouse = source.parentWarehouse || modal.form.parentWarehouse || undefined;

  const sourceLines = Array.isArray(source.lines) ? source.lines : [];
  const enabledLines = sourceLines.filter((line) => line.materialCode && isActiveMaterialCode(line.materialCode));
  modal.form.lines = enabledLines.length
    ? enabledLines.map((line) => buildRequisitionLineFromHistory(line, source.orderNo))
    : [createEmptyLine("requisition")];
  if (sourceLines.length && enabledLines.length < sourceLines.length) {
    message.warning("关联历史请领单中存在已禁用物资，已跳过对应明细");
  }
  if (!enabledLines.length) {
    message.warning("关联历史请领单没有可带入的启用物资明细，请手工补充");
  }
}

function buildPurchaseLineFromRequisition(line, orderNo) {
  const material = materialLookup.value[line.materialCode] || {};
  const requestedQuantity = Number(line.quantity || line.requestedQuantity || 1);
  const unitPrice = Number(line.unitPrice || material.price || 1);
  return {
    materialCode: line.materialCode,
    requestedQuantity,
    quantity: requestedQuantity,
    unitPrice,
    amount: Number((requestedQuantity * unitPrice).toFixed(2)),
    stockQuantity: material.stockQty || 0,
    remark: line.remark || `参照请领单 ${orderNo}`,
  };
}

function applyRequisitionReference(orderNo) {
  const source = requisitionReferenceByNo(orderNo);
  if (!source) return;

  const sourceLines = Array.isArray(source.lines) ? source.lines : [];
  const enabledLines = sourceLines.filter((line) => line.materialCode && isActiveMaterialCode(line.materialCode));
  modal.form.lines = enabledLines.length
    ? enabledLines.map((line) => buildPurchaseLineFromRequisition(line, source.orderNo))
    : [createEmptyLine("purchase")];
  if (sourceLines.length && enabledLines.length < sourceLines.length) {
    message.warning("关联请领单中存在已禁用物资，已跳过对应明细");
  }
  if (!enabledLines.length) {
    message.warning("关联请领单没有可带入的启用物资明细，请手工补充");
  }
}

function buildStockOutLineFromReference(line, orderNo) {
  const material = materialLookup.value[line.materialCode] || {};
  const quantity = Number(line.quantity || line.requestedQuantity || 1);
  const unitPrice = Number(line.unitPrice || material.price || 1);
  return {
    materialCode: line.materialCode,
    quantity,
    unitPrice,
    amount: Number((quantity * unitPrice).toFixed(2)),
    stockQuantity: null,
    remark: line.remark || `参照单据 ${orderNo}`,
  };
}

async function applyStockOutReferenceFromRequisition(orderNo) {
  const source = requisitionReferenceByNo(orderNo);
  if (!source) return;

  modal.form.useDept = source.requestDept || modal.form.useDept || "";
  modal.form.useUser = source.requestUser || modal.form.useUser || "";
  if (!modal.form.outboundType) modal.form.outboundType = "参照请领";
  if (source.parentWarehouse && warehouseOptions.value.some((item) => item.value === source.parentWarehouse)) {
    modal.form.warehouseCode = source.parentWarehouse;
  }

  const sourceLines = Array.isArray(source.lines) ? source.lines : [];
  const enabledLines = sourceLines.filter((line) => line.materialCode && isActiveMaterialCode(line.materialCode));
  modal.form.lines = enabledLines.length
    ? enabledLines.map((line) => buildStockOutLineFromReference(line, source.orderNo))
    : [createEmptyLine("stockOut")];
  if (sourceLines.length && enabledLines.length < sourceLines.length) {
    message.warning("关联请领单中存在已禁用物资，已跳过对应明细");
  }
  if (!enabledLines.length) {
    message.warning("关联请领单没有可带入的启用物资明细，请手工补充");
  }
  await syncAllLineStockQuantities();
}

async function applyStockOutReferenceFromStockIn(orderNo) {
  const source = stockInReferenceByNo(orderNo);
  if (!source) return;

  if (!modal.form.outboundType) modal.form.outboundType = "参照入库";
  if (source.warehouseCode && warehouseOptions.value.some((item) => item.value === source.warehouseCode)) {
    modal.form.warehouseCode = source.warehouseCode;
  }

  const sourceLines = Array.isArray(source.lines) ? source.lines : [];
  const enabledLines = sourceLines.filter((line) => line.materialCode && isActiveMaterialCode(line.materialCode));
  modal.form.lines = enabledLines.length
    ? enabledLines.map((line) => buildStockOutLineFromReference(line, source.orderNo))
    : [createEmptyLine("stockOut")];
  if (sourceLines.length && enabledLines.length < sourceLines.length) {
    message.warning("关联入库单中存在已禁用物资，已跳过对应明细");
  }
  if (!enabledLines.length) {
    message.warning("关联入库单没有可带入的启用物资明细，请手工补充");
  }
  await syncAllLineStockQuantities();
}

function buildReturnLineFromStockIn(line, orderNo) {
  const material = materialLookup.value[line.materialCode] || {};
  const quantity = Number(line.quantity || 1);
  const unitPrice = Number(line.unitPrice || material.price || 1);
  return {
    materialCode: line.materialCode,
    quantity,
    unitPrice,
    amount: Number((quantity * unitPrice).toFixed(2)),
    stockQuantity: null,
    inboundQuantity: quantity,
    remark: line.remark || `参照入库单 ${orderNo}`,
  };
}

async function applyReturnReferenceFromStockIn(orderNo) {
  const source = stockInReferenceByNo(orderNo);
  if (!source) return;

  modal.form.purchaseDept = source.purchaseDept || modal.form.purchaseDept || "";
  if (source.supplierCode && isActiveSupplierCode(source.supplierCode)) {
    modal.form.supplierCode = source.supplierCode;
  } else if (source.supplierCode) {
    modal.form.supplierCode = undefined;
    message.warning("关联入库单的供应商已禁用，请重新选择启用供应商");
  }
  if (source.warehouseCode && warehouseOptions.value.some((item) => item.value === source.warehouseCode)) {
    modal.form.warehouseCode = source.warehouseCode;
  }

  const sourceLines = Array.isArray(source.lines) ? source.lines : [];
  const enabledLines = sourceLines.filter((line) => line.materialCode && isActiveMaterialCode(line.materialCode));
  modal.form.lines = enabledLines.length
    ? enabledLines.map((line) => buildReturnLineFromStockIn(line, source.orderNo))
    : [createEmptyLine("returnOrder")];
  if (sourceLines.length && enabledLines.length < sourceLines.length) {
    message.warning("关联入库单中存在已禁用物资，已跳过对应明细");
  }
  if (!enabledLines.length) {
    message.warning("关联入库单没有可带入的启用物资明细，请手工补充");
  }
  await syncAllLineStockQuantities();
}

function buildStockInLineFromPurchase(line, orderNo) {
  const material = materialLookup.value[line.materialCode] || {};
  const quantity = Number(line.quantity || line.requestedQuantity || 1);
  const unitPrice = Number(line.unitPrice || material.price || 1);
  return {
    materialCode: line.materialCode,
    quantity,
    unitPrice,
    amount: Number((quantity * unitPrice).toFixed(2)),
    stockQuantity: material.stockQty || 0,
    remark: line.remark || `参照采购单 ${orderNo}`,
  };
}

function applyPurchaseReference(orderNo) {
  const source = purchaseReferenceByNo(orderNo);
  if (!source) return;

  modal.form.purchaseDept = source.purchaseDept || modal.form.purchaseDept || "";
  modal.form.purchaser = source.purchaseUser || source.purchaser || modal.form.purchaser || "";

  if (source.supplierCode && isActiveSupplierCode(source.supplierCode)) {
    modal.form.supplierCode = source.supplierCode;
  } else if (source.supplierCode) {
    modal.form.supplierCode = undefined;
    message.warning("关联采购单的供应商已禁用，请重新选择启用供应商");
  }

  const sourceLines = Array.isArray(source.lines) ? source.lines : [];
  const enabledLines = sourceLines.filter((line) => line.materialCode && isActiveMaterialCode(line.materialCode));
  modal.form.lines = enabledLines.length
    ? enabledLines.map((line) => buildStockInLineFromPurchase(line, source.orderNo))
    : [createEmptyLine("stockIn")];
  if (sourceLines.length && enabledLines.length < sourceLines.length) {
    message.warning("关联采购单中存在已禁用物资，已跳过对应明细");
  }
  if (!enabledLines.length) {
    message.warning("关联采购单没有可带入的启用物资明细，请手工补充");
  }
}

async function handleEditorFieldChange(key) {
  if (currentModule.value === "purchase" && key === "relatedRequisitionNo") {
    try {
      await loadRequisitionReferences();
      applyRequisitionReference(modal.form.relatedRequisitionNo);
    } catch (err) {
      modalError.value = `请领单明细带入失败：${err.message}`;
    }
  }

  if (currentModule.value === "requisition" && key === "relatedHistoryNo") {
    try {
      await loadRequisitionReferences();
      applyRequisitionHistoryReference(modal.form.relatedHistoryNo);
    } catch (err) {
      modalError.value = `历史请领单明细带入失败：${err.message}`;
    }
  }

  if (currentModule.value === "stockOut" && key === "relatedRequisitionNo") {
    try {
      await loadRequisitionReferences();
      await applyStockOutReferenceFromRequisition(modal.form.relatedRequisitionNo);
    } catch (err) {
      modalError.value = `请领单明细带入失败：${err.message}`;
    }
  }

  if (currentModule.value === "stockOut" && key === "relatedStockInNo") {
    try {
      await loadStockInReferences();
      await applyStockOutReferenceFromStockIn(modal.form.relatedStockInNo);
    } catch (err) {
      modalError.value = `入库单明细带入失败：${err.message}`;
    }
  }

  if (key === "warehouseCode" && warehouseScopedMaterialModuleKeys.has(currentModule.value)) {
    try {
      await refreshWarehouseScopedMaterials(true);
    } catch (err) {
      modalError.value = `库房物资刷新失败：${err.message}`;
    }
  }

  if (key === "warehouseCode" && currentStockModuleKeys.has(currentModule.value)) {
    try {
      await syncAllLineStockQuantities();
    } catch (err) {
      modalError.value = `当前库存刷新失败：${err.message}`;
    }
  }

  if (currentModule.value === "stockIn" && key === "deliveryNo") {
    try {
      const deliveryNoError = await validateStockInDeliveryNoUnique();
      if (deliveryNoError) {
        modalError.value = deliveryNoError;
        message.warning(deliveryNoError);
      } else if (modalError.value.startsWith("送货单号")) {
        modalError.value = "";
      }
    } catch (err) {
      modalError.value = `送货单号校验失败：${err.message}`;
    }
  }

  if (currentModule.value === "stockIn" && key === "relatedPurchaseNo") {
    try {
      await loadPurchaseReferences();
      applyPurchaseReference(modal.form.relatedPurchaseNo);
    } catch (err) {
      modalError.value = `采购单明细带入失败：${err.message}`;
    }
  }

  if (currentModule.value === "returnOrder" && key === "relatedStockInNo") {
    try {
      await loadStockInReferences();
      await applyReturnReferenceFromStockIn(modal.form.relatedStockInNo);
    } catch (err) {
      modalError.value = `入库单明细带入失败：${err.message}`;
    }
  }
}

function lineMaterialText(line, field) {
  const material = materialLookup.value[line.materialCode];
  return material?.[field] || "";
}

function recalculateLine(index) {
  const line = modal.form.lines[index];
  if (!line) return;
  if (currentModule.value === "stockCheck") {
    const bookQuantity = Number(line.bookQuantity || 0);
    const actualQuantity = Number(line.actualQuantity || 0);
    const actualPrice = Number(line.actualPrice || 0);
    line.actualAmount = Number((actualQuantity * actualPrice).toFixed(2));
    line.diffQuantity = Number((actualQuantity - bookQuantity).toFixed(2));
    return;
  }
  const quantity = Number(line.quantity || 0);
  const unitPrice = Number(line.unitPrice || 0);
  line.amount = Number((quantity * unitPrice).toFixed(2));
}

async function syncLineMaterial(index) {
  const line = modal.form.lines[index];
  const material = materialLookup.value[line.materialCode];
  if (!material) return;
  try {
    await syncLineStockQuantity(line);
  } catch (err) {
    line.stockQuantity = material.stockQty || 0;
    modalError.value = `当前库存刷新失败：${err.message}`;
  }
  if (currentModule.value === "stockCheck") {
    line.bookQuantity = line.stockQuantity || 0;
    line.bookPrice = material.price || 1;
    if (!line.actualQuantity) line.actualQuantity = line.bookQuantity;
    if (!line.actualPrice) line.actualPrice = line.bookPrice;
    recalculateLine(index);
    return;
  }
  if (!line.unitPrice || line.unitPrice <= 0) line.unitPrice = material.price || 1;
  if (!line.quantity || line.quantity <= 0) line.quantity = 1;
  recalculateLine(index);
}

function normalizedWorkflowPayload() {
  return workflow.value.map((node, index) => ({
    node: Number(node.node || index + 1),
    name: normalizeWorkflowNodeName(node.name, index),
    approvers: normalizeApproverSelection(node),
    mode: node.mode || "serial",
    approvalTimeLimit:
      node.approvalTimeLimit == null || node.approvalTimeLimit === ""
        ? null
        : Number(node.approvalTimeLimit),
  }));
}

async function persistModal(submitAfterSave = false) {
  error.value = "";
  modalError.value = "";
  if (currentStockModuleKeys.has(currentModule.value)) {
    try {
      await syncAllLineStockQuantities();
    } catch (err) {
      modalError.value = `当前库存刷新失败：${err.message}`;
      return;
    }
  }
  const validationError = validateModalForm();
  if (validationError) {
    modalError.value = validationError;
    return;
  }

  try {
    const deliveryNoError = await validateStockInDeliveryNoUnique();
    if (deliveryNoError) {
      modalError.value = deliveryNoError;
      return;
    }
  } catch (err) {
    modalError.value = `送货单号校验失败：${err.message}`;
    return;
  }

  const amountMismatchConfirmed = await confirmStockInAmountMismatchIfNeeded();
  if (amountMismatchConfirmed == null) return;

  let savedOrder;
  let deferredError = "";
  try {
    const actor = actionActor.value || "system";
    const payload = {
      ...modal.form,
      actor,
      stockInAmountMismatchConfirmed: currentModule.value === "stockIn" ? amountMismatchConfirmed : undefined,
      lines: (modal.form.lines || []).map((line) => {
        const { __index, ...rest } = line;
        return {
          ...rest,
          amount: currentModule.value === "stockIn"
            ? normalizedLineAmount(line)
            : Number((Number(line.amount || 0) || Number(line.quantity || 0) * Number(line.unitPrice || 0)).toFixed(2)),
          actualAmount: currentModule.value === "stockCheck"
            ? Number((Number(line.actualAmount || 0) || Number(line.actualQuantity || 0) * Number(line.actualPrice || 0)).toFixed(2))
            : line.actualAmount,
          diffQuantity: currentModule.value === "stockCheck"
            ? Number((Number(line.actualQuantity || 0) - Number(line.bookQuantity || 0)).toFixed(2))
            : line.diffQuantity,
        };
      }),
    };
    const savedMode = modal.mode;
    if (savedMode === "create") {
      savedOrder = await createBusinessOrder(currentModule.value, payload);
    } else {
      savedOrder = await updateBusinessOrder(currentModule.value, modal.editId, payload);
    }
    closeOrderEditor();
    await nextTick();
    selectedOrderDetail.value = null;
    timelineData.value = null;
    await reloadCurrentView();
    if (submitAfterSave) {
      const targetOrder = findSavedOrder(savedOrder);
      if (!targetOrder?.id) throw new Error("未找到刚保存的单据，请刷新后在列表中点击提交");
      await submitBusinessOrder(currentModule.value, targetOrder.id, actor);
      message.success("单据已保存并提交");
      await reloadCurrentView();
      await inspectOrder(targetOrder.id);
    } else {
      message.success(savedMode === "create" ? "单据草稿已保存" : "单据修改已保存");
    }
  } catch (err) {
    if (savedOrder?.id || savedOrder?.orderNo) {
      deferredError = submitAfterSave
        ? `单据已保存为草稿，但提交失败：${err.message}`
        : `单据已保存，但刷新列表失败：${err.message}`;
      message.warning(deferredError);
      return;
    }
    deferredError = err.message;
    if (modal.visible) modalError.value = deferredError;
    else error.value = deferredError;
  }
}

async function submitModal() {
  await persistModal(false);
}

async function submitModalAndSubmit() {
  await persistModal(true);
}

async function submitOrder(id) {
  try {
    await submitBusinessOrder(currentModule.value, id, actionActor.value || "system");
    message.success("单据已提交");
    await reloadCurrentView();
    await inspectOrder(id);
  } catch (err) {
    error.value = err.message;
  }
}

function approveOrder(id) {
  Modal.confirm({
    title: "确认审核通过该单据？",
    content: "通过后将进入下一审批节点，或直接触发后续业务处理。",
    async onOk() {
      try {
        await approveBusinessOrder(currentModule.value, id, "页面审核通过", actionActor.value || "manager_1");
        message.success("单据审核通过");
        await reloadCurrentView();
        await inspectOrder(id);
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function rejectOrderWithReason(id, reason) {
  await rejectBusinessOrder(currentModule.value, id, reason, actionActor.value || "manager_1");
  message.success("单据已驳回");
  await reloadCurrentView();
  await inspectOrder(id);
}

function rejectOrder(id, presetReason) {
  const hasPresetReason = arguments.length > 1;
  const initialReason = String(presetReason || "").trim();
  if (hasPresetReason) {
    if (!initialReason) {
      message.warning("请先填写驳回原因");
      return;
    }
    rejectOrderWithReason(id, initialReason).catch((err) => {
      error.value = err.message;
    });
    return;
  }

  let rejectReason = "";
  Modal.confirm({
    title: "确认驳回该单据？",
    content: h("div", { class: "operations-review-dialog" }, [
      h(Input.TextArea, {
        rows: 4,
        maxlength: 50,
        showCount: true,
        placeholder: "请输入驳回原因",
        onChange: (event) => {
          rejectReason = event.target.value;
        },
      }),
    ]),
    async onOk() {
      const finalReason = String(rejectReason || "").trim();
      if (!finalReason) {
        message.warning("请先填写驳回原因");
        return Promise.reject(new Error("请先填写驳回原因"));
      }
      try {
        await rejectOrderWithReason(id, finalReason);
      } catch (err) {
        error.value = err.message;
      }
      return undefined;
    },
  });
}

function removeOrder(id) {
  Modal.confirm({
    title: "确认删除该单据？",
    content: "仅草稿和驳回状态允许删除，删除后将无法恢复。",
    async onOk() {
      try {
        await deleteBusinessOrder(currentModule.value, id);
        message.success("单据已删除");
        if (selectedOrderDetail.value?.id === id) {
          selectedOrderDetail.value = null;
          timelineData.value = null;
        }
        await reloadCurrentView();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function showTimeline(id) {
  await inspectOrder(id);
}

function buildOrderQueryParams(extra = {}) {
  const query = {
    ...filters,
    status: filters.status === MY_APPROVAL_STATUS ? "approving" : filters.status,
    ...extra,
  };
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function buildExportParams(format, scope) {
  const params = buildOrderQueryParams({ format, scope });
  if (scope === "currentPage") {
    const orderIds = pagedOrders.value.map((item) => item.id).filter(Boolean);
    if (!orderIds.length) {
      throw new Error("当前页暂无可导出单据");
    }
    params.orderIds = orderIds.join(",");
  }
  return params;
}

async function downloadExport() {
  try {
    const response = await exportBusinessOrders(currentModule.value, buildExportParams("excel", "all"));
    downloadBlobResponse(response, `${currentModule.value}_export.xls`);
    message.success("导出文件已下载");
  } catch (err) {
    error.value = err.message;
  }
}

function openExportDialog() {
  exportDialog.visible = true;
}

async function confirmExport() {
  try {
    const response = await exportBusinessOrders(
      currentModule.value,
      buildExportParams(exportDialog.format, exportDialog.scope)
    );
    downloadBlobResponse(response, `${currentModule.value}_export.${exportDialog.format === "pdf" ? "pdf" : "xls"}`);
    exportDialog.visible = false;
    message.success("导出文件已下载");
  } catch (err) {
    error.value = err.message;
  }
}

function resetUnifiedPrintDialog() {
  unifiedPrintDialog.visible = false;
  unifiedPrintDialog.title = "统一打印";
  unifiedPrintDialog.moduleKey = "";
  unifiedPrintDialog.loadTemplates = null;
  unifiedPrintDialog.buildPayload = null;
}

function handleUnifiedPrintDialogChange(open) {
  unifiedPrintDialog.visible = open;
}

function openUnifiedPrintDialog(config) {
  unifiedPrintDialog.title = config.title || "统一打印";
  unifiedPrintDialog.moduleKey = config.moduleKey || "";
  unifiedPrintDialog.loadTemplates = config.loadTemplates || null;
  unifiedPrintDialog.buildPayload = config.buildPayload || null;
  unifiedPrintDialog.visible = true;
}

function buildBusinessPrintPayload() {
  const templateType = currentBusinessTemplateType.value;
  if (selectedOrderDetail.value?.id) {
    return {
      ids: [selectedOrderDetail.value.id],
      orderId: selectedOrderDetail.value.id,
      templateType,
      page: orderPagination.current,
      pageSize: orderPagination.pageSize,
      scope: "selected",
    };
  }

  const orderIds = pagedOrders.value.map((item) => item.id).filter(Boolean);
  if (!orderIds.length) {
    throw new Error("当前页暂无可打印单据");
  }

  return {
    ids: orderIds,
    orderIds,
    templateType,
    page: orderPagination.current,
    pageSize: orderPagination.pageSize,
    scope: "currentPage",
  };
}

async function openPrintDialog() {
  error.value = "";
  try {
    if (!selectedOrderDetail.value?.id && !pagedOrders.value.length) {
      message.warning("当前暂无可打印单据");
      return;
    }

    openUnifiedPrintDialog({
      title: `${currentLabel.value || "业务单据"}打印`,
      moduleKey: currentModule.value,
      loadTemplates: () => fetchBusinessPrintTemplates(currentModule.value),
      buildPayload: () => buildBusinessPrintPayload(),
    });
  } catch (err) {
    error.value = err.message;
  }
}

function openMonthlyPrintDialog() {
  const ids = selectedMonthlyRecordIds.value.filter(Boolean);
  if (!ids.length) {
    message.warning("请先选择要打印的月结记录");
    return;
  }

  openUnifiedPrintDialog({
    title: "库房月结记录打印",
    moduleKey: "warehouse-monthly-records",
    buildPayload: () => ({
      ids,
    }),
  });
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

async function loadWarehouseMonthlyReportPreview(record) {
  if (!record?.id) return null;
  return fetchMonthlyReportPreview(record.id);
}

async function downloadWarehouseMonthlyReport(record) {
  if (!record?.id) {
    message.warning("请先选择月结报表记录");
    return;
  }
  try {
    const response = await downloadMonthlyReport(record.id);
    downloadBlobResponse(response, record.reportUrl?.replace(/\.json$/i, ".xls") || `warehouse-monthly-${record.id}.xls`);
    message.success("月结报表文件已下载");
  } catch (err) {
    error.value = err.message;
  }
}

function openCheckPrintDialog() {
  const ids = selectedCheckReportIds.value.filter(Boolean);
  if (!ids.length) {
    message.warning("请先选择要打印的核查报告");
    return;
  }

  openUnifiedPrintDialog({
    title: "库房核查报告打印",
    moduleKey: "warehouse-check-reports",
    buildPayload: () => ({
      ids,
    }),
  });
}

function openWarningPrintDialog() {
  const ids = selectedWarningRecordIds.value.filter(Boolean);
  if (!ids.length) {
    message.warning("请先选择要打印的预警记录");
    return;
  }

  openUnifiedPrintDialog({
    title: "库存预警记录打印",
    moduleKey: "warehouse-warning-records",
    buildPayload: () => ({
      ids,
    }),
  });
}

async function downloadTemplateFile() {
  try {
    const response = await downloadBusinessTemplate(currentModule.value, { templateType: "print" });
    downloadBlobResponse(response, `${currentModule.value}_template.xls`);
    message.success("模板文件已下载");
  } catch (err) {
    error.value = err.message;
  }
}

async function applyBatchWarningConfig() {
  const warehouseCodes = warehouseBatchForm.warehouseCodes.filter(Boolean);
  if (!warehouseCodes.length) {
    message.warning("请先选择要批量设置的库房");
    return;
  }

  let targetMaterials = [];
  if (warehouseBatchForm.targetType === "category") {
    if (warehouseBatchForm.materialCategory == null) {
      message.warning("请先选择物资分类");
      return;
    }
    targetMaterials = (overview.materials || []).filter(
      (item) => String(item.category ?? "") === String(warehouseBatchForm.materialCategory)
    );
    if (!targetMaterials.length) {
      message.warning("当前分类下暂无可配置的物资");
      return;
    }
  } else {
    if (!warehouseBatchForm.materialCode) {
      message.warning("请先选择物资");
      return;
    }
    const material = (overview.materials || []).find((item) => item.code === warehouseBatchForm.materialCode);
    if (!material) {
      message.warning("未找到所选物资，请刷新后重试");
      return;
    }
    targetMaterials = [material];
  }

  try {
    await Promise.all(
      warehouseCodes.flatMap((warehouseCode) =>
        targetMaterials.map((material) =>
          saveWarningConfig({
            warehouseCode,
            materialCode: material.code,
            minQty: warehouseBatchForm.minQty,
            maxQty: warehouseBatchForm.maxQty,
            actor: actionActor.value || "system",
          })
        )
      )
    );
    message.success(`已为 ${warehouseCodes.length} 个库房、${targetMaterials.length} 项物资保存预警配置`);
    warningFilters.activeTab = "configs";
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

function runBatchWarehouseAction() {
  const warehouseCodes = warehouseBatchForm.warehouseCodes.filter(Boolean);
  if (!warehouseCodes.length) {
    message.warning("请先选择要处理的库房");
    return;
  }

  const actionLabel = modeLabel(warehouseBatchForm.action);
  Modal.confirm({
    title: `确认批量执行“${actionLabel}”？`,
    content: `将对 ${warehouseCodes.length} 个库房执行该操作。`,
    async onOk() {
      try {
        await Promise.all(
          warehouseCodes.map((warehouseCode) =>
            runMonthlyAction({
              warehouseCode,
              action: warehouseBatchForm.action,
              month: monthlyForm.month,
              actor: actionActor.value || "system",
              remark: `批量${actionLabel}`,
            })
          )
        );
        message.success(`已完成 ${warehouseCodes.length} 个库房的${actionLabel}`);
        await Promise.all([loadOverview(), loadWarehouseData()]);
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function saveWorkflow() {
  try {
    if (!canManageWorkflowForCurrentModule.value) return;
    await saveBusinessWorkflow(currentModule.value, normalizedWorkflowPayload());
    message.success("审批流程已保存");
    await loadWorkflow();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitWarningConfig() {
  try {
    await saveWarningConfig(warningForm);
    message.success("预警配置已保存");
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

function removeWarningConfig(id) {
  Modal.confirm({
    title: "确认删除该预警配置？",
    async onOk() {
      try {
        await deleteWarningConfig(id);
        selectedWarningConfigIds.value = selectedWarningConfigIds.value.filter((item) => item !== id);
        message.success("预警配置已删除");
        await loadWarehouseData();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function removeSelectedWarningConfigs() {
  const ids = selectedWarningConfigIds.value.filter(Boolean);
  if (!ids.length) {
    message.warning("请先选择要删除的预警配置");
    return;
  }

  Modal.confirm({
    title: "确认批量删除预警配置？",
    content: `将删除 ${ids.length} 条预警配置记录。`,
    async onOk() {
      try {
        await Promise.all(ids.map((id) => deleteWarningConfig(id)));
        selectedWarningConfigIds.value = [];
        message.success("批量删除完成");
        await loadWarehouseData();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function runWarnings() {
  try {
    await runWarningScan();
    message.success("预警扫描完成");
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

function markWarningHandled(id) {
  openWarningHandleDialog([id]);
}

function markSelectedWarningsHandled() {
  const ids = selectedWarningRecordIds.value.filter(Boolean);
  if (!ids.length) {
    message.warning("请先选择要处理的预警记录");
    return;
  }
  openWarningHandleDialog(ids);
}

function openWarningHandleDialog(ids) {
  let remark = "";
  Modal.confirm({
    title: ids.length > 1 ? "确认批量标记预警为已处理？" : "确认标记该预警为已处理？",
    content: h("div", { class: "operations-review-dialog" }, [
      h(Input.TextArea, {
        rows: 4,
        maxlength: 200,
        showCount: true,
        placeholder: "请输入处理备注（选填）",
        onChange: (event) => {
          remark = event.target.value;
        },
      }),
    ]),
    async onOk() {
      try {
        await Promise.all(
          ids.map((id) =>
            handleWarningRecord(id, {
              actor: actionActor.value || "system",
              remark: String(remark || "").trim(),
            })
          )
        );
        selectedWarningRecordIds.value = selectedWarningRecordIds.value.filter((id) => !ids.includes(id));
        message.success(ids.length > 1 ? "批量处理完成" : "预警已处理");
        await loadWarehouseData();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function removeWarningRecord(id) {
  openWarningDeleteDialog([id]);
}

function removeSelectedWarningRecords() {
  const ids = selectedWarningRecordIds.value.filter(Boolean);
  if (!ids.length) {
    message.warning("请先选择要删除的预警记录");
    return;
  }
  openWarningDeleteDialog(ids);
}

function openWarningDeleteDialog(ids) {
  Modal.confirm({
    title: ids.length > 1 ? "确认批量删除预警记录？" : "确认删除该预警记录？",
    content: ids.length > 1 ? `将删除 ${ids.length} 条预警记录。` : "删除后将无法恢复。",
    async onOk() {
      try {
        await Promise.all(ids.map((id) => deleteWarningRecord(id)));
        selectedWarningRecordIds.value = selectedWarningRecordIds.value.filter((id) => !ids.includes(id));
        message.success(ids.length > 1 ? "批量删除完成" : "预警记录已删除");
        await loadWarehouseData();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function runCheck() {
  if (auditForm.scope === "warehouse") {
    if (!auditForm.warehouseCode) {
      message.warning("选择当前库房核查时，请先选择库房");
      return;
    }
    if (!isActiveWarehouseCode(auditForm.warehouseCode)) {
      message.warning("所选库房不存在或已停用，请重新选择库房");
      return;
    }
  }
  loading.warehouse = true;
  try {
    const report = await runOneClickCheck({
      warehouseCode: auditForm.scope === "warehouse" ? auditForm.warehouseCode : undefined,
      month: auditForm.month,
      scope: auditForm.scope,
      checkType: auditForm.checkType,
      actor: actionActor.value || "system",
    });
    message.success("核查完成");
    await loadWarehouseData();
    selectedCheckReportIds.value = report?.id ? [report.id] : selectedCheckReportIds.value;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.warehouse = false;
  }
}

function submitMonthlyAction() {
  const actionLabel = modeLabel(monthlyForm.action);
  const warehouse = (overview.warehouses || []).find((item) => item.code === monthlyForm.warehouseCode);
  if (!warehouse) {
    message.warning("请先选择有效库房");
    return;
  }
  if (monthlyPermissionActions.has(monthlyForm.action) && !isFlagEnabled(warehouse.monthlyAuthFlag)) {
    message.warning("当前库房未开启月结权限，请先在库房档案中勾选“是否具有月结权限”。");
    return;
  }
  Modal.confirm({
    title: `确认执行“${actionLabel}”？`,
    content: `${monthlyForm.warehouseCode} 将执行 ${actionLabel}。`,
    async onOk() {
      try {
        await runMonthlyAction({ ...monthlyForm, actor: actionActor.value || "system" });
        message.success("月结操作已执行");
        resetMonthlyForm();
        await Promise.all([loadOverview(), loadWarehouseData()]);
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function buildDetailSummaryItems(detail) {
  if (!detail) return [];
  const stockCheckQuantityTotal = (detail.lines || []).reduce(
    (sum, line) => sum + Number(line.actualQuantity ?? line.quantity ?? 0),
    0
  );
  const common = [
    { label: "单号", value: detail.orderNo },
    { label: "状态", value: statusLabel(detail.status) },
    { label: "来源方式", value: modeLabel(detail.mode) },
  ];

  if (currentModule.value === "purchase") {
    return [
      ...common,
      { label: "采购部门", value: detail.purchaseDept },
      { label: "采购人员", value: detail.purchaseUser },
      { label: "供应商", value: supplierLabel(detail.supplierCode) },
      { label: "到货截止", value: formatDate(detail.arrivalDeadline) },
      { label: "关联请领单号", value: detail.relatedRequisitionNo },
      { label: "总金额", value: detail.totalAmount },
    ];
  }
  if (currentModule.value === "requisition") {
    return [
      ...common,
      { label: "请领类型", value: detail.requisitionType },
      { label: "请领部门", value: detail.requestDept },
      { label: "上级库房", value: detail.parentWarehouse },
      { label: "请领人", value: detail.requestUser },
      { label: "请领日期", value: formatDate(detail.requestTime) },
      { label: "关联历史单号", value: detail.relatedHistoryNo },
    ];
  }
  if (currentModule.value === "stockIn") {
    return [
      ...common,
      { label: "入库库房", value: detail.warehouseCode },
      { label: "入库日期", value: formatDate(detail.inboundTime) },
      { label: "采购部门", value: detail.purchaseDept },
      { label: "库管员", value: detail.storekeeper },
      { label: "采购员", value: detail.purchaser },
      { label: "供应商", value: supplierLabel(detail.supplierCode) },
      { label: "收货人", value: detail.receiver },
      { label: "送货单号", value: detail.deliveryNo },
      { label: "关联采购单号", value: detail.relatedPurchaseNo },
      { label: "入库总数量", value: detail.totalQuantity },
      { label: "入库总金额", value: detail.totalAmount },
    ];
  }
  if (currentModule.value === "stockOut") {
    return [
      ...common,
      { label: "出库库房", value: detail.warehouseCode },
      { label: "出库方式", value: outboundTypeLabel(detail.outboundType, detail.mode) },
      { label: "领用部门", value: detail.useDept },
      { label: "领用人", value: detail.useUser },
      { label: "出库日期", value: formatDate(detail.outboundTime) },
      { label: "关联单号", value: getRelatedOrderNo(detail) },
      { label: "出库总数量", value: detail.totalQuantity },
      { label: "总金额", value: detail.totalAmount },
    ];
  }
  if (currentModule.value === "stockCheck") {
    return [
      ...common,
      { label: "盘点库房", value: detail.warehouseCode },
      { label: "盘点人", value: detail.checker },
      { label: "盘点日期", value: formatDate(detail.checkDate) },
      { label: "盘点结果", value: checkResultLabel(checkResultValue(detail)) },
      { label: "盘点数量总和", value: stockCheckQuantityTotal },
      { label: "差异金额", value: detail.differenceAmount ?? detail.totalAmount },
      { label: "盘点条目", value: detail.lines?.length },
    ];
  }
  if (currentModule.value === "returnOrder") {
    return [
      ...common,
      { label: "退货单号", value: detail.returnNo },
      { label: "采购部门", value: detail.purchaseDept },
      { label: "供应商", value: supplierLabel(detail.supplierCode) },
      { label: "退货库房", value: detail.warehouseCode },
      { label: "退货人", value: detail.returnPerson },
      { label: "关联入库单号", value: detail.relatedStockInNo },
    ];
  }
  if (currentModule.value === "lossOrder") {
    return [
      ...common,
      { label: "报损单号", value: detail.lossNo },
      { label: "报损库房", value: detail.warehouseCode },
      { label: "报损人", value: detail.lossPerson },
      { label: "报损日期", value: formatDate(detail.lossDate) },
      { label: "报损原因", value: detail.reason },
      { label: "报损总数量", value: detail.totalQuantity },
      { label: "报损总金额", value: detail.totalAmount },
    ];
  }
  return [
    ...common,
    { label: "报溢单号", value: detail.overflowNo },
    { label: "报溢库房", value: detail.warehouseCode },
    { label: "报溢人", value: detail.overflowPerson },
    { label: "报溢日期", value: formatDate(detail.overflowDate) },
    { label: "报溢原因", value: detail.reason },
    { label: "报溢总数量", value: detail.totalQuantity },
    { label: "报溢总金额", value: detail.totalAmount },
  ];
}

watch(
  () => auditForm.scope,
  (scope) => {
    if (scope !== "warehouse") {
      auditForm.warehouseCode = undefined;
    }
  }
);

watch(
  () => ({
    visible: modal.visible,
    moduleKey: currentModule.value,
    mode: modal.form?.mode || "",
    warehouseCode: modal.form?.warehouseCode || "",
    materialCodes: (modal.form?.lines || []).map((line) => line?.materialCode || "").join("|"),
  }),
  async () => {
    try {
      await refreshWarehouseScopedMaterials();
    } catch (err) {
      modalError.value = `库房物资刷新失败：${err.message}`;
    }
    await refreshEditorCurrentStockQuantities();
  },
  { flush: "post" }
);

onMounted(reloadCurrentView);

watch(
  () => currentUser.value?.username,
  (value) => {
    actionActor.value = value || "";
  },
  { immediate: true }
);

watch(
  () => currentUser.value?.id,
  () => {
    if (!showWorkbench.value || !canManageWorkflowForCurrentModule.value) return;
    loadWorkflow().catch((err) => {
      error.value = err.message;
    });
  }
);

watch(
  () => route.path,
  () => {
    syncRouteState();
    resetUnifiedPrintDialog();
    resetTemplateDrawerState({ close: true });
    reloadCurrentView();
  }
);

watch(
  () => modal.form.mode,
  () => {
    if (!modal.form) return;
    if (currentModule.value === "purchase" && modal.form.mode !== "fromRequisition") {
      modal.form.relatedRequisitionNo = "";
    }
    if (currentModule.value === "purchase" && modal.form.mode === "fromRequisition") {
      loadRequisitionReferences().catch((err) => {
        modalError.value = `请领单关联选项加载失败：${err.message}`;
      });
    }
    if (currentModule.value === "requisition" && !["clone", "fromHistory"].includes(modal.form.mode)) {
      modal.form.relatedHistoryNo = "";
    }
    if (currentModule.value === "requisition" && ["clone", "fromHistory"].includes(modal.form.mode)) {
      loadRequisitionReferences().catch((err) => {
        modalError.value = `历史请领单关联选项加载失败：${err.message}`;
      });
    }
    if (currentModule.value === "stockIn" && modal.form.mode !== "fromPurchase") {
      modal.form.relatedPurchaseNo = "";
    }
    if (currentModule.value === "stockIn" && modal.form.mode === "fromPurchase") {
      loadPurchaseReferences().catch((err) => {
        modalError.value = `采购单关联选项加载失败：${err.message}`;
      });
    }
    if (currentModule.value === "stockOut") {
      if (modal.form.mode !== "fromRequisition") modal.form.relatedRequisitionNo = "";
      if (modal.form.mode !== "fromStockIn") modal.form.relatedStockInNo = "";
      if (modal.form.mode === "fromRequisition") {
        loadRequisitionReferences().catch((err) => {
          modalError.value = `请领单关联选项加载失败：${err.message}`;
        });
      }
      if (modal.form.mode === "fromStockIn") {
        loadStockInReferences().catch((err) => {
          modalError.value = `入库单关联选项加载失败：${err.message}`;
        });
      }
    }
    if (currentModule.value === "returnOrder" && modal.form.mode !== "fromStockIn") {
      modal.form.relatedStockInNo = "";
    }
    if (currentModule.value === "returnOrder" && modal.form.mode === "fromStockIn") {
      loadStockInReferences().catch((err) => {
        modalError.value = `入库单关联选项加载失败：${err.message}`;
      });
    }
  }
);
</script>

