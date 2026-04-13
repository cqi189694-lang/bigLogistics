<template>
  <div class="page-shell">
    <a-row :gutter="16">
      <a-col :xs="24" :xl="6">
        <a-card :bordered="false" class="page-card module-overview-card">
          <div class="module-overview-card__eyebrow">当前二级菜单</div>
          <div class="module-overview-card__title">{{ currentCategoryTitle }}</div>
          <p class="module-overview-card__description">{{ currentCategoryDescription }}</p>

          <div class="module-overview-card__stats">
            <div>
              <strong>{{ visibleModules.length }}</strong>
              <span>关联模块</span>
            </div>
            <div>
              <strong>{{ currentModuleFeatureCount }}</strong>
              <span>当前能力</span>
            </div>
          </div>

          <div class="module-overview-card__menu-title">模块列表</div>
          <a-menu
            mode="inline"
            class="module-page-menu"
            :selected-keys="[currentModuleKey]"
            @select="handleModuleSelect"
          >
            <a-menu-item v-for="module in visibleModules" :key="module.key">
              <div class="module-page-menu__item">
                <span>{{ module.displayName }}</span>
                <small>{{ module.category }}</small>
              </div>
            </a-menu-item>
          </a-menu>

          <div v-if="currentModuleFeatureLabels.length" class="module-overview-card__tags">
            <a-tag v-for="feature in currentModuleFeatureLabels" :key="feature">{{ feature }}</a-tag>
          </div>
        </a-card>

        <a-card :bordered="false" class="page-card" title="模块操作结果">
          <div class="table-toolbar" style="margin-bottom: 12px">
            <a-button size="small" @click="loadTemplates">模板列表</a-button>
            <a-button size="small" @click="loadWorkflow">审批流</a-button>
          </div>
          <template v-if="sideInfo">
            <div class="page-toolbar" style="margin-bottom: 12px">
              <div>
                <h3 class="page-title" style="font-size: 18px">{{ sideInfo.title }}</h3>
                <p class="page-description">{{ sideInfo.description }}</p>
              </div>
              <a-tag :color="sideInfo.status === 'success' ? 'green' : sideInfo.status === 'warning' ? 'orange' : 'blue'">
                {{ sideInfo.statusText }}
              </a-tag>
            </div>
            <a-list v-if="sideInfo.items?.length" :data-source="sideInfo.items" size="small">
              <template #renderItem="{ item }">
                <a-list-item>
                  <a-list-item-meta :title="item.label" :description="item.value" />
                </a-list-item>
              </template>
            </a-list>
          </template>
          <div v-else class="page-description">暂无结果输出</div>
        </a-card>
      </a-col>

      <a-col :xs="24" :xl="18">
        <a-card :bordered="false" class="page-card">
          <div class="page-toolbar">
            <div>
              <h2 class="page-title">{{ route.meta.title || "主数据管理工作台" }}</h2>
              <p class="page-description">
                {{ route.meta.subtitle || currentCategoryDescription }}
              </p>
            </div>
            <a-space wrap>
              <a-button @click="reloadCurrent">刷新</a-button>
              <a-button type="primary" @click="openCreate">新增记录</a-button>
            </a-space>
          </div>
        </a-card>

        <a-alert
          v-if="error"
          type="error"
          show-icon
          :message="error"
          closable
          @close="error = ''"
        />

        <a-card :bordered="false" class="page-card query-card">
          <a-form layout="vertical">
            <a-row :gutter="16">
              <a-col :xs="24" :md="12" :xl="8">
                <a-form-item label="当前模块">
                  <a-select
                    v-model:value="currentModuleKey"
                    :options="moduleOptions"
                    :disabled="moduleOptions.length <= 1"
                    @change="handleModuleChange"
                  />
                </a-form-item>
              </a-col>
              <a-col :xs="24" :md="12" :xl="8">
                <a-form-item label="关键字">
                  <a-input v-model:value="filters.keyword" placeholder="请输入关键字搜索" allow-clear />
                </a-form-item>
              </a-col>
              <a-col :xs="24" :md="12" :xl="8">
                <a-form-item label="状态">
                  <a-select v-model:value="filters.status" allow-clear :options="statusOptions" />
                </a-form-item>
              </a-col>
            </a-row>
            <div class="table-toolbar">
              <a-button type="primary" @click="reloadCurrent">查询</a-button>
              <a-button @click="resetFilters">重置</a-button>
              <a-button @click="doExport">导出</a-button>
              <a-button @click="doPrint">打印</a-button>
              <a-button @click="createSimpleTemplate">新增模板</a-button>
              <a-button @click="saveSimpleWorkflow">保存审批流</a-button>
              <a-button v-if="currentModuleKey === 'warehouse-operations'" @click="runOneClickCheck">
                一键核查
              </a-button>
              <a-button v-if="currentModuleKey === 'warehouse-operations'" @click="runWarningScan">
                预警扫描
              </a-button>
            </div>
          </a-form>
        </a-card>

        <a-card :bordered="false" class="page-card">
          <div class="page-toolbar">
            <div>
              <h3 class="page-title" style="font-size: 18px">快捷业务操作区</h3>
              <p class="page-description">按当前模块能力动态补齐导入、克隆、规则预览、批量生成等 PRD 交互。</p>
            </div>
          </div>

          <a-row :gutter="16" style="margin-top: 4px">
            <a-col v-if="supportsImport" :xs="24" :xl="12">
              <a-card size="small" title="模板导入 / 批量导入" :bordered="false">
                <a-form layout="vertical">
                  <div class="table-toolbar" style="margin-bottom: 12px">
                    <a-button @click="downloadImportTemplate">模板下载</a-button>
                    <a-upload
                      :show-upload-list="false"
                      accept=".json,.txt"
                      :before-upload="beforeImportUpload"
                    >
                      <a-button>文件上传</a-button>
                    </a-upload>
                    <a-button @click="resetImportDraft">清空导入内容</a-button>
                  </div>

                  <a-form-item label="导入数据">
                    <a-textarea
                      v-model:value="specialForms.importRows"
                      :rows="6"
                      placeholder='可上传模板文件，或粘贴 JSON 数组，例如：[{"code":"SUP-001","name":"示例供应商"}]'
                    />
                  </a-form-item>

                  <div class="dashboard-note-card" style="margin-bottom: 12px">
                    <strong>导入说明</strong>
                    <p>{{ importInstructions }}</p>
                    <p v-if="specialForms.importFileName" style="margin-top: 6px">当前文件：{{ specialForms.importFileName }}</p>
                  </div>

                  <div class="dashboard-note-card">
                    <strong>导入校验结果</strong>
                    <p>{{ importValidation.summary }}</p>
                    <a-list size="small" :data-source="importValidation.items">
                      <template #renderItem="{ item }">
                        <a-list-item>
                          <a-list-item-meta :title="item.label" :description="item.value" />
                        </a-list-item>
                      </template>
                    </a-list>
                  </div>

                  <div class="table-toolbar">
                    <a-button type="primary" :disabled="!importValidation.canSubmit" @click="runImport">执行导入</a-button>
                  </div>
                </a-form>
              </a-card>
            </a-col>

            <a-col v-if="supportsClone" :xs="24" :xl="12">
              <a-card size="small" title="克隆 / 参照创建" :bordered="false">
                <a-form layout="vertical">
                  <a-form-item label="源记录">
                    <a-select
                      v-model:value="specialForms.cloneSourceId"
                      allow-clear
                      show-search
                      :options="cloneSourceOptions"
                      placeholder="选择需要克隆的记录"
                    />
                  </a-form-item>
                  <div class="table-toolbar">
                    <a-button type="primary" :disabled="!specialForms.cloneSourceId" @click="runClone">执行克隆</a-button>
                  </div>
                </a-form>
              </a-card>
            </a-col>

            <a-col v-if="supportsRulePreview" :xs="24" :xl="12">
              <a-card size="small" title="单据号规则预览" :bordered="false">
                <a-form layout="vertical">
                  <a-row :gutter="12">
                    <a-col :span="12">
                      <a-form-item label="前缀">
                        <a-input v-model:value="specialForms.rulePrefix" />
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="流水号">
                        <a-input-number v-model:value="specialForms.ruleSerial" :min="1" style="width: 100%" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                  <div class="table-toolbar">
                    <a-button type="primary" @click="previewRule">预览编号</a-button>
                  </div>
                </a-form>
              </a-card>
            </a-col>

            <a-col v-if="supportsBatchGeneratePeriods" :xs="24" :xl="12">
              <a-card size="small" title="会计期间批量生成" :bordered="false">
                <a-form layout="vertical">
                  <a-form-item label="年度">
                    <a-input-number v-model:value="specialForms.periodYear" :min="2020" :max="2099" style="width: 100%" />
                  </a-form-item>
                  <div class="table-toolbar">
                    <a-button type="primary" @click="generatePeriods">生成期间</a-button>
                  </div>
                </a-form>
              </a-card>
            </a-col>
          </a-row>
        </a-card>

        <div class="metric-cards">
          <a-card :bordered="false" class="metric-card">
            <div class="metric-label">当前模块</div>
            <div class="metric-value">{{ currentModuleName }}</div>
            <div class="page-description">与左侧模块列表和当前路由保持一致</div>
          </a-card>
          <a-card :bordered="false" class="metric-card">
            <div class="metric-label">记录总数</div>
            <div class="metric-value">{{ total }}</div>
            <div class="page-description">支持分页维护和流程操作</div>
          </a-card>
          <a-card :bordered="false" class="metric-card">
            <div class="metric-label">模块分组</div>
            <div class="metric-value">{{ currentCategoryTitle }}</div>
            <div class="page-description">二级菜单与模块分组一一对应，避免交叉混排</div>
          </a-card>
          <a-card :bordered="false" class="metric-card">
            <div class="metric-label">当前能力项</div>
            <div class="metric-value">{{ currentModuleFeatureCount }}</div>
            <div class="page-description">根据模块能力动态展示，不再固定写死</div>
          </a-card>
        </div>

        <a-card v-if="isCategoryTreeModule" :bordered="false" class="page-card">
          <div class="page-toolbar">
            <div>
              <h3 class="page-title" style="font-size: 18px">分类树与右侧明细</h3>
              <p class="page-description">按 PRD 的左树右表方式查看物资分类，避免不同层级数据混在一个列表里。</p>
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
                <span>{{ categoryTreeData.length }} 个根分类</span>
              </div>
              <a-tree
                v-if="categoryTreeData.length"
                block-node
                :selected-keys="selectedCategoryKeys"
                :tree-data="categoryTreeData"
                @select="handleCategoryTreeSelect"
              />
              <a-empty v-else description="暂无分类数据" />
            </div>

            <div class="category-layout__detail">
              <div class="category-detail-card">
                <div>
                  <div class="metric-label">当前节点</div>
                  <div class="category-detail-card__title">
                    {{ selectedCategoryRecord?.name || "全部分类" }}
                  </div>
                </div>
                <div class="category-detail-card__meta">
                  <span>层级：{{ selectedCategoryRecord?.categoryLevel || "-" }}</span>
                  <span>编码：{{ selectedCategoryRecord?.code || "全部" }}</span>
                  <span>直属子类：{{ selectedCategoryChildren.length }}</span>
                </div>
              </div>

              <div class="metric-cards metric-cards--embedded">
                <a-card :bordered="false" class="metric-card">
                  <div class="metric-label">筛选后记录</div>
                  <div class="metric-value">{{ displayedRecords.length }}</div>
                  <div class="page-description">当前节点及其子节点明细</div>
                </a-card>
                <a-card :bordered="false" class="metric-card">
                  <div class="metric-label">叶子分类</div>
                  <div class="metric-value">{{ leafCategoryCount }}</div>
                  <div class="page-description">可直接承接物资归档的最末级分类</div>
                </a-card>
              </div>
            </div>
          </div>
        </a-card>

        <a-card :bordered="false" class="page-card">
          <a-table
            row-key="id"
            :columns="currentRecordColumns"
            :data-source="displayedRecords"
            :pagination="currentTablePagination"
            :loading="loading"
            @change="handleTableChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'parentName'">
                {{ record.parentName || "-" }}
              </template>
              <template v-else-if="column.key === 'categoryLevel'">
                第 {{ record.categoryLevel || "-" }} 级
              </template>
              <template v-if="column.key === 'status'">
                <a-tag :color="record.status === 1 ? 'green' : 'default'" class="status-tag">
                  {{ record.status === 1 ? "启用" : "禁用" }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'bizStatus'">
                <a-tag :color="bizStatusColor(record.bizStatus)">
                  {{ record.bizStatus || "-" }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'actions'">
                <a-space wrap>
                  <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" @click="setStatus(record, record.status === 1 ? 'disable' : 'enable')">
                    {{ record.status === 1 ? "禁用" : "启用" }}
                  </a-button>
                  <a-button type="link" size="small" @click="runFlow(record, 'submit')">提交</a-button>
                  <a-button type="link" size="small" @click="runFlow(record, 'approve')">通过</a-button>
                  <a-button type="link" size="small" @click="runFlow(record, 'reject')">驳回</a-button>
                  <a-button
                    v-if="currentModuleKey === 'users'"
                    type="link"
                    size="small"
                    @click="resetPwd(record)"
                  >
                    重置密码
                  </a-button>
                  <a-button danger type="link" size="small" @click="remove(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <a-modal
      v-model:open="modal.visible"
      :title="modal.mode === 'create' ? '新增记录' : '编辑记录'"
      destroy-on-close
      @ok="submitModal"
    >
      <a-form ref="recordFormRef" layout="vertical" :model="modal.form" :rules="recordRules">
        <a-form-item label="编码" name="code">
          <a-input v-model:value="modal.form.code" placeholder="请输入编码" />
        </a-form-item>
        <a-form-item label="名称" name="name">
          <a-input v-model:value="modal.form.name" placeholder="请输入名称" />
        </a-form-item>
        <template v-if="isCategoryTreeModule">
          <a-row :gutter="12">
            <a-col :span="12">
              <a-form-item label="分类级次" name="categoryLevel">
                <a-select
                  v-model:value="modal.form.categoryLevel"
                  :options="categoryLevelOptions"
                  @change="handleCategoryLevelChange"
                />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="上级分类" name="parentId">
                <a-select
                  v-model:value="modal.form.parentId"
                  allow-clear
                  :disabled="Number(modal.form.categoryLevel || 1) === 1"
                  :options="categoryParentOptions"
                  placeholder="一级分类可不选上级"
                />
              </a-form-item>
            </a-col>
          </a-row>
        </template>
        <a-form-item label="描述 JSON" name="remark">
          <a-textarea
            v-model:value="modal.form.remark"
            :rows="4"
            placeholder='例如：{"key":"value"}'
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import { message, Modal } from "ant-design-vue";
import { useRoute } from "vue-router";
import {
  createModuleRecord,
  createTemplate,
  deleteModuleRecord,
  exportModule,
  fetchModuleRecords,
  fetchPrdModules,
  fetchTemplates,
  fetchWorkflow,
  moduleAction,
  oneClickCheck,
  printModule,
  resetPassword,
  saveWorkflow,
  setDefaultTemplate,
  updateModuleRecord,
  warningScan,
  runSpecial,
} from "../api/prd";
import { masterDataRouteConfig } from "../config/navigation";

const route = useRoute();

const featureLabelMap = {
  create: "新增",
  update: "编辑",
  delete: "删除",
  query: "查询",
  print: "打印",
  export: "导出",
  enable: "启用禁用",
  disable: "启用禁用",
  import: "导入",
  hierarchy: "层级维护",
  clone: "克隆",
  bind: "关系绑定",
  batchGenerate: "批量生成",
  preview: "预览",
  templateDesign: "模板",
};

const allModules = ref([]);
const currentModuleKey = ref("enterprise-dict");
const records = ref([]);
const total = ref(0);
const error = ref("");
const sideInfo = ref(null);
const loading = ref(false);
const recordFormRef = ref();
const selectedCategoryId = ref(null);

const filters = reactive({ keyword: "", status: undefined });
const modal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: { code: "", name: "", remark: "" },
});
const specialForms = reactive({
  importRows: '[{"code":"DEMO-001","name":"示例记录"}]',
  importFileName: "",
  cloneSourceId: undefined,
  rulePrefix: "DOC",
  ruleSerial: 1,
  periodYear: new Date().getFullYear(),
});

const tablePagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true });

const statusOptions = [
  { label: "启用", value: 1 },
  { label: "禁用", value: 0 },
];

const recordRules = {
  name: [{ required: true, message: "请输入名称", trigger: "blur" }],
};

const recordColumns = [
  { title: "ID", dataIndex: "id", key: "id", width: 80, align: "right" },
  { title: "编码", dataIndex: "code", key: "code" },
  { title: "名称", dataIndex: "name", key: "name" },
  { title: "状态", key: "status", width: 100 },
  { title: "业务状态", key: "bizStatus", width: 120 },
  { title: "更新时间", dataIndex: "updateTime", key: "updateTime", width: 180 },
  { title: "操作", key: "actions", width: 320 },
];
const categoryLevelOptions = [
  { label: "一级分类", value: 1 },
  { label: "二级分类", value: 2 },
  { label: "三级分类", value: 3 },
];

const currentRouteConfig = computed(
  () =>
    masterDataRouteConfig[route.path] || {
      category: route.meta.title || "主数据管理",
      description: route.meta.subtitle || "按当前二级菜单聚合主数据模块。",
      moduleKeys: [],
      moduleLabels: {},
    }
);

const visibleModules = computed(() => {
  const modulesByKey = new Map(allModules.value.map((item) => [item.key, item]));
  const config = currentRouteConfig.value;

  if (!config.moduleKeys.length) {
    return allModules.value.map((item) => ({
      ...item,
      displayName: item.name,
    }));
  }

  return config.moduleKeys
    .map((key) => modulesByKey.get(key))
    .filter(Boolean)
    .map((item) => ({
      ...item,
      category: config.category,
      displayName: config.moduleLabels[item.key] || item.name,
    }));
});

const moduleOptions = computed(() =>
  visibleModules.value.map((item) => ({
    label: item.displayName,
    value: item.key,
  }))
);

const currentModule = computed(
  () => visibleModules.value.find((item) => item.key === currentModuleKey.value) || visibleModules.value[0] || null
);

const currentModuleName = computed(() => currentModule.value?.displayName || currentModuleKey.value);
const currentCategoryTitle = computed(() => currentRouteConfig.value.category);
const currentCategoryDescription = computed(() => currentRouteConfig.value.description);
const currentModuleFeatureCount = computed(() => currentModule.value?.features?.length || 0);
const isCategoryTreeModule = computed(() => currentModuleKey.value === "material-categories");
const currentModuleFeatureLabels = computed(() => {
  const labels = new Set();
  for (const feature of currentModule.value?.features || []) {
    labels.add(featureLabelMap[feature] || feature);
  }
  return Array.from(labels).slice(0, 8);
});
const supportsImport = computed(() => currentModule.value?.features?.includes("import"));
const supportsClone = computed(() => currentModule.value?.features?.includes("clone"));
const supportsRulePreview = computed(() => currentModule.value?.features?.includes("preview"));
const supportsBatchGeneratePeriods = computed(() => currentModule.value?.features?.includes("batchGenerate"));
const importInstructions = computed(() =>
  ({
    "enterprise-dict": "先下载导入模板，按编码、名称等字段整理数据，再上传文件并查看校验结果；存在空编码、空名称或重复编码时不允许导入。",
    "material-master": "导入前请确认物资编码、名称等基础字段完整；建议先使用模板整理数据，再上传并通过校验后执行导入。",
    "inventory-opening": "请按期初模板准备物资、库房与期初数量，上传后先看校验结果，再执行批量导入。",
  }[currentModuleKey.value] || "请先下载模板整理字段，上传文件后查看校验结果，确认无误后再执行导入。")
);
const cloneSourceOptions = computed(() =>
  records.value.map((item) => ({
    label: `${item.code || item.id} / ${item.name || "-"}`,
    value: item.id,
  }))
);
const importValidation = computed(() => {
  let rows = [];
  let parseError = "";
  try {
    rows = JSON.parse(specialForms.importRows || "[]");
    if (!Array.isArray(rows)) {
      parseError = "导入内容必须是数组格式。";
      rows = [];
    }
  } catch {
    parseError = "导入内容不是合法的 JSON 数组。";
  }

  const issues = [];
  const seenCodes = new Set();
  let validCount = 0;
  const requiredFields = importFieldRules();

  rows.forEach((row, index) => {
    const rowIssues = [];
    requiredFields.forEach((field) => {
      const value = row?.[field.key];
      if (value === undefined || value === null || String(value).trim() === "") {
        rowIssues.push(`第 ${index + 1} 行缺少${field.label}`);
      }
    });

    const uniqueCode = row?.code ?? row?.materialCode ?? row?.warehouseCode;
    const uniqueField = row?.code != null ? "code" : row?.materialCode != null ? "materialCode" : "warehouseCode";
    const uniqueLabel = uniqueField === "code" ? "编码" : uniqueField === "materialCode" ? "物资编码" : "库房编码";
    const uniqueText = String(uniqueCode || "").trim();

    if (uniqueText) {
      if (seenCodes.has(uniqueText)) rowIssues.push(`第 ${index + 1} 行${uniqueLabel} ${uniqueText} 重复`);
      seenCodes.add(uniqueText);
      if (records.value.some((item) => String(item[uniqueField] ?? item.code ?? "").trim() === uniqueText)) {
        rowIssues.push(`第 ${index + 1} 行${uniqueLabel} ${uniqueText} 与现有记录重复`);
      }
    }

    if (!rowIssues.length) {
      validCount += 1;
    } else {
      issues.push(...rowIssues);
    }
  });

  if (parseError) issues.unshift(parseError);

  return {
    canSubmit: rows.length > 0 && issues.length === 0,
    summary: parseError
      ? parseError
      : rows.length
        ? `共检测 ${rows.length} 条数据，校验通过 ${validCount} 条，异常 ${issues.length} 条。`
        : "请先上传模板文件或粘贴导入数据。",
    rows,
    items: [
      { label: "导入总条数", value: rows.length },
      { label: "校验通过", value: validCount },
      { label: "异常条数", value: issues.length },
      { label: "校验详情", value: issues.length ? issues.join("；") : "未发现异常，可执行导入。" },
    ],
  };
});
const categoryRecords = computed(() =>
  records.value.map((item) => ({
    ...item,
    categoryLevel: Number(item.categoryLevel || 1),
  }))
);
const categoryRecordMap = computed(() =>
  new Map(categoryRecords.value.map((item) => [Number(item.id), item]))
);
const categoryTreeData = computed(() => {
  if (!isCategoryTreeModule.value) return [];
  const childrenMap = new Map();
  for (const item of categoryRecords.value) {
    const parentId = Number(item.parentId || 0);
    if (!childrenMap.has(parentId)) childrenMap.set(parentId, []);
    childrenMap.get(parentId).push(item);
  }
  const buildNodes = (parentId = 0) =>
    (childrenMap.get(parentId) || []).map((item) => ({
      key: item.id,
      title: `${item.name} (${item.code})`,
      children: buildNodes(Number(item.id)),
    }));
  return buildNodes(0);
});
const selectedCategoryRecord = computed(() =>
  categoryRecords.value.find((item) => Number(item.id) === Number(selectedCategoryId.value)) || null
);
const selectedCategoryChildren = computed(() =>
  categoryRecords.value.filter((item) => Number(item.parentId || 0) === Number(selectedCategoryId.value || 0))
);
const selectedCategoryKeys = computed(() =>
  selectedCategoryId.value == null ? [] : [selectedCategoryId.value]
);
const leafCategoryCount = computed(() =>
  categoryRecords.value.filter(
    (item) => !categoryRecords.value.some((candidate) => Number(candidate.parentId || 0) === Number(item.id))
  ).length
);
const categoryParentOptions = computed(() => {
  const level = Number(modal.form.categoryLevel || 1);
  if (level <= 1) return [];
  const parentLevel = level - 1;
  return categoryRecords.value
    .filter((item) => Number(item.categoryLevel || 1) === parentLevel && Number(item.id) !== Number(modal.editId))
    .map((item) => ({
      label: `${item.name} / ${item.code}`,
      value: item.id,
    }));
});
const currentTablePagination = computed(() => ({
  ...tablePagination,
  total: displayedRecords.value.length,
}));
const categoryDescendantIds = computed(() => {
  if (!isCategoryTreeModule.value || selectedCategoryId.value == null) return [];
  const result = [];
  const queue = [Number(selectedCategoryId.value)];
  while (queue.length) {
    const currentId = queue.shift();
    result.push(currentId);
    for (const item of categoryRecords.value) {
      if (Number(item.parentId || 0) === currentId) {
        queue.push(Number(item.id));
      }
    }
  }
  return result;
});
const displayedRecords = computed(() => {
  if (!isCategoryTreeModule.value) return records.value;
  const source =
    selectedCategoryId.value == null
      ? categoryRecords.value
      : categoryRecords.value.filter((item) => new Set(categoryDescendantIds.value).has(Number(item.id)));
  return source.map((item) => ({
    ...item,
    parentName: item.parentId ? categoryRecordMap.value.get(Number(item.parentId))?.name : "",
  }));
});
const currentRecordColumns = computed(() => {
  if (!isCategoryTreeModule.value) return recordColumns;
  return [
    { title: "ID", dataIndex: "id", key: "id", width: 80, align: "right" },
    { title: "分类编码", dataIndex: "code", key: "code" },
    { title: "分类名称", dataIndex: "name", key: "name" },
    { title: "级次", key: "categoryLevel", width: 100 },
    { title: "上级分类", key: "parentName", width: 160 },
    { title: "状态", key: "status", width: 100 },
    { title: "更新时间", dataIndex: "updateTime", key: "updateTime", width: 180 },
    { title: "操作", key: "actions", width: 320 },
  ];
});

function bizStatusColor(status) {
  const map = {
    draft: "default",
    pending: "blue",
    approved: "green",
    rejected: "red",
  };
  return map[status] || "default";
}

function setSideInfo(title, description, items = [], status = "success", statusText = "已完成") {
  sideInfo.value = { title, description, items, status, statusText };
}

function syncModuleWithRoute() {
  const availableKeys = visibleModules.value.map((item) => item.key);
  if (!availableKeys.length) {
    currentModuleKey.value = "";
    return;
  }

  if (!availableKeys.includes(currentModuleKey.value)) {
    currentModuleKey.value = availableKeys[0];
  }
}

function handleModuleSelect({ key }) {
  currentModuleKey.value = key;
  handleModuleChange();
}

function handleModuleChange() {
  sideInfo.value = null;
  selectedCategoryId.value = null;
  resetImportDraft();
  reloadCurrent();
}

function importTemplateExample() {
  const templates = {
    "enterprise-dict": [{ code: "SUP-001", name: "示例供应商", enterpriseType: "supplier", contactPerson: "张三", contactPhone: "13800000000" }],
    "material-master": [{ code: "MAT-001", name: "一次性耗材", specification: "20ml", unit: "盒", referencePrice: 12.5 }],
    "inventory-opening": [{ materialCode: "MAT-001", warehouseCode: "WH-001", openingQty: 100, unit: "盒" }],
  };
  return templates[currentModuleKey.value] || [{ code: "DEMO-001", name: "示例记录" }];
}

function importFieldRules() {
  return {
    "enterprise-dict": [
      { key: "code", label: "编码" },
      { key: "name", label: "名称" },
    ],
    "material-master": [
      { key: "code", label: "物资编码" },
      { key: "name", label: "物资名称" },
    ],
    "inventory-opening": [
      { key: "materialCode", label: "物资编码" },
      { key: "warehouseCode", label: "库房编码" },
      { key: "openingQty", label: "期初数量" },
    ],
  }[currentModuleKey.value] || [
    { key: "code", label: "编码" },
    { key: "name", label: "名称" },
  ];
}

function downloadImportTemplate() {
  const blob = new Blob([JSON.stringify(importTemplateExample(), null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${currentModuleKey.value}-import-template.json`;
  link.click();
  URL.revokeObjectURL(url);
  message.success("导入模板已下载");
}

function beforeImportUpload(file) {
  const reader = new FileReader();
  reader.onload = () => {
    specialForms.importRows = String(reader.result || "");
    specialForms.importFileName = file.name;
    message.success("导入文件已载入，请先查看校验结果");
  };
  reader.onerror = () => {
    error.value = "导入文件读取失败";
  };
  reader.readAsText(file);
  return false;
}

function resetImportDraft() {
  specialForms.importRows = JSON.stringify(importTemplateExample(), null, 2);
  specialForms.importFileName = "";
}

function handleCategoryTreeSelect(keys) {
  selectedCategoryId.value = keys.length ? Number(keys[0]) : null;
}

function handleCategoryLevelChange(value) {
  if (Number(value) === 1) {
    modal.form.parentId = undefined;
  } else if (!categoryParentOptions.value.some((item) => item.value === modal.form.parentId)) {
    modal.form.parentId = undefined;
  }
}

function handleTableChange(pagination) {
  tablePagination.current = pagination.current;
  tablePagination.pageSize = pagination.pageSize;
}

async function loadModules() {
  allModules.value = await fetchPrdModules();
  syncModuleWithRoute();
}

async function reloadCurrent() {
  if (!currentModuleKey.value) return;

  error.value = "";
  loading.value = true;
  try {
    const result = await fetchModuleRecords(currentModuleKey.value, filters);
    records.value = result.data;
    total.value = result.total;
    tablePagination.total = result.total;
    tablePagination.current = 1;
    if (isCategoryTreeModule.value) {
      const exists = records.value.some((item) => Number(item.id) === Number(selectedCategoryId.value));
      if (selectedCategoryId.value != null && !exists) {
        selectedCategoryId.value = null;
      }
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  filters.keyword = "";
  filters.status = undefined;
  reloadCurrent();
}

function openCreate() {
  modal.mode = "create";
  modal.editId = null;
  modal.form = isCategoryTreeModule.value
    ? {
        code: "",
        name: "",
        categoryLevel: selectedCategoryRecord.value
          ? Math.min(Number(selectedCategoryRecord.value.categoryLevel || 1) + 1, 3)
          : 1,
        parentId: selectedCategoryRecord.value ? selectedCategoryRecord.value.id : undefined,
        remark: "",
      }
    : { code: "", name: "", remark: "" };
  handleCategoryLevelChange(modal.form.categoryLevel);
  modal.visible = true;
}

function openEdit(item) {
  modal.mode = "edit";
  modal.editId = item.id;
  modal.form = {
    code: item.code || "",
    name: item.name || "",
    categoryLevel: item.categoryLevel || 1,
    parentId: item.parentId || undefined,
    remark: item.remark ? JSON.stringify(item.remark) : "",
  };
  modal.visible = true;
}

async function submitModal() {
  try {
    await recordFormRef.value?.validate();
    let remark;
    if (modal.form.remark) {
      try {
        remark = JSON.parse(modal.form.remark);
      } catch {
        remark = { text: modal.form.remark };
      }
    }

    const payload = {
      code: modal.form.code,
      name: modal.form.name,
      categoryLevel: isCategoryTreeModule.value ? Number(modal.form.categoryLevel || 1) : undefined,
      parentId:
        isCategoryTreeModule.value && Number(modal.form.categoryLevel || 1) > 1
          ? modal.form.parentId == null
            ? null
            : Number(modal.form.parentId)
          : null,
      remark,
    };

    if (modal.mode === "create") {
      await createModuleRecord(currentModuleKey.value, payload);
      message.success("记录创建成功");
    } else {
      await updateModuleRecord(currentModuleKey.value, modal.editId, payload);
      message.success("记录更新成功");
    }
    modal.visible = false;
    await reloadCurrent();
  } catch (err) {
    if (err?.errorFields) return;
    error.value = err.message;
  }
}

async function setStatus(item, action) {
  try {
    await moduleAction(currentModuleKey.value, item.id, action);
    message.success("状态更新成功");
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function runFlow(item, action) {
  try {
    await moduleAction(currentModuleKey.value, item.id, action, { comment: "UI 审批操作" });
    message.success("流程操作成功");
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function resetPwd(item) {
  try {
    const result = await resetPassword(item.id);
    setSideInfo("密码已重置", `用户 ${item.name} 的密码已完成重置。`, [
      { label: "用户名称", value: item.name || "-" },
      { label: "重置结果", value: result?.message || "已执行重置" },
    ]);
    message.success("密码已重置");
  } catch (err) {
    error.value = err.message;
  }
}

function remove(item) {
  Modal.confirm({
    title: `确认删除 ${item.name}？`,
    async onOk() {
      try {
        await deleteModuleRecord(currentModuleKey.value, item.id);
        message.success("记录已删除");
        await reloadCurrent();
      } catch (err) {
        error.value = err.message;
      }
    },
  });
}

async function doExport() {
  try {
    const result = await exportModule(currentModuleKey.value, { format: "excel" });
    setSideInfo("导出请求已生成", `当前模块 ${currentModuleName.value} 已生成导出结果。`, [
      { label: "模块名称", value: currentModuleName.value },
      { label: "导出格式", value: "excel" },
      { label: "结果说明", value: result?.message || "导出任务已创建" },
    ]);
    message.success("导出请求已完成");
  } catch (err) {
    error.value = err.message;
  }
}

async function doPrint() {
  try {
    const result = await printModule(currentModuleKey.value, {
      ids: records.value.slice(0, 5).map((record) => record.id),
    });
    setSideInfo("打印预览已生成", `当前模块 ${currentModuleName.value} 已生成打印预览。`, [
      { label: "模块名称", value: currentModuleName.value },
      { label: "预览记录数", value: records.value.slice(0, 5).length },
      { label: "结果说明", value: result?.message || "打印预览已准备就绪" },
    ]);
    message.success("打印预览已生成");
  } catch (err) {
    error.value = err.message;
  }
}

async function loadTemplates() {
  try {
    const result = await fetchTemplates(currentModuleKey.value);
    setSideInfo("模板列表已加载", `当前模块共加载 ${result.length} 个模板。`, [
      { label: "模块名称", value: currentModuleName.value },
      { label: "模板数量", value: result.length },
      { label: "默认模板", value: result.find((item) => item.isDefault === 1)?.templateName || "暂无默认模板" },
    ]);
  } catch (err) {
    error.value = err.message;
  }
}

async function createSimpleTemplate() {
  try {
    const created = await createTemplate(currentModuleKey.value, {
      templateName: `${currentModuleKey.value}-模板-${Date.now()}`,
      isDefault: 0,
      content: { sections: ["header", "table", "footer"] },
    });
    await setDefaultTemplate(currentModuleKey.value, created.id);
    setSideInfo("模板创建成功", "已创建新模板并设为默认模板。", [
      { label: "模板名称", value: created.templateName || "-" },
      { label: "模块名称", value: currentModuleName.value },
    ]);
    message.success("模板创建成功");
  } catch (err) {
    error.value = err.message;
  }
}

async function loadWorkflow() {
  try {
    const result = await fetchWorkflow(currentModuleKey.value);
    setSideInfo("审批流已加载", "当前模块审批流配置已刷新。", [
      { label: "模块名称", value: currentModuleName.value },
      { label: "审批节点数", value: result?.approvalNodes?.length ?? result?.length ?? 0 },
    ]);
  } catch (err) {
    error.value = err.message;
  }
}

async function saveSimpleWorkflow() {
  try {
    const result = await saveWorkflow(currentModuleKey.value, {
      enabled: 1,
      approvalNodes: [
        { node: 1, name: "提交节点", approvers: ["submitter"], mode: "serial" },
        { node: 2, name: "部门负责人审批", approvers: ["dept_manager"], mode: "serial" },
        { node: 3, name: "管理员审批", approvers: ["admin"], mode: "serial" },
      ],
    });
    setSideInfo("审批流保存成功", "当前模块审批流配置已保存。", [
      { label: "模块名称", value: currentModuleName.value },
      { label: "节点数量", value: 3 },
    ]);
    message.success("审批流保存成功");
  } catch (err) {
    error.value = err.message;
  }
}

async function runOneClickCheck() {
  try {
    const result = await oneClickCheck();
    setSideInfo("一键核查完成", "系统已完成当前核查动作。", [
      { label: "结果说明", value: result?.message || "核查完成" },
    ]);
    message.success("一键核查完成");
  } catch (err) {
    error.value = err.message;
  }
}

async function runWarningScan() {
  try {
    const result = await warningScan();
    setSideInfo("预警扫描完成", "已完成当前模块预警扫描。", [
      { label: "结果说明", value: result?.message || "扫描完成" },
    ]);
    message.success("预警扫描完成");
  } catch (err) {
    error.value = err.message;
  }
}

async function runImport() {
  try {
    const rows = importValidation.value.rows;
    if (!importValidation.value.canSubmit) {
      throw new Error(importValidation.value.summary);
    }
    const result = await runSpecial(currentModuleKey.value, "import", { rows });
    setSideInfo("导入操作已完成", `已提交 ${rows.length} 条导入数据。`, [
      { label: "模块名称", value: currentModuleName.value },
      { label: "导入条数", value: rows.length },
      { label: "结果说明", value: result?.message || "导入已执行" },
    ]);
    message.success("导入操作已完成");
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function runClone() {
  try {
    const result = await runSpecial(currentModuleKey.value, "clone", {
      sourceId: specialForms.cloneSourceId,
    });
    setSideInfo("克隆记录已生成", "已根据选中记录生成克隆数据。", [
      { label: "模块名称", value: currentModuleName.value },
      { label: "源记录 ID", value: specialForms.cloneSourceId || "-" },
      { label: "结果说明", value: result?.message || "克隆完成" },
    ]);
    message.success("克隆记录已生成");
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function previewRule() {
  try {
    const result = await runSpecial(currentModuleKey.value, "preview-code", {
      prefix: specialForms.rulePrefix,
      serial: specialForms.ruleSerial,
    });
    setSideInfo("编号预览已生成", "已根据当前规则生成单据号预览。", [
      { label: "前缀", value: specialForms.rulePrefix },
      { label: "流水号", value: specialForms.ruleSerial },
      { label: "预览结果", value: result?.code || result?.preview || result?.message || "已生成" },
    ]);
    message.success("编号预览已生成");
  } catch (err) {
    error.value = err.message;
  }
}

async function generatePeriods() {
  try {
    const result = await runSpecial(currentModuleKey.value, "batch-generate-periods", {
      year: specialForms.periodYear,
    });
    setSideInfo("会计期间已批量生成", "已完成当前年度会计期间生成。", [
      { label: "年度", value: specialForms.periodYear },
      { label: "结果说明", value: result?.message || "期间已生成" },
    ]);
    message.success("会计期间已批量生成");
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(async () => {
  try {
    await loadModules();
    resetImportDraft();
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
});

watch(
  () => route.path,
  async () => {
    if (!allModules.value.length) return;
    syncModuleWithRoute();
    sideInfo.value = null;
    await reloadCurrent();
  }
);
</script>
