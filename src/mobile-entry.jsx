import React from 'react';
import { createRoot } from 'react-dom/client';
import MobileSupplier from './pages/mobile-supplier.jsx';
import { preloadMobileIcons } from './runtime/mobile-prototype-runtime.js';

createRoot(document.getElementById('root')).render(<MobileSupplier />);
preloadMobileIcons();
