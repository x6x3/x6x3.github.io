import { describe, expect, it } from 'vitest';
import { releases, validateReleases, type Release } from '../../src/content/public';

const entry = (over: Partial<Release> = {}): Release => ({
  slug: 'sample-one', title: 'Sample', sentence: 'Does one thing.', role: 'Wrote it.',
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
  it.each(['title', 'sentence', 'role', 'evidence'] as const)('needs a %s', field => {
    expect(() => validateReleases([entry({ [field]: ' ' })])).toThrow(field);
  });
});
