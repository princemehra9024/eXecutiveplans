import { spawn } from 'node:child_process';

const processes = [];
let shuttingDown = false;

function start(name, cmd, args) {
  const proc = spawn(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32'
  });
  proc.on('exit', (code) => {
    if (!shuttingDown && code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  processes.push(proc);
  return proc;
}

start('api', 'node', ['--no-warnings', '--watch', 'server.js']);
start('web', 'npx', ['vite', '--port=3000']);

const shutdown = () => {
  shuttingDown = true;
  for (const p of processes) {
    try {
      p.kill();
    } catch {
      // ignore
    }
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

