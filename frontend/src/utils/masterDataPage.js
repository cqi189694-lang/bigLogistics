const enterpriseTypeLabelMap = {
  supplier: "供应商",
  manufacturer: "生产厂商",
};

export function formatMoney(value) {
  if (value === undefined || value === null || value === "") return "-";
  return `CNY ${Number(value).toFixed(2)}`;
}

export function bizStatusLabel(value) {
  return value || "草稿";
}

export function bizStatusColor(value) {
  if (!value || value === "draft") return "default";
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

export function enrichRecord(moduleKey, item, supportState) {
  const raw = item.raw || {};
  const categoryNameById = new Map((supportState.categories || []).map((entry) => [Number(entry.id), entry.name]));
  const enterpriseByCode = new Map((supportState.enterprises || []).map((entry) => [entry.code, entry.name]));
  const materialByCode = new Map((supportState.materials || []).map((entry) => [entry.code, entry.name]));
  const warehouseByCode = new Map((supportState.warehouses || []).map((entry) => [entry.code, entry.name]));
  const userById = new Map((supportState.users || []).map((entry) => [Number(entry.id), entry.realName || entry.name || entry.username]));

  switch (moduleKey) {
    case "enterprise-dict":
      return {
        ...item,
        enterpriseType: raw.enterprise_type || "",
        enterpriseTypeLabel: enterpriseTypeLabelMap[raw.enterprise_type] || raw.enterprise_type || "-",
        contactPerson: raw.contact_person || "",
        contactPhone: raw.contact_phone || "",
        address: raw.address || "",
        supplyScope: raw.supply_scope || "",
        remark: normalizeRemark(raw.remark),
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
        categoryId: raw.category_id ?? null,
        categoryName: categoryNameById.get(Number(raw.category_id)) || "-",
        referencePrice: raw.reference_price ?? 0,
        manufacturerCode: raw.manufacturer_code || "",
        manufacturerName: enterpriseByCode.get(raw.manufacturer_code) || raw.manufacturer_code || "-",
        remark: normalizeRemark(raw.remark),
      };
    case "material-supplier-catalog":
      return {
        ...item,
        supplierCode: raw.supplier_code || "",
        supplierName: enterpriseByCode.get(raw.supplier_code) || raw.supplier_code || "-",
        materialCode: raw.material_code || "",
        materialName: materialByCode.get(raw.material_code) || raw.material_code || "-",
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
        materialName: materialByCode.get(raw.material_code) || raw.material_code || "-",
        warehouseCode: raw.warehouse_code || "",
        warehouseName: warehouseByCode.get(raw.warehouse_code) || raw.warehouse_code || "-",
        openingQty: raw.opening_qty ?? 0,
        unit: raw.unit || "",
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
    return {
      code: record?.code || "",
      name: record?.name || "",
      categoryLevel: record?.categoryLevel || (selectedCategoryRecord ? Math.min(selectedCategoryRecord.categoryLevel + 1, 3) : 1),
      parentId: record?.parentId ?? (selectedCategoryRecord ? selectedCategoryRecord.id : undefined),
      remark: record?.remark || "",
    };
  }

  const form = {};
  for (const field of config.formFields || []) {
    form[field.key] = record?.[field.key] ?? "";
  }
  if (config.moduleKey === "base-dictionaries" && !record) {
    form.dictSource = "custom";
  }
  if (config.moduleKey === "accounting-periods" && !record && !form.bizStatus) {
    form.bizStatus = "会计期间";
  }
  if (config.moduleKey === "document-number-rules" && !record) {
    form.serialLength = form.serialLength || 4;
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
    const value = form[field.key];
    if (value !== undefined && value !== "") {
      payload[field.key] = value;
    }
  }
  if (config.fixedFilters?.enterpriseType) {
    payload.enterpriseType = config.fixedFilters.enterpriseType;
  }
  return payload;
}
