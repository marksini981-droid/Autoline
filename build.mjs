// Vercel build: kopira sajt u dist/, upisuje Sanity podešavanja i pravi administraciju (Studio) u dist/studio
import {cpSync, rmSync, writeFileSync, mkdirSync} from 'node:fs'
import {execSync} from 'node:child_process'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || ''
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

rmSync('dist', {recursive: true, force: true})
cpSync('site', 'dist', {recursive: true})
mkdirSync('dist/js', {recursive: true})
writeFileSync('dist/js/cms-config.js', `window.AUTOLINE_SANITY = ${JSON.stringify({projectId, dataset})};\n`)

if (projectId) {
  execSync('npx sanity build ../dist/studio --yes', {cwd: 'studio', stdio: 'inherit', env: process.env})
} else {
  console.log('SANITY_STUDIO_PROJECT_ID nije podešen – Studio se preskače.')
}
