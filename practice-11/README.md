# ПР11. Схема PostgreSQL и запросы

Создайте отдельную пустую учебную базу `tip_tasks` и роль-владельца `tip_app`. Из папки практики выполните:

```bash
psql -U tip_app -d tip_tasks -X -v ON_ERROR_STOP=1 -1 -f sql/01_schema.sql
psql -U tip_app -d tip_tasks -X -v ON_ERROR_STOP=1 -1 -f sql/02_seed.sql
psql -U tip_app -d tip_tasks -X -v ON_ERROR_STOP=1 -f sql/03_queries.sql -f sql/04_variant.sql
```

Схема связывает задачи с категориями внешним ключом. Начальный набор содержит 3 категории и 12 задач. После загрузки последовательности продолжаются с 4 и 35. Запросы Q1–Q7 проверяют JOIN, фильтры, поиск, агрегаты и имена полей API. Для варианта 1 запрос невыполненных задач категории «Учёба» возвращает id 7 и 13.
