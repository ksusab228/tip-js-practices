import { useRef, useState } from "react";
import { tasks as initialTasks, categories } from "./data.js";
import { createInitialFilters } from "./variant.js";
import { addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask } from "./domain/task-service.js";
import TaskForm from "./components/TaskForm.jsx";
import TaskFilters from "./components/TaskFilters.jsx";
import TaskList from "./components/TaskList.jsx";
import TaskStats from "./components/TaskStats.jsx";

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map((task) => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const nextId = useRef(1 + Math.max(0, ...initialTasks.map((task) => task.id)));
  const editingTask = tasks.find((task) => task.id === editingId) ?? null;

  function save(value) {
    if (editingId === null) {
      const id = nextId.current++;
      setTasks((current) => addTask(current, value, id));
      setMessage("Задача добавлена.");
    } else {
      if (!editingTask) return false;
      setTasks((current) => updateTask(current, editingId, value));
      setEditingId(null);
      setMessage("Задача обновлена.");
    }
    return true;
  }

  function remove(id) {
    setTasks((current) => removeTask(current, id));
    if (editingId === id) setEditingId(null);
    setMessage("Задача удалена.");
  }

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>Задачи хранятся до обновления страницы.</p>
      <TaskStats stats={getTaskStats(tasks)} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm key={editingId ?? "new"} categories={categories} initialTask={editingTask}
        onSave={save} onCancel={() => setEditingId(null)} />
      <p role="status">{message}</p>
      <TaskList tasks={selectTasks(tasks, filters)} categories={categories}
        onToggle={(id) => setTasks((current) => toggleTask(current, id))}
        onEdit={setEditingId} onDelete={remove} />
    </main>
  );
}
