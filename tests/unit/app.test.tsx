import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import type { Release } from '../../src/content/public';

const entry = (slug: string, title: string): Release => ({
  slug, title, kind: 'Tool', sentence: `${title} does one thing.`, role: 'Wrote it.',
  platform: 'macOS', made: ['C'], status: 'source', cleared: '2026-01-31',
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
    expect(html.match(/<article/g)).toHaveLength(2);
    expect(new Set(ids(html)).size).toBe(ids(html).length);
  });

  it('names the projects beside the heading once there are three', () => {
    const items = ['one', 'two', 'three'].map((slug) => entry(slug, slug));
    expect(renderToString(<App items={items.slice(0, 2)} />)).not.toContain('aria-label="Projects"');
    const html = renderToString(<App items={items} />);
    for (const { slug } of items) expect(html).toContain(`href="#work-${slug}"`);
    for (const target of fragments(html)) expect(ids(html)).toContain(target);
  });

  it('says so when there is nothing to download', () => {
    const items = [entry('one', 'One'), entry('two', 'Two'), { ...entry('three', 'Three'), status: 'released' as const }];
    expect(renderToString(<App items={items} />).match(/there is no download/g)).toHaveLength(1);
  });
});
