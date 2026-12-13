import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const env = { DATABASE_URL: 'postgresql://example' };
test('читает адрес и отклоняет пробелы или слишком длинный адрес', () => {
  assert.equal(readConfig({ ...env, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const API_HOST of ['', ' ', 'a b', 'a'.repeat(256)]) {
    assert.throws(() => readConfig({ ...env, API_HOST }), /API_HOST/);
  }
});
test('применяет безопасные значения по умолчанию', () => {
  const config = readConfig(env);
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');
});
test('отклоняет неизвестную среду, уровень и версию', () => {
  for (const [key, value] of [
    ['NODE_ENV', 'stage'],
    ['LOG_LEVEL', 'trace'],
    ['RELEASE_VERSION', '1 0'],
    ['RELEASE_VERSION', 'x'.repeat(65)],
  ]) {
    assert.throws(() => readConfig({ ...env, [key]: value }), new RegExp(key));
  }
});
test('production запрещает учебный сброс', () => {
  assert.throws(
    () => readConfig({ ...env, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
  assert.equal(readConfig({ ...env, NODE_ENV: 'production' }).enableDebugReset, false);
});
