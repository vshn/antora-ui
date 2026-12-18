'use strict'

const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { test, expect } = require('@playwright/test')

const ROOT = path.join(__dirname, '..')
// Text and timestamp chunks are what image editors add, and the build no longer strips them:
// commit PNGs after `optipng -o3 -strip all`, as README.adoc, "Images", says.
const METADATA = new Set(['tEXt', 'zTXt', 'iTXt', 'tIME'])

function chunkTypes (buffer) {
  const types = []
  for (let i = 8; i < buffer.length; i += 12 + buffer.readUInt32BE(i)) types.push(buffer.toString('latin1', i + 4, i + 8))
  return types
}

test('commits PNG images already optimized, without editor metadata', () => {
  const pngs = execFileSync('git', ['ls-files', '*.png'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
  expect(pngs.length).toBeGreaterThan(0)
  const withMetadata = pngs
    .map((file) => [file, chunkTypes(fs.readFileSync(path.join(ROOT, file))).filter((type) => METADATA.has(type))])
    .filter(([, found]) => found.length)
    .map(([file, found]) => `${file}: ${[...new Set(found)].join(', ')}`)
  expect(withMetadata).toEqual([])
})
