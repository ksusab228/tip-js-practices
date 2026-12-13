import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

for (const [name, path, ping, status, expected] of [
  ['live не обращается к БД', '/health/live', () => assert.fail('ping'), 200, { status: 'ok' }],
  [
    'ready подтверждает соединение',
    '/health/ready',
    async () => true,
    200,
    { status: 'ready', version: '1.0.0' },
  ],
  [
    'ready сообщает безопасную ошибку',
    '/health/ready',
    async () => {
      throw new Error('Внутренние сведения');
    },
    503,
    { status: 'not_ready', version: '1.0.0' },
  ],
  [
    'ready учитывает отрицательный ping',
    '/health/ready',
    async () => false,
    503,
    { status: 'not_ready', version: '1.0.0' },
  ],
]) {
  test(name, async () => {
    const running = await startServer(createApp({ store: { ping }, releaseVersion: '1.0.0' }));
    try {
      const result = await request(running.origin, path);
      assert.equal(result.response.status, status);
      assert.deepEqual(result.body, expected);
    } finally {
      await running.close();
    }
  });
}
