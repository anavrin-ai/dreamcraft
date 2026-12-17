#!/bin/sh
# Builds DreamCraft, updates the signed Flatpak repository and publishes it on GitHub Pages
# (branch gh-pages, always a single commit), at https://anavrin-ai.github.io/dreamcraft/
# Also writes DreamCraft.flatpak, the single-file installer for the GitHub release.
#
# Needs:  flatpak install --user flathub org.flatpak.Builder
#         the signing key in $DREAMCRAFT_GPG_HOME (default ~/.local/share/dreamcraft/flatpak-gpg)
set -e
cd "$(dirname "$0")/../.."
APP=io.github.anavrin_ai.DreamCraft
URL=https://anavrin-ai.github.io/dreamcraft
GPG_HOME=${DREAMCRAFT_GPG_HOME:-$HOME/.local/share/dreamcraft/flatpak-gpg}
KEY=$(gpg --homedir "$GPG_HOME" --list-secret-keys --with-colons | awk -F: '/^fpr/{print $10; exit}')
[ -n "$KEY" ] || { echo "No signing key in $GPG_HOME"; exit 1; }
SIGN="--gpg-sign=$KEY --gpg-homedir=$GPG_HOME"

flatpak run --filesystem="$GPG_HOME" org.flatpak.Builder --user --force-clean --install-deps-from=flathub \
  --default-branch=stable --repo=.flatpak-repo $SIGN build-dir packaging/flatpak/$APP.yml
flatpak build-update-repo $SIGN --title=DreamCraft --default-branch=stable \
  --generate-static-deltas --prune --prune-depth=0 .flatpak-repo

gpg --homedir "$GPG_HOME" --export "$KEY" > .flatpak-key.gpg
B64=$(base64 -w0 .flatpak-key.gpg)
flatpak build-bundle --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
  --repo-url=$URL/repo/ --gpg-keys=.flatpak-key.gpg .flatpak-repo DreamCraft.flatpak $APP stable

# the site: the repository, the one-click install file and a small page
rm -rf .pages && mkdir .pages && cp -r .flatpak-repo .pages/repo && touch .pages/.nojekyll
cat > .pages/DreamCraft.flatpakref <<REF
[Flatpak Ref]
Name=$APP
Branch=stable
Title=DreamCraft
Url=$URL/repo/
SuggestRemoteName=dreamcraft
IsRuntime=false
RuntimeRepo=https://dl.flathub.org/repo/flathub.flatpakrepo
Homepage=https://github.com/anavrin-ai/dreamcraft
Icon=$URL/icon.png
GPGKey=$B64
REF
cat > .pages/dreamcraft.flatpakrepo <<REF
[Flatpak Repo]
Title=DreamCraft
Url=$URL/repo/
Homepage=https://github.com/anavrin-ai/dreamcraft
Icon=$URL/icon.png
GPGKey=$B64
REF
cp assets/app-icon/hicolor/256x256/apps/dreamcraft.png .pages/icon.png
cp packaging/flatpak/pages-index.html .pages/index.html

ORIGIN=$(git remote get-url origin)
cd .pages
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Flatpak repository for $(git -C .. describe --tags --always)"
git push -q --force "$ORIGIN" gh-pages
echo "Published: $URL/"
