export function withRefreshLock(task) {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('miyora-refresh', task);
  }
  return task();
}
