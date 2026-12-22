import { useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';
import { useGlass } from './useGlass';
import { useGlide } from './useGlide';

const Light = () => (
  <span className="glass-light" aria-hidden="true">
    <span />
  </span>
);

type GroupProps = HTMLAttributes<HTMLElement> & {
  as?: 'nav' | 'div';
  /** Position of the highlighted control, null for none. */
  current: number | null;
};

export function GlassGroup({ as: Tag = 'div', current, className = '', children, ...rest }: GroupProps) {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref);
  const thumb = useGlide(ref, current);
  return (
    <Tag ref={ref} className={`glass glass-group ${className}`} {...rest}>
      <Light />
      <span ref={thumb} className="glide" aria-hidden="true" />
      {children}
    </Tag>
  );
}

const Surface = ({ children }: { children: ReactNode }) => (
  <span className="glass press">
    <Light />
    <span className="glass-label">{children}</span>
  </span>
);

export function GlassLink({ children, ...rest }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'>) {
  const ref = useRef<HTMLAnchorElement>(null);
  useGlass(ref);
  return (
    <a ref={ref} className="glass-action" {...rest}>
      <Surface>{children}</Surface>
    </a>
  );
}

export function GlassButton({ children, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'>) {
  const ref = useRef<HTMLButtonElement>(null);
  useGlass(ref);
  return (
    <button ref={ref} type="button" className="glass-action small" {...rest}>
      <Surface>{children}</Surface>
    </button>
  );
}
