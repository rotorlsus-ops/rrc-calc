#!/bin/bash
mkdir -p probe-out
UA="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36"
curl -s -m 30 -A "$UA" -L -c /tmp/cj -o /tmp/bm.html "https://www.betman.co.kr/"
grep -oE '[A-Za-z0-9_/.-]+\.do' /tmp/bm.html | sort -u > probe-out/betman-do.txt
grep -oE 'src="[^"]+\.js[^"]*"' /tmp/bm.html | sort -u > probe-out/betman-js.txt
for js in $(grep -oE 'src="[^"]+\.js' /tmp/bm.html | sed 's/src="//' | grep -v http | head -40); do
  curl -s -m 20 -A "$UA" "https://www.betman.co.kr$js" | grep -oE '"/[A-Za-z0-9_/.-]+\.do"|'"'"'/[A-Za-z0-9_/.-]+\.do'"'" >> probe-out/betman-js-do.txt
done
sort -u -o probe-out/betman-js-do.txt probe-out/betman-js-do.txt
# 네이버 다시 (자세한 오류)
curl -s -m 20 -A "$UA" -o /dev/null -w "naver %{http_code} %{errormsg}\n" "https://api-gw.sports.naver.com/schedule/games?fields=basic&upperCategoryId=basketball&categoryId=kbl&fromDate=2026-12-15&toDate=2026-12-27" >> probe-out/status.txt 2>&1
curl -s -m 20 -A "$UA" -o probe-out/kbl.html -w "kbl sched %{http_code} %{size_download}\n" "https://www.kbl.or.kr/match/schedule" >> probe-out/status.txt
curl -s -m 20 -A "$UA" -o probe-out/kovo.html -w "kovo sched %{http_code} %{size_download}\n" "https://www.kovo.co.kr/game/v-league/11110_schedule_list.asp" >> probe-out/status.txt
curl -s -m 20 -A "$UA" -o probe-out/kbl-home.html -w "kbl home %{http_code} %{size_download}\n" "https://www.kbl.or.kr/" >> probe-out/status.txt
for f in probe-out/*.html; do head -c 6000 "$f" > "$f.head"; rm "$f"; done
cat probe-out/*
