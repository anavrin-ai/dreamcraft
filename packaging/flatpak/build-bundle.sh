#!/bin/sh
# Builds DreamCraft.flatpak, the single-file installer attached to the GitHub releases.
# Needs:  flatpak install --user flathub org.flatpak.Builder
set -e
cd "$(dirname "$0")/../.."
flatpak run org.flatpak.Builder --user --force-clean --install-deps-from=flathub --repo=.flatpak-repo \
  build-dir packaging/flatpak/io.github.anavrin_ai.DreamCraft.yml
flatpak build-bundle --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
  .flatpak-repo DreamCraft.flatpak io.github.anavrin_ai.DreamCraft
echo "DreamCraft.flatpak ready."
