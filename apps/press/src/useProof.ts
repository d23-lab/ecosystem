import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { paginate } from './pagination';
import { impose } from './imposition';
import { arrange } from './sheets';
import type { Layout, Project } from './model';

export function useProof(snapshot: () => Project, size: Layout['size']) {
  const [production, setProduction] = useState(false);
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
  const overflow = production && size === 'Mini' && count > 8;
  const plan = useMemo(
    () => (production && count && !overflow ? impose(count, size) : null),
    [production, count, size, overflow],
  );
  const printable = !!count && !overflow;
  const error = result.id === revision ? result.error : '';
  const status = count
    ? 'Preview ready'
    : error || (manual && requested !== revision ? 'Preview out of date' : 'Reflowing pages…');
  useLayoutEffect(() => {
    const doc = frame.current?.contentDocument;
    if (!doc || !printable || result.id !== current.current) return;
    const restore = plan ? arrange(doc, plan) : undefined;
    doc.documentElement.setAttribute('data-current', String(result.id));
    return () => {
      doc.documentElement.removeAttribute('data-current');
      restore?.();
    };
  }, [plan, printable, result.id]);
  useEffect(() => {
    const iframe = frame.current;
    const doc = iframe?.contentDocument;
    const page = doc?.querySelector<HTMLElement>(plan ? '.press-side' : '.pagedjs_page');
    if (!count || !iframe || !doc || !page) return;
    // Scale only the completed proof on narrow screens. Leave print in physical units.
    const fit = () => {
      const ratio = (iframe.clientWidth - 16) / page.offsetWidth;
      const scale = plan || window.matchMedia('(max-width: 650px)').matches ? Math.min(1, ratio) : 1;
      doc.documentElement.style.setProperty('--proof-scale', String(scale));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(iframe);
    return () => observer.disconnect();
  }, [count, result.id, plan]);
  function refresh() {
    invalidate();
    request(current.current);
  }
  function print() {
    if (!printable || result.id !== current.current) return;
    const win = frame.current?.contentWindow;
    win?.focus();
    if (result.id === current.current) win?.print();
  }
  return {
    frame,
    count,
    production,
    setProduction,
    plan,
    overflow,
    printable,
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
