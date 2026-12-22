import { useRef, type CSSProperties, type ReactNode } from 'react';
import { KEY, instructions } from '../content/machine';
import { practice, reading } from '../content/public';
import { WAVE } from '../mark/geometry';
import { Person } from '../mark/Person';
import { NARROW, beats, hex, parts } from './model';
import { Tools } from './Tools';
import { useLive } from './useLive';
import { order, sent, told, trace, waits } from './words';
import './story.css';

const [stat, runtime, tools] = practice;

const pace = ({ overlap, length, text, leave }: (typeof beats)['static']) =>
  ({ '--overlap': overlap, '--length': length, '--text': text, '--leave': leave }) as CSSProperties;

function Words({ of, note, children }: { of: (typeof practice)[number]; note: string; children?: ReactNode }) {
  return (
    <div className="part-words">
      {children}
      <div className="part-copy" data-calm>
        <h3>{of.title}</h3>
        <p>{of.text}</p>
        <p className="part-using">{of.using}</p>
        <p className="part-note">{note}</p>
      </div>
    </div>
  );
}

function Instruction({ at }: { at: number }) {
  const [before, after] = parts[at];
  return (
    <>
      <code className="ins" translate="no">
        {before}
        {after !== undefined && <b className="key">0x{hex(KEY)}</b>}
        {after}
      </code>
      <span className="means">{instructions[at].means}</span>
    </>
  );
}

const Crossing = () => (
  <span className="cross" aria-hidden="true">
    <svg viewBox="0 0 4 1" preserveAspectRatio="none" fill="none" stroke="currentColor">
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${i + 0.5} 0C${i + 0.5} .5 ${3.5 - i} .5 ${3.5 - i} 1`} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  </span>
);

const Decode = () => (
  <figure className="part-figure decode" data-calm>
    <ol>
      {instructions.map(({ bytes }, i) => (
        <li key={i}>
          <code className="mem" translate="no">
            {bytes.map((b, k) => (
              <span key={k}>
                <span className="b">{hex(b)}</span>{' '}
              </span>
            ))}
          </code>
          <Crossing />
          <code className="enc" translate="no">
            {[...bytes].reverse().map((b, k) => (
              <span key={k}>
                <span className="b">{hex(b)}</span>
              </span>
            ))}
          </code>
          <span className="head">
            <Instruction at={i} />
          </span>
        </li>
      ))}
    </ol>
    <figcaption>{order}</figcaption>
  </figure>
);

const runs = sent.map((byte) => ({ byte, told: told(byte) }));

const Trace = () => (
  <div className="part-figure trace" data-calm>
    <div className="floors" role="table" aria-label={trace}>
      {[-1, 0, 1, 2].map((at, row) => (
        <div key={at} className="floor" role="row">
          <span className="head" role="rowheader">
            {at < 0 ? (
              <>
                <code className="ins" translate="no">w0</code>
                <span className="means">{waits}</span>
              </>
            ) : (
              <Instruction at={at} />
            )}
          </span>
          {runs.map(({ byte, told }) => (
            <span key={byte} className={row === 3 ? 'cell last' : 'cell'} role="cell" data-match={byte === KEY || undefined}>
              {row === 3 && (
                <span className="walker" aria-hidden="true">
                  <span className="carried">
                    <code translate="no">0x{hex(byte)}</code>
                    <code translate="no">{told[3].state}</code>
                  </span>
                  <Person pose={WAVE} view={NARROW} />
                </span>
              )}
              <span className="told">
                <code translate="no">{told[row].state}</code>
                {told[row].says && <span>{told[row].says}</span>}
              </span>
            </span>
          ))}
          <span className="ground" aria-hidden="true" />
        </div>
      ))}
    </div>
  </div>
);

export function Reading() {
  const root = useRef<HTMLElement>(null);
  useLive(root, 'reading');

  return (
    <section ref={root} id="practice" className="reading shell" style={pace(beats.static)} aria-labelledby="practice-heading">
      <div className="part">
        <Words of={stat} note={reading.static}>
          <h2 id="practice-heading" data-calm>
            How I read software
          </h2>
        </Words>
        <Decode />
      </div>
      <div className="part" style={pace(beats.runtime)}>
        <Words of={runtime} note={reading.runtime} />
        <Trace />
      </div>
      <Tools of={tools} pace={pace(beats.tools)} />
    </section>
  );
}
