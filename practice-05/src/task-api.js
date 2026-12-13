import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isTask(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.title === "string"
    && value.title.trim().length >= 1
    && value.title.trim().length <= 100
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId),
  );
}

function isCategory(value) {
  return Boolean(
    value
    && typeof value === "object"
    && isPositiveSafeInteger(value.id)
    && typeof value.name === "string"
    && value.name.trim().length >= 1
    && value.name.trim().length <= 100,
  );
}

// client — объект, созданный createApiClient.
// Контракт результата:
// getTasks(filters) -> Promise<{ tasks, meta }>
// getTaskById(id) -> Promise<task>
// getCategories() -> Promise<category[]>
// loadInitialData(filters) -> Promise<{ tasks, categories, meta }>

function normalizeFilters(filters) {
  if (!filters || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("Ожидается объект фильтров.");
  }
  const query = {};
  for (const [key, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(key)
      || (key === "completed" && typeof value !== "boolean")
      || (key === "priority" && !ALLOWED_PRIORITIES.has(value))
      || (key === "categoryId" && !isPositiveSafeInteger(value))
      || (key === "q" && (typeof value !== "string" || value.trim().length > 100))) {
      throw new TypeError("Недопустимый фильтр: " + key);
    }
    query[key] = key === "q" ? value.trim() : value;
  }
  return query;
}

function readCollection(payload, validate) {
  const items = payload?.data;
  if (!Array.isArray(items) || !items.every(validate) || payload.meta?.total !== items.length
    || new Set(items.map((item) => item.id)).size !== items.length) {
    throw invalidResponse("Некорректная коллекция API.");
  }
  return items;
}

export function createTaskApi(client) {
  if (typeof client?.requestJson !== "function") throw new TypeError("Требуется API-клиент.");

  async function getTasks(filters = {}) {
    const payload = await client.requestJson("/tasks", { query: normalizeFilters(filters) });
    const tasks = readCollection(payload, isTask);
    if (!payload.meta.filters || typeof payload.meta.filters !== "object" || Array.isArray(payload.meta.filters)) {
      throw invalidResponse("Некорректные данные о фильтрах.");
    }
    return { tasks, meta: payload.meta };
  }

  async function getTaskById(id) {
    if (!isPositiveSafeInteger(id)) throw new TypeError("Некорректный идентификатор.");
    const payload = await client.requestJson("/tasks/" + id);
    if (!isTask(payload?.data) || payload.data.id !== id) throw invalidResponse("Некорректная задача.");
    return payload.data;
  }

  async function getCategories() {
    return readCollection(await client.requestJson("/categories"), isCategory);
  }

  async function loadInitialData(filters) {
    const [result, categories] = await Promise.all([getTasks(filters), getCategories()]);
    return { ...result, categories };
  }

  return { getTasks, getTaskById, getCategories, loadInitialData };
}
