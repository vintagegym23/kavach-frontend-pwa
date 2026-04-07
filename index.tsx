import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { NetworkProvider } from './context/NetworkContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ToastProvider';




// Get root element
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

// Render React app
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <NetworkProvider>
      <AuthProvider>
        <ToastProvider>
        <App />
        </ToastProvider>
      </AuthProvider>
    </NetworkProvider>
  </React.StrictMode>
);

// Register Service Worker (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      reg.onupdatefound = () => {
        const newWorker = reg.installing;
        if (!newWorker) return;

        newWorker.onstatechange = () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            alert('New version available. Refreshing...');
            window.location.reload();
          }
        };
      };
    }).catch(err => console.error('SW registration failed', err));
  });
}
