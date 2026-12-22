import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { opens } from './content/machine';
import { source } from './content/public';
import './styles/index.css';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);

// For the people who look in here.
Object.assign(window, { opens });
console.info(`The function from the page works here too: opens(0x63)\nThe source is at ${source}`);
