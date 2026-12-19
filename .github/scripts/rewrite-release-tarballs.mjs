/**
 * Rewrite packed tarballs so GitHub Release installs work before npm publish.
 *
 * `pnpm pack` turns `workspace:*` into a real version such as `0.1.0`. That is
 * correct for `npm publish`, but an outside `pnpm add <vue.tgz>` would then
 * look up `@ocean-office-viewer/core@0.1.0` on the registry. Release tarballs instead
 * point those internal dependencies at the matching GitHub Release asset URLs.
 */
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sourceDir = process.argv[2] || 'out';
const destDir = process.argv[3] || 'out/release';
const repository = process.env.GITHUB_REPOSITORY || 'edison199169/office-viewer';
const tag = process.env.GITHUB_REF_NAME || process.env.RELEASE_TAG;

if (!tag) {
  console.error('GITHUB_REF_NAME or RELEASE_TAG is required');
  process.exit(1);
}

function tarballFileName(packageName, version) {
  return `${packageName.replace(/^@/, '').replace('/', '-')}-${version}.tgz`;
}

function releaseUrl(packageName, version) {
  return `https://github.com/${repository}/releases/download/${tag}/${tarballFileName(packageName, version)}`;
}

function rewriteDependencyMap(deps, version) {
  if (!deps) return false;
  let changed = false;
  for (const name of Object.keys(deps)) {
    if (!name.startsWith('@ocean-office-viewer/')) continue;
    deps[name] = releaseUrl(name, version);
    changed = true;
  }
  return changed;
}

mkdirSync(destDir, { recursive: true });

const tarballs = readdirSync(sourceDir).filter((name) => name.endsWith('.tgz'));
if (tarballs.length === 0) {
  console.error(`no tarballs found in ${sourceDir}`);
  process.exit(1);
}

for (const file of tarballs) {
  const sourcePath = join(sourceDir, file);
  const tarballPath = join(destDir, file);
  copyFileSync(sourcePath, tarballPath);

  const unpackDir = mkdtempSync(join(tmpdir(), 'ov-release-'));
  try {
    execFileSync('tar', ['-xzf', tarballPath, '-C', unpackDir], { stdio: 'inherit' });
    const pkgPath = join(unpackDir, 'package', 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    const version = pkg.version;
    const changed =
      rewriteDependencyMap(pkg.dependencies, version) ||
      rewriteDependencyMap(pkg.optionalDependencies, version) ||
      rewriteDependencyMap(pkg.peerDependencies, version);

    if (JSON.stringify(pkg).includes('workspace:')) {
      throw new Error(`${file} still contains a workspace: protocol`);
    }

    if (changed) {
      writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
      rmSync(tarballPath);
      execFileSync('tar', ['-czf', tarballPath, '-C', unpackDir, 'package'], {
        stdio: 'inherit',
      });
      console.log(`rewrote ${file} internal deps to GitHub Release URLs`);
    } else {
      console.log(`kept ${file} unchanged`);
    }
  } finally {
    rmSync(unpackDir, { recursive: true, force: true });
  }
}
