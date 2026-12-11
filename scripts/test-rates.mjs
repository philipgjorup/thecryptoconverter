import { spawnSync } from 'node:child_process'
import esbuild from 'esbuild'
import os from 'node:os'
import path from 'node:path'

for (const entry of ['src/rates-core.test.ts', 'src/pairs.test.ts']) {
  const outfile = path.join(os.tmpdir(), `rate-${path.basename(entry, '.ts')}-${process.pid}.mjs`)
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
  })
  const result = spawnSync(process.execPath, ['--test', outfile], { stdio: 'inherit' })
  if (result.status) process.exit(result.status)
}
