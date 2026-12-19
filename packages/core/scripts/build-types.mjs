import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(packageRoot, 'package.json'));
const tsc = require.resolve('typescript/lib/tsc.js');
const result = spawnSync(process.execPath, [
  tsc,
  '-p', join(packageRoot, 'tsconfig.json'),
  '--emitDeclarationOnly',
  '--noEmit', 'false',
  '--pretty', 'false',
], { stdio: 'inherit', cwd: packageRoot });
process.exit(result.status ?? 1);
