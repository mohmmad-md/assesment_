#!/usr/bin/env node
const esbuild = require('esbuild')
const fs = require('fs')
const path = require('path')

async function run() {
  const root = path.resolve(__dirname, '..')
  const dist = path.join(root, 'dist')
  if (!fs.existsSync(dist)) fs.mkdirSync(dist, { recursive: true })

  console.log('Bundling background (service worker) to dist/background.js')
  await esbuild.build({
    entryPoints: [path.join(root, 'src', 'background.ts')],
    bundle: true,
    outfile: path.join(dist, 'background.js'),
    platform: 'browser',
    format: 'iife',
    target: ['chrome108'],
    minify: true,
    legalComments: 'none'
  })

  console.log('Bundling content script to dist/contentScript.js')
  await esbuild.build({
    entryPoints: [path.join(root, 'src', 'content', 'contentScript.tsx')],
    bundle: true,
    outfile: path.join(dist, 'contentScript.js'),
    platform: 'browser',
    format: 'iife',
    target: ['chrome108'],
    minify: true,
    loader: { '.ts': 'ts', '.tsx': 'tsx' },
    jsx: 'automatic'
  })

  // Read and adapt manifest
  const manifestPath = path.join(root, 'manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))

  if (manifest.background && manifest.background.service_worker) {
    manifest.background.service_worker = 'background.js'
  }
  if (manifest.content_scripts && manifest.content_scripts.length) {
    for (const cs of manifest.content_scripts) {
      cs.js = ['contentScript.js']
    }
  }
  if (manifest.action && manifest.action.default_popup) {
    manifest.action.default_popup = 'popup/index.html'
  }

  // ensure web_accessible_resources is present and points to popup assets
  manifest.web_accessible_resources = manifest.web_accessible_resources || []

  fs.writeFileSync(path.join(dist, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')
  console.log('Manifest written to dist/manifest.json')
  console.log('Build helper finished — dist/ is ready for loading as unpacked extension.')
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
