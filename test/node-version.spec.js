'use strict'

const fs = require('fs')
const path = require('path')
const { test, expect } = require('@playwright/test')

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')

// .nvmrc, the README's nvm commands and CI's release jobs must all name the oldest Node major
// the engines range allows, so raising the floor in one place and forgetting another fails here.
test('the Node floor is the same everywhere', () => {
  const floor = read('package.json').match(/"node": "\^(\d+)\./)[1]
  expect(read('.nvmrc').trim()).toBe(floor)
  expect([...read('README.adoc').matchAll(/nvm (?:install|use|alias default) (\d+)/g)].map((m) => m[1]))
    .toEqual([floor, floor, floor])
  const workflow = read('.github/workflows/gulp.yml')
  expect(workflow).toContain(`node: ['${floor}']`)
  // the release, Pages and screenshot steps run only in the floor's jobs
  expect([...new Set([...workflow.matchAll(/matrix\.node [!=]= '(\d+)'/g)].map((m) => m[1]))]).toEqual([floor])
})
