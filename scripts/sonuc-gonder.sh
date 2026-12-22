#!/bin/bash
# Ekran görüntüsü ve günlükleri "sonuc-..." dalına koyar (yalnızca son sonuç tutulur)
B="sonuc-$1"; mkdir -p shots; cp *.log ios/build.log shots/ 2>/dev/null
find shots -size +40M -delete
echo "$2 $(date -u)" > shots/durum.txt
cd shots && rm -rf .git && git init -q -b "$B"
git config user.name "github-actions[bot]"; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A && git commit -qm "Deneme sonucu" && git push -qf "https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY" "$B"
