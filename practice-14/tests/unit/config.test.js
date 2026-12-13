import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  const config = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(config, {
    host: '127.0.0.1',
    environment: 'development',
    logLevel: 'info',
    releaseVersion: '0.0.0-local',
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует безопасные значения по умолчанию', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.port, 5505);
  assert.equal(config.enableDebugReset, false);
});
const env = { DATABASE_URL: 'postgresql://example' };
test('DATABASE_URL обязателен', () => {
  for (const DATABASE_URL of [undefined, '   ']) {
    assert.throws(() => readConfig({ DATABASE_URL }), /DATABASE_URL/);
  }
});
test('проверяет диапазон и числовой формат порта', () => {
  for (const API_PORT of ['1023', '65536', 'abc', '1.5']) {
    assert.throws(() => readConfig({ ...env, API_PORT }), /API_PORT/);
  }
});
test('вариант 1: неканоническая запись порта отклоняется', () => {
  for (const API_PORT of ['01', '05505', ' 5505', '5505 ']) {
    assert.throws(() => readConfig({ ...env, API_PORT }), /API_PORT/);
  }
  assert.equal(readConfig({ ...env, API_PORT: '5505' }).port, 5505);
});
test('параметр сброса принимает только true и false', () => {
  for (const ENABLE_DEBUG_RESET of ['1', 'TRUE', ' true ', '']) {
    assert.throws(() => readConfig({ ...env, ENABLE_DEBUG_RESET }), /ENABLE_DEBUG_RESET/);
  }
  assert.equal(readConfig({ ...env, ENABLE_DEBUG_RESET: 'false' }).enableDebugReset, false);
});
