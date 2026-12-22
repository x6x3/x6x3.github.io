import path from 'node:path';
import { runnerImport } from 'vite';

const load = async file => (await runnerImport(path.join(import.meta.dirname, '../src/content', file), { logLevel: 'error' })).module;

/** The projects and links of the page, read from the same files the page is built from. */
export const { releases } = await load('releases.ts');
export const { addresses, tall, validateReleases } = await load('project.ts');
export const { github } = (await load('public.ts')).links;
