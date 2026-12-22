import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './App';

export { releases, validateReleases } from './content/public';

export const render = () =>
  renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
