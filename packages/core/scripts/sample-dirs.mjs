import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

export const sampleDirs = [
  path.join(root, 'apps/vue-demo/public/samples'),
  path.join(root, 'apps/react-demo/public/samples'),
];

export const rootDir = root;
