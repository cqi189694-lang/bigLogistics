<template>
  <div class="panel">
    <div class="panel-head">
      <h2>PRD 模块中心</h2>
      <div class="action-group">
        <button class="btn" @click="reloadCurrent">刷新</button>
        <button class="btn primary" @click="openCreate">新增记录</button>
      </div>
    </div>

    <div class="toolbar wrap">
      <select v-model="currentModuleKey" @change="onModuleChange">
        <optgroup v-for="group in groupedModules" :key="group.category" :label="group.category">
          <option v-for="module in group.items" :key="module.key" :value="module.key">
            {{ module.name }} ({{ module.key }})
          </option>
        </optgroup>
      </select>

      <input v-model.trim="filters.keyword" placeholder="关键词搜索" />
      <select v-model="filters.status">
        <option value="">全部状态</option>
        <option :value="1">启用</option>
        <option :value="0">禁用</option>
      </select>
      <button class="btn" @click="reloadCurrent">查询</button>
      <button class="btn" @click="doExport">导出</button>
      <button class="btn" @click="doPrint">打印</button>
    </div>

    <div class="toolbar wrap">
      <button class="btn" @click="loadTemplates">模板列表</button>
      <button class="btn" @click="createSimpleTemplate">新增模板</button>
      <button class="btn" @click="loadWorkflow">审批流</button>
      <button class="btn" @click="saveSimpleWorkflow">保存审批流</button>
      <button v-if="currentModuleKey === 'warehouse-operations'" class="btn" @click="runOneClickCheck">一键核查</button>
      <button v-if="currentModuleKey === 'warehouse-operations'" class="btn" @click="runWarningScan">预警扫描</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>

    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>编码</th>
          <th>名称</th>
          <th>状态</th>
          <th>业务状态</th>
          <th>更新时间</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in records" :key="item.id">
          <td>{{ item.id }}</td>
          <td>{{ item.code }}</td>
          <td>{{ item.name }}</td>
          <td>{{ item.status === 1 ? '启用' : '禁用' }}</td>
          <td>{{ item.bizStatus || '-' }}</td>
          <td>{{ item.updateTime }}</td>
          <td class="action-group">
            <button class="btn tiny" @click="openEdit(item)">编辑</button>
            <button class="btn tiny" @click="setStatus(item, item.status === 1 ? 'disable' : 'enable')">
              {{ item.status === 1 ? '禁用' : '启用' }}
            </button>
            <button class="btn tiny" @click="runFlow(item, 'submit')">提交</button>
            <button class="btn tiny" @click="runFlow(item, 'approve')">通过</button>
            <button class="btn tiny" @click="runFlow(item, 'reject')">驳回</button>
            <button v-if="currentModuleKey === 'users'" class="btn tiny" @click="resetPwd(item)">重置密码</button>
            <button class="btn tiny danger" @click="remove(item)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="toolbar">
      <span>共 {{ total }} 条</span>
    </div>

    <div v-if="modal.visible" class="modal-mask" @click.self="modal.visible = false">
      <div class="modal-card">
        <h3>{{ modal.mode === 'create' ? '新增记录' : '编辑记录' }}</h3>
        <form @submit.prevent="submitModal">
          <div class="form-grid">
            <label>
              编码
              <input v-model.trim="modal.form.code" />
            </label>
            <label>
              名称
              <input v-model.trim="modal.form.name" required />
            </label>
            <label>
              描述(JSON)
              <input v-model.trim="modal.form.remark" placeholder='{"key":"value"}' />
            </label>
          </div>
          <div class="actions">
            <button type="button" class="btn" @click="modal.visible = false">取消</button>
            <button type="submit" class="btn primary">保存</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="sideInfo" class="panel" style="margin-top: 12px">
      <h3>当前操作结果</h3>
      <pre style="white-space: pre-wrap">{{ sideInfo }}</pre>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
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
} from "../api/prd";

const modules = ref([]);
const currentModuleKey = ref("users");
const records = ref([]);
const total = ref(0);
const error = ref("");
const sideInfo = ref("");

const filters = reactive({ keyword: "", status: "" });
const modal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: { code: "", name: "", remark: "" },
});

const groupedModules = computed(() => {
  const map = new Map();
  for (const item of modules.value) {
    if (!map.has(item.category)) map.set(item.category, []);
    map.get(item.category).push(item);
  }
  return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
});

async function loadModules() {
  modules.value = await fetchPrdModules();
  if (!modules.value.find((m) => m.key === currentModuleKey.value)) {
    currentModuleKey.value = modules.value[0]?.key || "users";
  }
}

async function reloadCurrent() {
  error.value = "";
  try {
    const result = await fetchModuleRecords(currentModuleKey.value, filters);
    records.value = result.data;
    total.value = result.total;
  } catch (err) {
    error.value = err.message;
  }
}

function onModuleChange() {
  sideInfo.value = "";
  reloadCurrent();
}

function openCreate() {
  modal.mode = "create";
  modal.editId = null;
  modal.form = { code: "", name: "", remark: "" };
  modal.visible = true;
}

function openEdit(item) {
  modal.mode = "edit";
  modal.editId = item.id;
  modal.form = { code: item.code || "", name: item.name || "", remark: item.remark ? JSON.stringify(item.remark) : "" };
  modal.visible = true;
}

async function submitModal() {
  try {
    let remark = undefined;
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
      remark,
    };

    if (modal.mode === "create") {
      await createModuleRecord(currentModuleKey.value, payload);
    } else {
      await updateModuleRecord(currentModuleKey.value, modal.editId, payload);
    }
    modal.visible = false;
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function setStatus(item, action) {
  try {
    await moduleAction(currentModuleKey.value, item.id, action);
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function runFlow(item, action) {
  try {
    await moduleAction(currentModuleKey.value, item.id, action, { comment: "UI审批操作" });
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function resetPwd(item) {
  try {
    const result = await resetPassword(item.id);
    sideInfo.value = JSON.stringify(result, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function remove(item) {
  if (!window.confirm(`确认删除 ${item.name} ?`)) return;
  try {
    await deleteModuleRecord(currentModuleKey.value, item.id);
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
}

async function doExport() {
  try {
    const result = await exportModule(currentModuleKey.value, { format: "excel" });
    sideInfo.value = JSON.stringify(result, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function doPrint() {
  try {
    const result = await printModule(currentModuleKey.value, { ids: records.value.slice(0, 5).map((r) => r.id) });
    sideInfo.value = JSON.stringify(result, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function loadTemplates() {
  try {
    const result = await fetchTemplates(currentModuleKey.value);
    sideInfo.value = JSON.stringify(result, null, 2);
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
    sideInfo.value = JSON.stringify(created, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function loadWorkflow() {
  try {
    const result = await fetchWorkflow(currentModuleKey.value);
    sideInfo.value = JSON.stringify(result, null, 2);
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
    sideInfo.value = JSON.stringify(result, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function runOneClickCheck() {
  try {
    const result = await oneClickCheck();
    sideInfo.value = JSON.stringify(result, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

async function runWarningScan() {
  try {
    const result = await warningScan();
    sideInfo.value = JSON.stringify(result, null, 2);
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(async () => {
  try {
    await loadModules();
    await reloadCurrent();
  } catch (err) {
    error.value = err.message;
  }
});
</script>
