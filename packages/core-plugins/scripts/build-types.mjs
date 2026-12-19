import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const tsc = require.resolve('typescript/lib/tsc.js');
const result = spawnSync(process.execPath, [
  tsc,
  '-p', 'tsconfig.json',
  '--emitDeclarationOnly',
  '--noEmit', 'false',
  '--pretty', 'false',
], { stdio: 'inherit' });
process.exit(result.status ?? 1);
