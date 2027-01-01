/// <reference types="vite/client" />

import ReactDOM from 'react-dom/client';
import { StrictMode } from 'react';
import { Capacitor } from '@capacitor/core';
import App from './App';
import './index.css';

// Only register the offline PWA Service Worker in web browsers — native Android/iOS bundles assets directly in the APK
if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
