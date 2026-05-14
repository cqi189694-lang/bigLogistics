<template>
  <a-modal
    :open="state.visible"
    :title="`${state.mode === 'create' ? '新增单据' : '编辑单据'} / ${currentLabel}`"
    width="1100px"
    destroy-on-close
    @update:open="handleOpenChange"
  >
    <a-alert v-if="errorMessage" type="error" show-icon :message="errorMessage" class="order-editor-error" />
    <a-form layout="vertical" :model="state.form">
      <a-row :gutter="16">
        <a-col :xs="24" :md="12" :xl="8">
          <a-form-item label="来源方式" :required="isRequiredField('mode')">
            <a-select v-model:value="state.form.mode" :options="currentModeOptions" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="8">
          <a-form-item :label="primaryFieldLabel" :required="isRequiredField(primaryFieldKey)">
            <a-select
              v-if="fieldOptionConfig(primaryFieldKey)"
              v-model:value="state.form[primaryFieldKey]"
              :options="fieldOptionConfig(primaryFieldKey).options || []"
              :allow-clear="fieldOptionConfig(primaryFieldKey).allowClear !== false"
              :show-search="fieldOptionConfig(primaryFieldKey).showSearch !== false"
              option-filter-prop="label"
              @change="$emit('field-change', primaryFieldKey)"
            />
            <a-input v-else v-model:value="state.form[primaryFieldKey]" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="8">
          <a-form-item :label="secondaryFieldLabel" :required="isRequiredField(secondaryFieldKey)">
            <a-select
              v-if="fieldOptionConfig(secondaryFieldKey)"
              v-model:value="state.form[secondaryFieldKey]"
              :options="fieldOptionConfig(secondaryFieldKey).options || []"
              :allow-clear="fieldOptionConfig(secondaryFieldKey).allowClear !== false"
              :show-search="fieldOptionConfig(secondaryFieldKey).showSearch !== false"
              option-filter-prop="label"
              @change="$emit('field-change', secondaryFieldKey)"
            />
            <a-input v-else v-model:value="state.form[secondaryFieldKey]" />
          </a-form-item>
        </a-col>
        <a-col v-for="field in extraFields" :key="field.key" :xs="24" :md="12" :xl="8">
          <a-form-item :label="field.label" :required="isRequiredField(field.key)">
            <a-select
              v-if="field.type === 'select' || fieldOptionConfig(field.key)"
              v-model:value="state.form[field.key]"
              :options="field.options || fieldOptionConfig(field.key)?.options || []"
              :allow-clear="field.allowClear !== false"
              :show-search="field.showSearch"
              option-filter-prop="label"
              @change="$emit('field-change', field.key)"
            />
            <a-input v-else v-model:value="state.form[field.key]" @change="$emit('field-change', field.key)" />
          </a-form-item>
        </a-col>
        <a-col v-if="usesWarehouse" :xs="24" :md="12" :xl="8">
          <a-form-item label="库房" :required="isRequiredField('warehouseCode')">
            <a-select
              v-model:value="state.form.warehouseCode"
              :options="warehouseOptions"
              allow-clear
              @change="$emit('field-change', 'warehouseCode')"
            />
          </a-form-item>
        </a-col>
        <a-col v-if="usesSupplier" :xs="24" :md="12" :xl="8">
          <a-form-item label="供应商" :required="isRequiredField('supplierCode')">
            <a-select
              v-model:value="state.form.supplierCode"
              :options="supplierOptions"
              show-search
              allow-clear
              @change="$emit('sync-supplier-contact')"
            />
          </a-form-item>
        </a-col>
        <a-col v-if="contactFieldKey" :xs="24" :md="12" :xl="8">
          <a-form-item :label="contactFieldLabel" :required="isRequiredField(contactFieldKey)">
            <a-select
              v-if="fieldOptionConfig(contactFieldKey)"
              v-model:value="state.form[contactFieldKey]"
              :options="fieldOptionConfig(contactFieldKey).options || []"
              :allow-clear="fieldOptionConfig(contactFieldKey).allowClear !== false"
              :show-search="fieldOptionConfig(contactFieldKey).showSearch !== false"
              option-filter-prop="label"
              @change="$emit('field-change', contactFieldKey)"
            />
            <a-input v-else v-model:value="state.form[contactFieldKey]" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :xl="8">
          <a-form-item :label="dateFieldLabel" :required="isRequiredField(dateFieldKey)">
            <a-date-picker v-model:value="state.form[dateFieldKey]" value-format="YYYY-MM-DD" style="width: 100%" />
          </a-form-item>
        </a-col>
        <a-col v-if="reasonFieldKey" :xs="24" :md="12" :xl="8">
          <a-form-item :label="reasonFieldLabel" :required="isRequiredField(reasonFieldKey)">
            <a-input v-model:value="state.form[reasonFieldKey]" />
          </a-form-item>
        </a-col>
        <a-col v-for="field in relatedFields" :key="field.key" :xs="24" :md="12" :xl="8">
          <a-form-item :label="field.label" :required="isRequiredField(field.key)">
            <a-select
              v-if="field.type === 'select' || fieldOptionConfig(field.key)"
              v-model:value="state.form[field.key]"
              :options="field.options || fieldOptionConfig(field.key)?.options || []"
              :allow-clear="field.allowClear !== false"
              :show-search="field.showSearch !== false"
              option-filter-prop="label"
              @change="$emit('field-change', field.key)"
            />
            <a-input v-else v-model:value="state.form[field.key]" />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="备注">
            <a-textarea v-model:value="state.form.remark" :rows="2" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-card size="small" title="明细表" :bordered="false">
        <a-table
          row-key="__index"
          :columns="lineColumns"
          :data-source="lineRows"
          :pagination="false"
          :scroll="{ x: 1040 }"
          size="small"
        >
          <template #headerCell="{ column }">
            <span :class="{ 'order-editor-required-label': isRequiredLineColumn(column.key) }">{{ column.title }}</span>
          </template>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'materialCode'">
              <a-select
                v-model:value="record.materialCode"
                :options="materialOptions"
                show-search
                allow-clear
                :disabled="materialSelectDisabled"
                :placeholder="materialSelectDisabled ? '请先选择库房' : undefined"
                style="width: 100%"
                @change="$emit('sync-line-material', record.__index)"
              />
            </template>
            <template v-else-if="column.key === 'specification'">{{ lineMaterialText(record, "specification") || "-" }}</template>
            <template v-else-if="column.key === 'unit'">{{ lineMaterialText(record, "unit") || "-" }}</template>
            <template v-else-if="column.key === 'bookQuantity'">{{ record.bookQuantity ?? "-" }}</template>
            <template v-else-if="column.key === 'stockQuantity'">{{ record.stockQuantity ?? "-" }}</template>
            <template v-else-if="column.key === 'requestedQuantity'">{{ record.requestedQuantity ?? "-" }}</template>
            <template v-else-if="column.key === 'quantity'">
              <a-input-number
                v-model:value="record[lineQuantityKey]"
                :min="record.requestedQuantity != null ? Number(record.requestedQuantity) : 0"
                :precision="2"
                style="width: 100%"
                @change="$emit('recalculate-line', record.__index)"
              />
            </template>
            <template v-else-if="column.key === 'price'">
              <a-input-number
                v-model:value="record[linePriceKey]"
                :min="0"
                :precision="2"
                style="width: 100%"
                @change="$emit('recalculate-line', record.__index)"
              />
            </template>
            <template v-else-if="column.key === 'amount'">
              <a-input-number v-model:value="record[lineAmountKey]" :min="0" :precision="2" style="width: 100%" />
            </template>
            <template v-else-if="column.key === 'diffQuantity'">{{ record.diffQuantity ?? "-" }}</template>
            <template v-else-if="column.key === 'remark'">
              <a-input v-model:value="record.remark" style="width: 100%" />
            </template>
            <template v-else-if="column.key === 'actions'">
              <a-button danger type="link" size="small" @click="$emit('remove-line', record.__index)">移除</a-button>
            </template>
          </template>
        </a-table>
        <div class="table-toolbar" style="margin-top: 12px">
          <a-button @click="$emit('add-line')">新增明细</a-button>
        </div>
      </a-card>
    </a-form>

    <template #footer>
      <a-button @click="$emit('close')">取消</a-button>
      <a-button @click="$emit('submit')">{{ state.mode === "create" ? "保存草稿" : "保存修改" }}</a-button>
      <a-button type="primary" @click="$emit('submit-and-submit')">保存并提交</a-button>
    </template>
  </a-modal>
</template>

<script setup>
const props = defineProps({
  state: { type: Object, required: true },
  errorMessage: { type: String, default: "" },
  requiredFieldKeys: { type: Array, default: () => [] },
  requiredLineKeys: { type: Array, default: () => [] },
  currentLabel: { type: String, default: "" },
  currentModeOptions: { type: Array, default: () => [] },
  primaryFieldLabel: { type: String, default: "" },
  primaryFieldKey: { type: String, default: "" },
  secondaryFieldLabel: { type: String, default: "" },
  secondaryFieldKey: { type: String, default: "" },
  dateFieldLabel: { type: String, default: "" },
  dateFieldKey: { type: String, default: "" },
  contactFieldLabel: { type: String, default: "" },
  contactFieldKey: { type: String, default: "" },
  reasonFieldLabel: { type: String, default: "" },
  reasonFieldKey: { type: String, default: "" },
  extraFields: { type: Array, default: () => [] },
  relatedFields: { type: Array, default: () => [] },
  usesSupplier: { type: Boolean, default: false },
  usesWarehouse: { type: Boolean, default: false },
  warehouseOptions: { type: Array, default: () => [] },
  supplierOptions: { type: Array, default: () => [] },
  materialOptions: { type: Array, default: () => [] },
  materialSelectDisabled: { type: Boolean, default: false },
  fieldOptions: { type: Object, default: () => ({}) },
  lineColumns: { type: Array, default: () => [] },
  lineRows: { type: Array, default: () => [] },
  lineQuantityKey: { type: String, default: "quantity" },
  linePriceKey: { type: String, default: "unitPrice" },
  lineAmountKey: { type: String, default: "amount" },
  lineMaterialText: { type: Function, required: true },
});

const emit = defineEmits([
  "submit",
  "submit-and-submit",
  "close",
  "sync-supplier-contact",
  "sync-line-material",
  "recalculate-line",
  "remove-line",
  "add-line",
  "field-change",
]);

function handleOpenChange(open) {
  if (!open) {
    emit("close");
  }
}

function isRequiredField(key) {
  return props.requiredFieldKeys.includes(key);
}

function isRequiredLineColumn(key) {
  return props.requiredLineKeys.includes(key);
}

function fieldOptionConfig(key) {
  return props.fieldOptions?.[key] || null;
}
</script>

<style scoped>
.order-editor-error {
  margin-bottom: 16px;
}

.order-editor-required-label::before {
  color: #ff4d4f;
  content: "*";
  display: inline-block;
  font-family: SimSun, sans-serif;
  margin-inline-end: 4px;
}
</style>
