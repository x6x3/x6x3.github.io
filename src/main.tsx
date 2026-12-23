import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { opns } from './content/machine';
import { src } from './content/public';
import './styles/index.css';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);

Object.assign(window, { opens: opns });
console.info(`The function from the page works here too: opens(0x63)\nThe source is at ${src}`);
