// Uploaded work files live in the browser's IndexedDB (big files fit; localStorage would fill up at ~5 MB).
// ponytail: this is per browser. A real build uploads to shared file storage (e.g. Supabase Storage) instead.
const db = new Promise((res, rej) => {
  const r = indexedDB.open('ab357-files', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('f');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const run = (mode, fn) => db.then((d) => new Promise((res, rej) => {
  const t = d.transaction('f', mode), q = fn(t.objectStore('f'));
  t.oncomplete = () => res(q.result);
  t.onerror = t.onabort = () => rej(t.error);
}));
export const putFile = (key, blob) => run('readwrite', (s) => s.put(blob, key));
export const getFile = (key) => run('readonly', (s) => s.get(key));
export const clearFiles = () => run('readwrite', (s) => s.clear());
