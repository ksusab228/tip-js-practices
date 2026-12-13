import { createTask } from "./task-service.js";

export const STORAGE_VERSION = 1;

export function isValidTaskList(value) {
  if (!Array.isArray(value)) return false;
  const ids = new Set();
  for (const task of value) {
    if (!task || typeof task !== "object" || typeof task.completed !== "boolean"
      || typeof task.priority !== "string" || !createTask(task.id, task.title, task.priority).ok
      || ids.has(task.id)) return false;
    ids.add(task.id);
  }
  return true;
}

export function loadTasks(storage, key, fallbackTasks) {
  const fallback = fallbackTasks.map((task) => ({ ...task }));
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { ok: true, source: "initial", tasks: fallback };
    const saved = JSON.parse(raw);
    if (saved?.version !== STORAGE_VERSION || !isValidTaskList(saved.tasks)) {
      throw new Error("неподдерживаемая версия или неверная структура");
    }
    return { ok: true, source: "storage", tasks: saved.tasks };
  } catch (error) {
    return { ok: false, source: "fallback", tasks: fallback, error: "Не удалось восстановить задачи: " + error.message };
  }
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) return { ok: false, error: "Некорректный список задач." };
  try {
    storage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, tasks }));
    return { ok: true };
  } catch {
    return { ok: false, error: "Не удалось сохранить задачи." };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch {
    return { ok: false, error: "Не удалось удалить сохранённые задачи." };
  }
}
