import { ApiError } from './errors.js';

export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

export function parseFilters(searchParams) {
  const filters = { completed: null, priority: null, categoryId: null, q: '' };
  const seen = new Set();
  function invalid(key) {
    throw new ApiError(400, 'INVALID_QUERY', 'Некорректный параметр: ' + key);
  }
  for (const [key, raw] of searchParams) {
    if (!Object.hasOwn(filters, key) || seen.has(key)) invalid(key);
    seen.add(key);
    if (key === 'completed') {
      if (!['true', 'false'].includes(raw)) invalid(key);
      filters.completed = raw === 'true';
    } else if (key === 'priority') {
      if (!['low', 'medium', 'high'].includes(raw)) invalid(key);
      filters.priority = raw;
    } else if (key === 'categoryId') {
      filters.categoryId = parsePositiveId(raw);
      if (filters.categoryId === null) invalid(key);
    } else {
      filters.q = raw.trim();
      if (filters.q.length > 100) invalid(key);
    }
  }
  return filters;
}
