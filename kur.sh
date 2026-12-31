#!/bin/bash
# Mola Zili: Mac'e kurar ya da günceller.
#   curl -fsSL https://raw.githubusercontent.com/GITHUB_KULLANICI/mola-zili/main/kur.sh | bash
set -e
DEPO="${MOLA_DEPO:-GITHUB_KULLANICI/mola-zili}"
case "$(uname -m)" in arm64) MIMARI=arm64 ;; *) MIMARI=x64 ;; esac
GECICI="$(mktemp -d)"
trap 'rm -rf "$GECICI"' EXIT
echo "Mola Zili indiriliyor ($MIMARI)…"
curl -fL --progress-bar "https://github.com/$DEPO/releases/latest/download/MolaZili-mac-$MIMARI.zip" -o "$GECICI/mola.zip"
ditto -x -k "$GECICI/mola.zip" "$GECICI/ac"
HEDEF="$HOME/Applications"
mkdir -p "$HEDEF"
pkill -f "Mola Zili.app/Contents/MacOS/Mola Zili" 2>/dev/null && sleep 1 || true
rm -rf "$HEDEF/Mola Zili.app"
mv "$GECICI/ac/Mola Zili.app" "$HEDEF/"
xattr -cr "$HEDEF/Mola Zili.app"
codesign --force --deep --sign - "$HEDEF/Mola Zili.app" 2>/dev/null || echo "Uyarı: imzalanamadı, uygulama açılmayabilir."
open "$HEDEF/Mola Zili.app"
echo "Kuruldu. Menü çubuğunda (saatin solunda) fincan simgesini ara."
