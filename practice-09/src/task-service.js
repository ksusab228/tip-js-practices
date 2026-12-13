export function selectTasks(tasks, { completed, priority, categoryId, q }) {
  const query = q.toLowerCase();
  return tasks.filter((task) => (completed === null || task.completed === completed)
    && (priority === null || task.priority === priority)
    && (categoryId === null || task.categoryId === categoryId)
    && (!query || task.title.toLowerCase().includes(query)));
}

export function findTask(tasks, id) {
  return tasks.find((task) => task.id === id) ?? null;
}
