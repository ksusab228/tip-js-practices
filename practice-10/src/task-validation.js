import { ApiError } from './errors.js';

const required = ['title', 'priority', 'categoryId'];

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const details = Object.create(null);
  const normalized = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    details.body = 'Ожидается объект JSON.';
  } else {
    const keys = Object.keys(value);
    const allowed = partial ? [...required, 'completed'] : required;
    if (partial && keys.length === 0) details.body = 'Передайте хотя бы одно поле.';
    for (const key of keys) {
      if (!allowed.includes(key)) details[key] = 'Поле не поддерживается.';
    }
    if (!partial) {
      for (const key of required) {
        if (!Object.hasOwn(value, key)) details[key] = 'Обязательное поле.';
      }
    }
    if (Object.hasOwn(value, 'title')) {
      const title = typeof value.title === 'string' ? value.title.trim() : '';
      if (title.length < 1 || title.length > 100) details.title = 'Введите от 1 до 100 символов.';
      else normalized.title = title;
    }
    if (Object.hasOwn(value, 'priority')) {
      if (!['low', 'medium', 'high'].includes(value.priority)) details.priority = 'Некорректный приоритет.';
      else normalized.priority = value.priority;
    }
    if (Object.hasOwn(value, 'categoryId')) {
      if (!Number.isSafeInteger(value.categoryId) || value.categoryId <= 0 || !categoryIds?.has(value.categoryId)) {
        details.categoryId = 'Категория не найдена.';
      } else normalized.categoryId = value.categoryId;
    }
    if (partial && Object.hasOwn(value, 'completed')) {
      if (typeof value.completed !== 'boolean') details.completed = 'Ожидается логическое значение.';
      else normalized.completed = value.completed;
    }
  }
  if (Object.keys(details).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте данные задачи.', details);
  return normalized;
}
