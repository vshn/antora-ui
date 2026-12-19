'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')
const { test, expect } = require('@playwright/test')

const lintCss = require('../gulp.d/tasks/lint-css')

// runs the gulp task on one file and resolves to the error it reports, or to null
function lint (css) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-css-'))
  fs.writeFileSync(path.join(dir, 'sample.css'), css)
  return new Promise((resolve) => lintCss([path.join(dir, '*.css')])((err) => resolve(err || null)))
    .finally(() => fs.rmSync(dir, { recursive: true, force: true }))
}

test('the CSS lint fails on a rule violation and names it', async () => {
  const err = await lint('a {\n  color: #ffffff;\n}\n')
  expect(err).not.toBeNull()
  expect(String(err.message)).toMatch(/color-hex-length/)
})

test('the CSS lint passes clean CSS', async () => {
  expect(await lint('a {\n  color: #fff;\n}\n')).toBeNull()
})
