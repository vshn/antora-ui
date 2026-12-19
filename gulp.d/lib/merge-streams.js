'use strict'

const { PassThrough } = require('stream')

// Merges object streams into one that ends after the last of them. merge-stream pipes each source with
// { end: false }, which the streamx streams of vinyl-fs 4 ignore, so the first source to end ended it.
// Reading the sources by 'data' events works for Node and streamx streams alike.
// shortcut: no backpressure, which is fine for the few hundred files of a UI build; add it if that grows.
module.exports = (...sources) => {
  const out = new PassThrough({ objectMode: true })
  let open = sources.length
  if (!open) out.end()
  for (const source of sources) {
    source
      .on('data', (item) => out.write(item))
      .on('error', (err) => out.destroy(err))
      .on('end', () => --open || out.end())
  }
  return out
}
