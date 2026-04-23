function pad(value) {
  return String(value).padStart(2, "0");
}

function fallbackText(value) {
  const text = String(value ?? "").trim();
  return text ? text.replace("T", " ").replace(/Z$/i, "") : "-";
}

export function parseDateTimeValue(value) {
  if (value === undefined || value === null || value === "") return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const text = String(value).trim();
  if (!text) return null;

  const dateOnlyMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const localDateTimeMatch = text.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/
  );
  if (localDateTimeMatch) {
    const [, year, month, day, hour, minute, second = "0"] = localDateTimeMatch;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second)
    );
  }

  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
  const date = parseDateTimeValue(value);
  if (!date) return fallbackText(value);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDateTime(value) {
  const text = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const date = parseDateTimeValue(value);
  if (!date) return fallbackText(value);

  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
  ].join(" ");
}

export function formatDateByKey(key, value) {
  const normalizedKey = String(key || "").toLowerCase();
  if (normalizedKey.includes("time") || normalizedKey.endsWith("at") || normalizedKey.includes("login")) {
    return formatDateTime(value);
  }
  if (normalizedKey.includes("date")) {
    return formatDate(value);
  }
  if (value === undefined || value === null || value === "") return "-";
  return typeof value === "string" ? value : String(value);
}
