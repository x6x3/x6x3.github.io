import path from 'node:path';
import { runnerImport } from 'vite';

const load = async file => (await runnerImport(path.join(import.meta.dirname, '../src/content', file), { logLevel: 'error' })).module;

export const { rels } = await load('releases.ts');
export const { urls, tall, vali } = await load('project.ts');
export const { hub } = (await load('public.ts')).lnks;
