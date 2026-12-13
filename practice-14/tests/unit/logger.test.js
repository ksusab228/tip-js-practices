import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function capture(level = 'info') {
  const lines = [];
  const logger = createLogger({
    level,
    output: (line) => lines.push(line),
    clock: () => new Date(0),
  });
  return { lines, logger };
}
test('логгер пишет одну строку JSON с обязательными полями', () => {
  const { lines, logger } = capture();
  logger.info('ready', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.equal(lines[0].split('\n').length, 2);
  assert.deepEqual(JSON.parse(lines[0]), {
    event: 'ready',
    level: 'info',
    timestamp: '1970-01-01T00:00:00.000Z',
    port: 5505,
  });
});
test('фильтрует сообщения ниже заданного уровня', () => {
  const { lines, logger } = capture('warn');
  logger.debug('skip');
  logger.info('skip');
  logger.warn('warning');
  logger.error('failure');
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).level),
    ['warn', 'error'],
  );
});
test('скрывает чувствительные ключи во вложенных структурах', () => {
  const { lines, logger } = capture();
  logger.info('safe', {
    password: 'a',
    context: [{ Authorization: 'b', cookie: 'c', connectionString: 'd' }],
  });
  const result = JSON.parse(lines[0]);
  assert.equal(result.password, '[REDACTED]');
  assert.deepEqual(Object.values(result.context[0]), Array(3).fill('[REDACTED]'));
});
function simulate(incoming) {
  const { lines, logger } = capture();
  const values = [10, 14.2];
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'generated',
    clock: () => values.shift(),
  });
  const response = new EventEmitter();
  response.statusCode = 201;
  response.setHeader = (key, value) => {
    response[key] = value;
  };
  middleware(
    { headers: { 'x-request-id': incoming }, originalUrl: '/api/tasks?x=private', method: 'POST' },
    response,
    () => {},
  );
  assert.equal(lines.length, 0);
  response.emit('finish');
  return { id: response['X-Request-Id'], record: JSON.parse(lines[0]) };
}
test('middleware фиксирует статус, путь без query и длительность', () => {
  const { id, record } = simulate(undefined);
  assert.equal(id, 'generated');
  assert.equal(record.requestId, id);
  assert.equal(record.event, 'http_request');
  assert.equal(record.method, 'POST');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 201);
  assert.ok(Math.abs(record.durationMs - 4.2) < 0.001);
});
test('вариант 1: принимает только безопасные request id длиной до 64', () => {
  const valid = 'safe.Id_4-9';
  assert.equal(simulate(valid).record.requestId, valid);
  assert.equal(simulate('a'.repeat(64)).id, 'a'.repeat(64));
  for (const bad of ['', 'two words', 'a,b', 'имя', 'x'.repeat(65), ['a', 'b']]) {
    assert.equal(simulate(bad).id, 'generated');
  }
});
