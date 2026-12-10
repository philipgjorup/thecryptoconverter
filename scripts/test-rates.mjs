import { spawnSync } from 'node:child_process'
import esbuild from 'esbuild'
import os from 'node:os'
import path from 'node:path'

const outfile = path.join(os.tmpdir(), `rate-rates-${process.pid}.mjs`)
await esbuild.build({
  entryPoints: ['src/rates-core.test.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile,
})

const result = spawnSync(process.execPath, ['--test', outfile], { stdio: 'inherit' })
process.exit(result.status ?? 1)
