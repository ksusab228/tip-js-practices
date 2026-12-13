import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

// view — адаптер из dom-app.js. Контроллер не должен обращаться к document.
// Обязательные методы результата:
// start, applyFilters, refresh, submit, beginEdit, cancelEdit,
// toggleTask, deleteTask, resetData и destroy.
export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  const apiMethods = ["loadInitialData", "getTasks", "createTask", "updateTask", "setTaskCompleted", "deleteTask", "resetDemoData"];
  const viewMethods = ["setListState", "setTasks", "setCategories", "setTotal", "setFormTask", "showFormErrors", "setMutationPending", "notify"];
  if (!apiMethods.every((method) => typeof api?.[method] === "function")
    || !viewMethods.every((method) => typeof view?.[method] === "function")
    || typeof validateDraft !== "function") throw new TypeError("Требуются API и адаптер интерфейса.");

  let tasks = [];
  let categories = null;
  let filters = {};
  let editingId = null;
  let loading = null;
  let mutation = null;
  let destroyed = false;

  async function refresh() {
    if (destroyed) return;
    loading?.abort();
    const request = new AbortController();
    loading = request;
    view.setListState("loading");
    try {
      const initial = categories === null;
      const options = { signal: request.signal };
      const result = initial ? await api.loadInitialData(filters, options) : await api.getTasks(filters, options);
      if (request.signal.aborted) return;
      if (initial) {
        categories = result.categories;
        view.setCategories(categories);
      }
      tasks = result.tasks;
      view.setTasks(tasks, categories);
      if (mutation) view.setMutationPending(true);
      view.setTotal(result.meta.total);
      view.setListState(tasks.length ? "ready" : "empty");
    } catch (error) {
      if (!request.signal.aborted && error?.kind !== "aborted") {
        view.setListState("error", messageForError(error));
      }
    } finally {
      if (loading === request) loading = null;
    }
  }

  function applyFilters(next = {}) {
    filters = { ...next };
    return refresh();
  }

  function cancelEdit() {
    editingId = null;
    view.setFormTask(null);
    view.showFormErrors({});
  }

  function beginEdit(id) {
    if (mutation || destroyed) return;
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    editingId = task.id;
    view.setFormTask(task);
    view.showFormErrors({});
  }

  async function mutate(action, message, afterSuccess) {
    if (mutation || destroyed) return;
    const request = new AbortController();
    mutation = request;
    view.setMutationPending(true);
    view.notify("");
    try {
      await action({ signal: request.signal });
      if (request.signal.aborted) return;
      afterSuccess?.();
      view.notify(message, "success");
      await refresh();
    } catch (error) {
      if (request.signal.aborted || error?.kind === "aborted") return;
      if (error?.code === "VALIDATION_ERROR" && error.details) view.showFormErrors(error.details);
      view.notify(messageForError(error), "error");
    } finally {
      mutation = null;
      if (!destroyed) view.setMutationPending(false);
    }
  }

  function submit(draft) {
    if (mutation || destroyed) return;
    const { valid, value, errors } = validateDraft(draft, categories ?? []);
    view.showFormErrors(errors);
    if (!valid) return;
    const id = editingId;
    return mutate(
      (options) => id === null ? api.createTask(value, options) : api.updateTask(id, value, options),
      id === null ? "Задача добавлена." : "Задача обновлена.",
      cancelEdit,
    );
  }

  function toggleTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    return mutate((options) => api.setTaskCompleted(id, !task.completed, options), "Статус изменён.");
  }

  function deleteTask(id) {
    if (!tasks.some((task) => task.id === id)) return;
    return mutate((options) => api.deleteTask(id, options), "Задача удалена.", () => {
      if (editingId === id) cancelEdit();
    });
  }

  function resetData() {
    return mutate((options) => api.resetDemoData(options), "Исходные данные восстановлены.", cancelEdit);
  }

  function destroy() {
    destroyed = true;
    loading?.abort();
    mutation?.abort();
  }

  return { start: applyFilters, applyFilters, refresh, submit, beginEdit, cancelEdit,
    toggleTask, deleteTask, resetData, destroy };
}
