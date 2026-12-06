import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('verifies Mach-O architecture in assembly and standalone bundle checks', t => {
  const dir = mkdtempSync(join(tmpdir(), 'tivity package '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, 'bin');
  const target = join(dir, 'desktop target');
  const app = join(target, 'release/bundle/macos/Tivity.app');
  const server = join(dir, 'server binary');
  const tools = join(bin, 'mock');
  mkdirSync(bin);
  mkdirSync(join(app, 'Contents/MacOS'), { recursive: true });
  mkdirSync(join(target, 'onnx'));
  writeFileSync(server, 'server', { mode: 0o755 });
  writeFileSync(join(app, 'Contents/MacOS/mindvault-desktop'), 'desktop', { mode: 0o755 });
  writeFileSync(join(target, 'onnx/microsoft.ml.onnxruntime.1.23.2.nupkg'), 'archive');
  writeFileSync(tools, `#!/bin/bash
case "$(basename "$0")" in
  uname) case "$1" in -s) echo Darwin ;; -m) echo arm64 ;; *) exit 1 ;; esac ;;
  lipo)
    [[ $# == 3 && -f "$1" && $2 == -verify_arch && $3 == arm64 ]] || exit 1
    printf '%s\\n' "$1"
    ;;
  unzip) printf '%s\\n' "$3" ;;
  pnpm|shasum|codesign) exit 0 ;;
  *) exit 1 ;;
esac
`, { mode: 0o755 });
  for (const tool of ['uname', 'lipo', 'unzip', 'pnpm', 'shasum', 'codesign']) {
    symlinkSync(tools, join(bin, tool));
  }
  const script = fileURLToPath(new URL('./package_tivity_macos.sh', import.meta.url));
  const env = {
    ...process.env,
    PATH: bin + ':' + process.env.PATH,
    TIVITY_DESKTOP_TARGET_DIR: target,
    TIVITY_SERVER_BIN: server
  };
  const bundledBinaries = ['MacOS/mindvault-desktop', 'MacOS/mv', 'Frameworks/libonnxruntime.dylib']
    .map(file => join(app, 'Contents', file));
  const assemble = spawnSync('bash', [script, '--assemble'], { env, encoding: 'utf8' });
  assert.equal(assemble.status, 0, assemble.stderr);
  assert.deepEqual(assemble.stdout.trimEnd().split('\n'), [
    server, ...bundledBinaries, 'Verified macOS bundle: ' + app
  ]);

  const check = spawnSync('bash', [script, '--check', app], { env, encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  assert.deepEqual(check.stdout.trimEnd().split('\n'), bundledBinaries);
});
