import { demoTasks, variantNumber, variantTasks } from "./data.js";
import {
  addTask, findTaskById, getPendingTasks, getTaskTitles, getTaskStats,
  renameTask, removeTask, setTaskCompleted,
} from "./task-service.js";

function summarize(tasks) {
  const { total, completed, pending, progress } = getTaskStats(tasks);
  console.log(`Всего: ${total}; выполнено: ${completed}; осталось: ${pending}`);
  console.log(total ? `Прогресс: ${progress.toFixed(1)}%` : "Задач пока нет");
}

function runScenario(label, initialTasks, operations) {
  console.log(label);
  const original = JSON.stringify(initialTasks);
  let currentTasks = initialTasks;
  console.table(currentTasks);
  console.log("Названия:", getTaskTitles(currentTasks));
  console.log("Невыполненные id:", getPendingTasks(currentTasks).map((task) => task.id));
  summarize(currentTasks);
  for (const [description, run] of operations) {
    console.log(description);
    const result = run(currentTasks);
    if (result.ok) {
      currentTasks = result.tasks;
    } else {
      console.log("Ошибка:", result.error);
    }
    summarize(currentTasks);
  }
  console.table(currentTasks);
  console.log("Исходный набор сохранён:", JSON.stringify(initialTasks) === original);
}

console.log("Поиск id = 4:", findTaskById(demoTasks, 4));
runScenario("Общий набор", demoTasks, [
  ["Добавление id = 20", (tasks) => addTask(tasks, 20, "Добавить проверку", "high")],
  ["Выполнение id = 4", (tasks) => setTaskCompleted(tasks, 4, true)],
  ["Переименование id = 10", (tasks) => renameTask(tasks, 10, "Подготовить инструкцию запуска")],
  ["Удаление id = 7", (tasks) => removeTask(tasks, 7)],
  ["Повторное добавление id = 20", (tasks) => addTask(tasks, 20, "Дубликат")],
]);

runScenario(`Вариант ${variantNumber}`, variantTasks, [
  ["Добавление id = 80", (tasks) => addTask(tasks, 80, "Собрать отзыв", "high")],
  ["Выполнение id = 11", (tasks) => setTaskCompleted(tasks, 11, true)],
  ["Переименование id = 23", (tasks) => renameTask(tasks, 23, "Согласовать требования")],
  ["Удаление id = 37", (tasks) => removeTask(tasks, 37)],
  ["Повторное добавление id = 80", (tasks) => addTask(tasks, 80, "Дубликат")],
]);
