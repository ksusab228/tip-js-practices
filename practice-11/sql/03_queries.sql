-- Q1. Задачи с названием категории.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks AS t JOIN public.categories AS c ON c.id = t.category_id
ORDER BY t.id;

-- Q2. Активные задачи высокого приоритета в категории 2.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE NOT completed AND priority = 'high' AND category_id = 2
ORDER BY id;

-- Q3. Поиск по названию без учёта регистра.
SELECT id, title
FROM public.tasks
WHERE title ILIKE '%ПРОВЕР%'
ORDER BY id;

-- Q4. Число задач по категориям, включая пустые категории.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5. Сводка статусов по категориям.
SELECT c.id, c.name, count(t.id) FILTER (WHERE t.completed) AS completed_count,
       count(t.id) FILTER (WHERE NOT t.completed) AS active_count
FROM public.categories AS c LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6. Категории с четырьмя и более задачами.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7. Задача в формате API.
SELECT id, title, completed, priority, category_id AS "categoryId"
FROM public.tasks
WHERE id = 4
ORDER BY id;
