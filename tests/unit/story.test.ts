import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BYTS, KEY, inss, lngs, opns } from '../../src/content/machine';
import { prac, read } from '../../src/content/public';
import { Lngs } from '../../src/story/Languages';
import { Read } from '../../src/story/Reading';
import { char, cmpr, hex, lay, phrs, run, both, step, smry, toks, word } from '../../src/story/model';
import { sent, told } from '../../src/story/words';

const all = Array.from({ length: 256 }, (_, byte) => byte);
const text = (html: string) => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

describe('the machine', () => {
  const [cmp, cset, ret] = inss.map(({ byts: byt }) => word(byt));

  it('reads each four bytes lowest first', () => {
    expect([cmp, cset, ret].map((w) => hex(w, 8))).toEqual(['71018c1f', '1a9f17e0', 'd65f03c0']);
    expect(inss.flatMap(({ byts: byt }) => byt)).toEqual(BYTS);
  });

  it('decodes to the instructions shown', () => {
    expect((cmp & 0xffc003ff) >>> 0).toBe(0x7100001f);
    expect((cmp >>> 10) & 0xfff).toBe(KEY);
    expect((cset & 0xffff0fff) >>> 0).toBe(0x1a9f07e0);
    expect((cset >>> 12) & 15).toBe(1);
    expect(ret).toBe(0xd65f03c0);
  });

  it('gives the answer of the source for every byte', () => {
    for (const byte of all) expect(run(byte).ans === 1, hex(byte)).toBe(opns(byte));
    expect(all.filter(opns)).toEqual([KEY]);
  });

  it('says what happened', () => {
    expect(cmpr(0x78)).toBe('0x78 is not 0x63, so Z is 0.');
    expect(smry(KEY)).toBe('0x63, the letter c. 0x63 is 0x63, so Z is 1. The answer is 1.');
    expect([0x20, 0x37, 0x7e, 0x7f, 0xe9].map(char)).toEqual(['a space', 'the digit 7', 'the character ~', 'the number 127', 'the number 233']);
    expect(sent.map((byte) => told(byte)[3].state)).toEqual(['0', '1']);
  });
});

describe('the source', () => {
  it('comes back whole from its layout', () => {
    for (const { src: sour } of lngs) {
      const rows = lay(sour).map((line) => line.map((pc) => (typeof pc === 'string' ? pc : pc.map((t) => t.text).join(''))).join(''));
      expect(rows.join('\n')).toBe(sour);
    }
  });

  it('keeps the sum whole when a line breaks', () => {
    for (const { src: sour } of lngs) {
      const sums = lay(sour).map(phrs).filter((all) => all.length > 1);
      expect(sums).toHaveLength(1);
      const [prev, sum, , next] = sums[0].map((line) => line.map((pc) => (typeof pc === 'string' ? pc : pc.map((t) => t.text).join(''))).join(''));
      expect(sum).toMatch(/^\(x \^ 0x2A\) &?\* 3 &?\+ 7\)?$/);
      expect(next).toMatch(/^== 0xE2;?$/);
      expect(sour).toContain(`${prev}${sum} ${next}`);
    }
  });

  it('carries the sum from each language to the next', () => {
    const sum = ['x', '^', '0x2A', '*', '3', '+', '7', '==', '0xE2'];
    for (let i = 1; i < lngs.length; i++) {
      const [a, b] = [toks(lngs[i - 1].src), toks(lngs[i].src)];
      const prs = both(a, b);
      prs.forEach(([from, to], k) => {
        expect(a[from].text).toBe(b[to].text);
        if (k) expect(from > prs[k - 1][0] && to > prs[k - 1][1]).toBe(true);
      });
      expect(prs.map(([from]) => a[from]).filter((t) => t.core).map((t) => t.text)).toEqual(['opens', 'x', ...sum]);
    }
  });
});

describe('the grid', () => {
  it('moves by cell, row and edge without leaving', () => {
    expect(step(0x63, 'ArrowRight')).toBe(0x64);
    expect(step(0x63, 'ArrowUp')).toBe(0x53);
    expect(step(0x03, 'ArrowUp')).toBe(0x03);
    expect(step(0xff, 'ArrowRight')).toBe(0xff);
    expect(step(0xf3, 'ArrowDown')).toBe(0xf3);
    expect([step(0x63, 'Home'), step(0x63, 'End'), step(0x63, 'Home', true), step(0x63, 'End', true)]).toEqual([0x60, 0x6f, 0, 255]);
    expect([step(0x63, 'PageUp'), step(0x63, 'PageDown')]).toEqual([0x03, 0xf3]);
    expect(step(0x63, 'Tab')).toBeUndefined();
  });
});

describe('before any script', () => {
  it('shows every source and the bytes', () => {
    const html = text(renderToString(createElement(Lngs)));
    for (const { src: sour } of lngs) expect(html).toContain(sour);
    expect(html).toContain(BYTS.map((b) => hex(b)).join(' '));
  });

  it('shows every part with its result and one tab stop in the grid', () => {
    const html = renderToString(createElement(Read));
    const wrds = text(html).replace(/&#x27;/g, "'");
    for (const part of prac) for (const line of [part.ttl, part.text, part.usng]) expect(wrds).toContain(line);
    for (const line of Object.values(read)) expect(wrds).toContain(line);
    for (const { text: code, mean: mns } of inss) expect(wrds).toContain(code + mns);
    expect(html.match(/role="gridcell"/g)).toHaveLength(256);
    expect(html.match(/tabindex="0"/gi)).toHaveLength(1);
  });
});
