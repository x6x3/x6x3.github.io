/** What a stranger gets at an address: null when it opens, or what went wrong. */
export async function reach(address) {
  try {
    const { status, ok } = await fetch(address, { signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'Mozilla/5.0' } });
    return ok ? null : `${address} answers ${status} to someone who is not signed in`;
  } catch {
    return `${address} cannot be reached`;
  }
}

if (process.argv[1] === import.meta.filename) {
  const { releases, addresses, validateReleases } = await import('./content.mjs');
  validateReleases(releases);
  const problems = [];
  for (const release of releases) {
    for (const problem of await Promise.all(addresses(release).map(reach))) if (problem) problems.push(`${release.title}: ${problem}`);
  }
  if (problems.length) {
    console.error(`These links are not public, so nothing should be released.\n${problems.map(p => `- ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`${releases.flatMap(addresses).length} project links open for everyone`);
}
