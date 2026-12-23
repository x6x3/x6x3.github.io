export async function rch(addr) {
  try {
    const { status: stat, ok } = await fetch(addr, { signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'Mozilla/5.0' } });
    return ok ? null : `${addr} answers ${stat} to someone who is not signed in`;
  } catch {
    return `${addr} cannot be reached`;
  }
}

if (process.argv[1] === import.meta.filename) {
  const { rels, urls, vali } = await import('./content.mjs');
  vali(rels);
  const bads = [];
  for (const rel of rels) {
    for (const bad of await Promise.all(urls(rel).map(rch))) if (bad) bads.push(`${rel.ttl}: ${bad}`);
  }
  if (bads.length) {
    console.error(`These links are not public, so nothing should be released.\n${bads.map(p => `- ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`${rels.flatMap(urls).length} project links open for everyone`);
}
