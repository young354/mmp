// Loaded only by the isolated startup test subprocesses via --import.
// Execute CLI fixtures with Node on every OS; never search the host PATH.
import childProcess from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';

const spawn = childProcess.spawn;
const directory = process.env.DEV_CLI_FIXTURES;
if (!directory) throw new Error('DEV_CLI_FIXTURES is required by the test preload');

childProcess.spawn = (command, args, options) => {
  if (!['pnpm', 'docker', 'colima', 'open'].includes(command)) {
    throw new Error(`Unexpected startup test command: ${command}`);
  }
  const fixture = path.join(directory, `${command}.cjs`);
  // Missing executable must exercise spawn's ENOENT path, not Node's module loader.
  return fs.existsSync(fixture)
    ? spawn(process.execPath, [fixture, ...args], { ...options, shell: false })
    : spawn(path.join(directory, 'missing-executable'), args, { ...options, shell: false });
};

if (process.env.DEV_FIXTURE_PORTS_FREE === '1') {
  net.connect = ({ host, port }) => {
    if (host !== '127.0.0.1' || ![3100, 5202, 5201].includes(port)) {
      throw new Error(`Unexpected startup test connection: ${host}:${port}`);
    }
    const socket = new net.Socket();
    queueMicrotask(() => socket.emit('error', Object.assign(new Error('fixture port is free'), { code: 'ECONNREFUSED' })));
    return socket;
  };
}
syncBuiltinESMExports();
