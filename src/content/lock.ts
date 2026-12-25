export type Lay = { name: string; addr: string; x: number; y: number; w: number; h: number; z: number; r: number };

export const lays: Lay[] = [
  { name: 'UILabel', addr: '0x101e7c000', x: 32, y: 104, w: 376, h: 40, z: 2, r: 0 },
  { name: 'ByteView', addr: '0x101df0540', x: 32, y: 176, w: 376, h: 150, z: 2, r: 28 },
  { name: 'KeypadView', addr: '0x101df0700', x: 32, y: 358, w: 376, h: 376, z: 1, r: 14 },
  { name: 'OpenButton', addr: '0x101f86400', x: 32, y: 766, w: 376, h: 64, z: 2, r: 32 },
];

export const KEYS = { name: 'HexKey', x: 32, y: 358, at: 97.5, size: 83.5 };

export const call = { name: '-[Lock opens:]', addr: '0xbf8', code: ['cmp w2, #0x63', 'cset w0, eq', 'ret'] };
