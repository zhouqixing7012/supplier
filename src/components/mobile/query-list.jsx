import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { rubberBand } from '../../runtime/mobile-motion.js';

const pageSize = 20;
const pullThreshold = 64;
const interactive = 'input, textarea, select, button, a, label, [role="dialog"], [data-no-swipe]';

export function QueryList({ records, queryKey, header, view, enabled = true, children }) {
  const [limit, setLimit] = useState(() => view?.queryKey === queryKey ? view?.limit ?? pageSize : pageSize);
  const [phase, setPhase] = useState('');
  const [pullStage, setPullStage] = useState('');
  const list = useRef(null);
  const tail = useRef(null);
  const refreshBar = useRef(null);
  const pullOffset = useRef(0);
  const cancelUpdate = useRef(null);
  const lastQuery = useRef(queryKey);
  const currentLimit = lastQuery.current === queryKey ? limit : pageSize;
  const hasMore = enabled && currentLimit < records.length;

  useLayoutEffect(() => {
    setPhase('');
    setPullStage('');
    pullOffset.current = 0;
    if (lastQuery.current !== queryKey) {
      lastQuery.current = queryKey;
      setLimit(pageSize);
      if (enabled) window.scrollTo(0, 0);
    }
    return () => {
      cancelUpdate.current?.();
      cancelUpdate.current = null;
    };
  }, [queryKey, enabled]);

  useLayoutEffect(() => {
    const bar = refreshBar.current;
    if (!bar) return;
    if (phase === 'refresh') {
      bar.style.height = '44px';
      bar.style.opacity = '1';
    } else if (pullStage) {
      bar.style.height = `${pullOffset.current}px`;
      bar.style.opacity = String(Math.min(1, pullOffset.current / 36));
    }
  }, [pullStage, phase]);

  useEffect(() => {
    if (enabled && view) Object.assign(view, { queryKey, limit: currentLimit });
  }, [view, queryKey, currentLimit, enabled]);

  const update = useCallback(mode => {
    if (cancelUpdate.current || (mode === 'more' && !hasMore) || list.current?.closest('[inert]')) return;
    setPhase(mode);
    const finish = () => {
      cancelUpdate.current = null;
      setLimit(old => mode === 'refresh' ? pageSize : old + pageSize);
      setPhase('');
    };
    if (mode === 'refresh') {
      // 本地演示数据没有网络等待，短暂显示刷新反馈。
      const timer = setTimeout(finish, 320);
      cancelUpdate.current = () => clearTimeout(timer);
      return;
    }
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(finish);
    });
    cancelUpdate.current = () => cancelAnimationFrame(frame);
  }, [hasMore]);

  useEffect(() => {
    if (!hasMore || !tail.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) update('more');
    }, { threshold: 1 });
    observer.observe(tail.current);
    return () => observer.disconnect();
  }, [hasMore, currentLimit, update]);

  useEffect(() => {
    const node = list.current;
    if (!enabled || !node) return;
    let start = null;
    let distance = 0;
    let stage = '';
    const atTop = () => window.scrollY <= 1;
    const setStage = next => {
      if (stage !== next) {
        stage = next;
        setPullStage(next);
      }
    };
    const cancel = () => {
      start = null;
      distance = 0;
      pullOffset.current = 0;
      setStage('');
    };
    const begin = event => {
      if (event.touches.length !== 1) return cancel();
      if (cancelUpdate.current || !atTop()) return;
      const point = event.touches[0];
      const target = event.isTrusted ? document.elementFromPoint(point.clientX, point.clientY) || event.target : event.target;
      if (!node.contains(target) || target.closest(interactive)) return;
      const bounds = node.getBoundingClientRect();
      if (point.clientX < bounds.left + 24 || point.clientX > bounds.right - 24) return;
      start = { x: point.clientX, y: point.clientY };
    };
    const move = event => {
      if (!start) return;
      if (event.touches.length !== 1 || !atTop()) return cancel();
      const point = event.touches[0];
      const dx = Math.abs(point.clientX - start.x);
      const dy = point.clientY - start.y;
      if (dy < -8 || (dx > 10 && dx >= Math.abs(dy))) return cancel();
      if (dy < 8 || dy < dx * 1.25) {
        if (distance) {
          distance = 0;
          pullOffset.current = 0;
          setStage('');
        }
        return;
      }
      if (event.cancelable) event.preventDefault();
      distance = dy;
      const damped = rubberBand(dy, 64);
      pullOffset.current = damped;
      setStage(dy >= pullThreshold ? 'ready' : 'pulling');
      if (refreshBar.current) {
        refreshBar.current.style.height = `${damped}px`;
        refreshBar.current.style.opacity = String(Math.min(1, damped / 36));
      }
    };
    const end = () => {
      if (start && atTop() && distance >= pullThreshold) update('refresh');
      cancel();
    };
    node.addEventListener('touchstart', begin, { passive: true });
    node.addEventListener('touchmove', move, { passive: false });
    node.addEventListener('touchend', end);
    node.addEventListener('touchcancel', cancel);
    return () => {
      node.removeEventListener('touchstart', begin);
      node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', end);
      node.removeEventListener('touchcancel', cancel);
    };
  }, [enabled, update]);

  if (!enabled) return <>{header}{children(records)}</>;
  const refreshing = phase === 'refresh';
  const refreshLabel = refreshing ? '正在刷新…' : pullStage === 'ready' ? '松开刷新' : '下拉刷新';
  return <>
    {header}
    <div className="m-query-list" ref={list}>
      {(pullStage || refreshing) && <div ref={refreshBar} className="m-list-refresh" role="status"
        style={{ height: refreshing ? 44 : pullOffset.current }}>
        {refreshing && <LoaderCircle className="m-list-refresh-spinner" size={16} aria-hidden="true" />}
        <span>{refreshLabel}</span>
      </div>}
      {children(records.slice(0, currentLimit))}
      {hasMore && <div className="m-list-more" ref={tail}>
        <button type="button" disabled={!!phase} onClick={() => update('more')}>{phase === 'more' ? '加载中…' : '加载更多'}</button>
      </div>}
      {!hasMore && currentLimit > pageSize && records.length > 0 && <p className="m-list-end" role="status">已加载全部</p>}
    </div>
  </>;
}
