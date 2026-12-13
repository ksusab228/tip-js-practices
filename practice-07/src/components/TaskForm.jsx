import { useState } from "react";
import { validateTaskDraft } from "../domain/task-service.js";

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const emptyDraft = { title: "", priority: "medium", categoryId: String(categories[0]?.id ?? "") };
  const [draft, setDraft] = useState(() => initialTask
    ? { title: initialTask.title, priority: initialTask.priority, categoryId: String(initialTask.categoryId) }
    : emptyDraft);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");

  function change(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setSaveError("");
  }

  function submit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    setSaveError("");
    if (!result.valid) return;
    if (onSave(result.value)) setDraft(emptyDraft);
    else setSaveError("Не удалось сохранить задачу.");
  }

  function field(name) {
    return {
      name, value: draft[name], onChange: change,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": "task-error-" + name,
    };
  }

  return (
    <section aria-label="Форма задачи">
      <h2>{initialTask ? "Редактирование задачи" : "Новая задача"}</h2>
      <form noValidate onSubmit={submit}>
        <label>Название <input {...field("title")} required /></label>
        <p className="error" id="task-error-title">{errors.title}</p>
        <label>Приоритет
          <select {...field("priority")}>
            <option value="low">Низкий</option><option value="medium">Средний</option><option value="high">Высокий</option>
          </select>
        </label>
        <p className="error" id="task-error-priority">{errors.priority}</p>
        <label>Категория
          <select {...field("categoryId")} required>
            <option value="">Выберите категорию</option>
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <p className="error" id="task-error-categoryId">{errors.categoryId}</p>
        <button type="submit">{initialTask ? "Сохранить изменения" : "Добавить задачу"}</button>
        {initialTask && <button type="button" onClick={onCancel}>Отмена</button>}
        {saveError && <p role="alert">{saveError}</p>}
      </form>
    </section>
  );
}
