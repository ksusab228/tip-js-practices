-- Вариант 1. Невыполненные задачи категории «Учёба».
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks AS t JOIN public.categories AS c ON c.id = t.category_id
WHERE c.name = 'Учёба' AND NOT t.completed
ORDER BY t.id;
