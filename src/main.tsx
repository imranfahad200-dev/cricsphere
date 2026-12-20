import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary, saveDiagnosticError } from './components/common/ErrorBoundary';
import { registerSW } from 'virtual:pwa-register';

// Tier 1 Google Maps Platform quota & auth failure listener
if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    origConsoleError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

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

  try {
    if (navigator.onLine && 'caches' in window) {
      caches.delete('app-code-cache').catch(() => {});
      caches.delete('html-navigation-cache').catch(() => {});
      caches.delete('app-code-cache-v2').catch(() => {});
      caches.delete('html-navigation-cache-v2').catch(() => {});
    }
    if ('serviceWorker' in navigator) {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            registration.update().catch(() => {});
            setInterval(() => {
              if (navigator.onLine) {
                registration.update().catch(() => {});
              }
            }, 30 * 60 * 1000);
          }
        },
        onRegisterError() {
          // Graceful non-fatal fallback if SW unsupported in sandbox
        },
      });
    }
  } catch {
    // Graceful non-fatal fallback
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallbackTitle="CricSphere System Recovery" sectionName="Global Application Root">
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

