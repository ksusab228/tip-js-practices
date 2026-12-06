"use strict";

function printPlan(totalTasks, completedTasks, dailyLimit) {
  if (!Number.isInteger(totalTasks) || !Number.isInteger(completedTasks) ||
      totalTasks < 0 || totalTasks > 1000 || completedTasks < 0 || completedTasks > totalTasks) {
    console.log("Ошибка: недопустимое количество задач.");
    return;
  }
  if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 1000) {
    console.log("Ошибка: дневная норма должна быть целым числом от 1 до 1000.");
    return;
  }

  let remaining = totalTasks - completedTasks;
  let day = 0;
  if (remaining === 0) console.log("Все задачи уже выполнены.");
  else console.log(`Осталось задач: ${remaining}`);
  while (remaining > 0) {
    day += 1;
    const finished = Math.min(dailyLimit, remaining);
    remaining -= finished;
    console.log(`День ${day}: выполнено ${finished}, осталось ${remaining}`);
  }
  console.log(`Потребуется дней: ${day}`);
}

printPlan(12, 5, 3);
