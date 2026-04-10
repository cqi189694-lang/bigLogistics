export function success(data = null, message = "ok") {
  return {
    code: 0,
    message,
    data,
  };
}

export function fail(message = "request failed", code = 1, details = null) {
  return {
    code,
    message,
    details,
  };
}

