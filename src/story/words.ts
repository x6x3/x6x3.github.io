import { KEY } from '../content/machine';
import { hex, run } from './model';

export const ord = 'Each instruction is four bytes, stored lowest byte first.';
export const wait = 'The byte arrives here.';
export const trac = 'Two bytes on their way through the three instructions';
export const grid = 'All 256 bytes';

export const sent = [0x78, KEY];

export const told = (byte: number) => {
  const { z, ans: answ } = run(byte);
  const name = `0x${hex(byte)}`;
  return [
    { state: `0x${hex(byte, 8)}`, says: '' },
    { state: `Z = ${z}`, says: z ? `${name} is a match.` : `${name} is not 0x${hex(KEY)}.` },
    { state: `w0 = ${answ}`, says: z ? 'Z is 1, so yes.' : 'Z is 0, so no.' },
    { state: `${answ}`, says: '' },
  ];
};
