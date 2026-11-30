// Copies the built package into website/public/lib (the docs site aliases
// '@oxog/modalkit' to these files). The folder is replaced so stale shared
// chunks from previous builds do not accumulate.
import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const target = new URL('website/public/lib/', `file://${root}`)
rmSync(target, { recursive: true, force: true })
cpSync(new URL('dist/', `file://${root}`), target, { recursive: true })
console.log('Copied dist to website/public/lib')
