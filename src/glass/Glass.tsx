import { useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import './glass.css';
import { useGlass } from './useGlass';
import { useGlide } from './useGlide';

/** The body lies under the content and bends the page; the drop, the press and the light lie over it. */
const Body = () => <span className="glass-body" aria-hidden="true" />;
const Top = ({ drop }: { drop?: Ref<HTMLSpanElement> }) => (
  <span className="glass-top" aria-hidden="true">
    {drop && <span ref={drop} className="glass-drop" />}
    <span className="glass-dent" />
    <span className="glass-light" />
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
  const drop = useGlide(ref, current);
  return (
    <Tag ref={ref} className={`glass glass-group ${className}`} {...rest}>
      <Body />
      {children}
      <Top drop={drop} />
    </Tag>
  );
}

const Surface = ({ children }: { children: ReactNode }) => (
  <span className="glass">
    <Body />
    <span className="glass-label press">{children}</span>
    <Top />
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
      <Top />
    </div>
  );
}
