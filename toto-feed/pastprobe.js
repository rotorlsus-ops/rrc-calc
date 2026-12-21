// 시험용(앱에 안 씀): 지난 4시즌 경기마다 그 경기 전 팀 기록 + 이른/마감 배당 + 결과를 모음 → 앱 계산 시험 재료
'use strict';
const fs = require('fs');
const {csv, get, num, odd, parseDate, stats, toGames, LG, BASE, code} = require('./build.js');
const OUT = process.argv[2] || 'probe-out/past4.json';
(async () => {
  const P = [], errs = [];
  const trip = (r, ks) => { for (const k of ks) { const a = odd(r[k + 'H']), b = odd(r[k + 'D']), c = odd(r[k + 'A']); if (a && b && c) return [a, b, c]; } return null; };
  for (const y of [2022, 2023, 2024, 2025]) for (const dv of Object.keys(LG)) {
    let cur = [], prev = [];
    try { cur = csv(await get(`${BASE}mmz4281/${code(y)}/${dv}.csv`)); } catch (e) { errs.push(dv + y); continue; }
    try { prev = toGames(csv(await get(`${BASE}mmz4281/${code(y - 1)}/${dv}.csv`))); } catch (e) {}
    for (const g of cur) {
      const d = parseDate(g.Date, g.Time), hg = num(g.FTHG), ag = num(g.FTAG);
      if (!d || hg == null || ag == null) continue;
      const st = stats(cur, prev, g.HomeTeam, g.AwayTeam, d); if (!st) continue;
      const o = trip(g, ['AvgC', 'B365C']), e0 = trip(g, ['Avg', 'B365']); if (!o || !e0) continue;
      const e = {l: LG[dv], y, t: d.toISOString().slice(0, 16), h: g.HomeTeam, a: g.AwayTeam, e: e0, o, st, r: [hg, ag]};
      const sh = trip(g, ['BFEC', 'PSC']); if (sh) e.s = sh;
      const se = trip(g, ['BFE', 'PS']); if (se) e.se = se;
      P.push(e);
    }
  }
  P.sort((a, b) => a.t.localeCompare(b.t));
  fs.mkdirSync('probe-out', {recursive: true}); fs.writeFileSync(OUT, JSON.stringify({n: P.length, errs, past: P}));
  console.log('past', P.length, 'errs', errs.join(' '));
})();
