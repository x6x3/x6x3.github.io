import { STROKE, WAVE } from '../mark/geometry';

const { head, hub, limbs } = WAVE;

/** The mark with loose limbs: each turns about the hub. */
export function Figure({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="40 0 184 256" fill="none" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" aria-hidden="true">
      <ellipse className="head" cx={head.at[0]} cy={head.at[1]} rx={head.rx} ry={head.ry} />
      {limbs.map(([, tip]) => (
        <path key={`${tip}`} className="limb" d={`M${hub}L${tip}`} />
      ))}
    </svg>
  );
}
