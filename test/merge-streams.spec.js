'use strict'

const { Readable } = require('stream')
const { test, expect } = require('@playwright/test')
const vfs = require('vinyl-fs')
const path = require('path')

const mergeStreams = require('../gulp.d/lib/merge-streams')

const collect = (stream) => new Promise((resolve, reject) => {
  const items = []
  stream.on('data', (item) => items.push(item)).on('end', () => resolve(items)).on('error', reject)
})

// vinyl-fs 4 streams are streamx streams, whose pipe() ignores { end: false }, so merge-stream
// ended the merged stream with its first source and the bundle lost every later file
test('merges vinyl-fs and Node streams without dropping files', async () => {
  const opts = { cwd: path.join(__dirname, '..', 'src'), base: path.join(__dirname, '..', 'src') }
  const files = await collect(mergeStreams(
    vfs.src('css/*.css', opts),
    Readable.from(['a', 'b'], { objectMode: true }),
    vfs.src('img/*.svg', opts)
  ))
  const css = files.filter((it) => it.relative && it.relative.startsWith('css'))
  const svg = files.filter((it) => it.relative && it.relative.startsWith('img'))
  expect(css.length).toBeGreaterThan(10)
  expect(svg.length).toBeGreaterThan(5)
  expect(files.filter((it) => typeof it === 'string')).toEqual(['a', 'b'])
})

test('passes on an error from any source', async () => {
  const failing = new Readable({ objectMode: true, read () { this.destroy(new Error('boom')) } })
  await expect(collect(mergeStreams(Readable.from([1], { objectMode: true }), failing))).rejects.toThrow('boom')
})

test('fails instead of hanging when a source closes before it ends', async () => {
  const aborted = new Readable({ objectMode: true, read () { this.destroy() } })
  const merged = mergeStreams(Readable.from([1], { objectMode: true }), aborted)
  await expect(collect(merged)).rejects.toThrow(/closed before/)
})
