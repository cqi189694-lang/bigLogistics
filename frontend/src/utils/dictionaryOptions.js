export const DICTIONARY_TYPES = {
  measurementUnit: "计量单位",
  requisitionType: "请领类型",
};

function dictionaryTypeOf(record = {}) {
  return record.dictType || record.raw?.dict_type || "";
}

function dictionaryLabelOf(record = {}) {
  return record.name || record.raw?.dict_name || record.code || record.raw?.dict_code || "";
}

function dictionaryStatusOf(record = {}) {
  return Number(record.status ?? record.enabled ?? record.raw?.status ?? 1);
}

export function dictionaryOptionsByType(records = [], dictType, fallback = []) {
  const optionMap = new Map();
  records
    .filter((record) => dictionaryStatusOf(record) === 1)
    .filter((record) => dictionaryTypeOf(record) === dictType)
    .forEach((record) => {
      const label = String(dictionaryLabelOf(record) || "").trim();
      if (!label || optionMap.has(label)) return;
      optionMap.set(label, { label, value: label });
    });

  return optionMap.size ? Array.from(optionMap.values()) : fallback;
}

export function buildDictionaryOptionMap(records = [], typeMap = {}, fallbackMap = {}) {
  return Object.fromEntries(
    Object.entries(typeMap).map(([optionKey, dictType]) => [
      optionKey,
      dictionaryOptionsByType(records, dictType, fallbackMap[optionKey] || []),
    ])
  );
}
