import { KEY } from '../content/machine';
import { hex, run } from './model';

/** What the drawings need said beside them. */
export const order = 'Each instruction is four bytes, stored lowest byte first.';
export const waits = 'The byte arrives here.';
export const trace = 'Two bytes on their way through the three instructions';
export const grid = 'All 256 bytes';

/** The first byte that is sent through does not match: x, as in the source. */
export const sent = [0x78, KEY];

export const told = (byte: number) => {
  const { z, answer } = run(byte);
  const name = `0x${hex(byte)}`;
  return [
    { state: `0x${hex(byte, 8)}`, says: '' },
    { state: `Z = ${z}`, says: z ? `${name} is a match.` : `${name} is not 0x${hex(KEY)}.` },
    { state: `w0 = ${answer}`, says: z ? 'Z is 1, so yes.' : 'Z is 0, so no.' },
    { state: `${answer}`, says: '' },
  ];
};
