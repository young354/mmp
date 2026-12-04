import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDatabase, ensureWindowsDevStopped } from './dev-stack.mjs';

test('Windows blocks dependency sync while a dev service owns its port', async () => {
  for (const busyPort of [3100, 5202, 5201]) {
    await assert.rejects(ensureWindowsDevStopped({
      platform: 'win32', probePort: async (_host, port) => port === busyPort,
    }), /本次未同步依赖/);
  }
});

test('Windows permits dependency sync after services stop', async () => {
  await ensureWindowsDevStopped({ platform: 'win32', probePort: async () => false });
});

test('other platforms retain their existing startup behavior', async () => {
  await ensureWindowsDevStopped({ platform: 'darwin', probePort: async () => { throw new Error('unexpected probe'); } });
});

function fixture({ context = 'desktop-linux', plugin = true, startCode = 0 } = {}) {
  const calls = [];
  let dockerReady = false;
  let dbReady = false;
  return {
    calls,
    options: {
      endpoint: { host: '127.0.0.1', port: 5433 },
      platform: 'win32', env: {}, desktopInstalled: false,
      dockerTimeoutMs: 1000, databaseTimeoutMs: 1000, pollMs: 1,
      probePort: async () => dbReady,
      runCommand: async (command, args) => {
        calls.push([command, ...args]);
        const key = [command, ...args.slice(0, 2)].join(' ');
        let code = 0, output = '';
        if (args[0] === 'info') code = dockerReady ? 0 : 1;
        else if (key === 'docker context show') output = context;
        else if (key === 'docker desktop version') code = plugin ? 0 : 1;
        else if (key === 'docker desktop start') { code = startCode; dockerReady = code === 0; }
        else if (args[0] === 'compose') dbReady = true;
        else throw new Error(`Unexpected command: ${key}`);
        return { ok: code === 0, code, output };
      },
    },
  };
}

test('Windows starts selected Docker Desktop before reusing existing postgres', async () => {
  const f = fixture();
  await ensureDatabase(f.options);
  assert.deepEqual(f.calls.slice(0, 5).map(c => c.slice(0, 3)), [
    ['docker', 'info', '--format'], ['docker', 'context', 'show'],
    ['docker', 'desktop', 'version'], ['docker', 'desktop', 'start'],
    ['docker', 'info', '--format'],
  ]);
  assert.ok(f.calls.at(-1).includes('--no-recreate'));
  assert.equal(f.calls.at(-1).at(-1), 'postgres');
});

test('Windows preserves Desktop startup failure and does not run compose', async () => {
  const f = fixture({ startCode: 29 });
  await assert.rejects(ensureDatabase(f.options), e => e.exitCode === 29);
  assert.equal(f.calls.some(c => c[1] === 'compose'), false);
});

test('Windows does not replace custom context or start unavailable Desktop', async () => {
  for (const scenario of [{ context: 'remote-team' }, { plugin: false }]) {
    const f = fixture(scenario);
    await assert.rejects(ensureDatabase(f.options), /无可自动启动/);
    assert.equal(f.calls.some(c => c[2] === 'start' || c[1] === 'compose'), false);
  }
});
