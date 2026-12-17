import { parseProject, type Project } from './model';

export const MAX_PROJECT = 30_000_000;
export function encode(project: Project) {
  const json = JSON.stringify(project);
  if (json.length > MAX_PROJECT || (json.length > MAX_PROJECT / 3 && new Blob([json]).size > MAX_PROJECT))
    throw Error('Project exceeds 30 MB. Reduce embedded images or split the manuscript before saving.');
  return json;
}

export function failure(error: unknown) {
  if (error instanceof DOMException && error.name === 'QuotaExceededError')
    return 'Browser storage is full. Export a project file now.';
  return error instanceof Error && /^(Project exceeds|Another tab changed)/.test(error.message)
    ? error.message
    : 'Local recovery unavailable. Export a project file to keep your work.';
}

export type FileState = 'opened' | 'requested' | null;
export type Session = {
  project?: Project;
  exported?: FileState;
  warning?: string;
  write?: (json: string, exported: FileState) => Promise<void>;
};

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('d23-press', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('session');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function recover(): Promise<Session> {
  try {
    const db = await open();
    db.onversionchange = () => db.close();
    const saved = await new Promise<{ json: string; exported: FileState; version: number } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction('session');
        const read = tx.objectStore('session').get('last');
        tx.oncomplete = () => resolve(read.result);
        tx.onabort = () => reject(tx.error);
      },
    );
    const project = saved && parseProject(saved.json);
    // Compare the revision and write both keys in one transaction. A second tab
    // must not silently overwrite another tab's more recent recovery point.
    let version = saved?.version ?? 0;
    return {
      project,
      exported: saved?.exported === 'opened' || saved?.exported === 'requested' ? saved.exported : null,
      write(json, exported) {
        return new Promise<void>((resolve, reject) => {
          const tx = db.transaction('session', 'readwrite');
          const store = tx.objectStore('session');
          const current = store.get('version');
          current.onsuccess = () => {
            if ((current.result ?? 0) !== version) {
              reject(new Error('Another tab changed the local copy. Export this tab before reloading.'));
              tx.abort();
              return;
            }
            try {
              store.put({ json, exported, version: version + 1 }, 'last');
              store.put(version + 1, 'version');
            } catch (reason) {
              reject(reason);
              tx.abort();
            }
          };
          tx.oncomplete = () => {
            version++;
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        });
      },
    };
  } catch (error) {
    // Never initialise over an unreadable or unsupported session.
    return { warning: failure(error) };
  }
}
