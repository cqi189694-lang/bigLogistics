<template>
  <div class="page-shell">
    <a-row :gutter="16">
      <a-col v-if="showSidebar" :xs="24" :xl="6">
        <ReportTemplateList
          v-if="showTemplateSidebar"
          :columns="templateColumns"
          :data-source="pagedTemplates"
          :filters="templateFilters"
          :report-type-options="templateTypeOptions"
          :row-selection="templateRowSelection"
          :selected-row-keys="selectedTemplateIds"
          :pagination="templatePagination"
          :loading="loading.templates"
          @update:filters="updateTemplateFilters"
          @change="handleTemplateTableChange"
          @refresh="loadTemplates"
          @create="createDefaultTemplate"
          @use="useTemplate"
          @edit="openDesignerFromTemplate"
          @default="makeDefault"
          @remove="removeTemplate"
          @batch-remove="removeSelectedTemplates"
        />
        <ReportCategoryMenu
          v-else
          :groups="reportGroups"
          :selected-key="form.reportType"
          :open-keys="openGroups"
          @update:openKeys="handleOpenChange"
          @select="handleReportSelect"
        />
      </a-col>

      <a-col :xs="24" :xl="showSidebar ? 18 : 24">
        <template v-if="currentView === 'report'">
          <ReportFilterForm
            :form="form"
            :date-range="dateRange"
            :all-report-options="allReportOptions"
            :current-group="currentGroup"
            :document-status-options="documentStatusOptions"
            :inventory-status-options="inventoryStatusOptions"
            :invoice-type-options="invoiceTypeOptions"
            :temporary-status-options="temporaryStatusOptions"
            :material-category-options="materialCategoryOptions"
            :stock-movement-options="stockMovementOptions"
            @query="runQuery"
            @reset="resetFilters"
            @manageTemplates="router.push('/reports/template-manager')"
            @logs="router.push('/reports/operation-logs')"
            @preference="loadPreference"
            @export="openExportModal"
            @print="openPrintModal"
          />

          <ReportSummaryCards
            :active-report-label="activeReportLabel"
            :summary="summary"
            :template-label="currentTemplateLabel"
          />

          <a-card :bordered="false" class="page-card query-card">
            <div class="page-toolbar">
              <div>
                <h3 class="page-title" style="font-size: 18px">报表数据展示区</h3>
                <p class="page-description">支持当前页关键字过滤、排序与分页浏览。</p>
              </div>
              <a-input v-model:value="tableKeyword" allow-clear placeholder="筛选当前页关键字" style="width: 240px" />
            </div>
          </a-card>

          <a-alert v-if="error" type="error" show-icon :message="error" closable @close="error = ''" />
          <ReportDataTable :columns="tableColumns" :data-source="pagedRows" :pagination="tablePagination" :loading="loading.table" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'reportActions'">
                <a-space wrap size="small">
                  <a-button type="link" size="small" @click="openRowPreview(record)">查看详情</a-button>
                  <a-button v-if="drillTarget(record)" type="link" size="small" @click="openBusinessDocument(record)">业务单据</a-button>
                </a-space>
              </template>
            </template>
          </ReportDataTable>
          <ReportResultPreview :content="info" />
        </template>

        <template v-else-if="currentView === 'designer'">
          <a-card :bordered="false" class="page-card">
            <div class="page-toolbar">
              <div>
                <h2 class="page-title">模板设计器</h2>
                <p class="page-description">按 PRD 的左中右三栏结构，支持字段组件、画布预览与属性编辑。</p>
              </div>
              <a-space wrap>
                <a-button :disabled="!canUndoDesigner" @click="undoDesigner">撤销</a-button>
                <a-button :disabled="!canRedoDesigner" @click="redoDesigner">重做</a-button>
                <a-button @click="previewDesigner">预览</a-button>
                <a-button @click="resetDesigner">重置</a-button>
                <a-button type="primary" @click="saveDesigner">保存模板</a-button>
                <a-button :disabled="!designer.templateId" @click="setDesignerDefault">设为默认</a-button>
                <a-button @click="cancelDesigner">取消</a-button>
              </a-space>
            </div>
          </a-card>

          <a-alert v-if="error" type="error" show-icon :message="error" closable @close="error = ''" />

          <a-row :gutter="16">
            <a-col :xs="24" :xl="6">
              <a-card :bordered="false" class="page-card" title="字段组件区">
                <a-space direction="vertical" style="width: 100%">
                  <a-select v-model:value="designer.templateId" allow-clear placeholder="选择模板" :options="templateOptions" @change="loadDesignerTemplate" />
                  <a-input v-model:value="designer.templateName" placeholder="请输入唯一模板名称" />
                </a-space>
                <div class="designer-block-list">
                  <button v-for="field in designerFields" :key="field.key" class="designer-chip" type="button" draggable="true" @dragstart="startDesignerFieldDrag(field)" @click="addDesignerBlock(field)">
                    <strong>{{ field.label }}</strong>
                    <span>{{ field.group }}</span>
                  </button>
                </div>
              </a-card>
            </a-col>

            <a-col :xs="24" :xl="10">
              <a-card :bordered="false" class="page-card" title="模板编辑区">
                <div class="designer-canvas" :class="{ 'is-drag-over': designerDrag.overCanvas }" @dragover.prevent="handleDesignerCanvasDragOver" @dragleave="handleDesignerCanvasDragLeave" @drop.prevent="handleDesignerCanvasDrop">
                  <div class="designer-canvas__meta">
                    <span>{{ activeReportLabel }}</span>
                    <span>{{ printModal.paperSize }}</span>
                    <span>{{ printModal.orientation === 'landscape' ? '横向' : '纵向' }}</span>
                  </div>
                  <div class="designer-drop-hint">拖拽左侧字段到画布，或点击字段快速添加。</div>
                  <div v-if="!designer.blocks.length" class="designer-empty">从左侧添加字段组件开始设计模板。</div>
                  <button
                    v-for="block in designer.blocks"
                    :key="block.id"
                    type="button"
                    :class="['designer-canvas__block', designer.selectedBlockId === block.id ? 'is-active' : '']"
                    @click="designer.selectedBlockId = block.id"
                  >
                    <div class="designer-canvas__block-header">
                      <div>
                        <div class="designer-canvas__block-title">{{ block.label }}</div>
                        <div class="designer-canvas__block-meta">{{ alignLabel(block.align) }} / {{ block.fontSize }}px</div>
                      </div>
                      <a-space size="small">
                        <a-button size="small" @click.stop="moveDesignerBlock(block.id, -1)">上移</a-button>
                        <a-button size="small" @click.stop="moveDesignerBlock(block.id, 1)">下移</a-button>
                      </a-space>
                    </div>
                  </button>
                </div>
              </a-card>
            </a-col>

            <a-col :xs="24" :xl="8">
              <a-card :bordered="false" class="page-card" title="属性设置区">
                <a-form layout="vertical">
                  <a-form-item label="页面标题"><a-input v-model:value="designer.pageTitle" /></a-form-item>
                  <a-form-item label="页脚备注"><a-textarea v-model:value="designer.footerNote" :rows="3" /></a-form-item>
                  <a-form-item label="水印文字"><a-input v-model:value="designer.watermark" /></a-form-item>
                </a-form>
                <template v-if="selectedDesignerBlock">
                  <a-divider style="margin: 12px 0" />
                  <a-form layout="vertical">
                    <a-form-item label="字段标题"><a-input v-model:value="selectedDesignerBlock.label" /></a-form-item>
                    <a-form-item label="字体大小"><a-slider v-model:value="selectedDesignerBlock.fontSize" :min="10" :max="24" /></a-form-item>
                    <a-form-item label="对齐方式">
                      <a-radio-group v-model:value="selectedDesignerBlock.align">
                        <a-radio-button value="left">左</a-radio-button>
                        <a-radio-button value="center">中</a-radio-button>
                        <a-radio-button value="right">右</a-radio-button>
                      </a-radio-group>
                    </a-form-item>
                    <a-form-item label="是否加粗"><a-switch v-model:checked="selectedDesignerBlock.bold" /></a-form-item>
                    <a-button danger block @click="removeDesignerBlock(selectedDesignerBlock.id)">删除字段</a-button>
                  </a-form>
                </template>
              </a-card>
            </a-col>
          </a-row>

          <ReportResultPreview :content="info" />
        </template>

        <template v-else-if="currentView === 'manager'">
          <a-card :bordered="false" class="page-card">
            <div class="page-toolbar">
              <div>
                <h2 class="page-title">模板管理</h2>
                <p class="page-description">支持模板名称、报表类型查询与批量删除。</p>
              </div>
              <a-space wrap>
                <a-button @click="openDesignerForCreate">新增模板设计</a-button>
                <a-button @click="loadTemplates">刷新模板</a-button>
              </a-space>
            </div>
          </a-card>

          <a-alert v-if="error" type="error" show-icon :message="error" closable @close="error = ''" />

          <a-card :bordered="false" class="page-card">
            <a-table row-key="id" :columns="managerColumns" :data-source="pagedManagerTemplates" :pagination="managerPagination" :row-selection="templateRowSelection" :loading="loading.templates" @change="handleManagerTableChange">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'reportType'">{{ reportTypeLabel(record.content?.reportType) }}</template>
                <template v-else-if="column.key === 'isDefault'">
                  <a-tag :color="record.isDefault === 1 ? 'green' : 'default'">{{ record.isDefault === 1 ? "默认" : "普通" }}</a-tag>
                </template>
                <template v-else-if="column.key === 'actions'">
                  <a-space wrap>
                    <a-button type="link" size="small" @click="openDesignerFromTemplate(record.id)">编辑</a-button>
                    <a-button type="link" size="small" @click="makeDefault(record.id)">设为默认</a-button>
                    <a-button danger type="link" size="small" @click="removeTemplate(record.id)">删除</a-button>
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
                <h2 class="page-title">报表操作日志</h2>
                <p class="page-description">支持按动作过滤，追踪查询、导出与打印记录。</p>
              </div>
              <a-space wrap>
                <a-select v-model:value="logFilters.action" allow-clear placeholder="全部动作" :options="logActionOptions" style="width: 160px" />
                <a-button @click="loadLogs">刷新日志</a-button>
              </a-space>
            </div>
          </a-card>

          <a-alert v-if="error" type="error" show-icon :message="error" closable @close="error = ''" />

          <a-card :bordered="false" class="page-card">
            <a-table row-key="id" :columns="logColumns" :data-source="pagedLogs" :pagination="logPagination" :loading="loading.logs" @change="handleLogTableChange">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'action'"><a-tag :color="logActionColor(record.action)">{{ logActionLabel(record.action) }}</a-tag></template>
                <template v-else-if="column.key === 'reportType'">{{ reportTypeLabel(record.reportType) }}</template>
                <template v-else-if="column.key === 'detail'"><a-button type="link" size="small" @click="info = JSON.stringify(record, null, 2)">查看明细</a-button></template>
              </template>
            </a-table>
          </a-card>

          <ReportResultPreview :content="info" />
        </template>
      </a-col>
    </a-row>

    <ExportSettingsModal :open="exportModal.visible" :state="exportModal" @update:open="exportModal.visible = $event" @confirm="runExport" />
    <PrintSettingsModal :open="printModal.visible" :state="printModal" :template-options="templateOptions" @update:open="printModal.visible = $event" @confirm="runPrint" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";
import { useRoute, useRouter } from "vue-router";
import { createTemplate, deleteTemplate, exportReport, fetchReportLogs, fetchReportPreference, fetchTemplates, printReport, queryReport, setDefaultTemplate, updateTemplate } from "../api/prd";
import ExportSettingsModal from "../components/report/ExportSettingsModal.vue";
import PrintSettingsModal from "../components/report/PrintSettingsModal.vue";
import ReportCategoryMenu from "../components/report/ReportCategoryMenu.vue";
import ReportDataTable from "../components/report/ReportDataTable.vue";
import ReportFilterForm from "../components/report/ReportFilterForm.vue";
import ReportResultPreview from "../components/report/ReportResultPreview.vue";
import ReportSummaryCards from "../components/report/ReportSummaryCards.vue";
import ReportTemplateList from "../components/report/ReportTemplateList.vue";

const route = useRoute();
const router = useRouter();

const reportGroups = [{ key: "finance", label: "财务类报表", children: [{ value: "finance-psi", label: "进销存月报" }, { value: "finance-stockin", label: "入库汇总月报" }, { value: "finance-stockout", label: "出库汇总月报" }, { value: "finance-temporary", label: "暂估统计报表" }, { value: "finance-invoice", label: "发票统计报表" }] }, { key: "inventory", label: "库存类报表", children: [{ value: "inventory-current", label: "库存现存量" }, { value: "inventory-ledger", label: "库存台账" }, { value: "inventory-flow", label: "出入库流水" }, { value: "inventory-detail", label: "出入库明细" }, { value: "inventory-purchase-ledger", label: "采购订单台账" }] }];
const designerFields = [{ key: "title", label: "报表标题", group: "基础信息" }, { key: "dateRange", label: "统计日期", group: "基础信息" }, { key: "summary", label: "汇总字段", group: "统计数据" }, { key: "operator", label: "操作人", group: "统计数据" }, { key: "remark", label: "备注字段", group: "备注字段" }];
const operationTemplateOptions = [
  { value: "operation-purchase", label: "采购订单打印模板" },
  { value: "operation-loss", label: "一级库报损打印模板" },
  { value: "operation-overflow", label: "一级库报溢打印模板" },
];
const allReportOptions = reportGroups.flatMap((group) => group.children);
const openGroups = ref(reportGroups.map((item) => item.key));
const loading = reactive({ table: false, templates: false, logs: false });
const error = ref("");
const info = ref(null);
const templates = ref([]);
const reportLogs = ref([]);
const rows = ref({ columns: [], data: [] });
const summary = reactive({ totalRows: null, generatedAt: "" });
const tableKeyword = ref("");
const selectedTemplateIds = ref([]);
const form = reactive({ reportType: "inventory-current", warehouse: "", material: "", userId: "", templateId: undefined, documentStatus: undefined, inventoryStatus: undefined, invoiceType: undefined, temporaryStatus: undefined, materialCategory: undefined, stockMovementType: undefined });
const dateRange = reactive({ start: "2026-03-01", end: "2026-03-31" });
const exportModal = reactive({ visible: false, format: "excel", scope: "all" });
const printModal = reactive({ visible: false, templateId: undefined, orientation: "portrait", paperSize: "A4", margin: "normal" });
const tablePagination = reactive({ current: 1, pageSize: 20, total: 0, showSizeChanger: true, pageSizeOptions: ["10", "20", "50", "100"] });
const templatePagination = reactive({ current: 1, pageSize: 5, total: 0, showSizeChanger: true });
const managerPagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });
const logPagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });
const templateFilters = reactive({ keyword: "", reportType: undefined });
const logFilters = reactive({ action: undefined });
const designer = reactive({ templateId: undefined, templateName: "", pageTitle: "", footerNote: "", watermark: "", blocks: [], selectedBlockId: undefined });
const designerHistory = reactive({ past: [], future: [], restoring: false });
const designerDrag = reactive({ fieldKey: "", overCanvas: false });

const documentStatusOptions = [{ label: "全部", value: "all" }, { label: "已审核", value: "approved" }, { label: "未审核", value: "pending" }, { label: "驳回", value: "rejected" }];
const inventoryStatusOptions = [{ label: "全部", value: "all" }, { label: "正常", value: "normal" }, { label: "不足", value: "low" }, { label: "超额", value: "over" }];
const invoiceTypeOptions = [{ label: "全部", value: "all" }, { label: "增值税专用发票", value: "vat-special" }, { label: "增值税普通发票", value: "vat-standard" }, { label: "电子发票", value: "electronic" }];
const temporaryStatusOptions = [{ label: "全部", value: "all" }, { label: "已暂估", value: "temporary" }, { label: "已转正", value: "settled" }, { label: "待跟进", value: "pending" }];
const materialCategoryOptions = [{ label: "全部", value: "all" }, { label: "药品", value: "medicine" }, { label: "高值耗材", value: "high-value-consumable" }, { label: "低值耗材", value: "low-value-consumable" }, { label: "办公用品", value: "office-supplies" }];
const stockMovementOptions = [{ label: "全部", value: "all" }, { label: "入库", value: "inbound" }, { label: "出库", value: "outbound" }, { label: "调拨", value: "transfer" }, { label: "盘点", value: "stocktake" }];
const logActionOptions = [{ label: "查询", value: "query" }, { label: "导出", value: "export" }, { label: "打印", value: "print" }];
const templateColumns = [{ title: "模板名称", dataIndex: "templateName", key: "templateName" }, { title: "类型", key: "isDefault", width: 90 }, { title: "创建人", dataIndex: "createUser", key: "createUser", width: 100 }, { title: "操作", key: "actions", width: 110 }];
const managerColumns = [{ title: "模板名称", dataIndex: "templateName", key: "templateName" }, { title: "报表类型", key: "reportType", width: 160 }, { title: "创建人", dataIndex: "createUser", key: "createUser", width: 100 }, { title: "创建时间", dataIndex: "createTime", key: "createTime", width: 180 }, { title: "默认", key: "isDefault", width: 90 }, { title: "操作", key: "actions", width: 180 }];
const logColumns = [{ title: "时间", dataIndex: "operateTime", key: "operateTime", width: 180 }, { title: "动作", key: "action", width: 100 }, { title: "报表类型", key: "reportType", width: 160 }, { title: "操作人", dataIndex: "operateUser", key: "operateUser", width: 100 }, { title: "明细", key: "detail", width: 100 }];

const currentGroup = computed(() => reportGroups.find((group) => group.children.some((item) => item.value === form.reportType))?.key || "");
const currentView = computed(() => route.path === "/reports/template-designer" ? "designer" : route.path === "/reports/template-manager" ? "manager" : route.path === "/reports/operation-logs" ? "logs" : "report");
const contextTemplateType = computed(() => String(route.query.templateType || ""));
const templateTypeOptions = computed(() => {
  const options = [...allReportOptions];
  if (contextTemplateType.value && !options.some((item) => item.value === contextTemplateType.value)) {
    options.push(operationTemplateOptions.find((item) => item.value === contextTemplateType.value) || { value: contextTemplateType.value, label: String(route.query.sourceLabel || contextTemplateType.value) });
  }
  return options;
});
const showReportSidebar = computed(() => currentView.value === "report");
const showTemplateSidebar = computed(() => currentView.value === "manager");
const showSidebar = computed(() => showReportSidebar.value || showTemplateSidebar.value);
const activeTemplateType = computed(() => currentView.value === "report" ? form.reportType : contextTemplateType.value || form.reportType);
const activeReportLabel = computed(() => templateTypeOptions.value.find((item) => item.value === activeTemplateType.value)?.label || activeTemplateType.value);
const templateOptions = computed(() => templates.value.filter((item) => !activeTemplateType.value || getTemplateType(item) === activeTemplateType.value).map((item) => ({ label: item.templateName, value: item.id })));
const currentTemplateLabel = computed(() => !form.templateId ? "系统默认" : templates.value.find((item) => item.id === form.templateId)?.templateName || form.templateId);
const selectedDesignerBlock = computed(() => designer.blocks.find((item) => item.id === designer.selectedBlockId) || null);
const templateRowSelection = computed(() => ({ selectedRowKeys: selectedTemplateIds.value, onChange: (keys) => { selectedTemplateIds.value = keys; } }));
const designerSnapshot = computed(() => JSON.stringify({
  templateId: designer.templateId ?? null,
  templateName: designer.templateName,
  pageTitle: designer.pageTitle,
  footerNote: designer.footerNote,
  watermark: designer.watermark,
  selectedBlockId: designer.selectedBlockId ?? null,
  blocks: designer.blocks.map((item) => ({
    id: item.id,
    key: item.key,
    label: item.label,
    group: item.group,
    align: item.align,
    fontSize: item.fontSize,
    bold: item.bold,
  })),
}));
const canUndoDesigner = computed(() => designerHistory.past.length > 1);
const canRedoDesigner = computed(() => designerHistory.future.length > 0);

const filteredRows = computed(() => {
  const data = (rows.value.data || []).map((item, index) => ({ __rowKey: index, ...item }));
  const keyword = tableKeyword.value.trim().toLowerCase();
  return !keyword ? data : data.filter((item) => JSON.stringify(item).toLowerCase().includes(keyword));
});
const baseTableColumns = computed(() => (rows.value.columns || []).map((column) => ({ title: column.label, dataIndex: column.key, key: column.key, align: /金额|数量|合计|单价|现存|Qty|Amount|Price/.test(column.label) ? "right" : "left", sorter: (a, b) => typeof a[column.key] === "number" || typeof b[column.key] === "number" ? Number(a[column.key] || 0) - Number(b[column.key] || 0) : String(a[column.key] || "").localeCompare(String(b[column.key] || "")) })));
const tableColumns = computed(() => {
  const columns = [...baseTableColumns.value];
  if (currentView.value === "report" && filteredRows.value.length) {
    columns.push({ title: "操作", key: "reportActions", width: 170, fixed: "right" });
  }
  return columns;
});
const pagedRows = computed(() => { tablePagination.total = filteredRows.value.length; const start = (tablePagination.current - 1) * tablePagination.pageSize; return filteredRows.value.slice(start, start + tablePagination.pageSize); });
const filteredTemplates = computed(() => templates.value.filter((item) => (!templateFilters.keyword || String(item.templateName || "").toLowerCase().includes(templateFilters.keyword.toLowerCase())) && (!templateFilters.reportType || getTemplateType(item) === templateFilters.reportType)));
const pagedTemplates = computed(() => { templatePagination.total = filteredTemplates.value.length; const start = (templatePagination.current - 1) * templatePagination.pageSize; return filteredTemplates.value.slice(start, start + templatePagination.pageSize); });
const pagedManagerTemplates = computed(() => { managerPagination.total = filteredTemplates.value.length; const start = (managerPagination.current - 1) * managerPagination.pageSize; return filteredTemplates.value.slice(start, start + managerPagination.pageSize); });
const filteredLogs = computed(() => !logFilters.action ? reportLogs.value : reportLogs.value.filter((item) => item.action === logFilters.action));
const pagedLogs = computed(() => { logPagination.total = filteredLogs.value.length; const start = (logPagination.current - 1) * logPagination.pageSize; return filteredLogs.value.slice(start, start + logPagination.pageSize); });

function alignLabel(value) { return value === "center" ? "居中" : value === "right" ? "右对齐" : "左对齐"; }
function getTemplateType(item) { return item.templateType || item.content?.reportType || ""; }
function reportTypeLabel(value) { return templateTypeOptions.value.find((item) => item.value === value)?.label || value || "-"; }
function logActionLabel(action) { return ({ query: "查询", export: "导出", print: "打印" }[action] || action || "-"); }
function logActionColor(action) { return ({ query: "blue", export: "green", print: "purple" }[action] || "default"); }
function createBlock(field) { return { id: `${field.key}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, key: field.key, label: field.label, group: field.group, align: "left", fontSize: 14, bold: false }; }
function operationsRoute(moduleKey) {
  return ({
    purchase: "/operations/purchase-orders",
    requisition: "/operations/requisitions",
    stockIn: "/operations/stock-in",
    stockOut: "/operations/stock-out",
    stockCheck: "/operations/stock-check",
    returnOrder: "/operations/return-orders",
    lossOrder: "/operations/loss-orders",
    overflowOrder: "/operations/overflow-orders",
  }[moduleKey] || "");
}
function drillTarget(record) {
  if (form.reportType === "inventory-purchase-ledger" && record.orderNo) {
    return { path: operationsRoute("purchase"), orderNo: record.orderNo, label: "采购订单" };
  }
  if (form.reportType === "inventory-detail" && record.orderNo && record.orderType) {
    const path = operationsRoute(record.orderType);
    if (path) return { path, orderNo: record.orderNo, label: record.orderType };
  }
  return null;
}
function detailEntriesFromRecord(record) {
  return Object.entries(record || {})
    .filter(([key, value]) => key !== "__rowKey" && value !== undefined && value !== null && value !== "")
    .map(([key, value]) => {
      const column = (rows.value.columns || []).find((item) => item.key === key);
      return { label: column?.label || key, value: typeof value === "object" ? JSON.stringify(value) : String(value) };
    });
}
function restoreDesignerSnapshot(snapshot) {
  const state = JSON.parse(snapshot);
  designerHistory.restoring = true;
  designer.templateId = state.templateId ?? undefined;
  designer.templateName = state.templateName || "";
  designer.pageTitle = state.pageTitle || "";
  designer.footerNote = state.footerNote || "";
  designer.watermark = state.watermark || "";
  designer.blocks = Array.isArray(state.blocks) ? state.blocks.map((item) => ({ ...item })) : [];
  designer.selectedBlockId = state.selectedBlockId ?? designer.blocks[0]?.id;
  designerHistory.restoring = false;
}
function undoDesigner() {
  if (!canUndoDesigner.value) return;
  const current = designerHistory.past.pop();
  if (current) designerHistory.future.unshift(current);
  restoreDesignerSnapshot(designerHistory.past[designerHistory.past.length - 1]);
}
function redoDesigner() {
  if (!canRedoDesigner.value) return;
  const next = designerHistory.future.shift();
  if (!next) return;
  designerHistory.past.push(next);
  restoreDesignerSnapshot(next);
}
function cancelDesigner() {
  router.push({ path: "/reports/template-manager", query: { ...route.query } });
}
function startDesignerFieldDrag(field) {
  designerDrag.fieldKey = field.key;
}
function handleDesignerCanvasDragOver() {
  designerDrag.overCanvas = true;
}
function handleDesignerCanvasDragLeave() {
  designerDrag.overCanvas = false;
}
function handleDesignerCanvasDrop() {
  const field = designerFields.find((item) => item.key === designerDrag.fieldKey);
  designerDrag.fieldKey = "";
  designerDrag.overCanvas = false;
  if (field) addDesignerBlock(field);
}

function resetDesigner() {
  designer.templateId = undefined;
  designer.templateName = `${activeTemplateType.value}-模板-${Date.now()}`;
  designer.pageTitle = `${activeReportLabel.value}打印模板`;
  designer.footerNote = "请确认打印内容与当前筛选条件一致。";
  designer.watermark = "医院后勤";
  designer.blocks = [createBlock(designerFields[0]), createBlock(designerFields[1]), createBlock(designerFields[2])];
  designer.selectedBlockId = designer.blocks[0]?.id;
}

function designerContent() {
  return { reportType: activeTemplateType.value, pageTitle: designer.pageTitle, footerNote: designer.footerNote, watermark: designer.watermark, blocks: designer.blocks.map((item) => ({ key: item.key, label: item.label, align: item.align, fontSize: item.fontSize, bold: item.bold })) };
}

function syncReportStateByRoute() {
  if (route.path === "/reports/financial") {
    if (currentGroup.value !== "finance") form.reportType = "finance-psi";
    openGroups.value = ["finance"];
    return;
  }
  if (route.path === "/reports/inventory") {
    if (currentGroup.value !== "inventory") form.reportType = "inventory-current";
    openGroups.value = ["inventory"];
  }
}

function syncTemplateContext() {
  if (currentView.value === "manager" || currentView.value === "designer") {
    templateFilters.reportType = contextTemplateType.value || undefined;
  }
}

function buildPayload() {
  return { reportType: form.reportType, userId: form.userId, templateId: form.templateId || printModal.templateId || null, filters: { startDate: dateRange.start, endDate: dateRange.end, warehouse: form.warehouse, material: form.material, documentStatus: form.documentStatus, inventoryStatus: form.inventoryStatus, invoiceType: form.invoiceType, temporaryStatus: form.temporaryStatus, materialCategory: form.materialCategory, stockMovementType: form.stockMovementType } };
}

function buildResultCard(title, description, metrics = [], items = [], status = "success", statusText = "已完成") {
  return { title, description, metrics, items, status, statusText };
}

function applyQueryResult(data) {
  rows.value = { columns: data.columns || [], data: data.rows || [] };
  summary.totalRows = data.summary?.totalRows ?? (data.rows || []).length;
  summary.generatedAt = data.summary?.generatedAt || "";
  tablePagination.current = 1;
}

function handleOpenChange(keys) { openGroups.value = keys; }
function handleReportSelect(key) {
  form.reportType = key;
  const parentGroup = reportGroups.find((group) => group.children.some((item) => item.value === key))?.key;
  const targetPath = parentGroup === "finance" ? "/reports/financial" : "/reports/inventory";
  if (route.path !== targetPath) {
    router.push(targetPath);
  }
}
function openRowPreview(record) {
  info.value = buildResultCard(
    `${activeReportLabel.value}行详情`,
    "已加载当前报表行的字段明细，可继续查看关联业务单据。",
    [],
    detailEntriesFromRecord(record),
    "info",
    "已展开"
  );
}
function openBusinessDocument(record) {
  const target = drillTarget(record);
  if (!target) {
    openRowPreview(record);
    return;
  }
  info.value = buildResultCard(
    "业务单据钻取",
    `正在跳转到${target.label}工作台，并定位单据 ${target.orderNo}。`,
    [],
    detailEntriesFromRecord(record).slice(0, 6),
    "info",
    "跳转中"
  );
  router.push({ path: target.path, query: { inspectOrderNo: target.orderNo } });
}
function handleTableChange(pagination) { tablePagination.current = pagination.current; tablePagination.pageSize = pagination.pageSize; }
function handleTemplateTableChange(pagination) { templatePagination.current = pagination.current; templatePagination.pageSize = pagination.pageSize; }
function handleManagerTableChange(pagination) { managerPagination.current = pagination.current; managerPagination.pageSize = pagination.pageSize; }
function handleLogTableChange(pagination) { logPagination.current = pagination.current; logPagination.pageSize = pagination.pageSize; }
function updateTemplateFilters(next) { templateFilters.keyword = next.keyword || ""; templateFilters.reportType = next.reportType; templatePagination.current = 1; managerPagination.current = 1; }
function openExportModal() { exportModal.visible = true; }
function openPrintModal() { printModal.templateId = form.templateId; printModal.visible = true; }
function openDesignerForCreate() { resetDesigner(); router.push({ path: "/reports/template-designer", query: { ...route.query } }); }
function openDesignerFromTemplate(id) {
  const template = templates.value.find((item) => Number(item.id) === Number(id));
  designer.templateId = id;
  router.push({
    path: "/reports/template-designer",
    query: {
      ...route.query,
      ...(template ? { templateType: getTemplateType(template), sourceLabel: reportTypeLabel(getTemplateType(template)) } : {}),
    },
  });
  loadDesignerTemplate(id);
}

function resetFilters() {
  form.warehouse = "";
  form.material = "";
  form.documentStatus = undefined;
  form.inventoryStatus = undefined;
  form.invoiceType = undefined;
  form.temporaryStatus = undefined;
  form.materialCategory = undefined;
  form.stockMovementType = undefined;
  dateRange.start = "2026-03-01";
  dateRange.end = "2026-03-31";
  tableKeyword.value = "";
}

async function runQuery() {
  error.value = "";
  loading.table = true;
  try {
    const data = await queryReport(buildPayload());
    applyQueryResult(data);
    info.value = buildResultCard(
      "查询完成",
      `${activeReportLabel.value} 已按当前筛选条件完成查询。`,
      [
        { label: "数据行数", value: data.summary?.totalRows ?? (data.rows || []).length },
        { label: "生成时间", value: data.summary?.generatedAt || "-" },
      ],
      [
        { label: "报表类型", value: reportTypeLabel(data.reportType) },
        { label: "时间范围", value: `${dateRange.start} 至 ${dateRange.end}` },
        { label: "模板", value: currentTemplateLabel.value },
      ]
    );
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.table = false;
  }
}

async function runExport() {
  error.value = "";
  try {
    const data = await exportReport({ ...buildPayload(), format: exportModal.format, scope: exportModal.scope });
    exportModal.visible = false;
    applyQueryResult(data);
    info.value = buildResultCard(
      "导出请求已生成",
      "系统已根据当前筛选条件生成导出任务。",
      [
        { label: "导出格式", value: data.format || exportModal.format },
        { label: "导出文件", value: data.fileName || "-" },
      ],
      [
        { label: "报表类型", value: reportTypeLabel(data.reportType) },
        { label: "数据行数", value: data.summary?.totalRows ?? (data.rows || []).length },
      ]
    );
    message.success("导出请求已完成");
  } catch (err) {
    error.value = err.message;
  }
}

async function runPrint() {
  error.value = "";
  try {
    const data = await printReport({ ...buildPayload(), templateId: printModal.templateId || null, orientation: printModal.orientation, paperSize: printModal.paperSize, margin: printModal.margin });
    printModal.visible = false;
    applyQueryResult(data.preview || {});
    info.value = buildResultCard(
      "打印预览已生成",
      "当前报表已切换到打印预览数据集。",
      [
        { label: "纸张", value: printModal.paperSize },
        { label: "方向", value: printModal.orientation === "landscape" ? "横向" : "纵向" },
      ],
      [
        { label: "模板名称", value: data.template?.templateName || "系统默认" },
        { label: "页边距", value: printModal.margin },
      ]
    );
    message.success("打印预览已生成");
  } catch (err) {
    error.value = err.message;
  }
}

async function loadPreference() {
  error.value = "";
  try {
    const preference = await fetchReportPreference({ userId: form.userId, reportType: form.reportType });
    info.value = buildResultCard(
      "查询偏好",
      "已读取当前报表的保存偏好。",
      [],
      [
        { label: "报表类型", value: reportTypeLabel(preference?.reportType || form.reportType) },
        { label: "更新时间", value: preference?.updateTime || "暂无保存记录" },
      ],
      preference ? "success" : "info",
      preference ? "已读取" : "未配置"
    );
  } catch (err) {
    error.value = err.message;
  }
}

async function loadLogs() {
  error.value = "";
  loading.logs = true;
  try {
    reportLogs.value = await fetchReportLogs({ reportType: form.reportType, action: logFilters.action });
    logPagination.current = 1;
    info.value = buildResultCard(
      "日志已刷新",
      "当前报表相关操作日志已更新。",
      [{ label: "日志数量", value: reportLogs.value.length }],
      reportLogs.value.slice(0, 5).map((item) => ({
        label: `${logActionLabel(item.action)} / ${item.operateUser || "-"}`,
        value: item.operateTime || "-",
      }))
    );
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.logs = false;
  }
}

async function loadTemplates() {
  error.value = "";
  loading.templates = true;
  try {
    templates.value = await fetchTemplates("report-center");
    templatePagination.current = 1;
    managerPagination.current = 1;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.templates = false;
  }
}

async function createDefaultTemplate() {
  error.value = "";
  try {
    await createTemplate("report-center", { templateName: `${activeTemplateType.value}-模板-${Date.now()}`, isDefault: templates.value.length === 0, createUser: form.userId, templateType: activeTemplateType.value, content: { reportType: activeTemplateType.value, columns: rows.value.columns || [], sections: ["header", "table", "footer"] } });
    message.success("模板创建成功");
    await loadTemplates();
  } catch (err) {
    error.value = err.message;
  }
}

function useTemplate(id) { form.templateId = id; message.success("已切换模板"); }

async function makeDefault(id) {
  error.value = "";
  try {
    await setDefaultTemplate("report-center", id);
    message.success("默认模板已更新");
    await loadTemplates();
  } catch (err) {
    error.value = err.message;
  }
}

function removeTemplate(id) {
  Modal.confirm({
    title: "确认删除该模板？",
    async onOk() {
      error.value = "";
      try {
        await deleteTemplate("report-center", id);
        selectedTemplateIds.value = selectedTemplateIds.value.filter((item) => item !== id);
        message.success("模板已删除");
        await loadTemplates();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function removeSelectedTemplates() {
  Modal.confirm({
    title: `确认删除选中的 ${selectedTemplateIds.value.length} 个模板？`,
    async onOk() {
      error.value = "";
      try {
        await Promise.all(selectedTemplateIds.value.map((id) => deleteTemplate("report-center", id)));
        selectedTemplateIds.value = [];
        message.success("模板已批量删除");
        await loadTemplates();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

function loadDesignerTemplate(id) {
  const template = templates.value.find((item) => Number(item.id) === Number(id));
  if (!template) return;
  designer.templateId = template.id;
  designer.templateName = template.templateName;
  designer.pageTitle = template.content?.pageTitle || `${reportTypeLabel(template.content?.reportType)}打印模板`;
  designer.footerNote = template.content?.footerNote || "请确认打印内容与当前筛选条件一致。";
  designer.watermark = template.content?.watermark || "医院后勤";
  designer.blocks = (template.content?.blocks || []).map((item) => ({ ...createBlock({ key: item.key, label: item.label, group: "已保存字段" }), align: item.align || "left", fontSize: item.fontSize || 14, bold: !!item.bold }));
  if (!designer.blocks.length) designer.blocks = [createBlock(designerFields[0])];
  designer.selectedBlockId = designer.blocks[0]?.id;
}

function addDesignerBlock(field) {
  const block = createBlock(field);
  designer.blocks.push(block);
  designer.selectedBlockId = block.id;
}

function moveDesignerBlock(id, offset) {
  const index = designer.blocks.findIndex((item) => item.id === id);
  const targetIndex = index + offset;
  if (index < 0 || targetIndex < 0 || targetIndex >= designer.blocks.length) return;
  const blocks = [...designer.blocks];
  const [moved] = blocks.splice(index, 1);
  blocks.splice(targetIndex, 0, moved);
  designer.blocks = blocks;
  designer.selectedBlockId = moved.id;
}

function removeDesignerBlock(id) {
  designer.blocks = designer.blocks.filter((item) => item.id !== id);
  if (designer.selectedBlockId === id) designer.selectedBlockId = designer.blocks[0]?.id;
}

function previewDesigner() {
  info.value = buildResultCard(
    "模板预览已生成",
    "当前设计内容已转为预览摘要。",
    [
      { label: "模板名称", value: designer.templateName || "-" },
      { label: "字段数量", value: designer.blocks.length },
    ],
    [
      { label: "报表类型", value: activeReportLabel.value },
      { label: "页面标题", value: designer.pageTitle || "-" },
    ]
  );
  message.success("模板预览已生成");
}

async function saveDesigner() {
  error.value = "";
  try {
    if (!designer.templateName.trim()) throw new Error("请输入唯一模板名称");
    const templateName = designer.templateName.trim();
    const duplicated = templates.value.find((item) => item.templateName === templateName && Number(item.id) !== Number(designer.templateId));
    if (duplicated) throw new Error("模板名称已存在，请更换为唯一名称");
    const payload = { templateName, isDefault: 0, createUser: form.userId, templateType: activeTemplateType.value, content: designerContent() };
    if (designer.templateId) {
      await updateTemplate("report-center", designer.templateId, payload);
      message.success("模板已更新");
    } else {
      const created = await createTemplate("report-center", payload);
      designer.templateId = created.id;
      message.success("模板已保存");
    }
    await loadTemplates();
    previewDesigner();
  } catch (err) {
    error.value = err.message;
  }
}

async function setDesignerDefault() {
  if (designer.templateId) await makeDefault(designer.templateId);
}

onMounted(async () => {
  syncReportStateByRoute();
  syncTemplateContext();
  resetDesigner();
  await Promise.all([loadTemplates(), runQuery()]);
});

watch(() => route.path, async (path) => {
  syncReportStateByRoute();
  syncTemplateContext();
  if (path === "/reports/template-manager") { await loadTemplates(); info.value = buildResultCard("模板管理", "当前已切换到模板管理视图。", [], [], "info", "已切换"); return; }
  if (path === "/reports/template-designer") { await loadTemplates(); if (designer.templateId) loadDesignerTemplate(designer.templateId); else resetDesigner(); info.value = buildResultCard("模板设计器", "当前已切换到模板设计视图。", [], [], "info", "已切换"); return; }
  if (path === "/reports/operation-logs") { await loadLogs(); return; }
  await runQuery();
});

watch(() => route.query.templateType, () => {
  syncTemplateContext();
  if (currentView.value === "designer" && !designer.templateId) {
    resetDesigner();
  }
});

watch(designerSnapshot, (snapshot) => {
  if (designerHistory.restoring) return;
  const lastSnapshot = designerHistory.past[designerHistory.past.length - 1];
  if (snapshot === lastSnapshot) return;
  designerHistory.past.push(snapshot);
  if (designerHistory.past.length > 40) designerHistory.past.shift();
  designerHistory.future = [];
}, { immediate: true });

watch(() => logFilters.action, () => { if (currentView.value === "logs") loadLogs(); });
watch(() => form.reportType, () => { if (currentView.value === "designer" && !designer.templateId) resetDesigner(); });
</script>
