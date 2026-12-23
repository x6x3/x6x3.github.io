import { useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import './glass.css';
import { useG } from './useGlass';

const Body = () => <span className="glass-body" aria-hidden="true" />;

export function GBar({ cls = '', children }: { cls?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useG(ref);
  return (
    <div ref={ref} className={`glass-bar ${cls}`}>
      <Body />
      {children}
    </div>
  );
}

export const Grp = ({ className: cls = '', children, ...rest }: HTMLAttributes<HTMLElement>) => (
  <nav className={`glass glass-group ${cls}`} {...rest}>
    <Body />
    {children}
  </nav>
);

const Surf = ({ children }: { children: ReactNode }) => (
  <span className="glass">
    <Body />
    <span className="glass-label press">{children}</span>
  </span>
);

type Sm = { sm?: boolean };

export function GLnk({ children, sm: sml, ...rest }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> & Sm) {
  const ref = useRef<HTMLAnchorElement>(null);
  useG(ref);
  return (
    <a ref={ref} className={sml ? 'glass-action small' : 'glass-action'} {...rest}>
      <Surf>{children}</Surf>
    </a>
  );
}

export function GBtn({ children, sm: sml = true, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & Sm) {
  const ref = useRef<HTMLButtonElement>(null);
  useG(ref);
  return (
    <button ref={ref} type="button" className={sml ? 'glass-action small' : 'glass-action'} {...rest}>
      <Surf>{children}</Surf>
    </button>
  );
}

type PanP = HTMLAttributes<HTMLDivElement> & {
  over?: boolean;
};

export function GPan({ over = false, className: cls = '', children, ...rest }: PanP) {
  const ref = useRef<HTMLDivElement>(null);
  useG(ref);
  return (
    <div ref={ref} className={`glass glass-panel ${cls}`} data-over={over ? '' : undefined} {...rest}>
      <Body />
      {children}
    </div>
  );
}
