"use strict";

function printProgress(totalTasks, completedTasks) {
  console.log("Входные данные:", totalTasks, completedTasks);
  if (!Number.isInteger(totalTasks) || !Number.isInteger(completedTasks)) {
    console.log("Ошибка: количество задач должно быть целым числом.");
    return;
  }
  if (totalTasks < 0 || totalTasks > 1000 || completedTasks < 0 || completedTasks > totalTasks) {
    console.log("Ошибка: недопустимое количество задач.");
    return;
  }
  if (totalTasks === 0) {
    console.log("Задач пока нет");
    return;
  }

  const remaining = totalTasks - completedTasks;
  const progress = (completedTasks / totalTasks * 100).toFixed(1);
  let status = "В работе";
  if (completedTasks === 0) status = "Не начато";
  if (remaining === 0) status = "Завершено";

  console.log(`Осталось: ${remaining}; прогресс: ${progress}%; статус: ${status}`);
}

printProgress(12, 5);
printProgress(0, 0);
printProgress(5, 6);
