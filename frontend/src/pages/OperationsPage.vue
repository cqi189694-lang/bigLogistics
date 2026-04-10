<template>
  <div class="panel">
    <div class="panel-head">
      <div>
        <h2>业务作业中心</h2>
        <p class="muted">
          围绕采购、请领、入库、出库与盘点开展作业。请领审批后仅生成下游草稿单据，
          实际库存变动只会在入库单或出库单最终通过后生效。
        </p>
      </div>
      <div class="stats-row">
        <div class="stat-pill">采购单 {{ overview.stats.purchaseCount }}</div>
        <div class="stat-pill">请领单 {{ overview.stats.requisitionCount }}</div>
        <div class="stat-pill">入库单 {{ overview.stats.stockInCount }}</div>
        <div class="stat-pill">出库单 {{ overview.stats.stockOutCount }}</div>
        <div class="stat-pill">盘点单 {{ overview.stats.stockCheckCount }}</div>
        <div class="stat-pill">退货单 {{ overview.stats.returnCount }}</div>
        <div class="stat-pill">报损单 {{ overview.stats.lossCount }}</div>
        <div class="stat-pill">报溢单 {{ overview.stats.overflowCount }}</div>
        <div class="stat-pill">预警 {{ overview.stats.warningCount }}</div>
      </div>
    </div>

    <div class="tabbar">
      <button
        v-for="item in tabs"
        :key="item.key"
        :class="['tab-btn', currentModule === item.key ? 'active' : '']"
        @click="switchModule(item.key)"
      >
        {{ item.label }}
      </button>
    </div>

    <div class="toolbar wrap">
      <input v-model.trim="filters.keyword" placeholder="搜索单号、部门、人员或物资" />
      <select v-model="filters.status">
        <option value="">全部状态</option>
        <option v-for="item in statusOptions" :key="item.value" :value="item.value">
          {{ item.label }}
        </option>
      </select>
      <input v-model.trim="actionActor" placeholder="操作人，例如 manager_1 或 admin_01" />
      <button class="btn" @click="loadOrders">查询</button>
      <button class="btn primary" @click="openCreate">新增单据</button>
      <button class="btn" @click="downloadExport">导出</button>
      <button class="btn" @click="loadLogs">刷新日志</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="pageLoading" class="muted">正在加载核心数据...</p>

    <div class="admin-grid operations-grid">
      <div>
        <table class="table">
          <thead>
            <tr>
              <th>单号</th>
              <th>来源方式</th>
              <th>部门/库房</th>
              <th>数量</th>
              <th>金额</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id">
              <td>{{ order.orderNo }}</td>
              <td>{{ modeLabel(order.mode) }}</td>
              <td>{{ displayDept(order) }}</td>
              <td>{{ order.totalQuantity }}</td>
              <td>{{ order.totalAmount }}</td>
              <td>
                <span :class="['status', statusClass(order.status)]">
                  {{ statusLabel(order.status) }}
                </span>
              </td>
              <td class="action-group">
                <button class="btn tiny" @click="openEdit(order)">编辑</button>
                <button class="btn tiny" @click="submitOrder(order.id)">提交</button>
                <button class="btn tiny" @click="approveOrder(order.id)">通过</button>
                <button class="btn tiny" @click="rejectOrder(order.id)">驳回</button>
                <button class="btn tiny" @click="showTimeline(order.id)">流程轨迹</button>
                <button class="btn tiny danger" @click="removeOrder(order.id)">删除</button>
              </td>
            </tr>
            <tr v-if="orders.length === 0">
              <td colspan="7" class="muted">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="side-tree">
        <div class="tree-card workflow-card">
          <div class="card-title-row">
            <h3>审批流程</h3>
            <button class="btn tiny primary" @click="saveWorkflow">保存流程</button>
          </div>
          <p class="muted">
            当前模块支持按节点配置审批人，正在编辑：
            <strong>{{ currentLabel }}</strong>
          </p>
          <div v-for="(node, index) in workflow" :key="index" class="workflow-node">
            <input v-model.number="node.node" type="number" min="1" placeholder="节点序号" />
            <input v-model.trim="node.name" placeholder="节点名称" />
            <input
              :value="node.approversText"
              placeholder="审批人，多个用逗号分隔"
              @input="updateApprovers(index, $event.target.value)"
            />
            <select v-model="node.mode">
              <option value="serial">串行审批</option>
              <option value="parallel">并行审批</option>
            </select>
          </div>
          <button class="btn tiny" @click="addWorkflowNode">新增节点</button>
        </div>

        <div class="tree-card" style="margin-top: 12px">
          <h3 style="padding: 0 12px">物资概览</h3>
          <div v-for="material in overview.materials" :key="material.code" class="tree-row">
            <strong>{{ material.name }}</strong>
            <div class="muted">
              {{ material.code }} / 库存 {{ material.stockQty }} {{ material.unit }}
            </div>
          </div>
        </div>

        <div class="tree-card" style="margin-top: 12px">
          <h3 style="padding: 0 12px">业务日志</h3>
          <p v-if="sideLoading" class="muted" style="padding: 0 12px">正在补充侧边信息...</p>
          <div v-for="log in logs.slice(0, 8)" :key="log.id" class="tree-row">
            <strong>{{ log.operateType }}</strong>
            <div class="muted">{{ log.actor }} | {{ log.operateContent }}</div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="timelineInfo" class="panel" style="margin-top: 12px">
      <h3>流程详情</h3>
      <pre class="json-view">{{ timelineInfo }}</pre>
    </div>

    <div class="panel" style="margin-top: 12px">
      <div class="panel-head">
        <div>
          <h3>库务管理</h3>
          <p class="muted">按库房维度查看月结、核查和预警处理结果。</p>
        </div>
      </div>

      <div class="multi-picker single-column">
        <div class="tree-card workflow-card">
          <div class="card-title-row">
            <h3>月结处理</h3>
            <button class="btn tiny primary" @click="submitMonthlyAction">执行</button>
          </div>
          <div class="form-grid">
            <label>
              库房
              <select v-model="monthlyForm.warehouseCode">
                <option v-for="warehouse in overview.warehouses" :key="warehouse.code" :value="warehouse.code">
                  {{ warehouse.code }} / {{ warehouse.name }}
                </option>
              </select>
            </label>
            <label>
              操作类型
              <select v-model="monthlyForm.action">
                <option value="preClose">预关账</option>
                <option value="close">正式关账</option>
                <option value="reverse">反关账</option>
                <option value="seal">封账</option>
                <option value="unseal">解封</option>
              </select>
            </label>
            <label>
              月份
              <input v-model.trim="monthlyForm.month" type="month" />
            </label>
            <label>
              备注
              <input v-model.trim="monthlyForm.remark" maxlength="100" />
            </label>
          </div>
          <div class="action-group" style="margin-top: 12px">
            <button class="btn" @click="runCheck">一键核查</button>
            <button class="btn" @click="runWarnings">预警扫描</button>
          </div>
        </div>

        <div class="admin-grid operations-grid" style="margin-top: 12px">
          <div class="tree-card workflow-card">
            <div class="card-title-row">
              <h3>预警配置</h3>
              <button class="btn tiny primary" @click="submitWarningConfig">保存配置</button>
            </div>
            <div class="form-grid">
              <label>
                库房
                <select v-model="warningForm.warehouseCode">
                  <option v-for="warehouse in overview.warehouses" :key="warehouse.code" :value="warehouse.code">
                    {{ warehouse.code }} / {{ warehouse.name }}
                  </option>
                </select>
              </label>
              <label>
                物资
                <select v-model="warningForm.materialCode">
                  <option value="">请选择物资</option>
                  <option v-for="material in overview.materials" :key="material.code" :value="material.code">
                    {{ material.code }} / {{ material.name }}
                  </option>
                </select>
              </label>
              <label>
                最小库存
                <input v-model.number="warningForm.minQty" type="number" min="0" step="0.01" />
              </label>
              <label>
                最大库存
                <input v-model.number="warningForm.maxQty" type="number" min="0" step="0.01" />
              </label>
            </div>

            <table class="table" style="margin-top: 12px">
              <thead>
                <tr>
                  <th>物资</th>
                  <th>库房</th>
                  <th>下限</th>
                  <th>上限</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="config in warningConfigs" :key="config.id">
                  <td>{{ config.materialCode }}</td>
                  <td>{{ config.warehouseCode }}</td>
                  <td>{{ config.minQty }}</td>
                  <td>{{ config.maxQty }}</td>
                  <td><button class="btn tiny danger" @click="removeWarningConfig(config.id)">删除</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="tree-card workflow-card">
            <h3>库务结果</h3>
            <p class="muted">展示最近的月结记录、预警记录和核查报告。</p>
            <div class="line-editor">
              <h4>月结记录</h4>
              <div v-for="item in monthlyRecords.slice(0, 5)" :key="`m-${item.id}`" class="tree-row">
                <strong>{{ item.action }}</strong>
                <div class="muted">{{ item.warehouseCode }} / {{ item.month || '-' }} / {{ item.operateTime }}</div>
              </div>
            </div>
            <div class="line-editor">
              <h4>预警记录</h4>
              <div v-for="item in warningRecords.slice(0, 5)" :key="`w-${item.id}`" class="tree-row">
                <strong>{{ item.warningType }} / {{ item.materialCode }}</strong>
                <div class="muted">{{ item.currentQty }} / {{ item.status }}</div>
                <button v-if="item.status !== 'handled'" class="btn tiny" @click="markWarningHandled(item.id)">标记已处理</button>
              </div>
            </div>
            <div class="line-editor">
              <h4>核查报告</h4>
              <div v-for="item in checkReports.slice(0, 5)" :key="`c-${item.id}`" class="tree-row">
                <strong>{{ item.result }}</strong>
                <div class="muted">{{ item.checkTime }} / issues {{ item.issues?.length || 0 }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-if="modal.visible" class="modal-mask" @click.self="modal.visible = false">
    <div class="modal-card wide-card">
      <h3>{{ modal.mode === 'create' ? '新增单据' : '编辑单据' }} / {{ currentLabel }}</h3>
      <form @submit.prevent="submitModal">
        <div class="form-grid">
          <template v-if="currentModule === 'purchase'">
            <label>
              来源方式 *
              <select v-model="modal.form.mode" required>
                <option value="manual">手工录入</option>
                <option value="fromRequisition">由请领单生成</option>
              </select>
            </label>
            <label>
              采购部门 *
              <input v-model.trim="modal.form.purchaseDept" required />
            </label>
            <label>
              采购人员 *
              <input v-model.trim="modal.form.purchaseUser" required />
            </label>
            <label>
              供应商 *
              <select v-model="modal.form.supplierCode" required @change="syncSupplierContact">
                <option value="">请选择供应商</option>
                <option v-for="supplier in overview.suppliers" :key="supplier.code" :value="supplier.code">
                  {{ supplier.name }}
                </option>
              </select>
            </label>
            <label>
              联系方式 *
              <input v-model.trim="modal.form.contactInfo" maxlength="20" required />
            </label>
            <label>
              到货截止日期 *
              <input v-model.trim="modal.form.arrivalDeadline" type="date" required />
            </label>
            <label v-if="modal.form.mode === 'fromRequisition'">
              关联请领单号 *
              <input v-model.trim="modal.form.relatedRequisitionNo" maxlength="30" required />
            </label>
          </template>

          <template v-if="currentModule === 'requisition'">
            <label>
              来源方式 *
              <select v-model="modal.form.mode" required>
                <option value="manual">手工录入</option>
                <option value="clone">复制创建</option>
                <option value="fromHistory">历史单据生成</option>
              </select>
            </label>
            <label>
              请领类型 *
              <input v-model.trim="modal.form.requisitionType" required />
            </label>
            <label>
              申请部门 *
              <input v-model.trim="modal.form.requestDept" required />
            </label>
            <label>
              一级仓库 *
              <input v-model.trim="modal.form.parentWarehouse" required />
            </label>
            <label>
              申请人 *
              <input v-model.trim="modal.form.requestUser" required />
            </label>
            <label>
              申请日期 *
              <input v-model.trim="modal.form.requestTime" type="date" required />
            </label>
            <label v-if="modal.form.mode !== 'manual'">
              关联历史单号 *
              <input v-model.trim="modal.form.relatedHistoryNo" maxlength="30" required />
            </label>
          </template>

          <template v-if="currentModule === 'stockIn'">
            <label>
              来源方式 *
              <select v-model="modal.form.mode" required>
                <option value="manual">手工录入</option>
                <option value="fromPurchase">由采购单生成</option>
              </select>
            </label>
            <label>
              采购部门 *
              <input v-model.trim="modal.form.purchaseDept" required />
            </label>
            <label>
              保管员 *
              <input v-model.trim="modal.form.storekeeper" required />
            </label>
            <label>
              采购员 *
              <input v-model.trim="modal.form.purchaser" required />
            </label>
            <label>
              供应商 *
              <select v-model="modal.form.supplierCode" required @change="syncSupplierContact">
                <option value="">请选择供应商</option>
                <option v-for="supplier in overview.suppliers" :key="supplier.code" :value="supplier.code">
                  {{ supplier.name }}
                </option>
              </select>
            </label>
            <label>
              收货人
              <input v-model.trim="modal.form.receiver" maxlength="50" />
            </label>
            <label>
              送货单号
              <input v-model.trim="modal.form.deliveryNo" maxlength="30" />
            </label>
            <label>
              入库日期 *
              <input v-model.trim="modal.form.inboundTime" type="date" required />
            </label>
            <label v-if="modal.form.mode === 'fromPurchase'">
              关联采购单号 *
              <input v-model.trim="modal.form.relatedPurchaseNo" maxlength="30" required />
            </label>
          </template>

          <template v-if="currentModule === 'stockOut'">
            <label>
              来源方式 *
              <select v-model="modal.form.mode" required>
                <option value="manual">手工录入</option>
                <option value="fromRequisition">由请领单生成</option>
                <option value="fromStockIn">由入库单生成</option>
              </select>
            </label>
            <label>
              出库类型 *
              <input v-model.trim="modal.form.outboundType" required />
            </label>
            <label>
              使用部门 *
              <input v-model.trim="modal.form.useDept" required />
            </label>
            <label>
              领用人 *
              <input v-model.trim="modal.form.useUser" required />
            </label>
            <label>
              出库日期 *
              <input v-model.trim="modal.form.outboundTime" type="date" required />
            </label>
            <label v-if="modal.form.mode === 'fromRequisition'">
              关联请领单号 *
              <input v-model.trim="modal.form.relatedRequisitionNo" maxlength="30" required />
            </label>
            <label v-if="modal.form.mode === 'fromStockIn'">
              关联入库单号 *
              <input v-model.trim="modal.form.relatedStockInNo" maxlength="30" required />
            </label>
          </template>

          <template v-if="currentModule === 'stockCheck'">
            <label>
              库房编码 *
              <select v-model="modal.form.warehouseCode" required>
                <option v-for="warehouse in overview.warehouses" :key="warehouse.code" :value="warehouse.code">
                  {{ warehouse.code }} / {{ warehouse.name }}
                </option>
              </select>
            </label>
            <label>
              盘点日期 *
              <input v-model.trim="modal.form.checkDate" type="date" required />
            </label>
            <label>
              盘点人 *
              <input v-model.trim="modal.form.checker" maxlength="20" required />
            </label>
            <label>
              盘点编号
              <input v-model.trim="modal.form.checkNo" maxlength="20" />
            </label>
          </template>

          <template v-if="currentModule === 'returnOrder'">
            <label>
              来源方式 *
              <select v-model="modal.form.mode" required>
                <option value="manual">手工录入</option>
                <option value="fromStockIn">由入库单生成</option>
              </select>
            </label>
            <label>
              供应商 *
              <select v-model="modal.form.supplierCode" required>
                <option value="">请选择供应商</option>
                <option v-for="supplier in overview.suppliers" :key="supplier.code" :value="supplier.code">
                  {{ supplier.name }}
                </option>
              </select>
            </label>
            <label>
              采购部门 *
              <input v-model.trim="modal.form.purchaseDept" required />
            </label>
            <label>
              库房编码 *
              <select v-model="modal.form.warehouseCode" required>
                <option v-for="warehouse in overview.warehouses" :key="warehouse.code" :value="warehouse.code">
                  {{ warehouse.code }} / {{ warehouse.name }}
                </option>
              </select>
            </label>
            <label>
              退货人 *
              <input v-model.trim="modal.form.returnPerson" maxlength="20" required />
            </label>
            <label>
              退货日期 *
              <input v-model.trim="modal.form.returnDate" type="date" required />
            </label>
            <label v-if="modal.form.mode === 'fromStockIn'">
              关联入库单号 *
              <input v-model.trim="modal.form.relatedStockInNo" maxlength="30" required />
            </label>
          </template>

          <template v-if="currentModule === 'lossOrder'">
            <label>
              库房编码 *
              <select v-model="modal.form.warehouseCode" required>
                <option v-for="warehouse in overview.warehouses" :key="warehouse.code" :value="warehouse.code">
                  {{ warehouse.code }} / {{ warehouse.name }}
                </option>
              </select>
            </label>
            <label>
              报损日期 *
              <input v-model.trim="modal.form.lossDate" type="date" required />
            </label>
            <label>
              报损人 *
              <input v-model.trim="modal.form.lossPerson" maxlength="20" required />
            </label>
            <label>
              报损原因 *
              <input v-model.trim="modal.form.reason" maxlength="100" required />
            </label>
          </template>

          <template v-if="currentModule === 'overflowOrder'">
            <label>
              库房编码 *
              <select v-model="modal.form.warehouseCode" required>
                <option v-for="warehouse in overview.warehouses" :key="warehouse.code" :value="warehouse.code">
                  {{ warehouse.code }} / {{ warehouse.name }}
                </option>
              </select>
            </label>
            <label>
              报溢日期 *
              <input v-model.trim="modal.form.overflowDate" type="date" required />
            </label>
            <label>
              报溢人 *
              <input v-model.trim="modal.form.overflowPerson" maxlength="20" required />
            </label>
            <label>
              报溢原因 *
              <input v-model.trim="modal.form.reason" maxlength="100" required />
            </label>
          </template>

          <label>
            备注
            <input v-model.trim="modal.form.remark" maxlength="100" />
          </label>
        </div>

        <div class="line-editor">
          <h4>明细行</h4>
          <div v-for="(line, index) in modal.form.lines" :key="index" class="line-row">
            <select v-model="line.materialCode" @change="syncLineMaterial(index)">
              <option value="">请选择物资</option>
              <option v-for="material in overview.materials" :key="material.code" :value="material.code">
                {{ material.name }} / {{ material.code }}
              </option>
            </select>
            <input :value="lineMaterialText(line, 'specification')" placeholder="规格型号" disabled />
            <input :value="lineMaterialText(line, 'unit')" placeholder="单位" disabled />
            <input
              v-if="currentModule === 'stockCheck'"
              v-model.number="line.bookQuantity"
              type="number"
              step="0.01"
              placeholder="账面数量"
              disabled
            />
            <input
              v-if="currentModule === 'stockCheck'"
              v-model.number="line.bookPrice"
              type="number"
              step="0.01"
              placeholder="账面单价"
              disabled
            />
            <input
              v-if="currentModule === 'purchase' && modal.form.mode === 'fromRequisition'"
              v-model.number="line.requestedQuantity"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="请领数量"
            />
            <input v-model.number="line[currentModule === 'stockCheck' ? 'actualQuantity' : 'quantity']" type="number" min="0.01" step="0.01" :placeholder="currentModule === 'stockCheck' ? '实际数量' : '数量'" />
            <input v-model.number="line[currentModule === 'stockCheck' ? 'actualPrice' : 'unitPrice']" type="number" min="0.01" step="0.01" :placeholder="currentModule === 'stockCheck' ? '实际单价' : '单价'" />
            <input v-model.number="line[currentModule === 'stockCheck' ? 'actualAmount' : 'amount']" type="number" min="0.01" step="0.01" :placeholder="currentModule === 'stockCheck' ? '实际金额' : '金额'" />
            <input
              v-if="currentModule === 'stockCheck'"
              :value="line.diffQuantity"
              type="number"
              step="0.01"
              placeholder="差异数量"
              disabled
            />
            <input v-model.trim="line.remark" maxlength="100" placeholder="行备注" />
            <button type="button" class="btn tiny danger" @click="removeLine(index)">移除</button>
          </div>
          <button type="button" class="btn" @click="addLine">新增明细</button>
        </div>

        <div class="actions">
          <button type="button" class="btn" @click="modal.visible = false">取消</button>
          <button type="submit" class="btn primary">保存</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import {
  approveBusinessOrder,
  createBusinessOrder,
  deleteWarningConfig,
  deleteBusinessOrder,
  exportBusinessOrders,
  fetchBusinessLogs,
  fetchBusinessOrderDetail,
  fetchCheckReports,
  fetchMonthlyRecords,
  fetchBusinessOrders,
  fetchBusinessOverview,
  fetchBusinessTimeline,
  fetchBusinessWorkflow,
  fetchWarningConfigs,
  fetchWarningRecords,
  handleWarningRecord,
  rejectBusinessOrder,
  runMonthlyAction,
  runOneClickCheck,
  runWarningScan,
  saveBusinessWorkflow,
  saveWarningConfig,
  submitBusinessOrder,
  updateBusinessOrder,
} from "../api/business";

const tabs = [
  { key: "purchase", label: "采购单" },
  { key: "requisition", label: "请领单" },
  { key: "stockIn", label: "一级仓入库单" },
  { key: "stockOut", label: "一级仓出库单" },
  { key: "stockCheck", label: "盘点单" },
  { key: "returnOrder", label: "退货单" },
  { key: "lossOrder", label: "报损单" },
  { key: "overflowOrder", label: "报溢单" },
];

const statusOptions = [
  { value: "draft", label: "草稿" },
  { value: "approving", label: "审批中" },
  { value: "approved", label: "已通过" },
  { value: "rejected", label: "已驳回" },
  { value: "completed", label: "已完成" },
  { value: "cancelled", label: "已取消" },
  { value: "inventorySyncError", label: "库存同步异常" },
];

const currentModule = ref("purchase");
const filters = reactive({ keyword: "", status: "" });
const orders = ref([]);
const logs = ref([]);
const workflow = ref([]);
const warningConfigs = ref([]);
const warningRecords = ref([]);
const monthlyRecords = ref([]);
const checkReports = ref([]);
const timelineInfo = ref("");
const error = ref("");
const pageLoading = ref(false);
const sideLoading = ref(false);
const actionActor = ref("manager_1");
const overview = reactive({
  materials: [],
  suppliers: [],
  warehouses: [],
  stats: { purchaseCount: 0, requisitionCount: 0, stockInCount: 0, stockOutCount: 0, stockCheckCount: 0, returnCount: 0, lossCount: 0, overflowCount: 0, warningCount: 0 },
});

const modal = reactive({
  visible: false,
  mode: "create",
  editId: null,
  form: {},
});

const monthlyForm = reactive({
  warehouseCode: "WH-001",
  action: "preClose",
  month: new Date().toISOString().slice(0, 7),
  remark: "",
});

const warningForm = reactive({
  warehouseCode: "WH-001",
  materialCode: "",
  minQty: 10,
  maxQty: 100,
});

const currentLabel = computed(() => tabs.find((item) => item.key === currentModule.value)?.label || "");
const supplierLookup = computed(() =>
  Object.fromEntries((overview.suppliers || []).map((item) => [item.code, item]))
);
const materialLookup = computed(() =>
  Object.fromEntries((overview.materials || []).map((item) => [item.code, item]))
);

function scheduleBackgroundTask(task) {
  const run = () =>
    Promise.resolve()
      .then(task)
      .catch((err) => {
        error.value = err.message;
      });
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => {
      window.setTimeout(run, 0);
    });
    return;
  }
  setTimeout(run, 0);
}

function statusLabel(status) {
  return (
    {
      draft: "草稿",
      pending: "待处理",
      approving: "审批中",
      approved: "已通过",
      rejected: "已驳回",
      completed: "已完成",
      cancelled: "已取消",
      inventorySyncError: "库存同步异常",
      purchaseCreated: "已生成采购单",
    }[status] || status
  );
}

function statusClass(status) {
  return ["rejected", "cancelled"].includes(status) ? "off" : "on";
}

function displayDept(order) {
  return order.purchaseDept || order.requestDept || order.useDept || order.warehouseCode || "-";
}

function modeLabel(mode) {
  return (
    {
      manual: "手工录入",
      clone: "复制创建",
      fromHistory: "历史单据生成",
      fromPurchase: "由采购单生成",
      fromRequisition: "由请领单生成",
      fromStockIn: "由入库单生成",
      serial: "串行审批",
      parallel: "并行审批",
      preClose: "预关账",
      close: "正式关账",
      reverse: "反关账",
      seal: "封账",
      unseal: "解封",
      handled: "已处理",
    }[mode] || mode || "-"
  );
}

function workflowViewModel(nodes) {
  return (nodes || []).map((node) => ({
    ...node,
    approversText: Array.isArray(node.approvers) ? node.approvers.join(", ") : "",
  }));
}

function formatDebugPayload(data) {
  if (!data) return "";
  const text = JSON.stringify(data, null, 2);
  return text.length > 12000 ? `${text.slice(0, 12000)}\n...已截断` : text;
}

function defaultForm() {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  if (currentModule.value === "purchase") {
    return {
      mode: "manual",
      purchaseDept: "",
      purchaseUser: "",
      supplierCode: "",
      contactInfo: "",
      arrivalDeadline: tomorrow,
      relatedRequisitionNo: "",
      remark: "",
      lines: [createEmptyLine()],
    };
  }
  if (currentModule.value === "requisition") {
    return {
      mode: "manual",
      requisitionType: "",
      requestDept: "",
      parentWarehouse: "Level-1 Warehouse",
      requestUser: "",
      requestTime: today,
      relatedHistoryNo: "",
      remark: "",
      lines: [createEmptyLine()],
    };
  }
  if (currentModule.value === "stockIn") {
    return {
      mode: "manual",
      purchaseDept: "",
      storekeeper: "",
      purchaser: "",
      supplierCode: "",
      receiver: "",
      deliveryNo: "",
      inboundTime: today,
      relatedPurchaseNo: "",
      remark: "",
      lines: [createEmptyLine()],
    };
  }
  if (currentModule.value === "stockCheck") {
    return {
      warehouseCode: "WH-001",
      checkDate: today,
      checker: "",
      checkNo: "",
      remark: "",
      lines: [createEmptyLine("stockCheck")],
    };
  }
  if (currentModule.value === "returnOrder") {
    return {
      mode: "manual",
      supplierCode: "",
      purchaseDept: "",
      warehouseCode: "WH-001",
      returnPerson: "",
      returnDate: today,
      relatedStockInNo: "",
      remark: "",
      lines: [createEmptyLine("returnOrder")],
    };
  }
  if (currentModule.value === "lossOrder") {
    return {
      warehouseCode: "WH-001",
      lossDate: today,
      lossPerson: "",
      reason: "",
      lossNo: "",
      remark: "",
      lines: [createEmptyLine("lossOrder")],
    };
  }
  if (currentModule.value === "overflowOrder") {
    return {
      warehouseCode: "WH-001",
      overflowDate: today,
      overflowPerson: "",
      reason: "",
      overflowNo: "",
      remark: "",
      lines: [createEmptyLine("overflowOrder")],
    };
  }
  return {
    mode: "manual",
    outboundType: "",
    useDept: "",
    useUser: "",
    outboundTime: today,
    relatedRequisitionNo: "",
    relatedStockInNo: "",
    remark: "",
    lines: [createEmptyLine()],
  };
}

function createEmptyLine(moduleKey = currentModule.value) {
  const base = {
    materialCode: "",
    requestedQuantity: null,
    quantity: 1,
    unitPrice: 1,
    amount: 1,
    remark: "",
  };
  if (moduleKey === "stockCheck") {
    return {
      ...base,
      bookQuantity: 0,
      bookPrice: 1,
      actualQuantity: 0,
      actualPrice: 1,
      actualAmount: 0,
      diffQuantity: 0,
    };
  }
  return base;
}

async function loadOverview() {
  const data = await fetchBusinessOverview();
  overview.materials = data.materials;
  overview.suppliers = data.suppliers;
  overview.warehouses = data.warehouses;
  overview.stats = data.stats;
}

async function loadOrders() {
  orders.value = await fetchBusinessOrders(currentModule.value, filters);
}

async function loadLogs() {
  sideLoading.value = true;
  try {
    logs.value = await fetchBusinessLogs();
  } finally {
    sideLoading.value = false;
  }
}

async function loadWarehouseData() {
  sideLoading.value = true;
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
  } finally {
    sideLoading.value = false;
  }
}

async function loadWorkflow() {
  const data = await fetchBusinessWorkflow(currentModule.value);
  workflow.value = workflowViewModel(data);
}

async function reloadAll() {
  error.value = "";
  pageLoading.value = true;
  try {
    await Promise.all([loadOverview(), loadOrders()]);
    pageLoading.value = false;
    scheduleBackgroundTask(async () => {
      await Promise.all([loadLogs(), loadWorkflow(), loadWarehouseData()]);
    });
  } catch (err) {
    error.value = err.message;
    pageLoading.value = false;
  }
}

function switchModule(key) {
  currentModule.value = key;
  timelineInfo.value = "";
  error.value = "";
  pageLoading.value = true;
  Promise.all([loadOrders(), loadWorkflow()])
    .catch((err) => {
      error.value = err.message;
    })
    .finally(() => {
      pageLoading.value = false;
    });
}

function openCreate() {
  modal.visible = true;
  modal.mode = "create";
  modal.editId = null;
  modal.form = defaultForm();
}

async function openEdit(order) {
  error.value = "";
  try {
    const detail = await fetchBusinessOrderDetail(currentModule.value, order.id);
    modal.visible = true;
    modal.mode = "edit";
    modal.editId = order.id;
    modal.form = JSON.parse(JSON.stringify(detail));
  } catch (err) {
    error.value = err.message;
  }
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
    name: `节点 ${workflow.value.length + 1}`,
    approvers: [],
    approversText: "",
    mode: "serial",
  });
}

function updateApprovers(index, value) {
  workflow.value[index].approversText = value;
}

function syncSupplierContact() {
  if (!modal.form.supplierCode) return;
  const supplier = supplierLookup.value[modal.form.supplierCode];
  if (supplier && !modal.form.contactInfo) {
    modal.form.contactInfo = supplier.contactInfo || "";
  }
}

function lineMaterialText(line, field) {
  const material = materialLookup.value[line.materialCode];
  return material?.[field] || "";
}

function syncLineMaterial(index) {
  const line = modal.form.lines[index];
  const material = materialLookup.value[line.materialCode];
  if (!material) return;
  if (currentModule.value === "stockCheck") {
    line.bookQuantity = material.stockQty || 0;
    line.bookPrice = material.price || 1;
    line.actualQuantity = line.actualQuantity || line.bookQuantity;
    line.actualPrice = line.actualPrice || line.bookPrice;
    line.actualAmount = Number((Number(line.actualQuantity || 0) * Number(line.actualPrice || line.bookPrice || 0)).toFixed(2));
    line.diffQuantity = Number((Number(line.actualQuantity || 0) - Number(line.bookQuantity || 0)).toFixed(2));
    return;
  }
  if (["returnOrder", "lossOrder", "overflowOrder"].includes(currentModule.value)) {
    line.stockQuantity = material.stockQty || 0;
  }
  if (!line.unitPrice || line.unitPrice <= 0) {
    line.unitPrice = material.price || 1;
  }
  if (!line.amount || line.amount <= 0) {
    line.amount = Number((Number(line.quantity || 0) * Number(line.unitPrice || material.price || 0)).toFixed(2));
  }
}

function normalizedWorkflowPayload() {
  return workflow.value.map((node, index) => ({
    node: Number(node.node || index + 1),
    name: String(node.name || "").trim() || `节点 ${index + 1}`,
    approvers: String(node.approversText || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    mode: node.mode || "serial",
  }));
}

async function submitModal() {
  error.value = "";
  try {
    modal.form.lines = (modal.form.lines || []).map((line) => ({
      ...line,
      amount: Number((Number(line.amount || 0) || Number(line.quantity || 0) * Number(line.unitPrice || 0)).toFixed(2)),
      actualAmount:
        currentModule.value === "stockCheck"
          ? Number((Number(line.actualAmount || 0) || Number(line.actualQuantity || 0) * Number(line.actualPrice || 0)).toFixed(2))
          : line.actualAmount,
      diffQuantity:
        currentModule.value === "stockCheck"
          ? Number((Number(line.actualQuantity || 0) - Number(line.bookQuantity || 0)).toFixed(2))
          : line.diffQuantity,
    }));
    const payload = { ...modal.form, actor: actionActor.value || "system" };
    if (modal.mode === "create") {
      await createBusinessOrder(currentModule.value, payload);
    } else {
      await updateBusinessOrder(currentModule.value, modal.editId, payload);
    }
    modal.visible = false;
    await reloadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitOrder(id) {
  error.value = "";
  try {
    await submitBusinessOrder(currentModule.value, id, actionActor.value || "system");
    await reloadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function approveOrder(id) {
  error.value = "";
  try {
    await approveBusinessOrder(currentModule.value, id, "", actionActor.value || "manager_1");
    await reloadAll();
    await showTimeline(id);
  } catch (err) {
    error.value = err.message;
  }
}

async function rejectOrder(id) {
  const reason = window.prompt("请输入驳回原因");
  if (!reason) return;
  error.value = "";
  try {
    await rejectBusinessOrder(currentModule.value, id, reason, actionActor.value || "manager_1");
    await reloadAll();
    await showTimeline(id);
  } catch (err) {
    error.value = err.message;
  }
}

async function removeOrder(id) {
  if (!window.confirm("确认删除这条单据吗？")) return;
  error.value = "";
  try {
    await deleteBusinessOrder(currentModule.value, id);
    await reloadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function showTimeline(id) {
  error.value = "";
  try {
    const data = await fetchBusinessTimeline(currentModule.value, id);
    timelineInfo.value = formatDebugPayload(data);
  } catch (err) {
    error.value = err.message;
  }
}

async function downloadExport() {
  error.value = "";
  try {
    const data = await exportBusinessOrders(currentModule.value, { format: "excel" });
    timelineInfo.value = formatDebugPayload(data);
  } catch (err) {
    error.value = err.message;
  }
}

async function saveWorkflow() {
  error.value = "";
  try {
    await saveBusinessWorkflow(currentModule.value, normalizedWorkflowPayload());
    await loadWorkflow();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitWarningConfig() {
  error.value = "";
  try {
    await saveWarningConfig(warningForm);
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeWarningConfig(id) {
  error.value = "";
  try {
    await deleteWarningConfig(id);
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function runWarnings() {
  error.value = "";
  try {
    await runWarningScan();
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function markWarningHandled(id) {
  error.value = "";
  try {
    await handleWarningRecord(id, { actor: actionActor.value || "system", remark: "页面操作标记为已处理" });
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function runCheck() {
  error.value = "";
  try {
    await runOneClickCheck({ warehouseCode: monthlyForm.warehouseCode, month: monthlyForm.month, scope: "warehouse" });
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

async function submitMonthlyAction() {
  error.value = "";
  try {
    await runMonthlyAction({ ...monthlyForm, actor: actionActor.value || "system" });
    await loadOverview();
    await loadWarehouseData();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(reloadAll);
</script>
