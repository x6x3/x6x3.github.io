import { describe, expect, it } from 'vitest';
import { frof } from '../../src/content/project';
import { rels, vali, type Rel } from '../../src/content/public';

const ent = (over: Partial<Rel> = {}): Rel => ({
  slug: 'sample-one', ttl: 'Sample', kind: 'Tool', sent: 'Does one thing.', role: 'Wrote it.',
  plat: 'macOS', made: ['C'], stat: 'source', clrd: '2026-01-31',
  url: 'https://example.com/one', evid: 'https://example.com/one/notes', ...over,
});

describe('validateReleases', () => {
  it('accepts what is published now', () => expect(() => vali(rels)).not.toThrow());
  it('accepts an empty list', () => expect(() => vali([])).not.toThrow());
  it('accepts similar titles with their own slugs', () => {
    expect(() => vali([ent(), ent({ slug: 'sample-two' })])).not.toThrow();
  });
  it('rejects a repeated slug', () => {
    expect(() => vali([ent(), ent({ ttl: 'Other' })])).toThrow(/duplicate/i);
  });
  it.each(['', 'Has Spaces', '-edge', 'a--b'])('rejects the slug "%s"', slug => {
    expect(() => vali([ent({ slug })])).toThrow(/slug/i);
  });
  it.each(['', '#', '/work', 'http://example.com', 'javascript:alert(1)'])('rejects the address "%s"', url => {
    expect(() => vali([ent({ url })])).toThrow(/https/);
  });
  it.each(['ttl', 'kind', 'sent', 'role', 'plat', 'evid'] as const)('needs a %s', fld => {
    expect(() => vali([ent({ [fld]: ' ' })])).toThrow(fld);
  });
  it.each(['Coming soon: a list.', 'TODO', 'An unreleased tool.'])('keeps drafts off the page: %s', sent => {
    expect(() => vali([ent({ sent })])).toThrow(/draft/);
  });
  it.each(['soon', 'private', undefined])('knows no status %s', stat => {
    expect(() => vali([ent({ stat } as Partial<Rel>)])).toThrow(/status/);
  });
  it.each([undefined, 'yes', '2999-01-01'])('needs the day it was cleared, not %s', clrd => {
    expect(() => vali([ent({ clrd })])).toThrow(/cleared/);
  });
  it('needs a link, and the source of what is only source', () => {
    expect(() => vali([ent({ url: undefined, stat: 'released' })])).toThrow(/no link/);
    expect(() => vali([ent({ url: undefined, site: 'https://example.com' })])).toThrow(/url/);
    expect(() => vali([ent({ url: undefined, app: 'https://apps.apple.com/app/id0', stat: 'released' })])).not.toThrow();
  });
  it('names every problem at once', () => {
    expect(() => vali([ent({ role: '', made: [] }), ent({ slug: 'two', ttl: 'Two', kind: '' })])).toThrow(/Sample: role[^]*Sample: made[^]*Two: kind/);
  });
  it('checks the pictures each form can hold', () => {
    const view = { src: '/work/a', alt: 'A window', w: 1200, h: 800, text: 'A line.' };
    const phon = { ...view, w: 780, h: 1690 };
    expect(() => vali([ent({ vws: [view, view, view] })])).not.toThrow();
    expect(() => vali([ent({ vws: [view, phon] })])).toThrow(/mix/);
    expect(() => vali([ent({ vws: [view, { ...view, text: '' }] })])).toThrow(/line of text/);
    expect(() => vali([ent(), ent({ slug: 'two', vws: [phon, phon] })])).not.toThrow();
    expect(() => vali([ent(), ent({ slug: 'two', vws: [view, view] })])).toThrow(/one wide picture/);
    expect(() => vali([ent({ vws: [{ ...view, src: '/work/a.png' }] })])).toThrow(/without .avif/);
    expect(() => vali([ent({ vws: [{ ...view, alt: '' }] })])).toThrow(/alt/);
    expect(() => vali([ent({ vws: [{ ...view, near: { x: 700, y: 0, w: 620 } }] })])).toThrow(/outside/);
  });
});

describe('formOf', () => {
  it('gives one scene, three entries and then lines', () => {
    expect([0, 1, 2, 3, 4, 5].map(plc => frof(ent(), plc))).toEqual(['scene', 'entry', 'entry', 'entry', 'line', 'line']);
    expect(frof(ent({ form: 'line' }), 1)).toBe('line');
    expect(frof(ent({ form: 'line' }), 0)).toBe('scene');
  });
});
