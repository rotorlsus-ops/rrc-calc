#!/bin/bash
mkdir -p probe-out
UA="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36"
curl -s -m 30 -A "$UA" -L -o /tmp/bm.html -w "betman main %{http_code} %{size_download} %{url_effective}\n" "https://www.betman.co.kr/" >> probe-out/status.txt
head -c 4000 /tmp/bm.html > probe-out/betman-head.txt
grep -oiE '(gmId|gameSlip|buyAble|proto|\.do)[^"'"'"' <]{0,80}' /tmp/bm.html | sort -u | head -80 > probe-out/betman-grep.txt
curl -s -m 20 -A "$UA" -o probe-out/tsdb.json -w "tsdb %{http_code} %{size_download}\n" "https://www.thesportsdb.com/api/v1/json/3/search_all_leagues.php?c=South%20Korea" >> probe-out/status.txt
curl -s -m 20 -A "$UA" -o probe-out/sofa.json -w "sofa %{http_code} %{size_download}\n" "https://api.sofascore.com/api/v1/sport/basketball/scheduled-events/2026-12-20" >> probe-out/status.txt
curl -s -m 20 -A "$UA" -o probe-out/espn.json -w "espn %{http_code} %{size_download}\n" "https://site.api.espn.com/apis/site/v2/sports/baseball/kbo/scoreboard" >> probe-out/status.txt
curl -s -m 20 -A "$UA" -H "Content-Type: application/x-www-form-urlencoded; charset=UTF-8" -H "X-Requested-With: XMLHttpRequest" -H "Referer: https://www.betman.co.kr/" -o probe-out/bm-api1.json -w "betman api1 %{http_code} %{size_download}\n" --data "gmId=G101" "https://www.betman.co.kr/buyPsblGame/inqCacheBuyAbleGameInfoList.do" >> probe-out/status.txt
python3 - <<'PY'
import json
try:
  d=json.load(open('probe-out/tsdb.json'));open('probe-out/tsdb-short.txt','w').write('\n'.join(f"{l.get('idLeague')} {l.get('strLeague')} {l.get('strSport')}" for l in (d.get('countries') or d.get('countrys') or [])))
except Exception as e: open('probe-out/tsdb-short.txt','w').write('err '+str(e))
PY
for f in probe-out/sofa.json probe-out/espn.json probe-out/bm-api1.json; do head -c 1500 "$f" > "$f.head" 2>/dev/null; rm -f "$f"; done
rm -f probe-out/tsdb.json
