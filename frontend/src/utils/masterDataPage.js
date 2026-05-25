const enterpriseTypeLabelMap = {
  supplier: "供应商",
  manufacturer: "生产厂商",
};

function replacementCharCount(value) {
  return (String(value || "").match(/\uFFFD/g) || []).length;
}

function trailingNumber(value, fallback = "") {
  const matched = String(value || fallback || "").match(/(\d+)$/);
  return matched?.[1] || "";
}

function recoverEnterpriseText(value, field, enterpriseType, fallbackCode = "") {
  const text = String(value || "").trim();
  if (!replacementCharCount(text)) return text;

  const suffix = trailingNumber(text, fallbackCode);
  if (field === "name") {
    if (enterpriseType === "manufacturer") return `厂家${suffix}`;
    if (enterpriseType === "supplier") return `供应商${suffix}`;
  }
  if (field === "contactPerson") return `联系人${suffix}`;
  if (field === "address") return `地址${suffix}`;
  if (field === "supplyScope") return `供货范围${suffix}`;
  if (field === "remark") return `备注${suffix}`;
  return text;
}

export function formatMoney(value) {
  if (value === undefined || value === null || value === "") return "-";
  return `¥${Number(value).toFixed(2)}`;
}

export function bizStatusLabel(value) {
  return {
    draft: "草稿",
    submitted: "已提交",
    approving: "审核中",
    approved: "已审核",
    rejected: "驳回",
    generated: "已生成",
    completed: "已完成",
    cancelled: "已取消",
    disabled: "停用",
    enabled: "启用",
  }[value] || (value && /[\u3400-\u9fff]/.test(String(value)) ? value : "草稿");
}

export function bizStatusColor(value) {
  if (!value || value === "draft") return "default";
  if (String(value).includes("已审核")) return "green";
  if (String(value).includes("待审核")) return "orange";
  if (String(value).includes("approved")) return "green";
  if (String(value).includes("generated")) return "blue";
  if (String(value).includes("submitted")) return "orange";
  if (String(value).includes("reject")) return "red";
  return "blue";
}

export function filterSelectOption(input, option) {
  return String(option?.label || "")
    .toLowerCase()
    .includes(String(input || "").toLowerCase());
}

export function normalizeRemark(value) {
  if (value == null || value === "") return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function normalizeFlag(value) {
  return Number(value) === 1 || value === true ? 1 : 0;
}

export function documentRuleSerialText(record = {}) {
  const serialLength = Number(record.serialLength ?? record.serial_length ?? 6);
  const safeLength = Number.isInteger(serialLength) && serialLength >= 1 && serialLength <= 10 ? serialLength : 6;
  const serialValue = Number(
    record.currentSerialNo ??
      record.current_serial_no ??
      record.startSerialNo ??
      record.start_serial_no ??
      1
  );
  const safeSerial = Number.isFinite(serialValue) && serialValue >= 0 ? Math.trunc(serialValue) : 1;
  return String(safeSerial).padStart(safeLength, "0");
}

export function documentRulePreviewText(record = {}) {
  const prefix = String(record.prefix ?? "");
  const suffix = String(record.suffix ?? "");
  return `${prefix}${documentRuleSerialText(record)}${suffix}`;
}

export function enrichRecord(moduleKey, item, supportState) {
  const raw = item.raw || {};
  const categoryNameById = new Map((supportState.categories || []).map((entry) => [Number(entry.id), entry.name]));
  const enterpriseByCode = new Map((supportState.enterprises || []).map((entry) => [entry.code, entry.name]));
  const materialByCode = new Map((supportState.materials || []).map((entry) => [entry.code, entry]));
  const materialNameByCode = new Map((supportState.materials || []).map((entry) => [entry.code, entry.name]));
  const warehouseByCode = new Map((supportState.warehouses || []).map((entry) => [entry.code, entry.name]));
  const userById = new Map((supportState.users || []).map((entry) => [Number(entry.id), entry.realName || entry.name || entry.username]));

  switch (moduleKey) {
    case "enterprise-dict":
      return {
        ...item,
        name: recoverEnterpriseText(item.name || raw.enterprise_name, "name", raw.enterprise_type, item.code),
        enterpriseType: raw.enterprise_type || "",
        enterpriseTypeLabel: enterpriseTypeLabelMap[raw.enterprise_type] || raw.enterprise_type || "-",
        orgCode: raw.org_code || "",
        legalPerson: raw.legal_person || "",
        taxCode: raw.tax_code || "",
        contactPerson: recoverEnterpriseText(raw.contact_person, "contactPerson", raw.enterprise_type, item.code),
        contactPhone: raw.contact_phone || "",
        contactAddress: recoverEnterpriseText(raw.contact_address || raw.address, "address", raw.enterprise_type, item.code),
        address: recoverEnterpriseText(raw.contact_address || raw.address, "address", raw.enterprise_type, item.code),
        bankInfo: raw.bank_info || "",
        supplyScope: recoverEnterpriseText(raw.supply_scope, "supplyScope", raw.enterprise_type, item.code),
        remark: recoverEnterpriseText(normalizeRemark(raw.remark), "remark", raw.enterprise_type, item.code),
      };
    case "material-categories":
      return {
        ...item,
        categoryLevel: Number(raw.category_level || 1),
        parentId: raw.parent_id ?? null,
        parentName: raw.parent_id ? categoryNameById.get(Number(raw.parent_id)) || "-" : "-",
        remark: normalizeRemark(raw.remark),
      };
    case "material-master":
      return {
        ...item,
        specification: raw.specification || "",
        unit: raw.unit || "",
        packageUnit: raw.package_unit || "",
        packageDescription: raw.package_description || "",
        brand: raw.brand || "",
        categoryId: raw.category_id ?? null,
        categoryName: categoryNameById.get(Number(raw.category_id)) || "-",
        referencePrice: raw.reference_price ?? null,
        manufacturerCode: raw.manufacturer_code || "",
        manufacturerName: enterpriseByCode.get(raw.manufacturer_code) || raw.manufacturer_code || "-",
        supplierCode: raw.supplier_code || "",
        supplierName: enterpriseByCode.get(raw.supplier_code) || raw.supplier_code || "-",
        remark: normalizeRemark(raw.remark),
      };
    case "material-supplier-catalog":
      return {
        ...item,
        supplierCode: raw.supplier_code || "",
        supplierName: enterpriseByCode.get(raw.supplier_code) || raw.supplier_code || "-",
        materialCode: raw.material_code || "",
        materialName: materialNameByCode.get(raw.material_code) || raw.material_code || "-",
        supplyMode: raw.supply_mode || "",
        remark: normalizeRemark(raw.remark),
      };
    case "warehouse-archives":
      return {
        ...item,
        warehouseLevel: raw.warehouse_level || "",
        monthlySettleMode: raw.monthly_settle_mode || "",
        inboundMode: raw.inbound_mode || "",
        managerUserId: raw.manager_user_id ?? null,
        managerName: userById.get(Number(raw.manager_user_id)) || raw.manager_user_id || "-",
        receiveConfirmFlag: normalizeFlag(raw.receive_confirm_flag),
        monthlyAuthFlag: normalizeFlag(raw.monthly_auth_flag),
        unfinishedRestrictFlag: normalizeFlag(raw.unfinished_restrict_flag),
        userPermissionFlag: normalizeFlag(raw.user_permission_flag),
        remark: normalizeRemark(raw.remark),
      };
    case "base-dictionaries":
      return {
        ...item,
        dictType: raw.dict_type || "",
        dictSource: raw.dict_source || "",
        dictSourceLabel: raw.dict_source === "system" ? "系统预置" : raw.dict_source === "custom" ? "自定义" : raw.dict_source || "-",
        remark: normalizeRemark(raw.remark),
      };
    case "inventory-opening":
      return {
        ...item,
        materialCode: raw.material_code || "",
        materialName: materialNameByCode.get(raw.material_code) || raw.material_code || "-",
        warehouseCode: raw.warehouse_code || "",
        warehouseName: warehouseByCode.get(raw.warehouse_code) || raw.warehouse_code || "-",
        openingQty: raw.opening_qty ?? 0,
        unit: materialByCode.get(raw.material_code)?.unit || raw.unit || "",
        remark: normalizeRemark(raw.remark),
      };
    case "accounting-periods":
      return {
        ...item,
        startDate: raw.start_date ? String(raw.start_date).slice(0, 10) : "",
        endDate: raw.end_date ? String(raw.end_date).slice(0, 10) : "",
        remark: normalizeRemark(raw.remark),
      };
    case "document-number-rules":
      return {
        ...item,
        prefix: raw.prefix || "",
        suffix: raw.suffix || "",
        serialLength: raw.serial_length ?? "",
        startSerialNo: raw.start_serial_no ?? "",
        currentSerialNo: raw.current_serial_no ?? "",
        previewCode: documentRulePreviewText(raw),
      };
    default:
      return item;
  }
}

export function buildCategoryTree(rows) {
  const map = new Map();
  const roots = [];
  rows.forEach((row) => {
    map.set(row.id, {
      key: row.id,
      title: `${row.name} (${row.code})`,
      children: [],
    });
  });
  rows.forEach((row) => {
    const node = map.get(row.id);
    if (!node) return;
    if (row.parentId && map.get(row.parentId)) {
      map.get(row.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export function collectCategoryDescendants(rows, rootId) {
  const result = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    rows.forEach((row) => {
      if (row.parentId != null && result.has(Number(row.parentId)) && !result.has(Number(row.id))) {
        result.add(Number(row.id));
        changed = true;
      }
    });
  }
  return result;
}

export function sortRows(rows, state) {
  if (!state.field || !state.order) {
    return [...rows];
  }
  const multiplier = state.order === "ascend" ? 1 : -1;
  return [...rows].sort((left, right) => {
    const leftValue = left[state.field];
    const rightValue = right[state.field];
    if (leftValue == null && rightValue == null) return 0;
    if (leftValue == null) return 1;
    if (rightValue == null) return -1;
    if (typeof leftValue === "number" || typeof rightValue === "number") {
      return (Number(leftValue) - Number(rightValue)) * multiplier;
    }
    return String(leftValue).localeCompare(String(rightValue), "zh-CN") * multiplier;
  });
}

export function matchesFixedFilters(row, fixedFilters = {}) {
  return Object.entries(fixedFilters).every(([key, value]) => String(row[key] ?? "") === String(value));
}

export function buildDefaultForm(config, selectedCategoryRecord, record = null) {
  if (config.moduleKey === "material-categories") {
    const selectedLevel = Number(selectedCategoryRecord?.categoryLevel || 0);
    const canCreateChild = selectedCategoryRecord && selectedLevel < 3;
    return {
      code: record?.code || "",
      name: record?.name || "",
      categoryLevel: record?.categoryLevel || (canCreateChild ? selectedLevel + 1 : 1),
      parentId: record?.parentId ?? (canCreateChild ? selectedCategoryRecord.id : undefined),
      remark: record?.remark || "",
    };
  }

  const form = {};
  for (const field of config.formFields || []) {
    if (field.type === "checkbox") {
      form[field.key] = normalizeFlag(record?.[field.key]);
    } else if (field.type === "number") {
      form[field.key] = normalizeNumberValue(record?.[field.key]);
    } else {
      form[field.key] = record?.[field.key] ?? "";
    }
  }
  if (config.moduleKey === "base-dictionaries" && !record) {
    form.dictSource = "custom";
  }
  if (config.moduleKey === "accounting-periods" && !record) {
    form.bizStatus = form.bizStatus || "月度";
  }
  if (config.moduleKey === "inventory-opening") {
    form.bizStatus = form.bizStatus || "待审核";
  }
  if (config.moduleKey === "document-number-rules" && !record) {
    form.serialLength = form.serialLength || 6;
    form.startSerialNo = form.startSerialNo || 1;
    form.currentSerialNo = form.currentSerialNo || 1;
  }
  if (config.fixedFilters?.enterpriseType) {
    form.enterpriseType = config.fixedFilters.enterpriseType;
  }
  return form;
}

export function buildPayload(config, form) {
  const payload = {};
  for (const field of config.formFields || []) {
    if (field.excludeFromPayload) continue;
    const value = form[field.key];
    if (
      config.moduleKey === "material-master" &&
      ["supplierCode", "manufacturerCode"].includes(field.key) &&
      (value === undefined || value === null || value === "")
    ) {
      payload[field.key] = "";
      continue;
    }
    if (field.type === "number") {
      const normalizedNumber = normalizeNumberValue(value);
      if (config.moduleKey === "material-master" && field.key === "referencePrice") {
        payload[field.key] = normalizedNumber ?? null;
      } else if (normalizedNumber !== undefined) {
        payload[field.key] = normalizedNumber;
      }
      continue;
    }
    if (value !== undefined && value !== "") {
      payload[field.key] = field.type === "checkbox" ? normalizeFlag(value) : value;
    }
  }
  if (config.fixedFilters?.enterpriseType) {
    payload.enterpriseType = config.fixedFilters.enterpriseType;
  }
  return payload;
}

function normalizeNumberValue(value) {
  if (value === undefined || value === null || value === "") return undefined;
  const normalized = Number(value);
  return Number.isFinite(normalized) ? normalized : undefined;
}
