import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

test('shutdown закрывает HTTP, затем pool, и записывает итог', async () => {
  const calls = [];
  const shutdown = createShutdown({
    server: {
      close(done) {
        calls.push('http');
        done();
      },
    },
    pool: {
      async end() {
        calls.push('pool');
      },
    },
    logger: {
      info(event, fields) {
        calls.push([event, fields.signal]);
      },
    },
  });
  await shutdown('SIGTERM');
  assert.deepEqual(calls, ['http', 'pool', ['shutdown_complete', 'SIGTERM']]);
});
test('повторный сигнал возвращает тот же Promise', async () => {
  let count = 0;
  let finish;
  const shutdown = createShutdown({
    server: {
      close(done) {
        count += 1;
        finish = done;
      },
    },
    pool: {
      async end() {
        count += 1;
      },
    },
    logger: { info() {} },
  });
  const first = shutdown('SIGINT');
  assert.equal(shutdown('SIGTERM'), first);
  finish();
  await first;
  assert.equal(count, 2);
});
test('зависший HTTP завершает shutdown ошибкой по тайм-ауту', async () => {
  const shutdown = createShutdown({
    server: { close() {} },
    pool: {
      end() {
        assert.fail('HTTP ещё не закрыт');
      },
    },
    logger: {
      info() {
        assert.fail('успех не подтверждён');
      },
    },
    timeoutMs: 20,
  });
  await assert.rejects(() => shutdown('SIGTERM'), /тайм-аут/);
});
