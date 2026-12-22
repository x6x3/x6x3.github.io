import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import type { Release } from '../../src/content/public';

const entry = (slug: string, title: string): Release => ({
  slug, title, sentence: `${title} does one thing.`, role: 'Wrote it.',
  url: `https://example.com/${slug}`, evidence: 'Its published notes.',
});
const ids = (html: string) => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const fragments = (html: string) => [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);

describe('App', () => {
  it('leaves no trace of work when there is none', () => {
    const html = renderToString(<App items={[]} />);
    expect(html).not.toMatch(/work"|>Work</);
    expect(ids(html)).toEqual(expect.arrayContaining(['main', 'about', 'practice']));
    for (const target of fragments(html)) expect(ids(html)).toContain(target);
  });

  it('shows one entry without an image', () => {
    const html = renderToString(<App items={[entry('sample', 'Sample')]} />);
    expect(html).toContain('href="#work"');
    expect(html).toContain('href="https://example.com/sample"');
    expect(html).toContain('Wrote it.');
    expect(html).not.toContain('release-image');
  });

  it('keeps similar entries apart', () => {
    const html = renderToString(<App items={[entry('sample', 'Sample'), entry('sample-2', 'Sample')]} />);
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(new Set(ids(html)).size).toBe(ids(html).length);
  });
});
