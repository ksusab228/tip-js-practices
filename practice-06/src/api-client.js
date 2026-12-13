export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

// Создаёт URL относительно baseUrl и добавляет непустые параметры query.
// Значения кодируются средствами URL и URLSearchParams, а не вручную.

export function buildUrl(baseUrl, path, query = {}) {
  const url = new URL(baseUrl.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, ""));
  for (const [name, value] of Object.entries(query)) {
    if (value !== "" && value !== null && value !== undefined) url.searchParams.set(name, value);
  }
  return url;
}

function checkTimeout(value) {
  if (!Number.isSafeInteger(value) || value <= 0 || value > 2147483647) {
    throw new TypeError("Укажите допустимое время ожидания.");
  }
}

export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 3000 } = {}) {
  const base = new URL(baseUrl);
  if (!["http:", "https:"].includes(base.protocol) || base.search || base.hash
    || base.username || base.password || typeof fetchFn !== "function") {
    throw new TypeError("Некорректная конфигурация API.");
  }
  checkTimeout(timeoutMs);

  async function requestJson(path, { method: requestedMethod = "GET", query, body, signal, timeoutMs: limit = timeoutMs } = {}) {
    checkTimeout(limit);
    const method = typeof requestedMethod === "string" ? requestedMethod.toUpperCase() : null;
    const url = buildUrl(base.href, path, query).href;
    if (!["GET", "POST", "PATCH", "DELETE"].includes(method) || (method === "GET" && body !== undefined)) {
      throw new TypeError("Недопустимый метод или тело запроса.");
    }
    const headers = { Accept: "application/json" };
    const json = body === undefined ? undefined : JSON.stringify(body);
    if (json !== undefined) headers["Content-Type"] = "application/json";
    const timeout = AbortSignal.timeout(limit);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

    try {
      requestSignal.throwIfAborted();
      const response = await fetchFn(url, {
        method,
        headers,
        body: json,
        signal: requestSignal,
      });
      requestSignal.throwIfAborted();
      if (!(response instanceof Response)) {
        throw new ApiError("Получен некорректный ответ.", { kind: "invalid-response", url });
      }
      const { status } = response;
      if (status === 204) return null;
      const mediaType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
      const isJson = mediaType === "application/json" || mediaType?.endsWith("+json");
      let payload;
      if (isJson) {
        try {
          payload = await response.json();
        } catch (cause) {
          requestSignal.throwIfAborted();
          if (response.ok) throw new ApiError("Повреждённый JSON.", { kind: "invalid-response", status, url, cause });
        }
      }
      if (!response.ok) {
        const error = payload?.error;
        throw new ApiError(error?.message ?? "Ошибка HTTP " + status, {
          kind: "http", status, url, code: error?.code, details: error?.details,
        });
      }
      if (!isJson) throw new ApiError("Ожидался JSON.", { kind: "invalid-response", status, url });
      return payload;
    } catch (cause) {
      if (cause instanceof ApiError) throw cause;
      if (requestSignal.aborted) {
        const timedOut = requestSignal.reason === timeout.reason;
        throw new ApiError(timedOut ? "Время запроса истекло." : "Запрос отменён.", {
          kind: timedOut ? "timeout" : "aborted", url, cause,
        });
      }
      throw new ApiError("Сетевая ошибка.", { kind: "network", url, cause });
    }
  }

  return { requestJson };
}
