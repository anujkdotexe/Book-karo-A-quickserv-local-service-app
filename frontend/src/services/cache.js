// Small in-memory cache for data that rarely changes (categories, public settings, public content).
// api.js clears it after any write that could change that data.
const entries = new Map();
const DEFAULT_TTL_MS = 5 * 60 * 1000;

export const cached = (key, load, ttl = DEFAULT_TTL_MS) => {
  const hit = entries.get(key);
  if (hit && hit.expires > Date.now()) return hit.promise;

  const promise = load();
  entries.set(key, { promise, expires: Date.now() + ttl });
  // Never keep a failure
  promise.catch(() => {
    if (entries.get(key)?.promise === promise) entries.delete(key);
  });
  return promise;
};

export const clearCache = () => entries.clear();
