import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/sections.css';
import './styles/catalog.css';
import './styles/animations.css';
import './styles/auth.css';
import './styles/prescriptions.css';
import './styles/admin.css';
import './styles/cart.css';
import './styles/orders.css';
import './styles/home.css';
// The shared experience layer refines everything above, so it loads last.
import './styles/experience.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Unable to start MediCare+: #root element was not found.');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
