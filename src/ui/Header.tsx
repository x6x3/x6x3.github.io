import { useRef, type MouseEvent } from 'react';
import { hndl, lnks } from '../content/public';
import { GBar, Grp, GLnk } from '../glass';
import { WAVE } from '../mark/geometry';
import { Prsn } from '../mark/Person';
import { useH } from './useHeader';
import { useD } from './useReading';
import { useW } from './useWave';

const scts = [
  { id: 'about', lab: 'About', covs: ['about'] },
  { id: 'languages', lab: 'How I work', covs: ['languages', 'practice'] },
  { id: 'work', lab: 'Work', covs: ['work'] },
];
const ord = scts.flatMap(({ covs: cvrs }) => cvrs);

function home(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (location.hash) history.pushState(null, '', location.pathname);
  scrollTo(0, 0);
}

export function Head({ work }: { work: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [fig, wave] = useW(WAVE);
  const rchd = useD(
    () => ord.map((id) => document.getElementById(id)).filter((el) => el !== null),
    () => innerHeight * 0.45,
  );
  const cur = rchd === null || rchd < 0 ? null : scts.findIndex(({ covs: cvrs }) => cvrs.includes(ord[rchd]));
  useH(ref);

  return (
    <header ref={ref} className="site-header">
      <GBar cls="site-bar shell">
        <GLnk
          sm
          href="/"
          aria-label={`${hndl}, home`}
          onClick={home}
          onPointerEnter={(e) => e.pointerType === 'mouse' && wave()}
          onFocus={(e) => e.target.matches(':focus-visible') && wave()}
        >
          <Prsn ref={fig} pose={WAVE} />
          <span translate="no">{hndl}</span>
        </GLnk>
        <Grp className="site-nav" aria-label="Main">
          {scts.slice(0, work ? 3 : 2).map(({ id, lab: lbl }, i) => (
            <a key={id} href={`#${id}`} aria-current={cur === i ? 'true' : undefined}>
              <span className="press">{lbl}</span>
            </a>
          ))}
          <a className="wide" href={lnks.hub}>
            <span className="press">GitHub</span>
          </a>
        </Grp>
      </GBar>
    </header>
  );
}
