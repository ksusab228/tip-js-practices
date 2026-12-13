const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

export function validateTaskDraft(draft, categories) {
  const title = typeof draft?.title === "string" ? draft.title.trim() : "";
  const priority = draft?.priority;
  const rawId = draft?.categoryId;
  const categoryId = typeof rawId === "string" && /^\d+$/.test(rawId.trim()) ? Number(rawId) : rawId;
  const errors = {};
  if (!title || title.length > 100) errors.title = "Введите от 1 до 100 символов.";
  if (!ALLOWED_PRIORITIES.has(priority)) errors.priority = "Выберите приоритет.";
  if (!categories.some((category) => category.id === categoryId)) errors.categoryId = "Выберите категорию.";
  const valid = Object.keys(errors).length === 0;
  return { valid, value: valid ? { title, priority, categoryId } : null, errors };
}

export function selectTasks(tasks, filters) {
  const { q = "", completed, priority, categoryId } = filters;
  const query = q.trim().toLowerCase();
  return tasks.filter((task) => (!query || task.title.toLowerCase().includes(query))
    && (!completed || String(task.completed) === completed)
    && (!priority || task.priority === priority)
    && (!categoryId || String(task.categoryId) === categoryId));
}

export function getTaskStats(tasks) {
  const completed = tasks.filter((task) => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, { title, priority, categoryId }, id) {
  if (!Number.isSafeInteger(id) || id <= 0 || tasks.some((task) => task.id === id)) {
    throw new TypeError("Недопустимый или занятый идентификатор.");
  }
  return [...tasks, { id, title, priority, categoryId, completed: false }];
}

export function updateTask(tasks, id, { title, priority, categoryId }) {
  return tasks.map((task) => task.id === id ? { ...task, title, priority, categoryId } : task);
}

export function toggleTask(tasks, id) {
  return tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}
