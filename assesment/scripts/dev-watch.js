#!/usr/bin/env node
const esbuild = require('esbuild')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const dist = path.join(root, 'dist')
if (!fs.existsSync(dist)) fs.mkdirSync(dist, { recursive: true })

function writeManifest() {
  const manifestPath = path.join(root, 'manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  if (manifest.background && manifest.background.service_worker) manifest.background.service_worker = 'background.js'
  if (manifest.content_scripts && manifest.content_scripts.length) {
    for (const cs of manifest.content_scripts) cs.js = ['contentScript.js']
  }
  if (manifest.action && manifest.action.default_popup) manifest.action.default_popup = 'popup/index.html'
  fs.writeFileSync(path.join(dist, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')
  console.log('[dev-watch] manifest written to dist/manifest.json')
}

async function start() {
  console.log('[dev-watch] starting esbuild watchers for background and content script...')

  // background watcher
  await esbuild.build({
    entryPoints: [path.join(root, 'src', 'background.ts')],
    bundle: true,
    outfile: path.join(dist, 'background.js'),
    platform: 'browser',
    format: 'iife',
    target: ['chrome108'],
    sourcemap: true,
    legalComments: 'none',
    watch: {
      onRebuild(error, result) {
        if (error) console.error('[dev-watch][background] rebuild failed:', error)
        else console.log('[dev-watch][background] rebuilt')
        writeManifest()
      }
    }
  })
  console.log('[dev-watch][background] initial build done')

  // content script watcher
  await esbuild.build({
    entryPoints: [path.join(root, 'src', 'content', 'contentScript.tsx')],
    bundle: true,
    outfile: path.join(dist, 'contentScript.js'),
    platform: 'browser',
    format: 'iife',
    target: ['chrome108'],
    sourcemap: true,
    loader: { '.ts': 'ts', '.tsx': 'tsx' },
    jsx: 'automatic',
    watch: {
      onRebuild(error, result) {
        if (error) console.error('[dev-watch][content] rebuild failed:', error)
        else console.log('[dev-watch][content] rebuilt')
        writeManifest()
      }
    }
  })
  console.log('[dev-watch][content] initial build done')

  // write manifest initially
  writeManifest()

  console.log('[dev-watch] watching for changes. Run `npm run dev` in another terminal for popup hot-reload.')

  // keep process alive
  process.stdin.resume()
  const shutdown = () => {
    console.log('[dev-watch] shutting down')
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start().catch(err => {
  console.error('[dev-watch] fatal error', err)
  process.exit(1)
})
