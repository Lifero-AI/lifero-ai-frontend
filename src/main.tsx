import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { config } from './config';
import { deploymentWarnings } from './lib/deployWarnings';
import './style.css';

// Aide au déploiement : signale dans la console (jamais à l'utilisateur) un site et une API sur deux domaines, etc.
for (const warning of deploymentWarnings(config.apiBaseUrl, window.location.hostname, import.meta.env.PROD)) {
  console.warn(`[Lifero AI] ${warning}`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
