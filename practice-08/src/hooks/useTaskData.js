import { useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);
  const active = useRef(false);
  const mutation = useRef(null);
  const { q, completed, priority, categoryId } = filters;

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      mutation.current?.abort();
      mutation.current = null;
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    setStatus('loading');
    setError(null);
    async function load() {
      try {
        const result = await api.loadInitialData({ q, completed, priority, categoryId }, { signal: request.signal });
        if (request.signal.aborted) return;
        setSnapshot(result);
        setStatus('ready');
      } catch (cause) {
        if (request.signal.aborted || cause?.kind === 'aborted') return;
        setError(cause);
        setStatus('error');
      }
    }
    void load();
    return () => request.abort();
  }, [api, q, completed, priority, categoryId, revision]);

  function refresh() {
    setRevision((current) => current + 1);
  }

  async function mutate(action) {
    if (!active.current || mutation.current) return false;
    const request = new AbortController();
    mutation.current = request;
    setMutationError(null);
    setPending(true);
    try {
      await action({ signal: request.signal });
      if (request.signal.aborted) return false;
      refresh();
      return true;
    } catch (cause) {
      if (!request.signal.aborted && cause?.kind !== 'aborted') setMutationError(cause);
      return false;
    } finally {
      if (mutation.current === request) {
        mutation.current = null;
        setPending(false);
      }
    }
  }

  return {
    snapshot, status, error, mutationError, pending, refresh,
    saveTask: (id, value) => mutate((options) => id === null
      ? api.createTask(value, options) : api.updateTask(id, value, options)),
    toggleTask: (task) => mutate((options) => api.setTaskCompleted(task.id, !task.completed, options)),
    deleteTask: (id) => mutate((options) => api.deleteTask(id, options)),
    resetData: () => mutate((options) => api.resetDemoData(options)),
  };
}
