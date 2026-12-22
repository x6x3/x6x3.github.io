export type Language = { name: string; file: string; source: string };

/** One function, compiled for arm64 iOS with Apple clang 21 and Swift 6.3 (-O2 / -O). All four give BYTES. */
export const languages: Language[] = [
  {
    name: 'C++',
    file: 'opens.cpp',
    source: `extern "C" bool opens(std::uint8_t x) {
  return static_cast<std::uint8_t>((x ^ 0x2A) * 3 + 7) == 0xE2;
}`,
  },
  {
    name: 'Swift',
    file: 'opens.swift',
    source: `@_cdecl("opens")
public func opens(_ x: UInt8) -> Bool {
  (x ^ 0x2A) &* 3 &+ 7 == 0xE2
}`,
  },
  {
    name: 'Objective-C',
    file: 'opens.m',
    source: `BOOL opens(uint8_t x) {
  return (uint8_t)((x ^ 0x2A) * 3 + 7) == 0xE2;
}`,
  },
  {
    name: 'C',
    file: 'opens.c',
    source: `bool opens(uint8_t x) {
  return (uint8_t)((x ^ 0x2A) * 3 + 7) == 0xE2;
}`,
  },
];

export const BYTES = [0x1f, 0x8c, 0x01, 0x71, 0xe0, 0x17, 0x9f, 0x1a, 0xc0, 0x03, 0x5f, 0xd6];

export type Instruction = { bytes: number[]; text: string; means: string };

export const instructions: Instruction[] = [
  { bytes: BYTES.slice(0, 4), text: 'cmp w0, #0x63', means: 'Compare the input with 0x63.' },
  { bytes: BYTES.slice(4, 8), text: 'cset w0, eq', means: 'Answer 1 if they match, 0 if not.' },
  { bytes: BYTES.slice(8, 12), text: 'ret', means: 'Go back to whoever asked.' },
];

export const KEY = 0x63;

/** What the source says, before the compiler simplifies it. */
export const opens = (x: number) => ((((x ^ 0x2a) * 3 + 7) & 0xff) === 0xe2);
