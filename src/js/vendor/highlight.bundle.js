;(function () {
  'use strict'

  var hljs = require('highlight.js/lib/core')
  hljs.registerLanguage('asciidoc', require('highlight.js/lib/languages/asciidoc'))
  hljs.registerLanguage('bash', require('highlight.js/lib/languages/bash'))
  hljs.registerLanguage('c', require('highlight.js/lib/languages/c'))
  hljs.registerLanguage('clojure', require('highlight.js/lib/languages/clojure'))
  hljs.registerLanguage('cpp', require('highlight.js/lib/languages/cpp'))
  hljs.registerLanguage('csharp', require('highlight.js/lib/languages/csharp'))
  hljs.registerLanguage('css', require('highlight.js/lib/languages/css'))
  hljs.registerLanguage('dns', require('highlight.js/lib/languages/dns'))
  hljs.registerLanguage('diff', require('highlight.js/lib/languages/diff'))
  hljs.registerLanguage('dockerfile', require('highlight.js/lib/languages/dockerfile'))
  hljs.registerLanguage('elixir', require('highlight.js/lib/languages/elixir'))
  hljs.registerLanguage('go', require('highlight.js/lib/languages/go'))
  hljs.registerLanguage('groovy', require('highlight.js/lib/languages/groovy'))
  hljs.registerLanguage('haskell', require('highlight.js/lib/languages/haskell'))
  hljs.registerLanguage('ini', require('highlight.js/lib/languages/ini'))
  hljs.registerLanguage('java', require('highlight.js/lib/languages/java'))
  hljs.registerLanguage('javascript', require('highlight.js/lib/languages/javascript'))
  hljs.registerLanguage('json', require('highlight.js/lib/languages/json'))
  hljs.registerLanguage('kotlin', require('highlight.js/lib/languages/kotlin'))
  hljs.registerLanguage('makefile', require('highlight.js/lib/languages/makefile'))
  hljs.registerLanguage('markdown', require('highlight.js/lib/languages/markdown'))
  hljs.registerLanguage('nginx', require('highlight.js/lib/languages/nginx'))
  hljs.registerLanguage('nix', require('highlight.js/lib/languages/nix'))
  hljs.registerLanguage('objectivec', require('highlight.js/lib/languages/objectivec'))
  hljs.registerLanguage('perl', require('highlight.js/lib/languages/perl'))
  hljs.registerLanguage('php', require('highlight.js/lib/languages/php'))
  hljs.registerLanguage('properties', require('highlight.js/lib/languages/properties'))
  hljs.registerLanguage('puppet', require('highlight.js/lib/languages/puppet'))
  hljs.registerLanguage('python', require('highlight.js/lib/languages/python'))
  hljs.registerLanguage('ruby', require('highlight.js/lib/languages/ruby'))
  hljs.registerLanguage('rust', require('highlight.js/lib/languages/rust'))
  hljs.registerLanguage('scala', require('highlight.js/lib/languages/scala'))
  hljs.registerLanguage('shell', require('highlight.js/lib/languages/shell'))
  hljs.registerLanguage('sql', require('highlight.js/lib/languages/sql'))
  hljs.registerLanguage('swift', require('highlight.js/lib/languages/swift'))
  hljs.registerLanguage('xml', require('highlight.js/lib/languages/xml'))
  hljs.registerLanguage('yaml', require('highlight.js/lib/languages/yaml'))
  // names highlight.js 9 knew and 11 dropped: c and h were part of cpp, php3 to php7 of php
  hljs.registerAliases(['php3', 'php4', 'php5', 'php6', 'php7'], { languageName: 'php' })
  // highlight.js 11 highlights the text only and drops markup inside the block, which loses the
  // AsciiDoc callouts. Callouts always end their line, so take them out and put them back there.
  hljs.addPlugin({
    'before:highlightElement': function (data) {
      var el = data.el
      el.callouts = [].slice.call(el.querySelectorAll('i.conum')).map(function (conum) {
        var range = document.createRange()
        range.setStart(el, 0)
        range.setEndBefore(conum)
        var line = range.toString().split('\n').length - 1
        var nodes = [conum]
        var number = conum.nextElementSibling
        if (number && number.tagName === 'B') nodes.push(number)
        var html = nodes.map(function (node) { return node.outerHTML }).join('')
        nodes.forEach(function (node) { node.parentNode.removeChild(node) })
        return { line: line, html: html }
      })
    },
    'after:highlightElement': function (data) {
      var el = data.el
      if (!el.callouts || !el.callouts.length) return
      var lines = el.innerHTML.split('\n')
      el.callouts.forEach(function (callout) { lines[callout.line] += callout.html })
      el.innerHTML = lines.join('\n')
      delete el.callouts
    },
  })
  ;[].slice.call(document.querySelectorAll('pre code.hljs')).forEach(function (node) {
    hljs.highlightElement(node)
  })
})()
