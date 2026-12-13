import { randomUUID } from 'node:crypto';

const ranks = { debug: 0, info: 1, warn: 2, error: 3 };
const secrets = new Set(['password', 'authorization', 'cookie', 'connectionstring']);
const requestIdPattern = /^[A-Za-z0-9._-]{1,64}$/;

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date(),
} = {}) {
  if (!Object.hasOwn(ranks, level)) {
    throw new TypeError('Неизвестный уровень логирования.');
  }
  function log(entryLevel, event, fields = {}) {
    if (ranks[entryLevel] < ranks[level]) {
      return;
    }
    const record = {
      ...fields,
      timestamp: new Date(clock()).toISOString(),
      level: entryLevel,
      event,
    };
    const line =
      JSON.stringify(record, (key, value) =>
        secrets.has(key.toLowerCase()) ? '[REDACTED]' : value,
      ) + '\n';
    if (typeof output === 'function') {
      output(line);
    } else {
      output.write(line);
    }
  }
  return {
    debug: (event, fields) => log('debug', event, fields),
    info: (event, fields) => log('info', event, fields),
    warn: (event, fields) => log('warn', event, fields),
    error: (event, fields) => log('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const incoming = req.headers['x-request-id'];
    const requestId =
      typeof incoming === 'string' && requestIdPattern.test(incoming)
        ? incoming
        : createRequestId();
    const started = clock();
    const path = req.originalUrl.split('?')[0];
    res.setHeader('X-Request-Id', requestId);
    res.once('finish', () => {
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Math.max(0, clock() - started),
      });
    });
    next();
  };
}
