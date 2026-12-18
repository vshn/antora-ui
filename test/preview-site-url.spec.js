'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')
const { test, expect } = require('@playwright/test')

const ROOT = path.join(__dirname, '..')

// The GitHub Pages copy of the preview must not link its header to the sample model's
// http://localhost:5252, which would send visitors to their own machine.
test('an empty PREVIEW_SITE_URL links the header to the preview itself', async ({ page }) => {
  // the web server of the suite has built the UI into public/_, which the pages are rendered with
  await page.goto('/index.html')
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-pages-'))
  const script = `require('./gulp.d/tasks/build-preview-pages')('public/_', 'preview-src', ${JSON.stringify(dest)})()
    .catch((err) => { console.error(err); process.exit(1) })`
  execFileSync(process.execPath, ['-e', script], { cwd: ROOT, env: { ...process.env, PREVIEW_SITE_URL: '' } })
  const html = fs.readFileSync(path.join(dest, 'index.html'), 'utf8')
  const title = html.match(/<a href="([^"]*)">Documentation Preview/)
  expect(title, 'header title link not found').not.toBeNull()
  expect(title[1]).toBe('index.html')
  fs.rmSync(dest, { recursive: true, force: true })
})
