import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function isTask(value) {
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

export function isCategory(value) {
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

  async function getTasks(filters = {}, { signal } = {}) {
    const payload = await client.requestJson("/tasks", { query: normalizeFilters(filters), signal });
    const tasks = readCollection(payload, isTask);
    if (!payload.meta.filters || typeof payload.meta.filters !== "object" || Array.isArray(payload.meta.filters)) {
      throw invalidResponse("Некорректные данные о фильтрах.");
    }
    return { tasks, meta: payload.meta };
  }

  async function getTaskById(id, { signal } = {}) {
    if (!isPositiveSafeInteger(id)) throw new TypeError("Некорректный идентификатор.");
    const payload = await client.requestJson("/tasks/" + id, { signal });
    if (!isTask(payload?.data) || payload.data.id !== id) throw invalidResponse("Некорректная задача.");
    return payload.data;
  }

  async function getCategories({ signal } = {}) {
    return readCollection(await client.requestJson("/categories", { signal }), isCategory);
  }

  async function loadInitialData(filters, options) {
    const [result, categories] = await Promise.all([getTasks(filters, options), getCategories(options)]);
    return { ...result, categories };
  }

  async function writeTask(path, method, body, signal) {
    const payload = await client.requestJson(path, { method, body, signal });
    if (!isTask(payload?.data)) throw invalidResponse("Некорректная задача.");
    return payload.data;
  }

  function taskPath(id) {
    if (!isPositiveSafeInteger(id)) throw new TypeError("Некорректный идентификатор.");
    return "/tasks/" + id;
  }

  async function createTask(draft, { signal } = {}) {
    return writeTask("/tasks", "POST", draft, signal);
  }

  async function updateTask(id, changes, { signal } = {}) {
    const task = await writeTask(taskPath(id), "PATCH", changes, signal);
    if (task.id !== id) throw invalidResponse("Некорректный идентификатор ответа.");
    return task;
  }

  async function setTaskCompleted(id, completed, options) {
    if (typeof completed !== "boolean") throw new TypeError("Ожидается логический статус.");
    return updateTask(id, { completed }, options);
  }

  async function deleteTask(id, { signal } = {}) {
    const result = await client.requestJson(taskPath(id), { method: "DELETE", signal });
    if (result !== null) throw invalidResponse("Ожидался пустой ответ.");
    return result;
  }

  async function resetDemoData({ signal } = {}) {
    const result = await client.requestJson("/debug/reset", { method: "POST", signal });
    if (result?.data?.reset !== true || !Number.isSafeInteger(result.data.total) || result.data.total < 0) {
      throw invalidResponse("Некорректное подтверждение сброса.");
    }
    return result.data;
  }

  return { getTasks, getTaskById, getCategories, loadInitialData, createTask, updateTask,
    setTaskCompleted, deleteTask, resetDemoData };
}
