import { pageErrorMessage } from "../../api/http";

const DEFAULT_PAGE_MARGIN = {
  narrow: "8mm",
  normal: "14mm",
  wide: "22mm",
};

function escapeHtml(value) {
  return String(cleanPrintableValue(value) ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

function cleanPrintableValue(value) {
  if (typeof value !== "string" || !value.includes("\uFFFD")) return value;
  const cleaned = value.replace(/\uFFFD+/g, "").replace(/\s+/g, " ").trim();
  return cleaned || "-";
}

function formatPrintDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("zh-CN", { hour12: false });
}

function normalizePrintableDocument(result, fallback = {}) {
  const source = result?.printDocument || result?.document || result?.preview;
  if (!source) {
    throw new Error("未找到可打印内容");
  }

  return {
    title: source.title || fallback.title || "打印文档",
    subtitle: source.subtitle || "",
    templateName: source.templateName || result?.templateName || fallback.templateName || "",
    generatedAt: source.generatedAt || result?.generatedAt || fallback.generatedAt || "",
    paperSize: source.paperSize || fallback.paperSize || "A4",
    orientation: source.orientation || fallback.orientation || "portrait",
    margin: source.margin || fallback.margin || "normal",
    watermark: source.watermark || "",
    fields: Array.isArray(source.fields) ? source.fields : [],
    table: source.table || { columns: [], rows: [] },
    footer: source.footer || "",
    summary: source.summary || null,
  };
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

export function buildPrintableHtml(result, fallback = {}) {
  const doc = normalizePrintableDocument(result, fallback);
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

export function buildPrintableDocument(contentHtml, options = {}) {
  const paperSize = options.paperSize || "A4";
  const orientation = options.orientation === "landscape" ? "landscape" : "portrait";
  const margin = DEFAULT_PAGE_MARGIN[options.margin] || "14mm";
  const title = options.title || "打印文档";

  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: ${paperSize} ${orientation}; margin: ${margin}; }
      * { box-sizing: border-box; }
      html,
      body {
        margin: 0 !important;
        padding: 0 !important;
        width: auto !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        background: #ffffff !important;
        color: #101828;
      }
      body {
        font-family: "Microsoft YaHei", "PingFang SC", Arial, sans-serif;
        font-size: 12px;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .print-document {
        position: relative;
        width: 100%;
        height: auto;
        min-height: 0;
        overflow: visible;
      }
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
        page-break-inside: auto;
        break-inside: auto;
      }
      .print-document__table thead { display: table-header-group; }
      .print-document__table tbody { display: table-row-group; }
      .print-document__table th,
      .print-document__table td {
        border: 1px solid #98a2b3;
        padding: 7px 8px;
        vertical-align: top;
        text-align: left;
        white-space: normal;
        overflow-wrap: anywhere;
        word-break: break-word;
      }
      .print-document__table th { background: #f2f4f7; font-weight: 700; }
      .print-document__table tr {
        page-break-inside: auto;
        break-inside: auto;
      }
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

async function waitForPrintLifecycle(targetWindow = window, cleanup = () => {}) {
  await new Promise((resolve, reject) => {
    let settled = false;
    const teardown = () => {
      targetWindow.removeEventListener?.("afterprint", finish);
      window.removeEventListener("afterprint", finish);
      cleanup();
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
    window.setTimeout(finish, 1800);

    try {
      targetWindow.focus?.();
      targetWindow.print();
    } catch (error) {
      fail(error);
    }
  });
}

async function invokeCurrentWindowPrint(documentHtml) {
  const host = document.createElement("section");
  host.dataset.unifiedPrintHost = "true";
  host.innerHTML = buildCurrentWindowPrintHost(documentHtml);
  document.body.appendChild(host);

  try {
    await new Promise((resolve) => window.setTimeout(resolve, 50));
    await waitForPrintLifecycle(window, () => {
      if (host.isConnected) host.remove();
    });
  } finally {
    if (host.isConnected) host.remove();
  }
}

export async function invokeBrowserPrint(documentHtml) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "210mm";
  iframe.style.height = "297mm";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.setAttribute("aria-hidden", "true");
  iframe.dataset.unifiedPrintFrame = "true";
  document.body.appendChild(iframe);

  const frameWindow = iframe.contentWindow;
  const frameDocument = frameWindow?.document;
  if (!frameWindow || !frameDocument) {
    if (iframe.isConnected) iframe.remove();
    throw new Error("打印窗口创建失败");
  }

  try {
    frameDocument.open();
    frameDocument.write(documentHtml);
    frameDocument.close();

    await new Promise((resolve) => window.setTimeout(resolve, 300));
    await waitForPrintLifecycle(frameWindow, () => {
      if (iframe.isConnected) iframe.remove();
    });
  } catch (error) {
    if (iframe.isConnected) iframe.remove();
    try {
      await invokeCurrentWindowPrint(documentHtml);
    } catch (fallbackError) {
      throw new Error(`print failed: ${fallbackError?.message || error?.message || "unknown error"}`);
    }
  } finally {
    if (iframe.isConnected) iframe.remove();
  }
}

function isBrowserPrintError(errorText = "") {
  return /print|printing|dialog|window|blocked|popup/i.test(errorText);
}

export function printErrorMessage(error, fallback = "打印失败") {
  const text = String(error?.message || "");
  if (isBrowserPrintError(text)) {
    return "浏览器打印窗口打开失败，请检查浏览器是否拦截打印或弹窗后重试";
  }
  return pageErrorMessage(error, fallback);
}
