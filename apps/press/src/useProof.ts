import { useEffect, useRef, useState } from 'react';
import { paginate } from './pagination';
import type { Project } from './model';

export function useProof(snapshot: () => Project) {
  const frame = useRef<HTMLIFrameElement>(null);
  const current = useRef(0);
  const [revision, setRevision] = useState(0);
  const [manual, setManual] = useState(false);
  const [requested, request] = useState(0);
  const [result, setResult] = useState({ id: -1, count: 0, error: '' });
  const queue = useRef(Promise.resolve());
  function invalidate() {
    frame.current?.contentDocument?.documentElement.removeAttribute('data-current');
    setRevision(++current.current);
  }
  const target = manual ? requested : revision;
  useEffect(() => {
    if (target !== current.current || result.id === target) return;
    const timer = window.setTimeout(
      () => {
        queue.current = queue.current.then(async () => {
          if (
            target !== current.current ||
            !frame.current ||
            frame.current.contentDocument?.documentElement.dataset.current === String(target)
          )
            return;
          try {
            const { html, layout } = snapshot();
            const count = await paginate(frame.current, html, layout);
            if (target === current.current) {
              frame.current.contentDocument?.documentElement.setAttribute('data-current', String(target));
              setResult({ id: target, count, error: '' });
            }
          } catch (e) {
            if (target === current.current)
              setResult({ id: target, count: 0, error: 'Preview failed: ' + String(e) });
          }
        });
      },
      manual ? 0 : 400,
    );
    return () => clearTimeout(timer);
  }, [target, manual]);
  const count = result.id === revision ? result.count : 0;
  const error = result.id === revision ? result.error : '';
  const status = count
    ? 'Preview ready'
    : error || (manual && requested !== revision ? 'Preview out of date' : 'Reflowing pages…');
  useEffect(() => {
    const iframe = frame.current;
    const doc = iframe?.contentDocument;
    const page = doc?.querySelector<HTMLElement>('.pagedjs_page');
    if (!count || !iframe || !doc || !page) return;
    // Scale only the completed proof on narrow screens. Leave print in physical units.
    const fit = () => {
      const ratio = (iframe.clientWidth - 16) / page.offsetWidth;
      const scale = window.matchMedia('(max-width: 650px)').matches ? Math.min(1, ratio) : 1;
      doc.documentElement.style.setProperty('--proof-scale', String(scale));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(iframe);
    return () => observer.disconnect();
  }, [count, result.id]);
  function refresh() {
    invalidate();
    request(current.current);
  }
  function print() {
    if (!count || result.id !== current.current) return;
    const win = frame.current?.contentWindow;
    win?.focus();
    if (result.id === current.current) win?.print();
  }
  return {
    frame,
    count,
    status,
    error,
    manual,
    refresh,
    invalidate,
    print,
    toggle: () => {
      request(current.current);
      setManual(!manual);
    },
  };
}
