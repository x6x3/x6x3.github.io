import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import type { Rel } from '../../src/content/public';

const ent = (slug: string, ttl: string): Rel => ({
  slug, ttl, kind: 'Tool', sent: `${ttl} does one thing.`, role: 'Wrote it.',
  plat: 'macOS', made: ['C'], stat: 'source', clrd: '2026-01-31',
  url: `https://example.com/${slug}`, evid: 'Its published notes.',
});
const ids = (html: string) => [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const frgs = (html: string) => [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);

describe('App', () => {
  it('leaves no trace of work when there is none', () => {
    const html = renderToString(<App list={[]} />);
    expect(html).not.toMatch(/work"|>Work</);
    expect(ids(html)).toEqual(expect.arrayContaining(['main', 'about', 'practice']));
    for (const targ of frgs(html)) expect(ids(html)).toContain(targ);
  });

  it('shows one entry without an image', () => {
    const html = renderToString(<App list={[ent('sample', 'Sample')]} />);
    expect(html).toContain('href="#work"');
    expect(html).toContain('href="https://example.com/sample"');
    expect(html).toContain('Wrote it.');
    expect(html).not.toContain('release-image');
  });

  it('keeps similar entries apart', () => {
    const html = renderToString(<App list={[ent('sample', 'Sample'), ent('sample-2', 'Sample')]} />);
    expect(html.match(/<article/g)).toHaveLength(2);
    expect(new Set(ids(html)).size).toBe(ids(html).length);
  });

  it('names the projects beside the heading once there are three', () => {
    const list = ['one', 'two', 'three'].map((slug) => ent(slug, slug));
    expect(renderToString(<App list={list.slice(0, 2)} />)).not.toContain('aria-label="Projects"');
    const html = renderToString(<App list={list} />);
    for (const { slug } of list) expect(html).toContain(`href="#work-${slug}"`);
    for (const targ of frgs(html)) expect(ids(html)).toContain(targ);
  });

  it('says so when there is nothing to download', () => {
    const list = [ent('one', 'One'), ent('two', 'Two'), { ...ent('three', 'Three'), stat: 'released' as const }];
    expect(renderToString(<App list={list} />).match(/there is no download/g)).toHaveLength(1);
  });
});
