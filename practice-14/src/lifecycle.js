export function createShutdown({ server, pool, logger, timeoutMs = 10000 }) {
  let pending;
  async function close(signal) {
    await new Promise((resolve, reject) => {
      server.close((error) =>
        error && error.code !== 'ERR_SERVER_NOT_RUNNING' ? reject(error) : resolve(),
      );
    });
    await pool.end();
    logger.info('shutdown_complete', { signal });
  }

  return function shutdown(signal) {
    if (pending) {
      return pending;
    }
    let timer;
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Истёк тайм-аут завершения.')), timeoutMs);
    });
    pending = Promise.race([close(signal), timeout]).finally(() => clearTimeout(timer));
    return pending;
  };
}
