import { describe, expect, it } from 'vitest';
import { formOf } from '../../src/content/project';
import { releases, validateReleases, type Release } from '../../src/content/public';

const entry = (over: Partial<Release> = {}): Release => ({
  slug: 'sample-one', title: 'Sample', kind: 'Tool', sentence: 'Does one thing.', role: 'Wrote it.',
  platform: 'macOS', made: ['C'], status: 'source', cleared: '2026-01-31',
  url: 'https://example.com/one', evidence: 'https://example.com/one/notes', ...over,
});

describe('validateReleases', () => {
  it('accepts what is published now', () => expect(() => validateReleases(releases)).not.toThrow());
  it('accepts an empty list', () => expect(() => validateReleases([])).not.toThrow());
  it('accepts similar titles with their own slugs', () => {
    expect(() => validateReleases([entry(), entry({ slug: 'sample-two' })])).not.toThrow();
  });
  it('rejects a repeated slug', () => {
    expect(() => validateReleases([entry(), entry({ title: 'Other' })])).toThrow(/duplicate/i);
  });
  it.each(['', 'Has Spaces', '-edge', 'a--b'])('rejects the slug "%s"', slug => {
    expect(() => validateReleases([entry({ slug })])).toThrow(/slug/i);
  });
  it.each(['', '#', '/work', 'http://example.com', 'javascript:alert(1)'])('rejects the address "%s"', url => {
    expect(() => validateReleases([entry({ url })])).toThrow(/https/);
  });
  it.each(['title', 'kind', 'sentence', 'role', 'platform', 'evidence'] as const)('needs a %s', field => {
    expect(() => validateReleases([entry({ [field]: ' ' })])).toThrow(field);
  });
  it.each(['Coming soon: a list.', 'TODO', 'An unreleased tool.'])('keeps drafts off the page: %s', sentence => {
    expect(() => validateReleases([entry({ sentence })])).toThrow(/draft/);
  });
  it.each(['soon', 'private', undefined])('knows no status %s', status => {
    expect(() => validateReleases([entry({ status } as Partial<Release>)])).toThrow(/status/);
  });
  it.each([undefined, 'yes', '2999-01-01'])('needs the day it was cleared, not %s', cleared => {
    expect(() => validateReleases([entry({ cleared })])).toThrow(/cleared/);
  });
  it('needs a link, and the source of what is only source', () => {
    expect(() => validateReleases([entry({ url: undefined, status: 'released' })])).toThrow(/no link/);
    expect(() => validateReleases([entry({ url: undefined, site: 'https://example.com' })])).toThrow(/url/);
    expect(() => validateReleases([entry({ url: undefined, store: 'https://apps.apple.com/app/id0', status: 'released' })])).not.toThrow();
  });
  it('names every problem at once', () => {
    expect(() => validateReleases([entry({ role: '', made: [] }), entry({ slug: 'two', title: 'Two', kind: '' })])).toThrow(/Sample: role[^]*Sample: made[^]*Two: kind/);
  });
  it('checks the pictures each form can hold', () => {
    const view = { src: '/work/a', alt: 'A window', width: 1200, height: 800, text: 'A line.' };
    const phone = { ...view, width: 780, height: 1690 };
    expect(() => validateReleases([entry({ views: [view, view, view] })])).not.toThrow();
    expect(() => validateReleases([entry({ views: [view, phone] })])).toThrow(/mix/);
    expect(() => validateReleases([entry({ views: [view, { ...view, text: '' }] })])).toThrow(/line of text/);
    expect(() => validateReleases([entry(), entry({ slug: 'two', views: [phone, phone] })])).not.toThrow();
    expect(() => validateReleases([entry(), entry({ slug: 'two', views: [view, view] })])).toThrow(/one wide picture/);
    expect(() => validateReleases([entry({ views: [{ ...view, src: '/work/a.png' }] })])).toThrow(/without .avif/);
    expect(() => validateReleases([entry({ views: [{ ...view, alt: '' }] })])).toThrow(/alt/);
    expect(() => validateReleases([entry({ views: [{ ...view, near: { x: 700, y: 0, width: 620 } }] })])).toThrow(/outside/);
  });
});

describe('formOf', () => {
  it('gives one scene, three entries and then lines', () => {
    expect([0, 1, 2, 3, 4, 5].map(place => formOf(entry(), place))).toEqual(['scene', 'entry', 'entry', 'entry', 'line', 'line']);
    expect(formOf(entry({ form: 'line' }), 1)).toBe('line');
    expect(formOf(entry({ form: 'line' }), 0)).toBe('scene');
  });
});
