// Route-specific direction rules remain in pages; shared helpers live in runtime.
export {
  rubberBand,
  swipeTarget,
  resolveMotion,
  captureScrollPositions,
  restoreScrollPositions,
} from '../runtime/mobile-motion.js';

export const managementRoutes = ['query', 'mine', 'my-ratings', 'ratings', 'rating-ops', 'bank-application'];
const portalRoots = ['workspace-home', 'workspace-tasks', 'workspace-account'];
const scene = route => route.split('?')[0];
export function routeMotion(from, to, returning = false) {
  from = scene(from); to = scene(to);
  if (from === to) return 'fade';
  if (portalRoots.includes(from) && portalRoots.includes(to)) return 'fade';
  if (managementRoutes.includes(from) && managementRoutes.includes(to)) return managementRoutes.indexOf(to) > managementRoutes.indexOf(from) ? 'tab-next' : 'tab-prev';
  if (to === 'portal' && ['register-supplier', 'supplier-registration-result'].includes(from)) return 'back';
  if (returning || managementRoutes.includes(to) || portalRoots.includes(to) || (/^(detail|workspace-info)/.test(to) && /edit|bank|permission|workspace-changes/.test(from))) return 'back';
  return 'forward';
}
