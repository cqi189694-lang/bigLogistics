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

const activePrintFrame = ref(null);
const activePrintHost = ref(null);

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

function cleanupPrintHost() {
  clearPrintFrameTimer();

  const host = activePrintHost.value;
  if (host?.isConnected) {
    host.remove();
  }
  document.querySelectorAll("[data-unified-print-host='true']").forEach((node) => {
    if (node !== host) node.remove();
  });
  activePrintHost.value = null;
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
  cleanupPrintHost();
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

function normalizePrintableDocument(result) {
  const source = result?.printDocument || result?.document || result?.preview;
  if (!source) {
    throw new Error("未找到可打印内容");
  }

  return {
    title: source.title || result?.templateName || props.title,
    subtitle: source.subtitle || "",
    templateName: source.templateName || result?.templateName || "",
    generatedAt: source.generatedAt || result?.generatedAt || "",
    paperSize: source.paperSize || state.paperSize,
    orientation: source.orientation || state.orientation,
    margin: source.margin || state.margin,
    watermark: source.watermark || "",
    fields: Array.isArray(source.fields) ? source.fields : [],
    table: source.table || { columns: [], rows: [] },
    footer: source.footer || "",
    summary: source.summary || null,
  };
}

function formatPrintDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("zh-CN", { hour12: false });
}

function safeFieldStyle(item = {}) {
  const styles = [];
  if (["left", "center", "right"].includes(item.align)) styles.push(`text-align: ${item.align}`);
  const fontSize = Number(item.fontSize);
  if (Number.isFinite(fontSize)) styles.push(`font-size: ${Math.min(Math.max(fontSize, 10), 36)}px`);
  if (item.bold) styles.push("font-weight: 700");
  if (item.italic) styles.push("font-style: italic");
  if (/^#[0-9a-f]{3,8}$/i.test(String(item.color || ""))) styles.push(`color: ${item.color}`);
  return styles.length ? ` style="${escapeHtml(styles.join("; "))}"` : "";
}

function renderPrintableFields(fields = []) {
  if (!fields.length) return "";
  return `<section class="print-document__fields">
    ${fields
      .map(
        (item) => `<div class="print-document__field"${safeFieldStyle(item)}>
          <span>${escapeHtml(item.label || "-")}</span>
          <strong>${escapeHtml(item.value ?? "-")}</strong>
        </div>`
      )
      .join("")}
  </section>`;
}

function normalizePrintableCells(row) {
  if (Array.isArray(row)) return row;
  if (Array.isArray(row?.cells)) return row.cells;
  return [];
}

function renderPrintableTable(table = {}) {
  const columns = Array.isArray(table.columns) ? table.columns : [];
  const rows = Array.isArray(table.rows) ? table.rows : [];
  if (!columns.length) {
    return `<section class="print-document__empty">暂无可打印表格数据</section>`;
  }

  return `<table class="print-document__table">
    <thead>
      <tr>${columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("")}</tr>
    </thead>
    <tbody>
      ${
        rows.length
          ? rows
              .map(
                (row) => `<tr>${normalizePrintableCells(row)
                  .map((cell) => `<td>${escapeHtml(cell ?? "-")}</td>`)
                  .join("")}</tr>`
              )
              .join("")
          : `<tr><td colspan="${columns.length}">暂无可打印数据</td></tr>`
      }
    </tbody>
  </table>`;
}

function buildPrintableHtml(result) {
  const doc = normalizePrintableDocument(result);
  const totalRows = doc.summary?.totalRows ?? doc.table?.rows?.length ?? 0;

  return `<article class="print-document">
    ${doc.watermark ? `<div class="print-document__watermark">${escapeHtml(doc.watermark)}</div>` : ""}
    <header class="print-document__header">
      <div>
        <h1>${escapeHtml(doc.title)}</h1>
        ${doc.subtitle ? `<p>${escapeHtml(doc.subtitle)}</p>` : ""}
      </div>
      <div class="print-document__meta">
        ${doc.templateName ? `<span>${escapeHtml(doc.templateName)}</span>` : ""}
        <span>${escapeHtml(formatPrintDateTime(doc.generatedAt))}</span>
      </div>
    </header>
    <section class="print-document__summary">
      <div><span>总行数</span><strong>${escapeHtml(totalRows)}</strong></div>
      <div><span>纸张</span><strong>${escapeHtml(doc.paperSize)} / ${doc.orientation === "landscape" ? "横向" : "纵向"}</strong></div>
    </section>
    ${renderPrintableFields(doc.fields)}
    ${renderPrintableTable(doc.table)}
    ${doc.footer ? `<footer class="print-document__footer">${escapeHtml(doc.footer)}</footer>` : ""}
  </article>`;
}

function buildPrintableDocument(contentHtml) {
  const pageSize = `${state.paperSize} ${state.orientation === "landscape" ? "landscape" : "portrait"}`;
  const pageMargin = {
    narrow: "8mm",
    normal: "14mm",
    wide: "22mm",
  }[state.margin] || "14mm";

  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(props.title)}</title>
    ${collectStyleTags()}
    <style>
      @page { size: ${pageSize}; margin: ${pageMargin}; }
      html, body { margin: 0; padding: 0; background: #ffffff; color: #101828; }
      body { font-family: "Microsoft YaHei", "PingFang SC", Arial, sans-serif; font-size: 12px; }
      .print-document { position: relative; width: 100%; }
      .print-document__watermark {
        position: fixed;
        inset: 44% auto auto 50%;
        transform: translate(-50%, -50%) rotate(-24deg);
        color: rgba(15, 23, 42, 0.06);
        font-size: 64px;
        font-weight: 700;
        white-space: nowrap;
        pointer-events: none;
      }
      .print-document__header {
        display: flex;
        justify-content: space-between;
        gap: 18px;
        align-items: flex-start;
        padding-bottom: 12px;
        border-bottom: 1px solid #d0d5dd;
      }
      .print-document__header h1 { margin: 0; font-size: 22px; line-height: 1.25; }
      .print-document__header p { margin: 6px 0 0; color: #475467; }
      .print-document__meta { display: grid; gap: 4px; color: #667085; text-align: right; }
      .print-document__summary,
      .print-document__fields {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin: 14px 0;
      }
      .print-document__summary div,
      .print-document__field {
        border: 1px solid #d0d5dd;
        padding: 8px 10px;
        break-inside: avoid;
      }
      .print-document__summary span,
      .print-document__field span {
        display: block;
        color: #667085;
        font-size: 11px;
      }
      .print-document__summary strong,
      .print-document__field strong {
        display: block;
        margin-top: 4px;
        color: #101828;
        word-break: break-word;
      }
      .print-document__table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        margin-top: 12px;
      }
      .print-document__table th,
      .print-document__table td {
        border: 1px solid #98a2b3;
        padding: 7px 8px;
        vertical-align: top;
        text-align: left;
        white-space: normal;
        word-break: break-word;
      }
      .print-document__table th { background: #f2f4f7; font-weight: 700; }
      .print-document__table tr { break-inside: avoid; }
      .print-document__empty { margin-top: 16px; padding: 18px; border: 1px dashed #98a2b3; text-align: center; color: #667085; }
      .print-document__footer { margin-top: 14px; padding-top: 10px; border-top: 1px solid #d0d5dd; color: #667085; }
    </style>
  </head>
  <body>
    ${contentHtml}
  </body>
</html>`;
}

function extractPrintableHeadAssets(documentHtml) {
  const head = documentHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || "";
  return (head.match(/<style[\s\S]*?<\/style>|<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi) || []).join("\n");
}

function extractPrintableBody(documentHtml) {
  return documentHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || documentHtml;
}

function buildCurrentWindowPrintHost(documentHtml) {
  return `
    ${extractPrintableHeadAssets(documentHtml)}
    <style>
      @media screen {
        [data-unified-print-host="true"] {
          position: fixed;
          left: -10000px;
          top: 0;
          width: 210mm;
          background: #fff;
        }
      }
      @media print {
        body > :not([data-unified-print-host="true"]) {
          display: none !important;
        }
        [data-unified-print-host="true"] {
          display: block !important;
          position: static !important;
          inset: auto !important;
          width: auto !important;
          background: #fff !important;
        }
      }
    </style>
    ${extractPrintableBody(documentHtml)}
  `;
}

async function waitForPrintLifecycle(targetWindow = window) {
  await new Promise((resolve, reject) => {
    let settled = false;
    const teardown = () => {
      targetWindow.removeEventListener?.("afterprint", finish);
      window.removeEventListener("afterprint", finish);
      clearPrintFrameTimer();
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

    targetWindow.addEventListener?.("afterprint", finish, { once: true });
    window.addEventListener("afterprint", finish, { once: true });
    cleanupFrameTimer = window.setTimeout(finish, 1800);

    try {
      targetWindow.focus?.();
      targetWindow.print();
    } catch (error) {
      fail(error);
    }
  });
}

async function invokeCurrentWindowPrint(documentHtml) {
  cleanupPrintHost();

  const host = document.createElement("section");
  host.dataset.unifiedPrintHost = "true";
  host.innerHTML = buildCurrentWindowPrintHost(documentHtml);
  document.body.appendChild(host);
  activePrintHost.value = host;

  try {
    await new Promise((resolve) => window.setTimeout(resolve, 50));
    await waitForPrintLifecycle(window);
  } finally {
    cleanupPrintHost();
  }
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
    await waitForPrintLifecycle(frameWindow);
    cleanupPrintFrame();
  } catch (error) {
    cleanupPrintFrame();
    try {
      await invokeCurrentWindowPrint(documentHtml);
    } catch (fallbackError) {
      throw new Error(`print failed: ${fallbackError?.message || error?.message || "unknown error"}`);
    }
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

    const printableHtml = buildPrintableHtml(previewResult.value);
    const documentHtml = buildPrintableDocument(printableHtml);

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
