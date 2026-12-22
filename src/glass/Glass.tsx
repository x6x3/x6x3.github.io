import { useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import './glass.css';
import { useGlass } from './useGlass';

const Body = () => <span className="glass-body" aria-hidden="true" />;

/** Everything of glass inside it is one body: pieces near each other run together. */
export function GlassBar({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref);
  return (
    <div ref={ref} className={`glass-bar ${className}`}>
      <Body />
      {children}
    </div>
  );
}

/** A menu. The link with `aria-current` carries the selection. */
export const GlassGroup = ({ className = '', children, ...rest }: HTMLAttributes<HTMLElement>) => (
  <nav className={`glass glass-group ${className}`} {...rest}>
    <Body />
    {children}
  </nav>
);

const Surface = ({ children }: { children: ReactNode }) => (
  <span className="glass">
    <Body />
    <span className="glass-label press">{children}</span>
  </span>
);

type Small = { small?: boolean };

export function GlassLink({ children, small, ...rest }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'> & Small) {
  const ref = useRef<HTMLAnchorElement>(null);
  useGlass(ref);
  return (
    <a ref={ref} className={small ? 'glass-action small' : 'glass-action'} {...rest}>
      <Surface>{children}</Surface>
    </a>
  );
}

export function GlassButton({ children, small = true, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & Small) {
  const ref = useRef<HTMLButtonElement>(null);
  useGlass(ref);
  return (
    <button ref={ref} type="button" className={small ? 'glass-action small' : 'glass-action'} {...rest}>
      <Surface>{children}</Surface>
    </button>
  );
}

type PanelProps = HTMLAttributes<HTMLDivElement> & {
  /** Lay the glass over the content, so its rim bends the image inside instead of the page behind. */
  over?: boolean;
};

export function GlassPanel({ over = false, className = '', children, ...rest }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref);
  return (
    <div ref={ref} className={`glass glass-panel ${className}`} data-over={over ? '' : undefined} {...rest}>
      <Body />
      {children}
    </div>
  );
}
