import { findTaskById } from "./task-service.js";

export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  const rawId = draft?.id;
  const id = editingId ?? (typeof rawId === "string" && /^\d+$/.test(rawId.trim())
    ? Number(rawId) : rawId);
  const title = typeof draft?.title === "string" ? draft.title.trim() : "";
  const priority = draft?.priority;
  if (!Number.isSafeInteger(id) || id <= 0) {
    errors.id = "Введите положительный целый идентификатор.";
  } else {
    const exists = Boolean(findTaskById(tasks, id));
    if (editingId === null && exists) errors.id = "Такой идентификатор уже используется.";
    if (editingId !== null && !exists) errors.id = "Задача не найдена.";
  }
  if (title.length < 1 || title.length > 100) errors.title = "Введите от 1 до 100 символов.";
  if (!["low", "medium", "high"].includes(priority)) errors.priority = "Выберите приоритет.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { id, title, priority } };
}
