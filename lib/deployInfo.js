// Which copy of the website is running, for the Connections deployment card and /api/status.
// The website is hosted on Coolify (12 December 2026). The commit is SOURCE_COMMIT, which Coolify
// sets for the deployed commit, or BUILD_COMMIT, fixed into the build by next.config.mjs. Coolify
// only passes SOURCE_COMMIT to the build when the application's Advanced > Build > Source commit
// availability is "Available during build" (https://coolify.io/docs/knowledge-base/environment-variables,
// checked 12 December 2026).

export const HOSTING = 'Coolify';

export function runningCommit(env = process.env) {
  const commit = String(env.SOURCE_COMMIT || env.BUILD_COMMIT || '').trim();
  return /^[0-9a-f]{7,40}$/i.test(commit) ? commit : '';
}

export function deploymentCard(env = process.env) {
  const commit = runningCommit(env).slice(0, 7);
  if (commit) {
    return { status: 'connected', detail: `${HOSTING}, commit ${commit}.` };
  }
  return {
    status: 'attention',
    detail: `${HOSTING}; the commit is not known. In Coolify, open this website's application, Advanced, and set Source commit availability to Available during build.`,
  };
}
