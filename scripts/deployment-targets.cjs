// One destination policy shared by planning, checked builds and Actions preflight.
const targets = Object.freeze({
  dev: Object.freeze({ prefix: 'dev/', directory: 'dist', mode: 'development' }),
  dev_performance: Object.freeze({
    prefix: 'dev_performance/',
    directory: 'dist',
    mode: 'development',
  }),
  production: Object.freeze({ prefix: '', directory: 'dist', mode: 'release' }),
});
const BUILD_MODES = Object.freeze(['release', 'development']);
// Every target needs a build mode so publication can never skip the QA-exclusion check.
function validateTarget(target) {
  if (!BUILD_MODES.includes(target.mode)) throw Error('Deployment target needs a build mode');
  return target;
}
function deploymentTarget(environment, branch) {
  if (!Object.hasOwn(targets, environment)) throw Error('Unknown deployment environment');
  const target = validateTarget(targets[environment]);
  if (branch !== undefined) {
    if (!branch || branch.startsWith('refs/')) throw Error('A branch name is required');
    if ((environment === 'production') !== (branch === 'main')) {
      throw Error('main is required for production; other branches may deploy dev or dev_performance');
    }
  }
  return target;
}
module.exports = { BUILD_MODES, deploymentTarget, validateTarget };
