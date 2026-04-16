<template>
  <div class="page-shell master-data-page">
    <a-card :bordered="false" class="page-card">
      <div class="page-toolbar">
        <div>
          <h2 class="page-title">{{ currentPageConfig.title }}</h2>
          <p class="page-description">{{ currentPageConfig.description }}</p>
        </div>
        <a-space wrap>
          <a-tag v-for="tag in activeConfig.prdPatterns || []" :key="tag" color="blue">{{ tag }}</a-tag>
        </a-space>
      </div>
    </a-card>

    <a-alert v-if="error" type="error" show-icon closable :message="error" @close="error = ''" />

    <a-card v-if="currentPageConfig.kind === 'tabs'" :bordered="false" class="page-card">
      <a-tabs v-model:activeKey="activeTabKey">
        <a-tab-pane v-for="tab in currentPageConfig.tabs" :key="tab.key" :tab="tab.tabLabel" />
      </a-tabs>
    </a-card>

    <a-card :bordered="false" class="page-card query-card">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col v-for="field in activeConfig.queryFields" :key="field.key" :xs="24" :md="12" :xl="6">
            <a-form-item :label="field.label">
              <a-input v-if="field.type === 'input'" v-model:value="filters[field.key]" :placeholder="field.placeholder" allow-clear />
              <a-input-number v-else-if="field.type === 'number'" v-model:value="filters[field.key]" :min="field.min" :max="field.max" style="width: 100%" />
              <a-select
                v-else
                v-model:value="filters[field.key]"
                allow-clear
                show-search
                :options="resolveOptions(field)"
                :filter-option="filterSelectOption"
                :placeholder="field.placeholder || `请选择${field.label}`"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <div class="table-toolbar">
          <a-button type="primary" @click="pagination.current = 1">查询</a-button>
          <a-button @click="resetFilters">重置</a-button>
        </div>
      </a-form>
    </a-card>

    <div class="metric-cards">
      <a-card :bordered="false" class="metric-card">
        <div class="metric-label">记录总数</div>
        <div class="metric-value">{{ pagination.total }}</div>
        <div class="page-description">默认分页展示，可按当前筛选即时刷新。</div>
      </a-card>
      <a-card :bordered="false" class="metric-card">
        <div class="metric-label">启用数量</div>
        <div class="metric-value">{{ enabledCount }}</div>
        <div class="page-description">批量启停用会同步更新当前模块统计。</div>
      </a-card>
      <a-card :bordered="false" class="metric-card">
        <div class="metric-label">当前能力</div>
        <div class="metric-value">{{ actionSummary }}</div>
        <div class="page-description">能力清单取自当前模块的实际配置。</div>
      </a-card>
    </div>

    <a-card :bordered="false" class="page-card">
      <div class="page-toolbar">
        <div>
          <h3 class="page-title" style="font-size: 18px">模块操作</h3>
          <p class="page-description">{{ activeConfig.actionDescription }}</p>
        </div>
        <a-space wrap>
          <a-button @click="reloadCurrent">刷新</a-button>
          <a-button type="primary" @click="openCreate">{{ activeConfig.createLabel }}</a-button>
          <a-button v-if="activeConfig.allowClone" :disabled="selectedRows.length !== 1" @click="cloneRecord(selectedRows[0])">克隆选中</a-button>
          <a-button v-if="activeConfig.allowImport" @click="openImportDrawer">模板导入</a-button>
          <a-button v-if="activeConfig.allowTemplateDesigner" @click="openTemplateDrawer">模板设计</a-button>
          <a-button v-if="activeConfig.allowBatchToggle" :disabled="!selectedRows.length" @click="batchSetStatus(1)">批量启用</a-button>
          <a-button v-if="activeConfig.allowBatchToggle" :disabled="!selectedRows.length" @click="batchSetStatus(0)">批量禁用</a-button>
          <a-button v-if="activeConfig.allowExport" @click="runExport">导出</a-button>
          <a-button v-if="activeConfig.allowPrint" @click="runPrint">打印</a-button>
        </a-space>
      </div>

      <div v-if="activeConfig.specialPanel === 'batch-periods'" class="master-data-special-card">
        <strong>会计期间批量生成</strong>
        <a-space wrap>
          <a-input-number v-model:value="specialForms.periodYear" :min="2020" :max="2099" />
          <a-button type="primary" @click="generatePeriods">生成期间</a-button>
        </a-space>
      </div>

      <div v-if="activeConfig.specialPanel === 'rule-preview'" class="master-data-special-card">
        <strong>单据号规则预览</strong>
        <a-space wrap>
          <a-input v-model:value="specialForms.rulePrefix" placeholder="前缀" style="width: 160px" />
          <a-input-number v-model:value="specialForms.ruleSerial" :min="1" />
          <a-button type="primary" @click="previewRule">预览编号</a-button>
        </a-space>
      </div>
    </a-card>

    <a-card v-if="activeConfig.kind === 'tree'" :bordered="false" class="page-card">
      <div class="page-toolbar">
        <div>
          <h3 class="page-title" style="font-size: 18px">左树右表</h3>
          <p class="page-description">按 PRD 的分类管理方式展示层级树与节点详情联动。</p>
        </div>
        <a-space wrap>
          <a-button @click="selectedCategoryId = null">查看全部</a-button>
          <a-button type="primary" @click="openCreate">新增分类</a-button>
        </a-space>
      </div>
      <div class="category-layout">
        <div class="category-layout__tree">
          <div class="category-layout__tree-header">
            <strong>分类层级</strong>
            <span>{{ categoryTreeData.length }} 个根节点</span>
          </div>
          <a-tree v-if="categoryTreeData.length" block-node :selected-keys="selectedCategoryKeys" :tree-data="categoryTreeData" @select="handleCategoryTreeSelect" />
          <a-empty v-else description="暂无分类数据" />
        </div>
        <div class="category-layout__detail">
          <div class="category-detail-card">
            <div>
              <div class="metric-label">当前节点</div>
              <div class="category-detail-card__title">{{ selectedCategoryRecord?.name || '全部分类' }}</div>
            </div>
            <div class="category-detail-card__meta">
              <span>编码：{{ selectedCategoryRecord?.code || '全部' }}</span>
              <span>层级：{{ selectedCategoryRecord?.categoryLevel || '-' }}</span>
              <span>直属子类：{{ selectedCategoryChildren.length }}</span>
            </div>
          </div>
        </div>
      </div>
    </a-card>

    <a-card :bordered="false" class="page-card">
      <div v-if="selectedRows.length" class="master-data-selection-bar">
        <span>已选 {{ selectedRows.length }} 条记录</span>
        <a-space wrap>
          <a-button v-if="activeConfig.allowBatchToggle" size="small" @click="batchSetStatus(1)">批量启用</a-button>
          <a-button v-if="activeConfig.allowBatchToggle" size="small" @click="batchSetStatus(0)">批量禁用</a-button>
          <a-button size="small" @click="selectedRowKeys = []">清空选择</a-button>
        </a-space>
      </div>

      <a-table row-key="id" :columns="tableColumns" :data-source="pagedRows" :loading="loading" :pagination="tablePagination" :row-selection="rowSelection" :custom-row="bindTableRow" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'"><a-tag :color="record.status === 1 ? 'green' : 'default'">{{ record.status === 1 ? '启用' : '禁用' }}</a-tag></template>
          <template v-else-if="column.key === 'bizStatus'"><a-tag :color="bizStatusColor(record.bizStatus)">{{ bizStatusLabel(record.bizStatus) }}</a-tag></template>
          <template v-else-if="column.key === 'referencePrice'">{{ formatMoney(record.referencePrice) }}</template>
          <template v-else-if="column.key === 'categoryLevel'">第 {{ record.categoryLevel || '-' }} 级</template>
          <template v-else-if="column.key === 'actions'">
            <a-space wrap>
              <a-button type="link" size="small" @click.stop="openEdit(record)">编辑</a-button>
              <a-button v-if="activeConfig.allowClone" type="link" size="small" @click.stop="cloneRecord(record)">克隆</a-button>
              <a-button v-if="activeConfig.allowRowStatus" type="link" size="small" :disabled="record.status === 1" @click.stop="setStatus(record, 1)">启用</a-button>
              <a-button v-if="activeConfig.allowRowStatus" type="link" size="small" :disabled="record.status === 0" @click.stop="setStatus(record, 0)">禁用</a-button>
              <a-button v-if="activeConfig.allowDelete" danger type="link" size="small" @click.stop="removeRecord(record)">删除</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <a-modal v-model:open="editor.visible" :title="editor.mode === 'create' ? activeConfig.createLabel : activeConfig.editLabel" destroy-on-close width="720px" @ok="submitEditor">
      <a-form ref="editorFormRef" layout="vertical" :model="editor.form" :rules="editorRules">
        <a-row :gutter="16">
          <a-col v-for="field in activeConfig.formFields" :key="field.key" :xs="24" :md="field.span === 24 ? 24 : 12">
            <a-form-item :label="field.label" :name="field.key">
              <a-input v-if="field.type === 'input'" v-model:value="editor.form[field.key]" />
              <a-textarea v-else-if="field.type === 'textarea'" v-model:value="editor.form[field.key]" :rows="4" />
              <a-input-number v-else-if="field.type === 'number'" v-model:value="editor.form[field.key]" :min="field.min" :max="field.max" style="width: 100%" />
              <a-select v-else v-model:value="editor.form[field.key]" allow-clear show-search :disabled="field.key === 'parentId' && Number(editor.form.categoryLevel || 1) === 1" :options="resolveOptions(field)" :filter-option="filterSelectOption" />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>

    <a-drawer v-model:open="importDrawer.visible" title="主数据模板导入" width="840" destroy-on-close>
      <div class="master-template-panel">
        <div class="master-template-canvas__toolbar">
          <strong>Excel / 模板文件</strong>
          <a-space wrap>
            <a-button @click="downloadImportTemplate('xlsx')">下载 Excel 模板</a-button>
            <a-button @click="downloadImportTemplate('csv')">下载 CSV 模板</a-button>
            <a-upload :show-upload-list="false" accept=".xlsx,.xls,.csv,.txt,.json" :before-upload="beforeImportUpload">
              <a-button type="primary">上传文件</a-button>
            </a-upload>
            <a-button @click="resetImportDraft">恢复示例</a-button>
          </a-space>
        </div>
        <div class="page-description" style="margin-top: 12px">
          支持 `.xlsx`、`.xls`、`.csv`、`.txt`、`.json`，系统会先做字段校验、必填校验、枚举映射和重复编码校验。
        </div>
        <a-space wrap style="margin-top: 12px">
          <a-tag color="blue">来源：{{ importDrawer.fileName || '示例数据' }}</a-tag>
          <a-tag color="processing">识别记录：{{ importValidation.rows.length }}</a-tag>
          <a-tag :color="importValidation.canSubmit ? 'success' : 'warning'">{{ importValidation.canSubmit ? '可提交' : '待修正' }}</a-tag>
        </a-space>
      </div>

      <div class="metric-cards metric-cards--embedded">
        <a-card :bordered="false" class="metric-card"><div class="metric-label">总记录</div><div class="metric-value">{{ importValidation.rows.length }}</div></a-card>
        <a-card :bordered="false" class="metric-card"><div class="metric-label">校验问题</div><div class="metric-value">{{ importValidation.issues.length }}</div></a-card>
      </div>

      <div class="dashboard-note-card" style="margin-top: 16px">
        <strong>导入说明</strong>
        <p>{{ activeConfig.importDescription }}</p>
        <p>必填字段：{{ importRequiredLabel }}</p>
      </div>

      <div class="dashboard-note-card" style="margin-top: 16px">
        <strong>校验结果</strong>
        <p>{{ importValidation.summary }}</p>
        <a-list v-if="importValidation.issues.length" size="small" :data-source="importValidation.issues">
          <template #renderItem="{ item }">
            <a-list-item>{{ formatImportIssue(item) }}</a-list-item>
          </template>
        </a-list>
        <div v-else class="master-import-preview">
          <div class="metric-label">预览前 {{ importValidation.previewRows.length }} 行</div>
          <a-table row-key="__rowKey" size="small" :pagination="false" :columns="importPreviewColumns" :data-source="importValidation.previewRows" :scroll="{ x: 720 }" />
        </div>
      </div>

      <div class="dashboard-note-card" style="margin-top: 16px">
        <strong>高级模式</strong>
        <p>如需人工微调，也可以直接编辑下面的 JSON，系统仍会按同一套规则继续校验。</p>
        <a-textarea v-model:value="importDrawer.rowsText" :rows="10" />
      </div>

      <template #footer>
        <a-space>
          <a-button @click="importDrawer.visible = false">取消</a-button>
          <a-button type="primary" :disabled="!importValidation.canSubmit" @click="submitImport">执行导入</a-button>
        </a-space>
      </template>
    </a-drawer>

    <a-drawer v-model:open="templateDrawer.visible" title="打印模板设计器" width="1220" destroy-on-close>
      <div class="master-template-layout">
        <div class="master-template-layout__sidebar">
          <div class="master-template-panel">
            <strong>模板列表</strong>
            <a-select v-model:value="templateDrawer.templateId" allow-clear style="width: 100%; margin-top: 12px" :options="templateOptions" @change="loadSelectedTemplate" />
            <a-input v-model:value="templateDrawer.templateName" style="margin-top: 12px" placeholder="请输入模板名称" />
          </div>
          <div class="master-template-panel">
            <strong>字段面板</strong>
            <div class="page-description" style="margin-top: 8px">拖拽字段到中间画布，或直接点击字段快速加入模板。</div>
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
                <span>{{ field.key }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="master-template-layout__canvas">
          <div class="master-template-panel">
            <div class="master-template-canvas__toolbar">
              <div>
                <strong>拖拽画布</strong>
                <div class="page-description" style="margin-top: 4px">支持字段拖入和画布内拖拽排序。</div>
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
                    <span>{{ block.key }}</span>
                  </div>
                  <div class="master-template-block__config">
                    <span>{{ templateAlignLabel(block.align) }}</span>
                    <span>{{ block.fontSize }}px</span>
                    <span>{{ block.width }}</span>
                    <span>{{ block.bold ? '加粗' : '常规' }}</span>
                  </div>
                </div>
                <div class="master-template-drop-slot" :class="{ 'is-active': templateDrawer.dropIndex === index + 1 }" @dragover.prevent="setTemplateDropIndex(index + 1)" @dragleave="clearTemplateDropIndex(index + 1)" @drop.prevent="handleTemplateDrop(index + 1)">
                  <span>拖到这里插入</span>
                </div>
              </template>
              <a-empty v-if="!templateDrawer.blocks.length" description="当前模板还没有字段，先从左侧拖入需要展示的字段。" />
            </div>
          </div>
        </div>

        <div class="master-template-layout__props">
          <div class="master-template-panel">
            <strong>模板属性</strong>
            <a-form layout="vertical" style="margin-top: 12px">
              <a-form-item label="页面标题"><a-input v-model:value="templateDrawer.pageTitle" /></a-form-item>
              <a-form-item label="页脚备注"><a-textarea v-model:value="templateDrawer.footerNote" :rows="4" /></a-form-item>
            </a-form>
          </div>
          <div v-if="selectedTemplateBlock" class="master-template-panel">
            <strong>字段属性</strong>
            <a-form layout="vertical" style="margin-top: 12px">
              <a-form-item label="显示名称"><a-input v-model:value="selectedTemplateBlock.label" /></a-form-item>
              <a-form-item label="对齐方式"><a-select v-model:value="selectedTemplateBlock.align" :options="templateAlignOptions" /></a-form-item>
              <a-form-item label="显示宽度"><a-input v-model:value="selectedTemplateBlock.width" /></a-form-item>
              <a-form-item label="字号"><a-input-number v-model:value="selectedTemplateBlock.fontSize" :min="12" :max="32" style="width: 100%" /></a-form-item>
              <a-form-item label="字重"><a-select v-model:value="selectedTemplateBlock.bold" :options="templateBoldOptions" /></a-form-item>
            </a-form>
          </div>
          <div class="master-template-panel">
            <strong>预览参考</strong>
            <div class="master-detail-list" style="margin-top: 12px">
              <div v-for="preview in templatePreviewEntries" :key="preview.label" class="master-detail-item">
                <span>{{ preview.label }}</span>
                <strong>{{ preview.value }}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer><a-space><a-button @click="templateDrawer.visible = false">关闭</a-button><a-button :disabled="!templateDrawer.templateId" @click="setTemplateDefault">设为默认</a-button><a-button type="primary" @click="saveTemplate">保存模板</a-button></a-space></template>
    </a-drawer>

    <a-drawer v-model:open="detailDrawer.visible" :title="detailDrawer.record?.name || detailDrawer.record?.code || '详情'" width="520" destroy-on-close>
      <div v-if="detailDrawer.record" class="master-detail-list">
        <div v-for="item in detailEntries" :key="item.label" class="master-detail-item">
          <span>{{ item.label }}</span>
          <strong>{{ item.value }}</strong>
        </div>
      </div>
    </a-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { message, Modal } from "ant-design-vue";
import * as XLSX from "xlsx";
import { createModuleRecord, createTemplate, deleteModuleRecord, exportModule, fetchModuleRecords, fetchTemplates, moduleAction, printModule, runSpecial, setDefaultTemplate, updateModuleRecord, updateTemplate } from "../api/prd";
import { masterDataPageConfigs } from "../config/masterDataPageConfig";
import { bizStatusColor, bizStatusLabel, buildCategoryTree, buildDefaultForm, buildPayload, collectCategoryDescendants, enrichRecord, filterSelectOption, formatMoney, matchesFixedFilters, sortRows } from "../utils/masterDataPage";

const route = useRoute();
const editorFormRef = ref();
const loading = ref(false);
const error = ref("");
const rawRecords = ref([]);
const selectedRowKeys = ref([]);
const selectedCategoryId = ref(null);
const activeTabKey = ref("inventory-opening");
const filters = reactive({});
const pagination = reactive({ current: 1, pageSize: 20, total: 0, showSizeChanger: true });
const sortState = reactive({ field: "updateTime", order: "descend" });
const supportState = reactive({ enterprises: [], categories: [], materials: [], warehouses: [], users: [] });
const editor = reactive({ visible: false, mode: "create", record: null, form: {} });
const importDrawer = reactive({ visible: false, rowsText: "", fileName: "", sheetName: "" });
const templateDrawer = reactive({ visible: false, templateId: undefined, templateName: "", pageTitle: "", footerNote: "", templates: [], blocks: [], selectedBlockId: undefined, dragging: null, dropIndex: null });
const detailDrawer = reactive({ visible: false, record: null });
const specialForms = reactive({ periodYear: new Date().getFullYear(), rulePrefix: "DOC", ruleSerial: 1 });
const templateAlignOptions = [{ label: "左对齐", value: "left" }, { label: "居中", value: "center" }, { label: "右对齐", value: "right" }];
const templateBoldOptions = [{ label: "常规", value: false }, { label: "加粗", value: true }];

const currentPageConfig = computed(() => masterDataPageConfigs[route.path] || masterDataPageConfigs["/master-data/suppliers"]);
const activeConfig = computed(() => currentPageConfig.value.kind === "tabs" ? currentPageConfig.value.tabs.find((item) => item.key === activeTabKey.value) || currentPageConfig.value.tabs[0] : currentPageConfig.value);
const currentModuleKey = computed(() => activeConfig.value.moduleKey);

function resolveOptions(field) {
  return field.options || optionsMap.value[field.optionsKey] || [];
}

const optionsMap = computed(() => ({ categoryOptions: supportState.categories.map((item) => ({ label: `${item.name} (${item.code})`, value: item.id })), categoryParentOptions: supportState.categories.filter((item) => item.categoryLevel === Math.max(Number(editor.form.categoryLevel || 1) - 1, 1) && item.id !== editor.record?.id).map((item) => ({ label: `${item.name} (${item.code})`, value: item.id })), supplierOptions: supportState.enterprises.filter((item) => item.enterpriseType === "supplier").map((item) => ({ label: `${item.name} (${item.code})`, value: item.code })), manufacturerOptions: supportState.enterprises.filter((item) => item.enterpriseType === "manufacturer").map((item) => ({ label: `${item.name} (${item.code})`, value: item.code })), materialOptions: supportState.materials.map((item) => ({ label: `${item.name} (${item.code})`, value: item.code })), warehouseOptions: supportState.warehouses.map((item) => ({ label: `${item.name} (${item.code})`, value: item.code })), userOptions: supportState.users.map((item) => ({ label: `${item.realName || item.name || item.username} (${item.username || item.id})`, value: item.id })) }));
const displayRows = computed(() => rawRecords.value.map((item) => enrichRecord(currentModuleKey.value, item, supportState)));
const queryFilteredRows = computed(() => displayRows.value.filter((row) => matchesFixedFilters(row, activeConfig.value.fixedFilters) && activeConfig.value.queryFields.every((field) => { const value = filters[field.key]; if (value === undefined || value === null || value === "") return true; if (field.type === "select" || field.type === "number") return String(row[field.key] ?? "") === String(value); return String(row[field.key] ?? "").toLowerCase().includes(String(value).trim().toLowerCase()); })));
const filteredRows = computed(() => activeConfig.value.kind !== "tree" || selectedCategoryId.value == null ? queryFilteredRows.value : queryFilteredRows.value.filter((item) => collectCategoryDescendants(displayRows.value, Number(selectedCategoryId.value)).has(Number(item.id))));
const sortedRows = computed(() => sortRows(filteredRows.value, sortState));
const pagedRows = computed(() => sortedRows.value.slice((pagination.current - 1) * pagination.pageSize, pagination.current * pagination.pageSize));
const enabledCount = computed(() => displayRows.value.filter((item) => item.status === 1).length);
const actionSummary = computed(() => [activeConfig.value.allowImport && "导入", activeConfig.value.allowClone && "克隆", activeConfig.value.allowTemplateDesigner && "模板", activeConfig.value.allowBatchToggle && "批量", activeConfig.value.specialPanel === "batch-periods" && "生成", activeConfig.value.specialPanel === "rule-preview" && "预览"].filter(Boolean).join(" / ") || "基础维护");
const tableColumns = computed(() => [...activeConfig.value.columns, { title: "操作", key: "actions", width: 220 }]);
const tablePagination = computed(() => ({ current: pagination.current, pageSize: pagination.pageSize, total: pagination.total, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }));
const rowSelection = computed(() => activeConfig.value.allowBatchToggle || activeConfig.value.allowClone ? { selectedRowKeys: selectedRowKeys.value, onChange: (keys) => { selectedRowKeys.value = keys; } } : undefined);
const selectedRows = computed(() => displayRows.value.filter((item) => selectedRowKeys.value.includes(item.id)));
const selectedCategoryKeys = computed(() => selectedCategoryId.value == null ? [] : [selectedCategoryId.value]);
const categoryTreeData = computed(() => buildCategoryTree(displayRows.value));
const selectedCategoryRecord = computed(() => displayRows.value.find((item) => Number(item.id) === Number(selectedCategoryId.value)) || null);
const selectedCategoryChildren = computed(() => displayRows.value.filter((item) => Number(item.parentId) === Number(selectedCategoryId.value)));
const importTemplateFields = computed(() => {
  const fieldMap = new Map();
  for (const field of activeConfig.value.formFields || []) {
    fieldMap.set(field.key, { key: field.key, label: field.label, type: field.type || "input", required: !!field.required || (activeConfig.value.importRequired || []).includes(field.key), options: field.type === "select" ? resolveOptions(field) : [] });
  }
  for (const key of activeConfig.value.importRequired || []) {
    if (!fieldMap.has(key)) fieldMap.set(key, { key, label: key, type: "input", required: true, options: [] });
  }
  for (const row of activeConfig.value.importExample || []) {
    for (const key of Object.keys(row)) {
      if (!fieldMap.has(key)) fieldMap.set(key, { key, label: key, type: "input", required: false, options: [] });
    }
  }
  return Array.from(fieldMap.values());
});
const importRequiredLabel = computed(() => importTemplateFields.value.filter((field) => field.required).map((field) => field.label).join("、") || "无");

function detailLabel(key) {
  return ({ code: "编码", name: "名称", status: "状态", bizStatus: "业务状态", contactPerson: "联系人", contactPhone: "联系电话", address: "地址", supplyScope: "供货范围", categoryName: "分类", categoryId: "分类", categoryLevel: "层级", parentId: "上级分类", parentName: "上级分类", specification: "规格", unit: "单位", referencePrice: "参考价", supplierName: "供应商", supplierCode: "供应商编码", materialName: "物资名称", materialCode: "物资编码", warehouseName: "仓库名称", warehouseCode: "仓库编码", openingQty: "期初数量", startDate: "开始日期", endDate: "结束日期", prefix: "前缀", suffix: "后缀", serialLength: "流水位数", currentSerialNo: "当前流水号", updateTime: "更新时间", createTime: "创建时间", remark: "备注" })[key] || key;
}

function importFieldLabel(key) {
  return importTemplateFields.value.find((field) => field.key === key)?.label || detailLabel(key);
}

function formatImportIssue(issue) {
  const prefix = issue.row ? `第 ${issue.row} 行` : "全局";
  return `${prefix}${issue.field ? ` / ${importFieldLabel(issue.field)}` : ""}：${issue.message}`;
}

function normalizeImportRow(row, rowIndex, issues) {
  if (!row || typeof row !== "object" || Array.isArray(row)) {
    issues.push({ row: rowIndex + 1, field: "", message: "行数据必须是对象结构。" });
    return {};
  }
  const normalized = {};
  for (const field of importTemplateFields.value) {
    const rawValue = row[field.key];
    if (rawValue === undefined) continue;
    let nextValue = typeof rawValue === "string" ? rawValue.trim() : rawValue;
    if (field.type === "select" && nextValue !== "" && nextValue !== undefined && nextValue !== null) {
      const matched = (field.options || []).find((option) => {
        const target = String(nextValue).trim().toLowerCase();
        const optionValue = String(option.value ?? "").trim().toLowerCase();
        const optionLabel = String(option.label ?? "").trim().toLowerCase();
        return optionValue === target || optionLabel === target || optionLabel.includes(`(${target})`) || optionLabel.startsWith(`${target} `);
      });
      if (matched) nextValue = matched.value;
      else if ((field.options || []).length) issues.push({ row: rowIndex + 1, field: field.key, message: `字段“${field.label}”的值“${nextValue}”不在可选项范围内。` });
    }
    if (field.type === "number" && nextValue !== "" && nextValue !== undefined && nextValue !== null) nextValue = Number(nextValue);
    normalized[field.key] = nextValue;
  }
  for (const [key, value] of Object.entries(row)) {
    if (normalized[key] === undefined) normalized[key] = typeof value === "string" ? value.trim() : value;
  }
  return normalized;
}

const importValidation = computed(() => {
  try {
    const rows = JSON.parse(importDrawer.rowsText || "[]");
    if (!Array.isArray(rows)) throw new Error("导入内容必须是 JSON 数组或模板上传后的结构化数据。");
    const issues = [];
    const normalizedRows = rows.map((row, index) => normalizeImportRow(row, index, issues));
    if (!normalizedRows.length) issues.push({ row: 0, field: "", message: "当前没有可导入的数据行。" });
    const seenCodes = new Set();
    const duplicateCodes = new Set();

    normalizedRows.forEach((row, index) => {
      for (const field of importTemplateFields.value) {
        const value = row[field.key];
        if (field.required && (value === undefined || value === null || value === "")) issues.push({ row: index + 1, field: field.key, message: `必填字段“${field.label}”不能为空。` });
        if (field.type === "number" && value !== "" && value !== undefined && value !== null && Number.isNaN(Number(value))) issues.push({ row: index + 1, field: field.key, message: `字段“${field.label}”必须为数字。` });
      }
      if (row.code) {
        const code = String(row.code).trim();
        if (seenCodes.has(code)) duplicateCodes.add(code);
        seenCodes.add(code);
      }
    });

    duplicateCodes.forEach((code) => issues.push({ row: 0, field: "code", message: `导入数据中存在重复编码：${code}` }));
    if (importTemplateFields.value.some((field) => field.key === "code")) {
      normalizedRows.forEach((row, index) => {
        if (row.code && displayRows.value.some((item) => String(item.code).trim() === String(row.code).trim())) issues.push({ row: index + 1, field: "code", message: `编码 ${row.code} 与现有数据重复。` });
      });
    }

    return { canSubmit: issues.length === 0, rows: normalizedRows, issues, previewRows: normalizedRows.slice(0, 5).map((row, index) => ({ __rowKey: `preview-${index + 1}`, ...row })), summary: issues.length ? `发现 ${issues.length} 个校验问题，请修正后再导入。` : `共识别 ${normalizedRows.length} 条数据，校验通过，可执行导入。` };
  } catch (err) {
    return { canSubmit: false, rows: [], issues: [], previewRows: [], summary: err.message || "导入内容解析失败。" };
  }
});

const importPreviewColumns = computed(() => {
  const keys = new Set(importTemplateFields.value.map((field) => field.key));
  importValidation.value.previewRows.forEach((row) => Object.keys(row).forEach((key) => key !== "__rowKey" && keys.add(key)));
  return Array.from(keys).slice(0, 8).map((key) => ({ title: importFieldLabel(key), key, dataIndex: key, width: 140, ellipsis: true }));
});

const editorRules = computed(() => Object.fromEntries((activeConfig.value.formFields || []).filter((field) => field.required).map((field) => [field.key, [{ required: true, message: `请完善${field.label}` }]])));
const templateOptions = computed(() => templateDrawer.templates.map((item) => ({ label: item.templateName, value: item.id })));
const templateFields = computed(() => activeConfig.value.columns.filter((item) => !["status", "bizStatus", "actions"].includes(item.key)).map((item) => ({ key: item.key, label: item.title })));
const selectedTemplateBlock = computed(() => templateDrawer.blocks.find((item) => item.id === templateDrawer.selectedBlockId) || null);
const templatePreviewSource = computed(() => selectedRows.value[0] || pagedRows.value[0] || displayRows.value[0] || activeConfig.value.importExample?.[0] || {});
const templatePreviewEntries = computed(() => templateDrawer.blocks.slice(0, 6).map((block) => ({ label: block.label, value: formatPreviewValue(templatePreviewSource.value?.[block.key]) })));
const detailEntries = computed(() => {
  if (!detailDrawer.record) return [];
  return Object.entries(detailDrawer.record).filter(([key, value]) => !["raw", "deleteFlag"].includes(key) && value !== undefined && value !== null && value !== "").map(([key, value]) => ({ label: detailLabel(key), value: typeof value === "object" ? JSON.stringify(value) : String(value) }));
});

function formatPreviewValue(value) {
  if (value === undefined || value === null || value === "") return "-";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function templateAlignLabel(value) {
  return templateAlignOptions.find((item) => item.value === value)?.label || value;
}

function buildTemplateBlock(field) {
  return { id: `${field.key}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, key: field.key, label: field.label, align: "left", width: "auto", fontSize: 14, bold: false };
}

function buildImportSheetRows() {
  const header = importTemplateFields.value.map((field) => field.key);
  const exampleRows = activeConfig.value.importExample?.length ? activeConfig.value.importExample : [Object.fromEntries(header.map((key) => [key, ""]))];
  return [header, ...exampleRows.map((row) => header.map((key) => row[key] ?? ""))];
}

function buildImportGuideRows() {
  return [["字段键", "字段名称", "是否必填", "字段类型", "示例值 / 可选项"], ...importTemplateFields.value.map((field) => [field.key, field.label, field.required ? "是" : "否", field.type, field.options?.length ? field.options.map((option) => `${option.label}=${option.value}`).join(" | ") : activeConfig.value.importExample?.[0]?.[field.key] ?? ""])];
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsText(file);
  });
}

function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsArrayBuffer(file);
  });
}

function getWorkbookPrimarySheetName(workbook) {
  return workbook.SheetNames.find((name) => /数据|导入|template|data/i.test(name)) || workbook.SheetNames[0];
}

async function parseImportFile(file) {
  const extension = String(file.name.split(".").pop() || "").toLowerCase();
  if (extension === "json") {
    const text = await readFileAsText(file);
    const rows = JSON.parse(text);
    if (!Array.isArray(rows)) throw new Error("JSON 文件内容必须是数组。");
    return { rows, sheetName: "json" };
  }
  if (["csv", "txt"].includes(extension)) {
    const text = await readFileAsText(file);
    const workbook = XLSX.read(text, { type: "string" });
    const sheetName = getWorkbookPrimarySheetName(workbook);
    return { rows: XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "", raw: false }), sheetName };
  }
  if (["xlsx", "xls"].includes(extension)) {
    const data = await readFileAsArrayBuffer(file);
    const workbook = XLSX.read(data, { type: "array" });
    const sheetName = getWorkbookPrimarySheetName(workbook);
    return { rows: XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "", raw: false }), sheetName };
  }
  throw new Error("当前仅支持 .xlsx / .xls / .csv / .txt / .json 文件。");
}
function resetFilters() {
  Object.keys(filters).forEach((key) => delete filters[key]);
  (activeConfig.value.queryFields || []).forEach((field) => {
    filters[field.key] = undefined;
  });
  pagination.current = 1;
}

function resetImportDraft() {
  importDrawer.rowsText = JSON.stringify(activeConfig.value.importExample || [], null, 2);
  importDrawer.fileName = "示例数据";
  importDrawer.sheetName = "";
}

async function loadSupportData() {
  const keys = new Set(currentPageConfig.value.kind === "tabs" ? currentPageConfig.value.tabs.flatMap((item) => item.supportKeys || []) : activeConfig.value.supportKeys || []);
  if (!keys.size) {
    supportState.enterprises = [];
    supportState.categories = [];
    supportState.materials = [];
    supportState.warehouses = [];
    supportState.users = [];
    return;
  }
  const results = await Promise.all(Array.from(keys).map(async (key) => [key, (await fetchModuleRecords(key, { page: 1, pageSize: 500 })).data]));
  const map = Object.fromEntries(results);
  supportState.enterprises = (map["enterprise-dict"] || []).map((item) => enrichRecord("enterprise-dict", item, supportState));
  supportState.categories = (map["material-categories"] || []).map((item) => enrichRecord("material-categories", item, supportState));
  supportState.materials = (map["material-master"] || []).map((item) => enrichRecord("material-master", item, supportState));
  supportState.warehouses = (map["warehouse-archives"] || []).map((item) => enrichRecord("warehouse-archives", item, supportState));
  supportState.users = map.users || [];
}

async function reloadCurrent() {
  loading.value = true;
  error.value = "";
  try {
    rawRecords.value = (await fetchModuleRecords(currentModuleKey.value, { page: 1, pageSize: 500 })).data || [];
  } catch (err) {
    error.value = err.message || "加载失败";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editor.mode = "create";
  editor.record = null;
  editor.form = buildDefaultForm(activeConfig.value, selectedCategoryRecord.value);
  editor.visible = true;
}

function openEdit(record) {
  editor.mode = "edit";
  editor.record = record;
  editor.form = buildDefaultForm(activeConfig.value, selectedCategoryRecord.value, record);
  editor.visible = true;
}

function openDetail(record) {
  detailDrawer.record = record;
  detailDrawer.visible = true;
}

function bindTableRow(record) {
  return { class: "master-data-row", onClick: () => openDetail(record) };
}

async function submitEditor() {
  try {
    await editorFormRef.value?.validate();
    if (Object.prototype.hasOwnProperty.call(editor.form, "code") && editor.form.code) {
      const duplicated = displayRows.value.find((item) => String(item.code).trim() === String(editor.form.code).trim() && item.id !== editor.record?.id);
      if (duplicated) throw new Error(`编码 ${editor.form.code} 已存在，请更换后再保存。`);
    }
    const payload = buildPayload(activeConfig.value, editor.form);
    if (editor.mode === "create") await createModuleRecord(currentModuleKey.value, payload);
    else await updateModuleRecord(currentModuleKey.value, editor.record.id, payload);
    editor.visible = false;
    message.success("保存成功");
    await Promise.all([loadSupportData(), reloadCurrent()]);
  } catch (err) {
    if (err?.errorFields) return;
    error.value = err.message || "保存失败";
  }
}

function handleCategoryTreeSelect(keys) {
  selectedCategoryId.value = keys.length ? Number(keys[0]) : null;
  pagination.current = 1;
}

function handleTableChange(nextPagination, _filters, sorter) {
  pagination.current = nextPagination.current;
  pagination.pageSize = nextPagination.pageSize;
  if (sorter?.field) {
    sortState.field = sorter.field;
    sortState.order = sorter.order;
  }
}

function removeRecord(record) {
  const childCount = activeConfig.value.kind === "tree" ? displayRows.value.filter((item) => Number(item.parentId) === Number(record.id)).length : 0;
  const content = activeConfig.value.kind === "tree" ? (childCount ? `当前分类下还有 ${childCount} 个直属子分类，请确认删除影响。` : "删除分类前请确认没有下游引用。") : "删除后该记录将不再出现在列表中。";
  Modal.confirm({
    title: `确认删除 ${record.name || record.code} 吗？`,
    content,
    async onOk() {
      try {
        await deleteModuleRecord(currentModuleKey.value, record.id);
        message.success("记录已删除");
        await reloadCurrent();
      } catch (err) {
        error.value = err.message || "删除失败";
      }
    },
  });
}

function setStatus(record, nextStatus) {
  Modal.confirm({
    title: `确认${nextStatus === 1 ? "启用" : "禁用"} ${record.name || record.code} 吗？`,
    async onOk() {
      try {
        await moduleAction(currentModuleKey.value, record.id, nextStatus === 1 ? "enable" : "disable");
        message.success("状态已更新");
        await reloadCurrent();
      } catch (err) {
        error.value = err.message || "状态更新失败";
      }
    },
  });
}

function batchSetStatus(nextStatus) {
  Modal.confirm({
    title: `确认批量${nextStatus === 1 ? "启用" : "禁用"}选中的 ${selectedRows.value.length} 条记录吗？`,
    async onOk() {
      try {
        await Promise.all(selectedRows.value.map((record) => moduleAction(currentModuleKey.value, record.id, nextStatus === 1 ? "enable" : "disable")));
        selectedRowKeys.value = [];
        message.success("批量操作成功");
        await reloadCurrent();
      } catch (err) {
        error.value = err.message || "批量操作失败";
      }
    },
  });
}

async function cloneRecord(record) {
  try {
    await runSpecial(currentModuleKey.value, "clone", { sourceId: record.id });
    message.success("克隆成功");
    await reloadCurrent();
  } catch (err) {
    error.value = err.message || "克隆失败";
  }
}

function openImportDrawer() {
  resetImportDraft();
  importDrawer.visible = true;
}

async function beforeImportUpload(file) {
  try {
    const { rows, sheetName } = await parseImportFile(file);
    importDrawer.rowsText = JSON.stringify(rows, null, 2);
    importDrawer.fileName = file.name;
    importDrawer.sheetName = sheetName;
    message.success(`已读取文件 ${file.name}${sheetName ? ` / 工作表 ${sheetName}` : ""}`);
  } catch (err) {
    error.value = err.message || "文件解析失败";
  }
  return false;
}

function downloadImportTemplate(format = "xlsx") {
  const dataSheet = XLSX.utils.aoa_to_sheet(buildImportSheetRows());
  const fileBaseName = `${currentModuleKey.value}-import-template`;
  if (format === "csv") {
    downloadBlob(new Blob([XLSX.utils.sheet_to_csv(dataSheet)], { type: "text/csv;charset=utf-8;" }), `${fileBaseName}.csv`);
    return;
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, dataSheet, "导入数据");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(buildImportGuideRows()), "字段说明");
  XLSX.writeFile(workbook, `${fileBaseName}.xlsx`);
}

async function submitImport() {
  try {
    if (!importValidation.value.canSubmit) throw new Error(importValidation.value.summary);
    await runSpecial(currentModuleKey.value, "import", { rows: importValidation.value.rows });
    importDrawer.visible = false;
    message.success("导入成功");
    await Promise.all([loadSupportData(), reloadCurrent()]);
  } catch (err) {
    error.value = err.message || "导入失败";
  }
}

async function runExport() {
  try {
    const result = await exportModule(currentModuleKey.value, { format: "excel" });
    message.success(`导出任务已生成，共 ${result.total || 0} 条记录`);
  } catch (err) {
    error.value = err.message || "导出失败";
  }
}

async function runPrint() {
  try {
    const result = await printModule(currentModuleKey.value, { ids: selectedRowKeys.value.length ? selectedRowKeys.value : pagedRows.value.slice(0, 5).map((item) => item.id), templateId: templateDrawer.templateId });
    message.success(`打印预览已生成，模板：${result.template?.templateName || "系统默认"}`);
  } catch (err) {
    error.value = err.message || "打印失败";
  }
}
async function openTemplateDrawer() {
  templateDrawer.visible = true;
  templateDrawer.templateId = undefined;
  templateDrawer.templateName = `${currentModuleKey.value}-模板-${Date.now()}`;
  templateDrawer.pageTitle = `${activeConfig.value.title}打印模板`;
  templateDrawer.footerNote = "请确认模板字段与当前业务规则保持一致。";
  templateDrawer.blocks = [];
  templateDrawer.selectedBlockId = undefined;
  templateDrawer.dragging = null;
  templateDrawer.dropIndex = null;
  try {
    templateDrawer.templates = await fetchTemplates(currentModuleKey.value);
  } catch (err) {
    error.value = err.message || "模板加载失败";
  }
}

function loadSelectedTemplate(templateId) {
  const template = templateDrawer.templates.find((item) => Number(item.id) === Number(templateId));
  if (!template) return;
  templateDrawer.templateId = template.id;
  templateDrawer.templateName = template.templateName;
  templateDrawer.pageTitle = template.content?.pageTitle || templateDrawer.pageTitle;
  templateDrawer.footerNote = template.content?.footerNote || templateDrawer.footerNote;
  templateDrawer.blocks = (template.content?.blocks || template.content?.fields || []).map((item, index) => ({ id: item.id || `${template.id}-${index + 1}`, key: item.key, label: item.label, align: item.align || "left", width: item.width || "auto", fontSize: item.fontSize || 14, bold: !!item.bold }));
  templateDrawer.selectedBlockId = templateDrawer.blocks[0]?.id;
  templateDrawer.dragging = null;
  templateDrawer.dropIndex = null;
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

function previewTemplate() {
  message.success(`模板画布已准备完成，当前共 ${templateDrawer.blocks.length} 个字段块。`);
}

async function saveTemplate() {
  try {
    const payload = {
      templateName: templateDrawer.templateName.trim(),
      content: {
        pageTitle: templateDrawer.pageTitle,
        footerNote: templateDrawer.footerNote,
        fields: templateFields.value,
        blocks: templateDrawer.blocks.map((item) => ({ id: item.id, key: item.key, label: item.label, align: item.align, width: item.width, fontSize: item.fontSize, bold: item.bold })),
      },
    };
    if (!payload.templateName) throw new Error("请输入唯一模板名称");
    if (!payload.content.blocks.length) throw new Error("请先拖入至少一个字段");
    if (templateDrawer.templateId) await updateTemplate(currentModuleKey.value, templateDrawer.templateId, payload);
    else {
      const created = await createTemplate(currentModuleKey.value, payload);
      templateDrawer.templateId = created.id;
    }
    templateDrawer.templates = await fetchTemplates(currentModuleKey.value);
    message.success("模板已保存");
  } catch (err) {
    error.value = err.message || "模板保存失败";
  }
}

async function setTemplateDefault() {
  try {
    await setDefaultTemplate(currentModuleKey.value, templateDrawer.templateId);
    templateDrawer.templates = await fetchTemplates(currentModuleKey.value);
    message.success("已设为默认模板");
  } catch (err) {
    error.value = err.message || "设置默认模板失败";
  }
}

async function generatePeriods() {
  try {
    await runSpecial("accounting-periods", "batch-generate-periods", { year: specialForms.periodYear });
    message.success(`已批量生成 ${specialForms.periodYear} 年期间`);
    await reloadCurrent();
  } catch (err) {
    error.value = err.message || "期间生成失败";
  }
}

async function previewRule() {
  try {
    const result = await runSpecial("document-number-rules", "preview-code", { prefix: specialForms.rulePrefix, serial: specialForms.ruleSerial });
    message.success(`编号预览：${result.preview || result.code || "生成成功"}`);
  } catch (err) {
    error.value = err.message || "编号预览失败";
  }
}

async function syncPage() {
  if (currentPageConfig.value.kind === "tabs" && !currentPageConfig.value.tabs.some((item) => item.key === activeTabKey.value)) {
    activeTabKey.value = currentPageConfig.value.tabs[0].key;
  }
  selectedRowKeys.value = [];
  selectedCategoryId.value = null;
  resetFilters();
  resetImportDraft();
  await loadSupportData();
  await reloadCurrent();
}

watch(() => [route.path, activeTabKey.value], async () => {
  await syncPage();
});

watch(() => sortedRows.value.length, (total) => {
  pagination.total = total;
  const maxPage = Math.max(Math.ceil(total / pagination.pageSize), 1);
  if (pagination.current > maxPage) pagination.current = maxPage;
}, { immediate: true });

onMounted(async () => {
  await syncPage();
});
</script>
