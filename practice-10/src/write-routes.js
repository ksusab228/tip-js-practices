import { ApiError } from './errors.js';
import { jsonBody } from './json-body.js';
import { requireTask } from './task-resource.js';
import { validateTaskInput } from './task-validation.js';

export function registerWriteRoutes(router, store) {
  const readCategoryIds = () => new Set(store.listCategories().map((category) => category.id));
  const missing = (id) => new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });

  router.post('/tasks', ...jsonBody, (req, res) => {
    const value = validateTaskInput(req.body, { categoryIds: readCategoryIds() });
    const data = store.createTask(value);
    res.location('/api/tasks/' + data.id).status(201).json({ data });
  });

  router.patch('/tasks/:id', requireTask(store), ...jsonBody, (req, res) => {
    const { id } = req.task;
    const changes = validateTaskInput(req.body, { partial: true, categoryIds: readCategoryIds() });
    const data = store.updateTask(id, changes);
    if (!data) throw missing(id);
    res.json({ data });
  });

  router.delete('/tasks/:id', requireTask(store), (req, res) => {
    const { id } = req.task;
    if (!store.deleteTask(id)) throw missing(id);
    res.status(204).end();
  });
}
