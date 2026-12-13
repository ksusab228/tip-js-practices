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
