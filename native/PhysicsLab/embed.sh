#!/bin/sh
# Xcode Run Script: /bin/sh "$SRCROOT/embed.sh"
# This phase owns Site in the app bundle. Do not add a second Copy Resources rule.
set -eu
set -o pipefail
export LC_ALL=C
fail() { echo "error: PhysicsLab Site: $*" >&2; exit 1; }

lab=$(CDPATH= cd -P "$(dirname "$0")" && pwd)
site="$lab/Site"
receipt=PhysicsLab.sha256
prepare="$lab/../PhysicsLabTools/prepare.cjs"
: "${TARGET_BUILD_DIR:?Run this script from the PhysicsLab Xcode target}"
: "${UNLOCALIZED_RESOURCES_FOLDER_PATH:?Missing Xcode resources location}"
case "$UNLOCALIZED_RESOURCES_FOLDER_PATH" in
  /*|../*|*/../*) fail "Invalid Xcode resources path" ;;
  *.app/Contents/Resources|*.app) ;;
  *) fail "Expected an app resource folder" ;;
esac
dest="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/Site"

# Enumerate real files rather than trusting paths in a receipt. This also
# catches extra or missing resources in a standalone distribution. Ignore
# Finder metadata. It isn't copied into a signed app.
verify() (
  [ -d "$1" ] && [ ! -L "$1" ] || fail "Missing Site or unexpected symbolic link"
  cd "$1"
  for item in "$receipt" index.html ja/index.html missions.html ja/missions.html duo/index.html ja/duo/index.html; do
    [ -s "$item" ] || fail "Missing $item in $1"
  done
  [ -z "$(/usr/bin/find . ! -type d ! -type f -print)" ] || fail "Unexpected link or special file in $1"
  /usr/bin/head -n 1 "$receipt" | /usr/bin/grep -Eq '^# PhysicsLab Site v1 [0-9a-f]{64} [0-9a-f]{64}$' ||
    fail "Unrecognized receipt in $1"
  header=$(/usr/bin/head -n 1 "$receipt")
  expected=$(/usr/bin/tail -n +2 "$receipt" | /usr/bin/shasum -a 256)
  actual=$(/usr/bin/find . -type f ! -name .DS_Store ! -path "./$receipt" -exec /usr/bin/shasum -a 256 {} + |
           /usr/bin/sed 's|  \./|  |' | /usr/bin/sort -k2 | /usr/bin/shasum -a 256)
  [ "$actual" = "$expected" ] && [ "${actual%% *}" = "${header##* }" ] ||
    fail "Site files changed in $1. Restore the original or choose a clean build folder."
)

# A source checkout has the preparer. A self-contained release only needs
# PhysicsLab/ with its Site and this script, even on a Mac without Node.
if [ -f "$prepare" ] && PATH="$PATH:/opt/homebrew/bin:/usr/local/bin" command -v node >/dev/null 2>&1; then
  PATH="$PATH:/opt/homebrew/bin:/usr/local/bin" node "$prepare"
else
  if [ -f "$prepare" ]; then
    [ -f "$site/$receipt" ] || fail "Install Node.js 18+ or provide a prepared Site folder."
    echo "warning: No Node.js. Using the packaged Site without checking website source changes."
  fi
  verify "$site"
fi

[ ! -L "$dest" ] || fail "Refusing a linked app resource folder"
if [ -d "$dest" ] && [ -n "$(/bin/ls -A "$dest")" ]; then
  verify "$dest"
  if /usr/bin/cmp -s "$site/$receipt" "$dest/$receipt"; then
    echo "PhysicsLab Site already embedded."
    exit 0
  fi
fi
/bin/mkdir -p "$dest"
# Only synchronize into a new directory or a verified earlier app build.
# A removed web resource must not survive in the signed app.
/usr/bin/rsync -rc --delete --exclude=.DS_Store "$site/" "$dest/"
verify "$dest"
echo "PhysicsLab Site embedded."
