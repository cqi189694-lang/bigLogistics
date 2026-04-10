<template>
  <div class="panel">
    <div class="panel-head">
      <div>
        <h2>报表中心</h2>
        <p class="muted">集中处理查询、导出、打印预览、模板管理与操作日志。</p>
      </div>
      <div class="action-group">
        <button class="btn" @click="runQuery">查询</button>
        <button class="btn" @click="runExport">导出</button>
        <button class="btn" @click="runPrint">打印预览</button>
      </div>
    </div>

    <div class="toolbar wrap">
      <select v-model="form.reportType">
        <option v-for="item in reportTypes" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <input v-model.trim="form.startDate" type="date" />
      <input v-model.trim="form.endDate" type="date" />
      <input v-model.trim="form.warehouse" placeholder="库房关键词" />
      <input v-model.trim="form.material" placeholder="物资关键词" />
      <input v-model.trim="form.userId" placeholder="用户编号" />
      <button class="btn" @click="loadLogs">查看日志</button>
      <button class="btn" @click="loadPreference">查询偏好</button>
      <button class="btn" @click="loadTemplates">模板列表</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <div class="stats-row" v-if="summary.totalRows !== null">
      <div class="stat-pill">记录数 {{ summary.totalRows }}</div>
      <div class="stat-pill">生成时间 {{ summary.generatedAt || "-" }}</div>
    </div>

    <table class="table" v-if="columns.length && rows.length">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key">{{ column.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in rows" :key="index">
          <td v-for="column in columns" :key="column.key">{{ row[column.key] }}</td>
        </tr>
      </tbody>
    </table>

    <div v-if="templates.length" class="panel" style="margin-top: 12px">
      <div class="panel-head">
        <h3>报表模板</h3>
        <button class="btn tiny primary" @click="createDefaultTemplate">新增模板</button>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>模板名称</th>
            <th>默认模板</th>
            <th>创建人</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in templates" :key="item.id">
            <td>{{ item.templateName }}</td>
            <td>{{ item.isDefault === 1 ? "是" : "否" }}</td>
            <td>{{ item.createUser }}</td>
            <td class="action-group">
              <button class="btn tiny" @click="useTemplate(item.id)">使用</button>
              <button class="btn tiny" @click="makeDefault(item.id)">设为默认</button>
              <button class="btn tiny danger" @click="removeTemplate(item.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="info" class="panel" style="margin-top: 12px">
      <h3>结果详情</h3>
      <pre class="json-view">{{ info }}</pre>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import {
  createTemplate,
  deleteTemplate,
  exportReport,
  fetchReportLogs,
  fetchReportPreference,
  fetchTemplates,
  printReport,
  queryReport,
  setDefaultTemplate,
} from "../api/prd";

const reportTypes = [
  { value: "finance-psi", label: "财务类 - 进销存月报" },
  { value: "finance-stockin", label: "财务类 - 入库汇总" },
  { value: "finance-stockout", label: "财务类 - 出库汇总" },
  { value: "finance-temporary", label: "财务类 - 暂估报表" },
  { value: "finance-invoice", label: "财务类 - 发票汇总" },
  { value: "inventory-current", label: "库存类 - 当前库存" },
  { value: "inventory-ledger", label: "库存类 - 库存台账" },
  { value: "inventory-flow", label: "库存类 - 出入库流水" },
  { value: "inventory-detail", label: "库存类 - 出入库明细" },
  { value: "inventory-purchase-ledger", label: "库存类 - 采购台账" },
];

const form = reactive({
  reportType: "inventory-current",
  startDate: "2026-03-01",
  endDate: "2026-03-31",
  warehouse: "",
  material: "",
  userId: "admin",
  templateId: "",
});

const columns = ref([]);
const rows = ref([]);
const templates = ref([]);
const summary = reactive({ totalRows: null, generatedAt: "" });
const info = ref("");
const error = ref("");

function buildPayload() {
  return {
    reportType: form.reportType,
    userId: form.userId,
    templateId: form.templateId || null,
    filters: {
      startDate: form.startDate,
      endDate: form.endDate,
      warehouse: form.warehouse,
      material: form.material,
    },
  };
}

function applyQueryResult(data) {
  columns.value = data.columns || [];
  rows.value = data.rows || [];
  summary.totalRows = data.summary?.totalRows ?? null;
  summary.generatedAt = data.summary?.generatedAt || "";
}

async function runQuery() {
  error.value = "";
  try {
    const data = await queryReport(buildPayload());
    applyQueryResult(data);
    info.value = JSON.stringify(data, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function runExport() {
  error.value = "";
  try {
    const data = await exportReport({ ...buildPayload(), format: "excel" });
    applyQueryResult(data);
    info.value = JSON.stringify(data, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function runPrint() {
  error.value = "";
  try {
    const data = await printReport(buildPayload());
    applyQueryResult(data.preview || {});
    info.value = JSON.stringify(data, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function loadLogs() {
  error.value = "";
  try {
    const data = await fetchReportLogs({ reportType: form.reportType });
    info.value = JSON.stringify(data, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function loadPreference() {
  error.value = "";
  try {
    const data = await fetchReportPreference({ userId: form.userId, reportType: form.reportType });
    info.value = JSON.stringify(data, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function loadTemplates() {
  error.value = "";
  try {
    templates.value = await fetchTemplates("report-center");
    info.value = JSON.stringify(templates.value, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function createDefaultTemplate() {
  error.value = "";
  try {
    await createTemplate("report-center", {
      templateName: `${form.reportType}-模板-${Date.now()}`,
      isDefault: templates.value.length === 0,
      createUser: form.userId,
      content: {
        reportType: form.reportType,
        columns: columns.value,
      },
    });
    await loadTemplates();
  } catch (err) {
    error.value = err.message;
  }
}

function useTemplate(id) {
  form.templateId = id;
}

async function makeDefault(id) {
  error.value = "";
  try {
    await setDefaultTemplate("report-center", id);
    await loadTemplates();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeTemplate(id) {
  error.value = "";
  try {
    await deleteTemplate("report-center", id);
    await loadTemplates();
  } catch (err) {
    error.value = err.message;
  }
}
</script>
