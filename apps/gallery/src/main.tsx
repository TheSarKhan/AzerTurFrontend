import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider, UiProvider } from '@aztrip/ui';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UiProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </UiProvider>
  </StrictMode>,
);
