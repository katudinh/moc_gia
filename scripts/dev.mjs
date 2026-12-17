import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const services = [
  { name: 'BACKEND ', color: '\x1b[33m', cwd: path.join(rootDir, 'backend'), args: ['run', 'dev'] },
  { name: 'FRONTEND', color: '\x1b[36m', cwd: path.join(rootDir, 'furniro'), args: ['run', 'dev'] },
];

const reset = '\x1b[0m';
const children = [];

function prefixStream(stream, label, color, target) {
  let buf = '';
  stream.on('data', (chunk) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${color}[${label}]${reset} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buf) target.write(`${color}[${label}]${reset} ${buf}\n`);
  });
}

console.log('\x1b[32m🚀 Đang khởi động đồng thời Backend (4000) & Frontend (3000) trong 1 terminal...\x1b[0m');
console.log('   Nhấn Ctrl+C để dừng cả hai.\n');

for (const svc of services) {
  const child = spawn(npmCmd, svc.args, {
    cwd: svc.cwd,
    shell: isWin,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.push(child);
  prefixStream(child.stdout, svc.name, svc.color, process.stdout);
  prefixStream(child.stderr, svc.name, svc.color, process.stderr);

  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${svc.color}[${svc.name}]${reset} đã dừng với mã lỗi ${code}`);
    }
  });
}

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\n🛑 Đang dừng Backend và Frontend...');
  for (const child of children) {
    if (!child.killed && child.pid) {
      if (isWin) {
        spawnSync('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', () => {
  if (!shuttingDown) shutdown();
});
