import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Global safe alert override for iframe and sandbox capability
if (typeof window !== 'undefined') {
  const nativeAlert = window.alert;
  window.alert = function (message) {
    console.log("⛪ [App Alert]:", message);
    try {
      const event = new CustomEvent('global-toast-alert', { 
        detail: { message: String(message) } 
      });
      window.dispatchEvent(event);
    } catch (e) {
      console.warn('Could not dispatch global alert details:', e);
    }
    try {
      if (nativeAlert) {
        nativeAlert.call(window, message);
      }
    } catch (err) {
      console.warn('Native alert was blocked by sandbox permissions:', err);
    }
  };
}

// Register Service Worker for offline and PWA caching capability
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        console.log('⛪ [Service Worker] Registered successfully with scope:', reg.scope);
      })
      .catch((err) => {
        console.error('⛪ [Service Worker] Registration failed:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
