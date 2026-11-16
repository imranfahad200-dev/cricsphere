import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary, saveDiagnosticError } from './components/common/ErrorBoundary';

// Catch unhandled runtime promise rejections and window errors gracefully
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    // Prevent unhandled promise errors (such as network fetch aborts or offline errors) from crashing the application
    const reason = event.reason;
    const msg = (reason?.message || String(reason || '')).toLowerCase();
    if (
      msg.includes('websocket') ||
      msg.includes('vite') ||
      msg.includes('failed to fetch') ||
      msg.includes('network') ||
      msg.includes('aborted')
    ) {
      event.preventDefault();
      return;
    }
    console.warn('[CricSphere] Unhandled promise rejection handled:', event.reason);
  });

  window.addEventListener('error', (event) => {
    const msg = (event.message || event.error?.message || '').toLowerCase();
    if (
      msg.includes('websocket') ||
      msg.includes('vite') ||
      msg.includes('resizeobserver') ||
      msg.includes('script error') ||
      msg.includes('pwa')
    ) {
      event.preventDefault();
      return;
    }
    console.warn('[CricSphere] Window runtime error observed:', event.message || event.error);
  });

  // Environment-aware Service Worker lifecycle:
  // Only register SW in genuine production; in Development/Preview, purge stale SWs & caches
  // so mobile preview sessions never remain trapped on old bundles.
  const syncServiceWorkerForEnvironment = async () => {
    if (!('serviceWorker' in navigator)) return;
    try {
      const resp = await fetch('/api/health', { cache: 'no-store' });
      if (!resp.ok) return;
      const data = await resp.json();

      const isVerifiedProduction = data.serviceWorkerAllowed === true && data.runtimeEnvironment === 'production';
      if (isVerifiedProduction) {
        await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        return;
      }

      if (data.runtimeEnvironment && data.runtimeEnvironment !== 'production') {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.unregister()));

        if ('caches' in window) {
          const cacheKeys = await caches.keys();
          await Promise.all(
            cacheKeys
              .filter((k) => k.includes('workbox') || k.includes('html-navigation') || k.includes('precache'))
              .map((k) => caches.delete(k))
          );
        }

        if (hadController && !sessionStorage.getItem('cricsphere_sw_cleaned_once')) {
          sessionStorage.setItem('cricsphere_sw_cleaned_once', '1');
          window.location.reload();
        }
      }
    } catch {
      // Ignore SW cleanup failure on offline/transient state
    }
  };

  void syncServiceWorkerForEnvironment();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallbackTitle="CricSphere System Recovery" sectionName="Global Application Root">
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

