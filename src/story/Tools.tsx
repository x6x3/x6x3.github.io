import { memo, useEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { KEY, instructions, opens } from '../content/machine';
import { reading, type practice } from '../content/public';
import { GlassPanel } from '../glass';
import { WAVE } from '../mark/geometry';
import { Person } from '../mark/Person';
import { character, compare, hex, run, step, summary } from './model';
import { useLoupe } from './useLoupe';
import { grid } from './words';

const rows = Array.from({ length: 16 }, (_, row) => Array.from({ length: 16 }, (_, column) => row * 16 + column));

const Grid = memo(function Grid({ chosen, onChoose }: { chosen: number; onChoose: (byte: number) => void }) {
  const byteOf = (target: EventTarget) => {
    const byte = (target as Element).closest<HTMLElement>('[data-byte]')?.dataset.byte;
    return byte === undefined ? undefined : +byte;
  };
  const click = (e: MouseEvent) => {
    const byte = byteOf(e.target);
    if (byte !== undefined) onChoose(byte);
  };
  const press = (e: KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.metaKey) return;
    const from = byteOf(e.target);
    const to = from === undefined ? undefined : step(from, e.key, e.ctrlKey);
    if (to === undefined) return;
    e.preventDefault();
    onChoose(to);
    e.currentTarget.querySelector<HTMLElement>(`[data-byte="${to}"]`)!.focus();
  };

  return (
    <div className="bytes-grid" translate="no" role="grid" aria-label={grid} onClick={click} onKeyDown={press}>
      {rows.map((row) => (
        <div key={row[0]} role="row">
          {row.map((byte) => (
            <span
              key={byte}
              role="gridcell"
              data-byte={byte}
              data-opens={opens(byte) || undefined}
              aria-selected={byte === chosen}
              tabIndex={byte === chosen ? 0 : -1}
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

function Trial({ byte }: { byte: number }) {
  const { z, answer } = run(byte);
  return (
    <dl className="trial" data-match={z ? '' : undefined}>
      <div>
        <dt>
          <code translate="no">0x{hex(byte)}</code>
        </dt>
        <dd>
          <span>{character(byte)}</span>
        </dd>
      </div>
      {instructions.map(({ text }, i) => (
        <div key={text}>
          <dt>
            <code translate="no">{text}</code>
          </dt>
          <dd>
            <span>{[compare(byte), z ? 'Z is 1, so w0 is 1.' : 'Z is 0, so w0 is 0.', `The answer is ${answer}.`][i]}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Tools({ of, pace }: { of: (typeof practice)[number]; pace: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const sieve = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(KEY);
  const [tested, setTested] = useState<number | null>(null);
  const [said, setSaid] = useState('');

  useEffect(() => {
    const part = root.current!;
    const test = (e: Event) => setTested((e as CustomEvent<number | null>).detail);
    part.addEventListener('test', test);
    return () => part.removeEventListener('test', test);
  }, []);

  const choose = useRef((byte: number) => {
    setChosen(byte);
    setTested(null);
    setSaid(summary(byte));
    root.current!.dispatchEvent(new CustomEvent('hold'));
  }).current;

  const pick = useRef((byte: number) => {
    setChosen(byte);
    setTested(null);
    root.current!.dispatchEvent(new CustomEvent('hold'));
  }).current;
  const { loupe, touched, byte } = useLoupe(sieve, pick, choose);

  const focus = (e: FocusEvent) => {
    if ((e.target as Element).matches(':focus-visible')) root.current!.dispatchEvent(new CustomEvent('reach'));
  };

  return (
    <div ref={root} className="part tools" style={pace} data-testing={tested === null ? undefined : ''}>
      <div className="part-words">
        <div className="part-copy" data-calm>
          <h3>{of.title}</h3>
          <p>{of.text}</p>
          <p className="part-using">{of.using}</p>
          <p className="part-note">{reading.tools}</p>
          <Trial byte={tested ?? chosen} />
          <p className="sr" role="status">
            {said}
          </p>
        </div>
      </div>
      <div ref={sieve} className="part-figure sieve" data-calm onFocus={focus}>
        <Grid chosen={chosen} onChoose={choose} />
        {touched && (
          <div ref={loupe} className="loupe" data-on={byte === null ? undefined : ''} aria-hidden="true">
            <GlassPanel>
              <code translate="no">{hex(byte ?? chosen)}</code>
            </GlassPanel>
          </div>
        )}
      </div>
      <div className="found" data-calm>
        <p className="found-name" translate="no" role="img" aria-label="0x6x3">
          <Person pose={WAVE} view="-40 0 264 256" weight={22} className="found-mark" />
          <span aria-hidden="true">6</span>
          <span className="found-gap" aria-hidden="true">
            <span>c</span>
            <span>x</span>
          </span>
          <span aria-hidden="true">3</span>
        </p>
        <p className="found-line">{reading.found}</p>
      </div>
    </div>
  );
}
