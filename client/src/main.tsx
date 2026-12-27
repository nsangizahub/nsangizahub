import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-blocking: local notifications still fall back to Notification API.
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);

// Remove the pre-React HTML progress bar once the app has painted.
window.requestAnimationFrame(() => {
  document.getElementById('initial-load-bar')?.remove();
});
