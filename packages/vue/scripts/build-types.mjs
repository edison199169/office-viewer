import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const vueTsc = require.resolve('vue-tsc/bin/vue-tsc.js');
const result = spawnSync(process.execPath, [
  vueTsc,
  '-p', 'tsconfig.json',
  '--declaration',
  '--emitDeclarationOnly',
  '--noEmit', 'false',
  '--pretty', 'false',
], { stdio: 'inherit' });
process.exit(result.status ?? 1);
