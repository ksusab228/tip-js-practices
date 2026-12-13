function isValidId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function normalizeTitle(title) {
  if (typeof title !== "string") return null;
  const trimmed = title.trim();
  return trimmed.length >= 1 && trimmed.length <= 100 ? trimmed : null;
}

function failure(error) {
  return { ok: false, error };
}

export function createTask(id, title, priority = "medium") {
  if (!isValidId(id)) return failure("Некорректный идентификатор.");
  const cleanTitle = normalizeTitle(title);
  if (cleanTitle === null) return failure("Название должно содержать от 1 до 100 символов.");
  if (!["low", "medium", "high"].includes(priority)) {
    return failure("Некорректный приоритет.");
  }
  return { ok: true, task: { id, title: cleanTitle, completed: false, priority } };
}

export function findTaskById(tasks, id) {
  return tasks.find((task) => task.id === id);
}

export function getPendingTasks(tasks) {
  return tasks.filter((task) => task.completed === false);
}

export function getTaskTitles(tasks) {
  return tasks.map((task) => task.title);
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed === true).length;
  return { total, completed, pending: total - completed, progress: total ? completed / total * 100 : 0 };
}

export function addTask(tasks, id, title, priority = "medium") {
  const result = createTask(id, title, priority);
  if (!result.ok) return result;
  if (findTaskById(tasks, id)) return failure("Задача с таким идентификатором уже существует.");
  return { ok: true, tasks: [...tasks, result.task] };
}

export function setTaskCompleted(tasks, id, completed) {
  if (!Array.isArray(tasks)) return failure("Ожидается массив задач.");
  if (!isValidId(id)) return failure("Некорректный идентификатор.");
  if (typeof completed !== "boolean") return failure("Статус должен быть логическим.");
  if (!findTaskById(tasks, id)) return failure("Задача не найдена.");

  const updated = tasks.map((task) => task.id === id ? { ...task, completed } : task);
  return { ok: true, tasks: updated };
}

export function renameTask(tasks, id, title) {
  if (!isValidId(id)) return failure("Некорректный идентификатор.");
  const cleanTitle = normalizeTitle(title);
  if (cleanTitle === null) return failure("Название должно содержать от 1 до 100 символов.");
  if (!findTaskById(tasks, id)) return failure("Задача не найдена.");
  return { ok: true, tasks: tasks.map((task) => task.id === id ? { ...task, title: cleanTitle } : task) };
}

export function removeTask(tasks, id) {
  if (!isValidId(id)) return failure("Некорректный идентификатор.");
  if (!findTaskById(tasks, id)) return failure("Задача не найдена.");
  return { ok: true, tasks: tasks.filter((task) => task.id !== id) };
}

export function updateTask(tasks, id, title, priority) {
  const validated = createTask(id, title, priority);
  if (!validated.ok) return validated;
  if (!findTaskById(tasks, id)) return failure("Задача не найдена.");
  const updated = tasks.map((task) => task.id === id
    ? { ...task, title: validated.task.title, priority }
    : task);
  return { ok: true, tasks: updated };
}
