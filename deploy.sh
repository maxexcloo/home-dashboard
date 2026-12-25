#!/bin/sh
# Home Assistant tells browsers to cache everything under /local for a month, so each deploy goes into its own
# folder, v/<version>/. The start page reads version.txt uncached and opens that version; a running dashboard checks
# it every few minutes and switches over (src/kiosk/update.js).
set -eu
cd "$(dirname "$0")"

DIR=/config/www/dashboard
# Always new, as the private files can change without a commit.
VERSION=$(git rev-parse --short HEAD)-$(date +%Y%m%d%H%M%S)

# home-dashboard is a host in ~/.ssh/config (see README.md).
remote() {
  # shellcheck disable=SC2029
  ssh home-dashboard "$1"
}

remote "mkdir -p $DIR/v/$VERSION"
rsync -rlt --delete --exclude .DS_Store \
  casita-night.svg casita.svg config.js index.html memories people secrets.js src "home-dashboard:$DIR/v/$VERSION/"

remote "cat > $DIR/index.html.new && mv $DIR/index.html.new $DIR/index.html" << 'HTML'
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mi Casa, Su Casa</title><style>html, body { margin: 0; height: 100%; background: #f4ede4; }</style></head>
<body><script>
// Open the newest version, keeping any ?query. If Home Assistant can't be reached yet, try again in a moment.
fetch("version.txt", { cache: "no-store" }).then((r) => (r.ok ? r.text() : Promise.reject()))
  .then((v) => location.replace("v/" + v.trim() + "/index.html" + location.search))
  .catch(() => setTimeout(() => location.reload(), 10000));
</script></body></html>
HTML

# Publish, then keep only this version and the one before it.
remote "printf '%s' '$VERSION' > $DIR/version.txt && cd $DIR/v && ls -t | grep -vx '$VERSION' | tail -n +2 | xargs -r rm -rf \
  && find $DIR -mindepth 1 -maxdepth 1 ! -name v ! -name index.html ! -name version.txt -exec rm -rf {} +"
echo "Deployed $VERSION to /local/dashboard/index.html"
