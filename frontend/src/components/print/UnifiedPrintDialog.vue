<template>
  <a-modal
    v-if="shouldRenderModal"
    :open="open"
    :title="title"
    :width="width"
    :destroy-on-close="true"
    :mask-closable="false"
    :after-close="handleAfterClose"
    transition-name=""
    mask-transition-name=""
    @update:open="handleOpenChange"
  >
    <div ref="dialogBodyRef" class="unified-print-dialog">
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :xs="24" :md="12">
            <a-form-item label="打印模板">
              <a-select
                v-model:value="state.templateValue"
                class="print-template-select"
                :options="templateOptions"
                :loading="state.loadingTemplates"
                :disabled="settingsDisabled"
                placeholder="请选择打印模板"
                :get-popup-container="getDialogPopupContainer"
                :popup-match-select-width="360"
                @change="handlePreviewOptionChange"
              >
                <template #option="{ label }">
                  <a-tooltip :title="label">
                    <span class="print-template-option-label">{{ label }}</span>
                  </a-tooltip>
                </template>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="纸张方向">
              <a-radio-group
                v-model:value="state.orientation"
                :disabled="settingsDisabled"
                @change="handlePreviewOptionChange"
              >
                <a-radio-button value="portrait">纵向</a-radio-button>
                <a-radio-button value="landscape">横向</a-radio-button>
              </a-radio-group>
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="纸张大小">
              <a-select
                v-model:value="state.paperSize"
                :options="paperSizeOptions"
                :disabled="settingsDisabled"
                :get-popup-container="getDialogPopupContainer"
                @change="handlePreviewOptionChange"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="页边距">
              <a-select
                v-model:value="state.margin"
                :options="marginOptions"
                :disabled="settingsDisabled"
                :get-popup-container="getDialogPopupContainer"
                @change="handlePreviewOptionChange"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>

      <a-alert
        v-if="previewError"
        type="error"
        show-icon
        :message="previewError"
        style="margin-bottom: 12px"
      />

      <a-spin :spinning="state.loadingPreview">
        <ReportResultPreview v-if="previewResult" ref="previewRef" :content="previewResult" />
        <a-empty v-else description="暂无打印预览" />
      </a-spin>
    </div>

    <template #footer>
      <a-button @click="handleOpenChange(false)">取消</a-button>
      <a-button
        :disabled="state.loadingTemplates || state.printing"
        :loading="state.refreshingPreview"
        @click="handleManualRefreshPreview"
      >
        刷新预览
      </a-button>
      <a-button
        type="primary"
        :disabled="!canConfirmPrint"
        :loading="state.printing"
        @click="confirmPrint"
      >
        确认打印
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";
import { pageErrorMessage } from "../../api/http";
import { logUnifiedPrint, previewUnifiedPrint } from "../../api/print";
import {
  buildPrintableDocument,
  buildPrintableHtml,
  invokeBrowserPrint,
  printErrorMessage,
} from "./printDocument";
import ReportResultPreview from "../report/ReportResultPreview.vue";

const DEFAULT_TEMPLATE_VALUE = "__default__";

const paperSizeOptions = [
  { label: "A4", value: "A4" },
  { label: "A5", value: "A5" },
  { label: "A3", value: "A3" },
];

const marginOptions = [
  { label: "窄边距", value: "narrow" },
  { label: "标准", value: "normal" },
  { label: "宽边距", value: "wide" },
];

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: "统一打印",
  },
  width: {
    type: [Number, String],
    default: 1200,
  },
  moduleKey: {
    type: String,
    default: "",
  },
  loadTemplates: {
    type: Function,
    default: null,
  },
  buildPayload: {
    type: Function,
    default: null,
  },
  defaultTemplateLabel: {
    type: String,
    default: "系统默认模板",
  },
  preferSystemDefault: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:open", "printed", "preview-loaded", "closed"]);

const state = reactive({
  templateValue: undefined,
  orientation: "portrait",
  paperSize: "A4",
  margin: "normal",
  loadingTemplates: false,
  loadingPreview: false,
  refreshingPreview: false,
  printing: false,
});

const templateOptions = ref([]);
const previewResult = ref(null);
const previewError = ref("");
const previewRef = ref(null);
const dialogBodyRef = ref(null);
const dialogActive = ref(props.open);
const shouldRenderModal = ref(props.open);
const selectedTemplate = computed(() =>
  templateOptions.value.find((item) => item.value === state.templateValue) || null
);
const canConfirmPrint = computed(
  () =>
    hasPrintablePreview(previewResult.value) &&
    !previewError.value &&
    !state.loadingTemplates &&
    !state.loadingPreview &&
    !state.refreshingPreview &&
    !state.printing
);
const settingsDisabled = computed(
  () => state.loadingTemplates || state.printing
);

let dialogSessionId = 0;
let templateRequestId = 0;
let previewRequestId = 0;
let printRequestId = 0;
let closeFallbackTimer = null;
let closedEmitted = false;

watch(
  () => props.open,
  async (open) => {
    if (!open) {
      closeDialogSession();
      return;
    }

    closedEmitted = false;
    clearCloseFallbackTimer();
    shouldRenderModal.value = true;
    dialogActive.value = true;
    resetDialogState();
    const sessionId = ++dialogSessionId;
    await nextTick();
    await initializeDialog(sessionId);
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  closeDialogSession({ emitClosedFallback: false });
  clearCloseFallbackTimer();
  resetDialogState();
});

function handleOpenChange(value) {
  if (!value) {
    closePrintDialog();
    return;
  }

  emit("update:open", true);
}

function closePrintDialog() {
  emit("update:open", false);
  closeDialogSession();
}

function getDialogPopupContainer(triggerNode) {
  return dialogBodyRef.value || triggerNode?.parentElement || document.body;
}

function isDialogSessionActive(sessionId) {
  return dialogActive.value && sessionId === dialogSessionId;
}

function clearCloseFallbackTimer() {
  if (closeFallbackTimer) {
    window.clearTimeout(closeFallbackTimer);
    closeFallbackTimer = null;
  }
}

function unwrapPrintPreviewResponse(value) {
  return value?.code === 0 && value?.data ? value.data : value;
}

function hasPrintablePreview(value) {
  const data = unwrapPrintPreviewResponse(value);
  if (!data || typeof data !== "object") return false;
  if (data.printable === false) return false;
  return Boolean(data.preview || data.printDocument || data.document);
}

function resetDialogState() {
  previewResult.value = null;
  previewError.value = "";
  templateOptions.value = [];
  state.templateValue = undefined;
  state.orientation = "portrait";
  state.paperSize = "A4";
  state.margin = "normal";
  state.loadingTemplates = false;
  state.loadingPreview = false;
  state.refreshingPreview = false;
  state.printing = false;
}

function unmountClosedModal() {
  shouldRenderModal.value = false;
}

function clearDialogBusyState() {
  state.loadingTemplates = false;
  state.loadingPreview = false;
  state.refreshingPreview = false;
  state.printing = false;
}

function invalidatePendingWork() {
  dialogSessionId += 1;
  templateRequestId += 1;
  previewRequestId += 1;
  printRequestId += 1;
}

function closeDialogSession(options = {}) {
  const { emitClosedFallback = true } = options;
  const wasActive = dialogActive.value;
  invalidatePendingWork();
  dialogActive.value = false;
  clearDialogBusyState();
  if (emitClosedFallback && wasActive) {
    scheduleClosedFallback();
  }
  return wasActive;
}

function handleAfterClose() {
  if (dialogActive.value || props.open) return;
  clearCloseFallbackTimer();
  resetDialogState();
  unmountClosedModal();
  emitClosedOnce();
}

function emitClosedOnce() {
  if (closedEmitted) return;
  closedEmitted = true;
  emit("closed");
}

function scheduleClosedFallback() {
  clearCloseFallbackTimer();
  closeFallbackTimer = window.setTimeout(() => {
    closeFallbackTimer = null;
    if (dialogActive.value || props.open) return;
    resetDialogState();
    unmountClosedModal();
    emitClosedOnce();
  }, 250);
}

async function initializeDialog(sessionId) {
  if (!isDialogSessionActive(sessionId)) return;

  previewResult.value = null;
  previewError.value = "";
  state.orientation = "portrait";
  state.paperSize = "A4";
  state.margin = "normal";
  state.templateValue = undefined;

  await loadTemplateOptions(sessionId);
  if (!isDialogSessionActive(sessionId)) return;
  await refreshPreview(sessionId);
}

function normalizeTemplateOptions(items = []) {
  const systemDefaultOption = {
    label: props.defaultTemplateLabel,
    value: DEFAULT_TEMPLATE_VALUE,
    id: null,
    templateKey: null,
    useSystemDefault: true,
    isDefault: true,
  };
  const options = (Array.isArray(items) ? items : [])
    .filter(Boolean)
    .map((item, index) => {
      if (typeof item !== "object") {
        return {
          label: String(item),
          value: String(item),
          id: item,
          templateKey: String(item),
          useSystemDefault: false,
        };
      }

      return {
        label: item.label || item.templateName || item.name || `模板 ${index + 1}`,
        value: item.value ?? item.id ?? item.key ?? `template-${index + 1}`,
        id: item.id ?? null,
        templateKey: item.templateKey ?? item.key ?? null,
        scope: item.scope || "",
        useSystemDefault: Boolean(item.useSystemDefault),
        isDefault: Number(item.isDefault) === 1 || Boolean(item.isDefault),
      };
    });
  systemDefaultOption.isDefault = props.preferSystemDefault || !options.some((item) => item.isDefault);

  if (options.some((item) => item.value === DEFAULT_TEMPLATE_VALUE || item.scope === "system")) {
    return options;
  }

  return [systemDefaultOption, ...options];
}

async function loadTemplateOptions(sessionId = dialogSessionId) {
  const requestId = ++templateRequestId;
  state.loadingTemplates = true;

  try {
    const templates = props.loadTemplates ? await props.loadTemplates() : [];
    if (!isDialogSessionActive(sessionId)) return;

    templateOptions.value = normalizeTemplateOptions(templates);
    state.templateValue =
      templateOptions.value.find((item) => item.isDefault)?.value ||
      templateOptions.value[0]?.value;
  } catch (error) {
    if (!isDialogSessionActive(sessionId)) return;

    templateOptions.value = normalizeTemplateOptions([]);
    state.templateValue = templateOptions.value[0]?.value;
    previewError.value = pageErrorMessage(error, "打印模板加载失败");
  } finally {
    if (requestId === templateRequestId && isDialogSessionActive(sessionId)) {
      state.loadingTemplates = false;
    }
  }
}

async function buildRequestPayload() {
  if (!props.moduleKey) {
    throw new Error("缺少打印模块标识");
  }

  const extraPayload = props.buildPayload ? await props.buildPayload() : {};
  const template = selectedTemplate.value;

  return {
    ...(extraPayload || {}),
    moduleKey: props.moduleKey,
    templateId:
      template && template.value !== DEFAULT_TEMPLATE_VALUE
        ? template.id ?? template.value
        : null,
    templateKey: template?.templateKey || null,
    useSystemDefault: template?.useSystemDefault || template?.value === DEFAULT_TEMPLATE_VALUE,
    orientation: state.orientation,
    paperSize: state.paperSize,
    margin: state.margin,
  };
}

async function refreshPreview(sessionId = dialogSessionId, options = {}) {
  if (!isDialogSessionActive(sessionId)) return;
  if (state.loadingTemplates || state.printing) return;

  const showButtonLoading = Boolean(options.showButtonLoading);
  const requestId = ++previewRequestId;
  state.loadingPreview = true;
  if (showButtonLoading) {
    state.refreshingPreview = true;
  }
  previewError.value = "";

  try {
    const payload = await buildRequestPayload();
    if (!isDialogSessionActive(sessionId) || requestId !== previewRequestId) return;

    const data = unwrapPrintPreviewResponse(await previewUnifiedPrint(payload));
    if (!isDialogSessionActive(sessionId) || requestId !== previewRequestId) return;

    if (!hasPrintablePreview(data)) {
      throw new Error("打印预览数据为空或格式不完整");
    }

    previewResult.value = data;
    emit("preview-loaded", previewResult.value);
  } catch (error) {
    if (isDialogSessionActive(sessionId) && requestId === previewRequestId) {
      previewResult.value = null;
      previewError.value = pageErrorMessage(error, "打印预览加载失败");
    }
  } finally {
    if (requestId === previewRequestId && isDialogSessionActive(sessionId)) {
      state.loadingPreview = false;
      state.refreshingPreview = false;
    }
  }
}

async function handlePreviewOptionChange() {
  previewResult.value = null;
  await refreshPreview();
}

async function handleManualRefreshPreview() {
  await refreshPreview(dialogSessionId, { showButtonLoading: true });
}

async function confirmPrint() {
  const sessionId = dialogSessionId;
  if (!isDialogSessionActive(sessionId)) return;

  const requestId = ++printRequestId;
  state.printing = true;

  try {
    if (!hasPrintablePreview(previewResult.value)) {
      throw new Error(previewError.value || "暂无可打印预览");
    }

    await nextTick();
    if (!isDialogSessionActive(sessionId)) return;

    const payload = await buildRequestPayload();
    if (!isDialogSessionActive(sessionId)) return;

    const printOptions = {
      title: props.title,
      orientation: state.orientation,
      paperSize: state.paperSize,
      margin: state.margin,
    };
    const printableHtml = buildPrintableHtml(previewResult.value, printOptions);
    const documentHtml = buildPrintableDocument(printableHtml, printOptions);

    await invokeBrowserPrint(documentHtml);
    if (!isDialogSessionActive(sessionId)) return;

    const rowCount =
      previewResult.value?.printDocument?.summary?.totalRows ??
      previewResult.value?.rowCount ??
      previewResult.value?.preview?.summary?.totalRows ??
      0;
    let logFailed = false;
    try {
      await logUnifiedPrint({ ...payload, rowCount });
    } catch {
      logFailed = true;
    }
    emit("printed", { payload, preview: previewResult.value });
    message[logFailed ? "warning" : "success"](
      logFailed ? "已唤起浏览器打印，但打印日志记录失败" : "已唤起浏览器打印"
    );
    closePrintDialog();
  } catch (error) {
    if (isDialogSessionActive(sessionId)) {
      message.error(printErrorMessage(error));
    }
  } finally {
    if (requestId === printRequestId && isDialogSessionActive(sessionId)) {
      state.printing = false;
    }
  }
}
</script>

<style scoped>
.print-template-select :deep(.ant-select-selection-item) {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.print-template-option-label {
  display: block;
  max-width: 340px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
