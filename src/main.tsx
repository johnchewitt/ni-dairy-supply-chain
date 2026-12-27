import '@fontsource/sora/600.css';
import '@fontsource/sora/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@esri/calcite-components/main.css';
import '@arcgis/core/assets/esri/themes/dark/main.css';
import './theme/tokens.css';
import './theme/calcite-overrides.css';
import './app/app.css';

import '@esri/calcite-components/components/calcite-action';
import '@esri/calcite-components/components/calcite-action-bar';
import '@esri/calcite-components/components/calcite-button';
import '@esri/calcite-components/components/calcite-checkbox';
import '@esri/calcite-components/components/calcite-input-text';
import '@esri/calcite-components/components/calcite-label';
import '@esri/calcite-components/components/calcite-option';
import '@esri/calcite-components/components/calcite-option-group';
import '@esri/calcite-components/components/calcite-select';
import '@esri/calcite-components/components/calcite-dropdown';
import '@esri/calcite-components/components/calcite-dropdown-group';
import '@esri/calcite-components/components/calcite-dropdown-item';
import '@esri/calcite-components/components/calcite-loader';
import { setAssetPath } from '@esri/calcite-components';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ErrorBoundary } from './components/common/ErrorBoundary';

setAssetPath(new URL('./calcite/', document.baseURI).href);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary label="The application">
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
