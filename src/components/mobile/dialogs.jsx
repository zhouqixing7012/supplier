import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { useBackLayer } from '../../runtime/mobile-interaction-context.js';
import { reducedMotion, runMotion, useOverlayExit } from '../../runtime/mobile-motion.jsx';
import { rubberBand } from '../../runtime/mobile-motion.js';

export function Overlay({ children, label = '选择', onClose: closeOriginal, sheet = false }) {
  const onClose = () => runMotion(closeOriginal, 'sheet-close');
  const ref = useRef(null);
  const overlayRef = useRef(null);
  useOverlayExit(ref);
  useBackLayer(true, onClose);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const targets = () => [...ref.current.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length > 0);
    const first = ref.current.querySelector('[data-initial-focus]') || targets()[0];
    (first || ref.current).focus({ preventScroll: true });
    const onKey = e => {
      if (ref.current.closest('[inert]')) return;
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab') { const items = targets(); const first = items[0], last = items.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = oldOverflow; previous?.focus(); };
  }, []);

  // 底部抽屉支持下滑手势与动量关闭（velocity > 0.11），上拉提供渐进阻尼。
  useEffect(() => {
    if (!sheet) return;
    const panel = ref.current;
    const backdrop = overlayRef.current;
    if (!panel || !backdrop) return;
    let drag = null;
    let bounce = null;

    const resetStyle = () => {
      delete panel.dataset.dragging;
      panel.style.transform = '';
      backdrop.style.backgroundColor = '';
    };

    const findScrollable = target => {
      let el = target instanceof Element ? target : null;
      while (el && el !== panel) {
        if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
          return el;
        }
        el = el.parentElement;
      }
      return null;
    };

    const onPointerDown = event => {
      if (drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
      if (event.target.closest('input, textarea, select, [data-no-swipe]')) return;
      const inHandle = !!event.target.closest('.m-sheet-handle, .m-picker-title');
      const scrollable = inHandle ? null : findScrollable(event.target);
      if (scrollable && scrollable.scrollTop > 0) return;
      bounce?.cancel();
      bounce = null;
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: performance.now(),
        active: false,
        offset: 0,
        inHandle,
        scrollable,
      };
    };

    const onPointerMove = event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.active) {
        if (Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy)) { drag = null; return; }
        if (dy < 0 && !drag.inHandle) { drag = null; return; }
        if (drag.scrollable && drag.scrollable.scrollTop > 0) { drag = null; return; }
        drag.active = true;
        panel.dataset.dragging = 'true';
        try { panel.setPointerCapture(event.pointerId); } catch {}
      }
      const offset = dy >= 0 ? dy : rubberBand(dy, 28);
      drag.offset = offset;
      panel.style.transform = `translateY(${offset}px)`;
      if (offset > 0) {
        const height = Math.max(panel.offsetHeight, 240);
        const progress = Math.min(offset / height, 1);
        backdrop.style.backgroundColor = `rgba(0, 0, 0, ${(0.6 * (1 - progress * 0.7)).toFixed(3)})`;
      }
    };

    const finishDrag = event => {
      if (!drag || event.pointerId !== drag.id) return;
      const current = drag;
      drag = null;
      try { if (panel.hasPointerCapture(event.pointerId)) panel.releasePointerCapture(event.pointerId); } catch {}
      if (!current.active) return;

      const elapsed = Math.max(1, performance.now() - current.startTime);
      const velocity = current.offset / elapsed;
      const threshold = Math.min(120, Math.max(panel.offsetHeight * 0.25, 64));
      if (current.offset >= threshold || velocity > 0.11) {
        resetStyle();
        closeRef.current();
        return;
      }

      backdrop.style.backgroundColor = '';
      if (!reducedMotion() && panel.animate) {
        bounce = panel.animate(
          [{ transform: `translateY(${current.offset}px)` }, { transform: 'translateY(0)' }],
          { duration: 200, easing: 'cubic-bezier(.32,.72,0,1)' }
        );
        bounce.onfinish = () => { bounce = null; resetStyle(); };
      } else {
        resetStyle();
      }
    };

    panel.addEventListener('pointerdown', onPointerDown);
    panel.addEventListener('pointermove', onPointerMove);
    panel.addEventListener('pointerup', finishDrag);
    panel.addEventListener('pointercancel', finishDrag);
    return () => {
      bounce?.cancel();
      panel.removeEventListener('pointerdown', onPointerDown);
      panel.removeEventListener('pointermove', onPointerMove);
      panel.removeEventListener('pointerup', finishDrag);
      panel.removeEventListener('pointercancel', finishDrag);
    };
  }, [sheet]);

  const overlay = (
    <div ref={overlayRef} className="m-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} className={sheet ? 'm-sheet' : 'm-dialog'} role="dialog" aria-modal="true" aria-label={label}>
        {sheet && <div className="m-sheet-handle" aria-hidden="true" />}
        {children}
      </div>
    </div>
  );
  const host = document.querySelector('#root .mobile-page');
  return host ? createPortal(overlay, host) : overlay;
}

export function Confirm({ text, onCancel: cancelOriginal, onConfirm: confirmOriginal, cancelLabel = '取消', confirmLabel = '确认', danger = false, unsaved = false, title, className = '' }) {
  const onCancel = () => runMotion(cancelOriginal, 'sheet-close');
  const onConfirm = () => runMotion(confirmOriginal, 'record');
  const heading = title || (unsaved ? '离开编辑？' : '提示');
  const primaryCancel = unsaved;
  return <Overlay label={heading} onClose={onCancel}><div className={'m-decision-confirm ' + className}><h2>{heading}</h2><p>{text}</p><div className="m-decision-actions">
    <button type="button" className="m-discard-button" data-initial-focus={danger ? true : undefined} onClick={primaryCancel ? onConfirm : onCancel}>{primaryCancel ? confirmLabel : cancelLabel}</button>
    <button type="button" className={'m-continue-button' + (danger ? ' m-action-danger' : '')} data-initial-focus={primaryCancel || !danger ? true : undefined} onClick={primaryCancel ? onCancel : onConfirm}>{primaryCancel ? cancelLabel : confirmLabel}</button>
  </div></div></Overlay>;
}

export function PickerHeading({ title }) {
  return <div className="m-picker-title m-common-picker-heading"><strong>{title}</strong></div>;
}

export function SelectionMark({ selected }) {
  return <span className="m-option-radio" data-selected={selected || undefined} aria-hidden="true">{selected && <Check />}</span>;
}

export function ActionSheet({ title, onClose, children }) {
  return <Overlay sheet label={title} onClose={onClose}>
    <div className="m-action-sheet">
      <PickerHeading title={title} />
      {children}
    </div>
  </Overlay>;
}
