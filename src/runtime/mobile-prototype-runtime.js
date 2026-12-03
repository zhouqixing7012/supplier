const inBrowser = typeof window !== 'undefined';
export const offlinePrototype = inBrowser && typeof window.__SUPPLIER_FRAME_DOCUMENT__ === 'function';
export const embeddedPrototype = inBrowser && (
  typeof window.__SUPPLIER_FRAME_ROUTE__ === 'string' || new URLSearchParams(location.search).has('prototype-node')
);

const routeFromLocation = () => decodeURIComponent(location.hash.replace(/^#\/(?:mobile\/?)?/, '')) || 'query';
let frameRoute = embeddedPrototype ? (window.__SUPPLIER_FRAME_ROUTE__ ?? routeFromLocation()) : '';

export function readMobileRoute() {
  return embeddedPrototype ? frameRoute : offlinePrototype ? 'page-map' : routeFromLocation();
}

export function replaceFrameRoute(route) {
  frameRoute = route;
}

export function readMobileSearch() {
  return readMobileRoute().split('?')[1] || '';
}

const savedValues = new Map();
const frameStorage = {
  getItem: key => savedValues.get(key) ?? null,
  setItem: (key, value) => { savedValues.set(key, String(value)); },
  removeItem: key => { savedValues.delete(key); },
};

export function mobileStorage() {
  return embeddedPrototype ? frameStorage : localStorage;
}

export function mobileAsset(path) {
  const bundled = inBrowser && window.__SUPPLIER_MOBILE_ASSETS__?.[path];
  return bundled || (import.meta.env?.BASE_URL ?? '/') + path;
}

const PRELOAD_ICON_ASSETS = [
  'mobile-assets/workbench/search.svg',
  'mobile-assets/workbench/search-clear.svg',
  'mobile-assets/workbench/filter.svg',
  'mobile-assets/workbench/filter-active.svg',
  'mobile-assets/workbench/supplier-batch-select.svg',
  'mobile-assets/workbench/supplier-batch-cancel.svg',
  'mobile-assets/workbench/attachment-link.svg',
  'mobile-assets/workbench/file.svg',
  'mobile-assets/workbench/date-range-expand.svg',
  'mobile-assets/workbench/date-range-separator.svg',
  'mobile-assets/workbench/empty-clip.svg',
  'mobile-assets/workbench/empty-decoration.svg',
  'mobile-assets/workbench/empty-detail.png',
  'mobile-assets/workbench/empty-dots.svg',
  'mobile-assets/workbench/empty-mask.svg',
  'mobile-assets/workbench/empty-warning.svg',
  'mobile-assets/supplier-portal/identity-building.svg',
  'mobile-assets/supplier-portal/identity-glow.svg',
  'mobile-assets/supplier-portal/information.svg',
  'mobile-assets/supplier-portal/quote-pending.svg',
  'mobile-assets/supplier-portal/quote-handled.svg',
  'mobile-assets/supplier-portal/tax-pending.svg',
  'mobile-assets/supplier-portal/tax-handled.svg',
  'mobile-assets/supplier-portal/email.svg',
  'mobile-assets/supplier-portal/password.svg',
  'mobile-assets/supplier-portal/upload-help.svg',
  'sohu-logo.png',
];

let iconsPreloaded = false;
export function preloadMobileIcons() {
  if (!inBrowser || iconsPreloaded || offlinePrototype || embeddedPrototype) return;
  iconsPreloaded = true;
  const run = () => {
    for (const asset of PRELOAD_ICON_ASSETS) {
      const img = new Image();
      img.decoding = 'async';
      img.src = mobileAsset(asset);
    }
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 1200 });
  } else {
    window.setTimeout(run, 180);
  }
}
