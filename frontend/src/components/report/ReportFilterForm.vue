<template>
  <a-card :bordered="false" class="page-card query-card">
    <div class="page-toolbar" style="margin-bottom: 8px">
      <div>
        <h2 class="page-title">报表查询与展示区</h2>
        <p class="page-description">
          使用统一查询表单、分页表格、导出打印弹窗和模板管理，贴合 PRD 的报表中心布局。
        </p>
      </div>
      <a-space wrap>
        <a-button @click="$emit('logs')">查看日志</a-button>
        <a-button @click="$emit('preference')">查询偏好</a-button>
        <a-button @click="$emit('export')">导出</a-button>
        <a-button @click="$emit('print')">打印</a-button>
      </a-space>
    </div>

    <a-form layout="vertical">
      <a-row :gutter="16">
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="报表类型">
            <a-select v-model:value="form.reportType" :options="allReportOptions" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="开始时间">
            <a-date-picker v-model:value="dateRange.start" value-format="YYYY-MM-DD" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="结束时间">
            <a-date-picker v-model:value="dateRange.end" value-format="YYYY-MM-DD" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="库房">
            <a-input v-model:value="form.warehouse" placeholder="支持模糊搜索" allow-clear />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="物资">
            <a-input v-model:value="form.material" placeholder="请输入物资编码或名称" allow-clear />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="6">
          <a-form-item label="用户编号">
            <a-input v-model:value="form.userId" placeholder="请输入用户编号" allow-clear />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'finance'" :xs="24" :md="12" :xl="6">
          <a-form-item label="单据状态">
            <a-select v-model:value="form.documentStatus" allow-clear :options="documentStatusOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'finance'" :xs="24" :md="12" :xl="6">
          <a-form-item label="发票类型">
            <a-select v-model:value="form.invoiceType" allow-clear :options="invoiceTypeOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'finance'" :xs="24" :md="12" :xl="6">
          <a-form-item label="暂估状态">
            <a-select v-model:value="form.temporaryStatus" allow-clear :options="temporaryStatusOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'inventory'" :xs="24" :md="12" :xl="6">
          <a-form-item label="库存状态">
            <a-select v-model:value="form.inventoryStatus" allow-clear :options="inventoryStatusOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'inventory'" :xs="24" :md="12" :xl="6">
          <a-form-item label="物资类别">
            <a-select v-model:value="form.materialCategory" allow-clear :options="materialCategoryOptions" />
          </a-form-item>
        </a-col>
        <a-col v-if="currentGroup === 'inventory'" :xs="24" :md="12" :xl="6">
          <a-form-item label="出入库类型">
            <a-select v-model:value="form.stockMovementType" allow-clear :options="stockMovementOptions" />
          </a-form-item>
        </a-col>
      </a-row>

      <div class="table-toolbar">
        <a-button type="primary" @click="$emit('query')">查询</a-button>
        <a-button @click="$emit('reset')">重置</a-button>
        <a-button @click="$emit('manageTemplates')">模板管理</a-button>
      </div>
    </a-form>
  </a-card>
</template>

<script setup>
defineProps({
  form: {
    type: Object,
    required: true,
  },
  dateRange: {
    type: Object,
    required: true,
  },
  allReportOptions: {
    type: Array,
    default: () => [],
  },
  currentGroup: {
    type: String,
    default: "",
  },
  documentStatusOptions: {
    type: Array,
    default: () => [],
  },
  inventoryStatusOptions: {
    type: Array,
    default: () => [],
  },
  invoiceTypeOptions: {
    type: Array,
    default: () => [],
  },
  temporaryStatusOptions: {
    type: Array,
    default: () => [],
  },
  materialCategoryOptions: {
    type: Array,
    default: () => [],
  },
  stockMovementOptions: {
    type: Array,
    default: () => [],
  },
});

defineEmits(["query", "reset", "manageTemplates", "logs", "preference", "export", "print"]);
</script>
