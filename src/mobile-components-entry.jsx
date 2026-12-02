import React from 'react';
import { createRoot } from 'react-dom/client';
import MobileComponentCatalog from './components/mobile/catalog.jsx';
import { InteractionProvider } from './pages/mobile-interaction.jsx';
import { AccountSecurityForm } from './components/mobile/account-security-form.jsx';
import { useAccountSecurityController } from './pages/mobile-account.jsx';
import { PricingLineEditor } from './components/mobile/pricing-line-editor.jsx';
import { usePricingLineEditorController } from './pages/mobile-portal-pricing.jsx';

function AccountSecurityExample(props) {
  const form = useAccountSecurityController(props);
  return <AccountSecurityForm {...form} />;
}

function PricingLineEditorExample(props) {
  const editor = usePricingLineEditorController(props);
  return <PricingLineEditor {...editor} />;
}

createRoot(document.getElementById('root')).render(
  <InteractionProvider>
    <MobileComponentCatalog AccountSecurityExample={AccountSecurityExample} PricingLineEditorExample={PricingLineEditorExample} />
  </InteractionProvider>,
);
