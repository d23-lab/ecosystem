import { useEffect, useRef, useState } from 'react';
import { encode, failure, type FileState, type Session } from './recovery';
import type { Project } from './model';

export function useRecovery(session: Session, snapshot: () => Project) {
  const [message, setMessage] = useState(
    session.warning ?? (session.project ? 'Local copy restored' : 'No local edits yet'),
  );
  const [error, setError] = useState(Boolean(session.warning));
  const [exported, setExported] = useState<FileState | undefined>(
    session.project ? (session.exported ?? null) : undefined,
  );
  const fileState = useRef(session.exported ?? null);
  const pending = useRef(false);
  const writing = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  // At most one write and one coalesced pending revision, even during long edits.
  async function flush(encoded?: string) {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (!pending.current || writing.current || !session.write) return;
    writing.current = true;
    pending.current = false;
    try {
      await session.write(encoded ?? encode(snapshot()), fileState.current);
      if (!pending.current) {
        setMessage('Saved locally');
        setError(false);
      }
    } catch (reason) {
      setError(true);
      setMessage(failure(reason));
      if (!pending.current) {
        pending.current = true;
        writing.current = false;
        return;
      }
    }
    writing.current = false;
    if (pending.current) void flush();
  }

  function changed(hasFile: FileState = null) {
    fileState.current = hasFile;
    setExported(hasFile);
    pending.current = true;
    if (!session.write) return;
    setMessage('Saving locally…');
    setError(false);
    if (!timer.current) timer.current = window.setTimeout(flush, 450);
  }

  useEffect(() => {
    const savePending = () => void flush();
    const hide = () => {
      if (document.hidden) void flush();
    };
    const leave = (e: BeforeUnloadEvent) => {
      // Requesting a download does not tell us whether the user kept the file.
      if ((pending.current || writing.current) && fileState.current !== 'opened') {
        void flush();
        e.preventDefault();
        e.returnValue = true;
      }
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', savePending);
    window.addEventListener('beforeunload', leave);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', savePending);
      window.removeEventListener('beforeunload', leave);
    };
  }, []);
  return { changed, message, error, exported, flush };
}
