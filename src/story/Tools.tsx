import { memo, useEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { KEY, inss, opns } from '../content/machine';
import { read, type prac } from '../content/public';
import { GPan } from '../glass';
import { WAVE } from '../mark/geometry';
import { Prsn } from '../mark/Person';
import { char, cmpr, hex, run, step, smry } from './model';
import { useO } from './useLoupe';
import { grid } from './words';

const rows = Array.from({ length: 16 }, (_, row) => Array.from({ length: 16 }, (_, col) => row * 16 + col));

const Grid = memo(function Grid({ sel, pick }: { sel: number; pick: (byte: number) => void }) {
  const byof = (targ: EventTarget) => {
    const byte = (targ as Element).closest<HTMLElement>('[data-byte]')?.dataset.byte;
    return byte === undefined ? undefined : +byte;
  };
  const clik = (e: MouseEvent) => {
    const byte = byof(e.target);
    if (byte !== undefined) pick(byte);
  };
  const prss = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.metaKey) return;
    const from = byof(e.target);
    const to = from === undefined ? undefined : step(from, e.key, e.ctrlKey);
    if (to === undefined) return;
    e.preventDefault();
    pick(to);
    e.currentTarget.querySelector<HTMLElement>(`[data-byte="${to}"]`)!.focus();
  };

  return (
    <div className="bytes-grid" translate="no" role="grid" aria-label={grid} onClick={clik} onKeyDown={prss}>
      {rows.map((row) => (
        <div key={row[0]} role="row">
          {row.map((byte) => (
            <span
              key={byte}
              role="gridcell"
              data-byte={byte}
              data-opens={opns(byte) || undefined}
              aria-selected={byte === sel}
              tabIndex={byte === sel ? 0 : -1}
            >
              <i />
              <span>{hex(byte)}</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
});

function Trl({ byte }: { byte: number }) {
  const { z, ans } = run(byte);
  return (
    <dl className="trial" data-match={z ? '' : undefined}>
      <div>
        <dt>
          <code translate="no">0x{hex(byte)}</code>
        </dt>
        <dd>
          <span>{char(byte)}</span>
        </dd>
      </div>
      {inss.map(({ text }, i) => (
        <div key={text}>
          <dt>
            <code translate="no">{text}</code>
          </dt>
          <dd>
            <span>{[cmpr(byte), z ? 'Z is 1, so w0 is 1.' : 'Z is 0, so w0 is 0.', `The answer is ${ans}.`][i]}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Tool({ of, pace }: { of: (typeof prac)[number]; pace: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const siev = useRef<HTMLDivElement>(null);
  const [sel, setC] = useState(KEY);
  const [tstd, setT] = useState<number | null>(null);
  const [said, setS] = useState('');

  useEffect(() => {
    const part = root.current!;
    const test = (e: Event) => setT((e as CustomEvent<number | null>).detail);
    part.addEventListener('test', test);
    return () => part.removeEventListener('test', test);
  }, []);

  const chs = useRef((byte: number) => {
    setC(byte);
    setT(null);
    setS(smry(byte));
    root.current!.dispatchEvent(new CustomEvent('hold'));
  }).current;

  const pick = useRef((byte: number) => {
    setC(byte);
    setT(null);
    root.current!.dispatchEvent(new CustomEvent('hold'));
  }).current;
  const { lens, tchd, byte } = useO(siev, pick, chs);

  const foc = (e: FocusEvent) => {
    if ((e.target as Element).matches(':focus-visible')) root.current!.dispatchEvent(new CustomEvent('reach'));
  };

  return (
    <div ref={root} className="part tools" style={pace} data-testing={tstd === null ? undefined : ''}>
      <div className="part-words">
        <div className="part-copy" data-calm>
          <h3>{of.ttl}</h3>
          <p>{of.text}</p>
          <p className="part-using">{of.usng}</p>
          <p className="part-note">{read.tool}</p>
          <Trl byte={tstd ?? sel} />
          <p className="sr" role="status">
            {said}
          </p>
        </div>
      </div>
      <div ref={siev} className="part-figure sieve" data-calm onFocus={foc}>
        <Grid sel={sel} pick={chs} />
        {tchd && (
          <div ref={lens} className="loupe" data-on={byte === null ? undefined : ''} aria-hidden="true">
            <GPan>
              <code translate="no">{hex(byte ?? sel)}</code>
            </GPan>
          </div>
        )}
      </div>
      <div className="found" data-calm>
        <p className="found-name" translate="no" role="img" aria-label="0x6x3">
          <Prsn pose={WAVE} view="-40 0 264 256" wt={22} cls="found-mark" />
          <span aria-hidden="true">6</span>
          <span className="found-gap" aria-hidden="true">
            <span>c</span>
            <span>x</span>
          </span>
          <span aria-hidden="true">3</span>
        </p>
        <p className="found-line">{read.hit}</p>
      </div>
    </div>
  );
}
