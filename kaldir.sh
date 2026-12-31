#!/bin/bash
# Mola Zili'ni Mac'ten kaldırır (ayarlar dahil).
pkill -f "Mola Zili.app/Contents/MacOS/Mola Zili" 2>/dev/null
rm -rf "$HOME/Applications/Mola Zili.app" "$HOME/Library/Application Support/Mola Zili" "$HOME/Library/Application Support/mola-zili"
echo "Kaldırıldı. Açılışta başlama kaydı kaldıysa: Sistem Ayarları > Genel > Oturum Açma Öğeleri."
