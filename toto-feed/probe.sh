#!/bin/bash
# 국내 경기 자료를 어디서 받을 수 있는지 시험 (결과는 probe-out/ 에 저장)
mkdir -p probe-out
UA="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36"
D1=$(date -u +%Y-%m-%d); D2=$(date -u -d '+7 day' +%Y-%m-%d); D0=$(date -u -d '-10 day' +%Y-%m-%d)
for c in "basketball kbl" "basketball wkbl" "volleyball kovo" "baseball kbo" "kfootball kleague"; do
  set -- $c
  curl -s -m 20 -A "$UA" -H "Referer: https://m.sports.naver.com/" -o "probe-out/naver-$2.json" -w "naver $2 %{http_code} %{size_download}\n" \
    "https://api-gw.sports.naver.com/schedule/games?fields=basic%2CsuperCategoryId%2CcategoryName%2Cstadium&upperCategoryId=$1&categoryId=$2&fromDate=$D0&toDate=$D2&size=500" >> probe-out/status.txt
done
for u in "https://www.betman.co.kr/main/mainPage/gamebuy/buyableGameList.do" "https://www.betman.co.kr/" "https://www.kbl.or.kr/" "https://www.kovo.co.kr/"; do
  n=$(echo "$u" | sed 's#https://##; s#[/.]#_#g')
  curl -s -m 20 -A "$UA" -L -o "probe-out/$n.html" -w "$u %{http_code} %{size_download}\n" "$u" >> probe-out/status.txt
done
for f in probe-out/*.json; do head -c 1500 "$f" > "$f.head"; rm "$f"; done
for f in probe-out/*.html; do head -c 3000 "$f" > "$f.head"; rm "$f"; done
cat probe-out/status.txt
