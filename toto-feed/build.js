// 매일 GitHub Actions에서 돌아감: football-data.co.uk 공개 CSV로
// 앞으로 7일 유럽 축구 경기 + 평균 배당 + 피나클 배당 + 팀 기록을 모아 toto/feed.json 으로 저장.
'use strict';
const fs = require('fs');
const OUT = process.argv[2] || 'toto/feed.json';
const BASE = 'https://www.football-data.co.uk/';
const LG = {E0:'EPL',E1:'챔피언십',E2:'잉글랜드 리그1',E3:'잉글랜드 리그2',SC0:'스코틀랜드',SC1:'스코틀랜드 2부',
  D1:'분데스리가',D2:'분데스리가2',I1:'세리에A',I2:'세리에B',SP1:'라리가',SP2:'라리가2',F1:'리그1',F2:'리그2',
  N1:'에레디비시',B1:'벨기에',P1:'프리메이라',T1:'튀르키예',G1:'그리스'};
const csv = t => {
  const rows = []; t = t.replace(/^\uFEFF/, '');
  for (const line of t.split(/\r?\n/)) { if (!line.trim()) continue; rows.push(line.split(',')); }
  if (!rows.length) return [];
  const h = rows[0].map(x => x.trim());
  return rows.slice(1).map(r => { const o = {}; h.forEach((k, i) => o[k] = (r[i] || '').trim()); return o; });
};
const get = async u => { const r = await fetch(u, {headers:{'User-Agent':'toto-feed (personal use)'}}); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : null; };
const odd = v => { const x = num(v); return x && x >= 1.01 && x <= 500 ? Math.round(x * 100) / 100 : null; };
// 영국 현지 시간 → UTC
function londonToUTC(y, mo, d, hh, mm) {
  const guess = Date.UTC(y, mo - 1, d, hh, mm);
  const f = new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/London', hourCycle:'h23', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'});
  const p = Object.fromEntries(f.formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  const asLocal = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess - (asLocal - guess));
}
const parseDate = (ds, ts) => {
  const m = String(ds).match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (!m) return null;
  let y = +m[3]; if (y < 100) y += 2000;
  const t = String(ts || '').match(/^(\d{1,2}):(\d{2})/);
  return londonToUTC(y, +m[2], +m[1], t ? +t[1] : 15, t ? +t[2] : 0);
};
const seasonStart = d => (d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1);
const code = y => String(y % 100).padStart(2, '0') + String((y + 1) % 100).padStart(2, '0');
const r2 = x => Math.round(x * 100) / 100;
// 한 시즌에 같은 홈·원정 경기는 한 번뿐이라 이것으로 경기를 구별
const fid = (dv, y, h, a) => `fd-${dv}-${code(y)}-${h}-${a}`.replace(/\s+/g, '_').slice(0, 60);

function stats(games, prev, hn, an) {
  const done = games.filter(g => g.FTHG !== '' && g.FTAG !== '' && num(g.FTHG) != null && num(g.FTAG) != null)
    .map(g => ({d: parseDate(g.Date, g.Time), h: g.HomeTeam, a: g.AwayTeam, hg: +g.FTHG, ag: +g.FTAG}))
    .filter(g => g.d).sort((a, b) => a.d - b.d);
  if (done.length < 20) return null;
  const lh = done.reduce((s, g) => s + g.hg, 0) / done.length, la = done.reduce((s, g) => s + g.ag, 0) / done.length;
  const H = done.filter(g => g.h === hn), A = done.filter(g => g.a === an);
  if (H.length < 3 || A.length < 3) return null;
  const avg = (L, f) => L.reduce((s, g) => s + f(g), 0) / L.length;
  const form = t => done.filter(g => g.h === t || g.a === t).slice(-5).map(g => {
    const gf = g.h === t ? g.hg : g.ag, ga = g.h === t ? g.ag : g.hg; return gf > ga ? 'W' : gf === ga ? 'D' : 'L'; }).join('');
  const all = prev.concat(done);
  let hw = 0, hd = 0, hl = 0;
  all.filter(g => (g.h === hn && g.a === an) || (g.h === an && g.a === hn)).forEach(g => {
    const gf = g.h === hn ? g.hg : g.ag, ga = g.h === hn ? g.ag : g.hg; if (gf > ga) hw++; else if (gf === ga) hd++; else hl++; });
  return {hgf: r2(avg(H, g => g.hg)), hga: r2(avg(H, g => g.ag)), agf: r2(avg(A, g => g.ag)), aga: r2(avg(A, g => g.hg)),
    lh: r2(lh), la: r2(la), gp: Math.min(H.length, A.length), hform: form(hn), aform: form(an), hw, hd, hl};
}
const toGames = rows => rows.filter(g => num(g.FTHG) != null && num(g.FTAG) != null)
  .map(g => ({d: parseDate(g.Date, g.Time), h: g.HomeTeam, a: g.AwayTeam, hg: +g.FTHG, ag: +g.FTAG})).filter(g => g.d);

(async () => {
  const now = new Date(), out = {updated: now.toISOString(), source: 'football-data.co.uk', items: [], results: [], note: ''};
  try {
    const fx = csv(await get(BASE + 'fixtures.csv'));
    out.header = Object.keys(fx[0] || {}).join(',');
    const lim = now.getTime() + 7.5 * 864e5, start = seasonStart(now);
    const want = fx.filter(r => LG[r.Div]).map(r => ({r, d: parseDate(r.Date, r.Time)}))
      .filter(x => x.d && x.d.getTime() > now.getTime() - 3 * 36e5 && x.d.getTime() < lim);
    const divs = new Set(want.map(x => x.r.Div)), cur = {}, prev = {};
    for (const dv of Object.keys(LG)) {
      try { cur[dv] = csv(await get(`${BASE}mmz4281/${code(start)}/${dv}.csv`)); } catch (e) { cur[dv] = []; if (divs.has(dv)) out.note += dv + ' 시즌 파일 없음. '; }
      if (divs.has(dv)) { try { prev[dv] = toGames(csv(await get(`${BASE}mmz4281/${code(start - 1)}/${dv}.csv`))); } catch (e) { prev[dv] = []; } }
      // 지난 10일 끝난 경기 점수 (앱이 불러온 경기 결과를 자동으로 채움)
      for (const g of cur[dv]) {
        const d = parseDate(g.Date, g.Time), hg = num(g.FTHG), ag = num(g.FTAG);
        if (!d || hg == null || ag == null || d.getTime() < now.getTime() - 10 * 864e5) continue;
        out.results.push({id: fid(dv, start, g.HomeTeam, g.AwayTeam), hsc: hg, asc: ag});
      }
    }
    for (const {r, d} of want) {
      const oh = odd(r.AvgH) || odd(r.B365H), od = odd(r.AvgD) || odd(r.B365D), oa = odd(r.AvgA) || odd(r.B365A);
      if (!oh || !od || !oa) continue;
      const it = {id: fid(r.Div, start, r.HomeTeam, r.AwayTeam), sport: 'soccer', lg: LG[r.Div], t: d.toISOString(),
        hn: r.HomeTeam.slice(0, 30), an2: r.AwayTeam.slice(0, 30), oh, od, oa};
      // 가장 정확한 배당: 피나클(PS) → 베트페어 거래소(BFE) 순서
      for (const [k, name] of [['PS', '피나클'], ['BFE', '베트페어 거래소']]) {
        const ph = odd(r[k + 'H']), pd = odd(r[k + 'D']), pa = odd(r[k + 'A']);
        if (ph && pd && pa) { Object.assign(it, {ph, pd, pa, psrc: name}); break; }
      }
      const st = stats(cur[r.Div] || [], prev[r.Div] || [], r.HomeTeam, r.AwayTeam);
      if (st) it.st = st;
      out.items.push(it);
    }
    out.items.sort((a, b) => a.t.localeCompare(b.t));
  } catch (e) { out.error = String(e && e.message || e).slice(0, 200); }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('results', out.results.length, 'items', out.items.length, 'withSharp', out.items.filter(x => x.ph).length, 'withStats', out.items.filter(x => x.st).length, out.error || '', out.note);
  if (out.error && !out.items.length) process.exitCode = 1;
})();
