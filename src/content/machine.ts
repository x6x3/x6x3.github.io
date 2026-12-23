export type Lng = { name: string; file: string; src: string };

export const lngs: Lng[] = [
  {
    name: 'C++',
    file: 'opens.cpp',
    src: `extern "C" bool opens(std::uint8_t x) {
  return static_cast<std::uint8_t>((x ^ 0x2A) * 3 + 7) == 0xE2;
}`,
  },
  {
    name: 'Swift',
    file: 'opens.swift',
    src: `@_cdecl("opens")
public func opens(_ x: UInt8) -> Bool {
  (x ^ 0x2A) &* 3 &+ 7 == 0xE2
}`,
  },
  {
    name: 'Objective-C',
    file: 'opens.m',
    src: `BOOL opens(uint8_t x) {
  return (uint8_t)((x ^ 0x2A) * 3 + 7) == 0xE2;
}`,
  },
  {
    name: 'C',
    file: 'opens.c',
    src: `bool opens(uint8_t x) {
  return (uint8_t)((x ^ 0x2A) * 3 + 7) == 0xE2;
}`,
  },
];

export const BYTS = [0x1f, 0x8c, 0x01, 0x71, 0xe0, 0x17, 0x9f, 0x1a, 0xc0, 0x03, 0x5f, 0xd6];

export type Ins = { byts: number[]; text: string; mean: string };

export const inss: Ins[] = [
  { byts: BYTS.slice(0, 4), text: 'cmp w0, #0x63', mean: 'Compare the input with 0x63.' },
  { byts: BYTS.slice(4, 8), text: 'cset w0, eq', mean: 'Answer 1 if they match, 0 if not.' },
  { byts: BYTS.slice(8, 12), text: 'ret', mean: 'Go back to whoever asked.' },
];

export const KEY = 0x63;

export const opns = (x: number) => ((((x ^ 0x2a) * 3 + 7) & 0xff) === 0xe2);
