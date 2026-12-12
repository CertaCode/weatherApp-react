// A small in-memory cache. It is empty again after every server restart.
// `ttlFor(value)` says how many milliseconds a loaded value stays usable.
export function createCache({ ttlFor, maxEntries = 100 }) {
  const entries = new Map();

  return {
    // Returns the cached value for `key`, or calls `load()` to get it.
    // The promise itself is stored, so simultaneous requests share one load.
    get(key, load) {
      const cached = entries.get(key);
      if (cached && Date.now() < cached.expiresAt) {
        console.log(`cache hit: ${key}`);
        return cached.promise;
      }
      console.log(`cache miss: ${key}`);

      const entry = { expiresAt: Infinity }; // still loading
      entry.promise = load().then(
        (value) => {
          entry.expiresAt = Date.now() + ttlFor(value);
          return value;
        },
        (err) => {
          if (entries.get(key) === entry) entries.delete(key); // errors are not cached
          throw err;
        },
      );

      // A Map keeps insertion order, so the first key is always the oldest.
      entries.delete(key);
      entries.set(key, entry);
      if (entries.size > maxEntries) entries.delete(entries.keys().next().value);

      return entry.promise;
    },
  };
}
