import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const workflow = readFileSync(new URL('../.github/workflows/ci-cd.yml', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('the workflow runs the same checks developers run locally', () => {
  for (const cmd of ['npm test', 'npm run validate', 'npm run build:sw', 'npm run build']) {
    assert.ok(workflow.includes(`run: ${cmd}`) || workflow.includes(`\n          ${cmd}\n`), `workflow must run "${cmd}"`);
  }
  assert.match(workflow, /git diff --exit-code sw-manifest\.js/);
});

test('every npm script the workflow calls exists in package.json', () => {
  for (const [, name] of workflow.matchAll(/npm run ([\w:-]+)/g)) {
    assert.ok(pkg.scripts[name], `package.json has no script "${name}"`);
  }
  assert.ok(pkg.scripts.test);
});

test('deployment only happens from main after the tests pass', () => {
  assert.match(workflow, /deploy:\s*\n\s+needs: test/);
  assert.match(workflow, /if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'push'/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
  assert.match(workflow, /actions\/upload-pages-artifact@v3/);
});

test('permissions are least-privilege: read by default, Pages write only on the deploy job', () => {
  assert.match(workflow, /^permissions:\s*\n\s+contents: read/m);
  const deploy = workflow.slice(workflow.indexOf('\n  deploy:'));
  assert.match(deploy, /pages: write/);
  assert.match(deploy, /id-token: write/);
  const beforeDeploy = workflow.slice(0, workflow.indexOf('\n  deploy:'));
  assert.ok(!/pages: write|id-token: write/.test(beforeDeploy), 'only the deploy job may get write permissions');
});

test('the workflow runs on pushes, pull requests and manual dispatch', () => {
  for (const trigger of ['push:', 'pull_request:', 'workflow_dispatch:']) assert.ok(workflow.includes(trigger), `missing trigger ${trigger}`);
});

test('the build output folder is not committed', () => {
  assert.match(readFileSync(new URL('../.gitignore', import.meta.url), 'utf8'), /^dist\/?$/m);
  assert.ok(root.endsWith('/'));
});
