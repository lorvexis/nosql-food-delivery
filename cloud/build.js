import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { build } from 'esbuild'
const root = 'client/dist/'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const files = {}
for (const file of readdirSync(root, {
  recursive: true,
  withFileTypes: false,
})) {
  const type = types[extname(file)]
  if (type)
    files['/' + file.replaceAll('\\', '/')] = [
      type,
      readFileSync(root + file).toString('base64'),
    ]
}
await build({
  entryPoints: ['cloud/worker.js'],
  outfile: 'dist/server/index.js',
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  bundle: true,
  define: { STATIC_FILES: JSON.stringify(files) },
})
