// Compatibility facade for existing page imports. Shared runtime adapters live outside pages.
export {
  offlinePrototype,
  embeddedPrototype,
  readMobileRoute,
  replaceFrameRoute,
  readMobileSearch,
  mobileStorage,
  mobileAsset,
  preloadMobileIcons,
} from '../runtime/mobile-prototype-runtime.js';
