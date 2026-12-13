import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildListTasksQuery,
  buildUpdateTaskQuery,
  escapeLikePattern,
} from '../../src/query-builders.js';

const compact = (value) => value.replace(/\s+/g, ' ').trim();
const empty = { completed: null, priority: null, categoryId: null, q: '' };

test('escapeLikePattern не изменяет обычный текст', () => {
  assert.equal(escapeLikePattern('обычный текст'), 'обычный текст');
});

test('SELECT без фильтров не содержит WHERE и имеет порядок', () => {
  const query = buildListTasksQuery(empty);
  assert.deepEqual(query.values, []);
  assert.doesNotMatch(query.text, /\bWHERE\b/i);
  assert.match(compact(query.text), /FROM public\.tasks ORDER BY id$/i);
});

test('SELECT нумерует все параметры в фиксированном порядке', () => {
  const query = buildListTasksQuery({
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'api',
  });
  assert.deepEqual(query.values, [false, 'high', 2, '%api%']);
  assert.match(compact(query.text), /completed = \$1.*priority = \$2.*category_id = \$3/i);
  assert.match(compact(query.text), /title ILIKE \$4 ESCAPE '\\'/i);
});

test('UPDATE использует фиксированный порядок независимо от JSON', () => {
  const query = buildUpdateTaskQuery(34, {
    categoryId: 3,
    priority: 'low',
    title: 'Готово',
  });
  assert.deepEqual(query.values, ['Готово', 'low', 3, 34]);
  assert.match(
    compact(query.text),
    /SET title = \$1, priority = \$2, category_id = \$3 WHERE id = \$4/i,
  );
});
test('экранирует специальные символы LIKE', () => {
  assert.equal(escapeLikePattern('a%_\\b'), 'a\\%\\_\\\\b');
});
test('поиск передаётся параметром', () => {
  const q = "строка ' для поиска";
  const { text, values } = buildListTasksQuery({ ...empty, q });
  assert.equal(text.includes(q), false);
  assert.match(text, /ILIKE \$1/);
  assert.deepEqual(values, ['%' + q + '%']);
});
test('UPDATE сохраняет completed=false', () => {
  const query = buildUpdateTaskQuery(4, { completed: false });
  assert.match(query.text, /completed = \$1/);
  assert.deepEqual(query.values, [false, 4]);
});
test('пустой и неизвестный набор полей отклоняется', () => {
  for (const changes of [{}, { id: 8 }]) {
    assert.throws(() => buildUpdateTaskQuery(4, changes), TypeError);
  }
});
