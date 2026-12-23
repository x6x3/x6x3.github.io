import { Fragment } from 'react';
import type { Rel } from '../content/project';
import { Icon } from '../ui/Icon';

export const Tile = ({ mark }: { mark: string }) => (
  <svg className="app-icon" viewBox="0 0 256 256" aria-hidden="true">
    <rect width="256" height="256" rx="58" />
    <path d={mark} transform="translate(45 45) scale(0.648)" />
  </svg>
);

const brf = (addr: string) => addr.replace(/^https:\/\/|\/$/g, '');

export const Lnks = ({ ttl, site, app, url }: Rel) => (
  <p className="release-links">
    {site && (
      <a className="text-link" href={site} aria-label={brf(site)}>
        <span>
          {brf(site).split('/').map((part, i) => (
            <Fragment key={i}>
              {i > 0 && <>/<wbr /></>}
              {part}
            </Fragment>
          ))}
        </span>
        <Icon name="page" />
      </a>
    )}
    {app && (
      <a className="text-link" href={app} aria-label={`${ttl} on the App Store`}>
        App Store
        <Icon name="page" />
      </a>
    )}
    {url && (
      <a className="text-link" href={url} aria-label={`Source for ${ttl}`}>
        Source
        <Icon name="code" />
      </a>
    )}
  </p>
);
