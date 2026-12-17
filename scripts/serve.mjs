import { spawn } from 'node:child_process';
import path from 'node:path';

const port = process.env.PORT || '8081';
const expoCli = path.resolve(process.cwd(), 'node_modules', 'expo', 'bin', 'cli');

const child = spawn(process.execPath, [expoCli, 'serve', '--port', String(port)], {
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
