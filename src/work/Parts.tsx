import { Fragment } from 'react';
import type { Release } from '../content/project';
import { Icon } from '../ui/Icon';

export const Tile = ({ mark }: { mark: string }) => (
  <svg className="app-icon" viewBox="0 0 256 256" aria-hidden="true">
    <rect width="256" height="256" rx="58" />
    <path d={mark} transform="translate(45 45) scale(0.648)" />
  </svg>
);

const short = (address: string) => address.replace(/^https:\/\/|\/$/g, '');

export const Links = ({ title, site, store, url }: Release) => (
  <p className="release-links">
    {site && (
      <a className="text-link" href={site} aria-label={short(site)}>
        <span>
          {short(site).split('/').map((part, i) => (
            <Fragment key={i}>
              {i > 0 && <>/<wbr /></>}
              {part}
            </Fragment>
          ))}
        </span>
        <Icon name="page" />
      </a>
    )}
    {store && (
      <a className="text-link" href={store} aria-label={`${title} on the App Store`}>
        App Store
        <Icon name="page" />
      </a>
    )}
    {url && (
      <a className="text-link" href={url} aria-label={`Source for ${title}`}>
        Source
        <Icon name="code" />
      </a>
    )}
  </p>
);
