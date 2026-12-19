'use strict'

const log = require('fancy-log')

// stylelint is an ES module; its API takes the globs itself, so no gulp plugin is needed
module.exports = (files) => (done) =>
  import('stylelint')
    .then(({ default: stylelint }) => stylelint.lint({ files, formatter: 'string' }))
    .then(({ errored, report }) => {
      if (report.trim()) log(report)
      done(errored ? new Error(`CSS lint failed\n${report}`) : undefined)
    }, done)
