'use strict'

const fs = require('fs')
const path = require('path')
const { test, expect } = require('@playwright/test')

const ROOT = path.join(__dirname, '..')
// Text and timestamp chunks are what image editors add, and the build no longer strips them:
// commit PNGs after `optipng -o3 -strip all`, as README.adoc, "Images", says.
const METADATA = new Set(['tEXt', 'zTXt', 'iTXt', 'tIME'])

function chunkTypes (buffer) {
  const types = []
  for (let i = 8; i < buffer.length; i += 12 + buffer.readUInt32BE(i)) {
    types.push(buffer.toString('latin1', i + 4, i + 8))
  }
  return types
}

test('commits PNG images already optimized, without editor metadata', () => {
  // the bundle takes its images from these two folders
  const pngs = ['brands', 'src'].flatMap((dir) =>
    fs.readdirSync(path.join(ROOT, dir), { recursive: true })
      .filter((file) => file.endsWith('.png'))
      .map((file) => path.join(dir, file))
  )
  expect(pngs.length).toBeGreaterThan(0)
  const withMetadata = pngs
    .map((file) => [file, chunkTypes(fs.readFileSync(path.join(ROOT, file))).filter((type) => METADATA.has(type))])
    .filter(([, found]) => found.length)
    .map(([file, found]) => `${file}: ${[...new Set(found)].join(', ')}`)
  expect(withMetadata).toEqual([])
})
