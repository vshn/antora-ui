'use strict'

const autoprefixer = require('autoprefixer')
const browserify = require('browserify')
const buffer = require('vinyl-buffer')
const concat = require('gulp-concat')
const cssnano = require('cssnano')
const fs = require('fs-extra')
const merge = require('../lib/merge-streams')
const ospath = require('path')
const path = ospath.posix
const postcss = require('gulp-postcss')
const postcssCalc = require('postcss-calc')
const postcssImport = require('postcss-import')
const postcssUrl = require('postcss-url')
const postcssVar = require('postcss-custom-properties')
const { optimize: optimizeSvg } = require('svgo')
const { Transform } = require('stream')
const map = (transform) => new Transform({ objectMode: true, transform })
const through = () => map((file, enc, next) => next(null, file))
const uglify = require('gulp-uglify')
const vfs = require('vinyl-fs')

module.exports = (src, dest, preview) => () => {
  // vinyl-fs 4 decodes file contents as UTF-8 by default, which corrupts fonts and images
  const opts = { base: src, cwd: src, encoding: false }
  const copyFont = (asset) => {
    const relpath = asset.pathname.substr(1)
    const abspath = require.resolve(relpath)
    const basename = ospath.basename(abspath)
    const destpath = ospath.join(dest, 'font', basename)
    if (!fs.pathExistsSync(destpath)) fs.copySync(abspath, destpath)
    return path.join('..', 'font', basename)
  }
  const sourcemaps = preview || process.env.SOURCEMAPS === 'true'
  const postcssPlugins = [
    postcssImport,
    (css, { messages, opts: { file } }) =>
      Promise.all(
        messages
          .reduce((accum, { file: depPath, type }) => (type === 'dependency' ? accum.concat(depPath) : accum), [])
          .map((importedPath) => fs.stat(importedPath).then(({ mtime }) => mtime))
      ).then((mtimes) => {
        const newestMtime = mtimes.reduce((max, curr) => (!max || curr > max ? curr : max), file.stat.mtime)
        if (newestMtime > file.stat.mtime) file.stat.mtimeMs = +(file.stat.mtime = newestMtime)
      }),
    postcssUrl([
      { filter: '**/~typeface-*/files/*', url: copyFont },
      { filter: '**/~@fortawesome/fontawesome-free/webfonts/*', url: copyFont },
    ]),
    postcssVar({ preserve: preview }),
    // postcss-custom-properties 13+ always keeps the :root declarations; drop them once var() is resolved
    preview ? () => {} : { postcssPlugin: 'drop-root-custom-properties', OnceExit: dropRootCustomProperties },
    preview ? postcssCalc : () => {},
    autoprefixer,
    // cssnano 5+ is a plugin pack that rewrites ::before to :before at OnceExit, so the fixer runs at OnceExit after it
    preview ? () => {} : cssnano(),
    preview ? () => {} : { postcssPlugin: 'pseudo-element-fixer', OnceExit: postcssPseudoElementFixer },
  ]

  return merge(
    vfs
      .src('js/+([0-9])-*.js', { ...opts, sourcemaps })
      .pipe(uglify())
      // NOTE concat already uses stat from newest combined file
      .pipe(concat('js/site.js')),
    vfs
      .src('js/vendor/*.js', { ...opts, read: false })
      .pipe(
        // see https://gulpjs.org/recipes/browserify-multiple-destination.html
        map((file, enc, next) => {
          if (file.relative.endsWith('.bundle.js')) {
            const mtimePromises = []
            const bundlePath = file.path
            browserify(file.relative, { basedir: src, detectGlobals: false })
              .plugin('browser-pack-flat/plugin')
              .on('file', (bundledPath) => {
                if (bundledPath !== bundlePath) mtimePromises.push(fs.stat(bundledPath).then(({ mtime }) => mtime))
              })
              .bundle((bundleError, bundleBuffer) =>
                Promise.all(mtimePromises).then((mtimes) => {
                  const newestMtime = mtimes.reduce((max, curr) => (curr > max ? curr : max), file.stat.mtime)
                  if (newestMtime > file.stat.mtime) file.stat.mtimeMs = +(file.stat.mtime = newestMtime)
                  if (bundleBuffer !== undefined) file.contents = bundleBuffer
                  file.path = file.path.slice(0, file.path.length - 10) + '.js'
                  next(bundleError, file)
                })
              )
          } else {
            fs.readFile(file.path, 'UTF-8').then((contents) => {
              file.contents = Buffer.from(contents)
              next(null, file)
            })
          }
        })
      )
      .pipe(buffer())
      .pipe(uglify()),
    // NOTE use this statement to bundle a JavaScript library that cannot be browserified, like jQuery
    //vfs.src(require.resolve('<package-name-or-require-path>'), opts).pipe(concat('js/vendor/<library-name>.js')),
    vfs
      .src(['css/site.css', 'css/vendor/*.css'], { ...opts, sourcemaps })
      .pipe(postcss((file) => ({ plugins: postcssPlugins, options: { file } }))),
    vfs.src('font/*.{ttf,woff*(2)}', opts),
    // PNGs are committed already optimized (README.adoc, "Images"), so only the SVGs are minified
    vfs.src('img/**/*.{gif,ico,jpg,png,svg}', opts).pipe(preview ? through() : map(minifySvg)),
    vfs.src('helpers/*.js', opts),
    vfs.src('layouts/*.hbs', opts),
    vfs.src('partials/*.hbs', opts)
  ).pipe(vfs.dest(dest, { sourcemaps: sourcemaps && '.' }))
}

// The sprite in octicons-16.svg is addressed as #icon-* and #view-*, and its <desc> holds the license.
// The icons come from Inkscape with inline styles, which keep svgo from folding their transforms.
const SVGO_CONFIG = {
  multipass: true,
  plugins: [
    'convertStyleToAttrs',
    {
      name: 'preset-default',
      params: { overrides: { cleanupIds: { preservePrefixes: ['icon-', 'view-'] }, removeDesc: false } },
    },
  ],
}

function minifySvg (file, enc, next) {
  if (file.extname !== '.svg') return next(null, file)
  try {
    file.contents = Buffer.from(optimizeSvg(file.contents.toString(), { ...SVGO_CONFIG, path: file.path }).data)
  } catch (err) {
    return next(err)
  }
  next(null, file)
}

function postcssPseudoElementFixer (css, result) {
  css.walkRules(/(?:^|[^:]):(?:before|after)/, (rule) => {
    rule.selector = rule.selectors.map((it) => it.replace(/(^|[^:]):(before|after)$/, '$1::$2')).join(',')
  })
}

function dropRootCustomProperties (css) {
  css.walkRules(':root', (rule) => {
    rule.walkDecls(/^--/, (decl) => decl.remove())
    if (!rule.nodes.length) rule.remove()
  })
}
