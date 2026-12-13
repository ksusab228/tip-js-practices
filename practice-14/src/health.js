import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion }) {
  const router = Router();
  router.get('/live', (req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (req, res) => {
    let ready = false;
    try {
      ready = (await store.ping()) === true;
    } catch {
      // Readiness does not expose driver errors.
    }
    res
      .status(ready ? 200 : 503)
      .json({ status: ready ? 'ready' : 'not_ready', version: releaseVersion });
  });
  return router;
}
