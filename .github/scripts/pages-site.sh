#!/bin/sh
# Turns the downloaded pages-<brand> artifacts in $1 into the GitHub Pages site: one folder per brand
# with its preview pages and screenshots, and an index page that shows every brand's screenshots.
set -e
cd "$1"
for dir in pages-*; do
  [ -d "$dir" ] || { echo "no pages-* artifacts in $1" >&2; exit 1; }
  mv "$dir" "${dir#pages-}"
done
commit=${GITHUB_SHA:-$(git rev-parse HEAD 2>/dev/null || echo unknown)}
{
  printf '%s\n' '<!DOCTYPE html>' '<html lang="en">' '<head>' '<meta charset="utf-8">' \
    '<meta name="viewport" content="width=device-width, initial-scale=1">' '<title>antora-ui preview of master</title>' \
    '<style>body{font-family:sans-serif;margin:2rem;max-width:1320px}img{max-width:100%;border:1px solid #ccc}figure{margin:1rem 0}</style>' \
    '</head>' '<body>' '<h1>antora-ui preview of master</h1>'
  echo "<p>Built from commit <a href=\"https://github.com/${GITHUB_REPOSITORY:-vshn/antora-ui}/commit/$commit\">$commit</a>.</p>"
  # brand names are checked against ^[a-z0-9][a-z0-9_-]*$ in the brands job, so they are safe in HTML
  for brand in */; do
    brand=${brand%/}
    echo "<h2 id=\"$brand\">$brand</h2>"
    echo "<p><a href=\"$brand/index.html\">Style guide page</a>, <a href=\"$brand/404.html\">404 page</a></p>"
    for png in "$brand"/screenshots/*.png; do
      [ -f "$png" ] || continue
      name=$(basename "$png" .png)
      echo "<figure><img src=\"$png\" alt=\"$brand: $name\" loading=\"lazy\"><figcaption>$name</figcaption></figure>"
    done
  done
  printf '%s\n' '</body>' '</html>'
} > index.html
