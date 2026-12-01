// Shared gesture and transition helpers; page-specific route direction stays in pages.
export function swipeTarget(active, count, dx, dy, elapsed) {
  if (elapsed > 900 || Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.6) return active;
  return Math.max(0, Math.min(count - 1, active + (dx < 0 ? 1 : -1)));
}

// 嵌套操作中，页面方向优先于关闭弹层和记录反馈。
export function resolveMotion(current, next) {
  if (current.startsWith('swipe-') && next === current.replace('swipe-', 'tab-')) return current;
  const navigation = kind => ['forward', 'back', 'tab-next', 'tab-prev', 'swipe-next', 'swipe-prev'].includes(kind);
  return navigation(current) && !navigation(next) ? current : next;
}
export function captureScrollPositions(source, copy) {
  const positions = [];
  const visit = (original, clone) => {
    if (original.scrollTop || original.scrollLeft) positions.push({ node: clone, top: original.scrollTop, left: original.scrollLeft });
    [...original.children].forEach((child, index) => { if (clone.children[index]) visit(child, clone.children[index]); });
  };
  visit(source, copy);
  return positions;
}
export function restoreScrollPositions(positions) {
  positions.forEach(({ node, top, left }) => { if (node.isConnected) { node.scrollTop = top; node.scrollLeft = left; } });
}
