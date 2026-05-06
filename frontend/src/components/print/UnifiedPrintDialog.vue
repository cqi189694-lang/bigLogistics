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
                :options="templateOptions"
                :loading="state.loadingTemplates"
                placeholder="请选择打印模板"
                :get-popup-container="getDialogPopupContainer"
                @change="handlePreviewOptionChange"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="纸张方向">
              <a-radio-group v-model:value="state.orientation" @change="handlePreviewOptionChange">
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
      <a-button :loading="state.refreshingPreview" @click="handleManualRefreshPreview">刷新预览</a-button>
      <a-button type="primary" :loading="state.printing" @click="confirmPrint">确认打印</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";
import { pageErrorMessage } from "../../api/http";
import { logUnifiedPrint, previewUnifiedPrint } from "../../api/print";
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

const activePrintFrame = ref(null);

let dialogSessionId = 0;
let templateRequestId = 0;
let previewRequestId = 0;
let printRequestId = 0;
let cleanupFrameTimer = null;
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

function clearPrintFrameTimer() {
  if (cleanupFrameTimer) {
    window.clearTimeout(cleanupFrameTimer);
    cleanupFrameTimer = null;
  }
}

function clearCloseFallbackTimer() {
  if (closeFallbackTimer) {
    window.clearTimeout(closeFallbackTimer);
    closeFallbackTimer = null;
  }
}

function cleanupPrintFrame() {
  clearPrintFrameTimer();

  const iframe = activePrintFrame.value;
  if (iframe?.isConnected) {
    iframe.remove();
  }
  document.querySelectorAll("iframe[data-unified-print-frame='true']").forEach((node) => {
    if (node !== iframe) node.remove();
  });
  activePrintFrame.value = null;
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
  cleanupPrintFrame();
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
  const options = (Array.isArray(items) ? items : [])
    .filter(Boolean)
    .map((item, index) => {
      if (typeof item !== "object") {
        return {
          label: String(item),
          value: String(item),
          id: item,
          templateKey: String(item),
        };
      }

      return {
        label: item.label || item.templateName || item.name || `模板 ${index + 1}`,
        value: item.value ?? item.id ?? item.key ?? `template-${index + 1}`,
        id: item.id ?? null,
        templateKey: item.templateKey ?? item.key ?? null,
        isDefault: Number(item.isDefault) === 1 || Boolean(item.isDefault),
      };
    });

  if (options.length) {
    return options;
  }

  return [
    {
      label: props.defaultTemplateLabel,
      value: DEFAULT_TEMPLATE_VALUE,
      id: null,
      templateKey: null,
    },
  ];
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
    orientation: state.orientation,
    paperSize: state.paperSize,
    margin: state.margin,
  };
}

async function refreshPreview(sessionId = dialogSessionId, options = {}) {
  if (!isDialogSessionActive(sessionId)) return;

  const showButtonLoading = Boolean(options.showButtonLoading);
  const requestId = ++previewRequestId;
  state.loadingPreview = true;
  if (showButtonLoading) {
    state.refreshingPreview = true;
  }
  previewError.value = "";

  try {
    const payload = await buildRequestPayload();
    if (!isDialogSessionActive(sessionId)) return;

    const data = await previewUnifiedPrint(payload);
    if (!isDialogSessionActive(sessionId)) return;

    previewResult.value = data;
    emit("preview-loaded", previewResult.value);
  } catch (error) {
    if (isDialogSessionActive(sessionId)) {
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
  await refreshPreview();
}

async function handleManualRefreshPreview() {
  await refreshPreview(dialogSessionId, { showButtonLoading: true });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function collectStyleTags() {
  return Array.from(document.querySelectorAll("style, link[rel='stylesheet']"))
    .map((node) => node.outerHTML)
    .join("\n");
}

function extractPrintableHtml() {
  const root = previewRef.value?.$el;
  const printableNode = root?.querySelector(".print-preview__sheet");
  if (!printableNode) {
    throw new Error("未找到可打印内容");
  }
  return printableNode.outerHTML;
}

function buildPrintableDocument(contentHtml) {
  const pageSize = `${state.paperSize} ${state.orientation === "landscape" ? "landscape" : "portrait"}`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(props.title)}</title>
    ${collectStyleTags()}
    <style>
      @page { size: ${pageSize}; margin: 0; }
      html, body { margin: 0; padding: 0; background: #ffffff; }
      body { padding: 24px; }
      .print-preview__sheet-wrap,
      .print-preview__sheet {
        background: #ffffff !important;
        box-shadow: none !important;
        padding: 0 !important;
        margin: 0 auto !important;
      }
      .print-preview__page {
        box-shadow: none !important;
      }
    </style>
  </head>
  <body>
    ${contentHtml}
  </body>
</html>`;
}

async function invokeBrowserPrint(documentHtml) {
  cleanupPrintFrame();

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.setAttribute("aria-hidden", "true");
  iframe.dataset.unifiedPrintFrame = "true";
  document.body.appendChild(iframe);
  activePrintFrame.value = iframe;

  const frameWindow = iframe.contentWindow;
  const frameDocument = frameWindow?.document;
  if (!frameWindow || !frameDocument) {
    cleanupPrintFrame();
    throw new Error("打印窗口创建失败");
  }

  try {
    frameDocument.open();
    frameDocument.write(documentHtml);
    frameDocument.close();

    await new Promise((resolve) => window.setTimeout(resolve, 300));
    await new Promise((resolve, reject) => {
      let settled = false;
      const teardown = () => {
        frameWindow.removeEventListener?.("afterprint", finish);
        window.removeEventListener("afterprint", finish);
        cleanupPrintFrame();
      };
      const finish = () => {
        if (settled) return;
        settled = true;
        teardown();
        resolve();
      };
      const fail = (error) => {
        if (settled) return;
        settled = true;
        teardown();
        reject(error);
      };

      frameWindow.addEventListener?.("afterprint", finish, { once: true });
      window.addEventListener("afterprint", finish, { once: true });
      cleanupFrameTimer = window.setTimeout(finish, 1800);

      try {
        frameWindow.focus();
        frameWindow.print();
      } catch (error) {
        fail(error);
      }
    });
  } catch (error) {
    cleanupPrintFrame();
    throw error;
  }
}

function printErrorMessage(error) {
  const text = String(error?.message || "");
  if (/print|printing|dialog|window|blocked/i.test(text)) {
    return "浏览器打印窗口打开失败，请检查浏览器是否拦截打印或弹窗后重试";
  }
  return pageErrorMessage(error, "打印失败");
}

async function confirmPrint() {
  const sessionId = dialogSessionId;
  if (!isDialogSessionActive(sessionId)) return;

  const requestId = ++printRequestId;
  state.printing = true;

  try {
    if (!previewResult.value) {
      await refreshPreview(sessionId);
    }
    if (!isDialogSessionActive(sessionId)) return;
    if (!previewResult.value) {
      throw new Error(previewError.value || "暂无可打印预览");
    }

    await nextTick();
    if (!isDialogSessionActive(sessionId)) return;

    const payload = await buildRequestPayload();
    if (!isDialogSessionActive(sessionId)) return;

    const printableHtml = extractPrintableHtml();
    const documentHtml = buildPrintableDocument(printableHtml);

    await invokeBrowserPrint(documentHtml);
    if (!isDialogSessionActive(sessionId)) return;

    void logUnifiedPrint(payload).catch(() => {});
    emit("printed", { payload, preview: previewResult.value });
    message.success("已唤起浏览器打印");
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
