// 시험용: 해외 경기 일정 자료가 어디까지 있는지 확인
'use strict';
const fs = require('fs');
const {csv, get, parseDate} = require('./build.js');
(async () => {
  const out = {};
  for (const f of ['fixtures.csv', 'new_league_fixtures.csv', 'new/AUT.csv', 'new/SWZ.csv', 'new/USA.csv', 'new/JPN.csv', 'new/BRA.csv', 'new/ROU.csv', 'new/MEX.csv']) {
    try { const t = await get('https://www.football-data.co.uk/' + f); const rows = csv(t);
      const h = Object.keys(rows[0] || {});
      const dates = rows.map(r => r.Date).filter(Boolean);
      out[f] = {n: rows.length, head: h.slice(0, 45).join(','), first: dates[0], last: dates[dates.length - 1], divs: [...new Set(rows.map(r => r.Div || r.League || r.Country))].slice(0, 40).join('|'), sample: JSON.stringify(rows[rows.length - 1]).slice(0, 400)};
    } catch (e) { out[f] = 'ERR ' + e.message.slice(0, 80); }
  }
  fs.mkdirSync('probe-out', {recursive: true}); fs.writeFileSync('probe-out/fix.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 2000));
})();
