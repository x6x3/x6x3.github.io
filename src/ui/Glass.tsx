import { useRef, type AnchorHTMLAttributes, type HTMLAttributes } from 'react';
import { useGlass } from './useGlass';

const Light = () => (
  <span className="glass-light" aria-hidden="true">
    <span />
  </span>
);

type GroupProps = HTMLAttributes<HTMLElement> & { as?: 'nav' | 'div' };

export function GlassGroup({ as: Tag = 'div', className = '', children, ...rest }: GroupProps) {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref);
  return (
    <Tag ref={ref} className={`glass ${className}`} {...rest}>
      <Light />
      {children}
    </Tag>
  );
}

export function GlassLink({ children, ...rest }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'>) {
  const ref = useRef<HTMLAnchorElement>(null);
  useGlass(ref);
  return (
    <a ref={ref} className="glass-link" {...rest}>
      <span className="glass press">
        <Light />
        <span className="glass-label">{children}</span>
      </span>
    </a>
  );
}
