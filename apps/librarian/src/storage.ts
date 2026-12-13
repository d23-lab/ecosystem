import { backup, migrate, snapshot, type RecordData } from '@d23/library-core/private';
import seed from '../../library/data/catalogue.json';
let revision = 0;
let db: IDBDatabase;
export async function open() {
  db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('d23-librarian', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('library');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return new Promise<RecordData[]>((resolve, reject) => {
    const request = db.transaction('library').objectStore('library').get('current');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      try {
        if (!request.result) return resolve(migrate(seed));
        revision = request.result.revision;
        resolve(backup.parse(request.result.data).records);
      } catch (e) {
        reject(e);
      }
    };
  });
}
export async function save(records: RecordData[]) {
  const data = snapshot(records);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('library', 'readwrite');
    const store = tx.objectStore('library'),
      read = store.get('current');
    read.onsuccess = () => {
      if ((read.result?.revision ?? 0) !== revision) {
        tx.abort();
        return;
      }
      store.put({ revision: revision + 1, data }, 'current');
    };
    tx.oncomplete = () => {
      revision++;
      resolve();
    };
    tx.onabort = () => reject(Error('Save failed. Check storage or reload after changes in another tab.'));
  });
}
