import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';

export { rels, vali } from './content/public';

export const rndr = () =>
  renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
