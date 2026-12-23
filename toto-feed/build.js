// 매일 GitHub Actions에서 돌아감: football-data.co.uk 공개 CSV로
// 앞으로 7일 유럽 축구 경기 + 평균 배당 + 피나클 배당 + 팀 기록을 모아 toto/feed.json 으로 저장.
'use strict';
const fs = require('fs');
const OUT = process.argv[2] || 'toto/feed.json';
const JOUT = process.argv[3] || 'toto/journal.json';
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
const PDC = new Map();
const parseDate = (ds, ts) => { const ck = ds + '|' + ts; if (PDC.has(ck)) { const v = PDC.get(ck); return v && new Date(v.getTime()); } const v = parseDate0(ds, ts); PDC.set(ck, v); return v && new Date(v.getTime()); };
const parseDate0 = (ds, ts) => {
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

function stats(games, prev, hn, an, before) {
  const done = games.filter(g => g.FTHG !== '' && g.FTAG !== '' && num(g.FTHG) != null && num(g.FTAG) != null)
    .map(g => ({d: parseDate(g.Date, g.Time), h: g.HomeTeam, a: g.AwayTeam, hg: +g.FTHG, ag: +g.FTAG}))
    .filter(g => g.d && (!before || g.d.getTime() < before.getTime() - 36e5)).sort((a, b) => a.d - b.d);
  if (done.length < 20) return null;
  const lh = done.reduce((s, g) => s + g.hg, 0) / done.length, la = done.reduce((s, g) => s + g.ag, 0) / done.length;
  const H = done.filter(g => g.h === hn), A = done.filter(g => g.a === an);
  if (H.length < 3 || A.length < 3) return null;
  const avg = (L, f) => L.reduce((s, g) => s + f(g), 0) / L.length;
  const form = t => done.filter(g => g.h === t || g.a === t).slice(-5).map(g => {
    const gf = g.h === t ? g.hg : g.ag, ga = g.h === t ? g.ag : g.hg; return gf > ga ? 'W' : gf === ga ? 'D' : 'L'; }).join('');
  const all = prev.filter(g => !before || g.d < before).concat(done);
  let hw = 0, hd = 0, hl = 0;
  all.filter(g => (g.h === hn && g.a === an) || (g.h === an && g.a === hn)).forEach(g => {
    const gf = g.h === hn ? g.hg : g.ag, ga = g.h === hn ? g.ag : g.hg; if (gf > ga) hw++; else if (gf === ga) hd++; else hl++; });
  return {hgf: r2(avg(H, g => g.hg)), hga: r2(avg(H, g => g.ag)), agf: r2(avg(A, g => g.ag)), aga: r2(avg(A, g => g.hg)),
    lh: r2(lh), la: r2(la), gp: Math.min(H.length, A.length), hform: form(hn), aform: form(an), hw, hd, hl};
}
const toGames = rows => rows.filter(g => num(g.FTHG) != null && num(g.FTAG) != null)
  .map(g => ({d: parseDate(g.Date, g.Time), h: g.HomeTeam, a: g.AwayTeam, hg: +g.FTHG, ag: +g.FTAG})).filter(g => g.d);

module.exports = {csv, get, num, odd, parseDate, stats, toGames, LG, BASE, code};
if (require.main === module) (async () => {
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
      try { prev[dv] = toGames(csv(await get(`${BASE}mmz4281/${code(start - 1)}/${dv}.csv`))); } catch (e) { prev[dv] = []; }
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
    // 추가 리그(일본·미국·북유럽 등): 같은 사이트의 new_league_fixtures.csv, 결과는 new/나라.csv
    try {
      const KO = {Japan:'일본', USA:'미국', Denmark:'덴마크', Switzerland:'스위스', Austria:'오스트리아', Brazil:'브라질', Argentina:'아르헨티나', China:'중국', Finland:'핀란드', Ireland:'아일랜드', Mexico:'멕시코', Norway:'노르웨이', Poland:'폴란드', Romania:'루마니아', Russia:'러시아', Sweden:'스웨덴'};
      const CODE = {Japan:'JPN', USA:'USA', Denmark:'DNK', Switzerland:'SWZ', Austria:'AUT', Brazil:'BRA', Argentina:'ARG', China:'CHN', Finland:'FIN', Ireland:'IRL', Mexico:'MEX', Norway:'NOR', Poland:'POL', Romania:'ROU', Russia:'RUS', Sweden:'SWE'};
      const lgName = (c, l) => (KO[c] || c) + ' ' + String(l || '').replace(/^Super League$|^Superliga$|^Superligaen$|^Eliteserien$|^Allsvenskan$|^Ekstraklasa$|^Liga I$/, '1부').slice(0, 14);
      const nid = (c, d, h, a) => `fdn-${CODE[c] || c}-${d.toISOString().slice(0, 10)}-${h}-${a}`.replace(/\s+/g, '_').slice(0, 60);
      const nf = csv(await get(BASE + 'new_league_fixtures.csv')); let nadd = 0;
      for (const r of nf) {
        const d = parseDate(r.Date, r.Time); if (!d || !KO[r.Country] || d.getTime() <= now.getTime() - 3 * 36e5 || d.getTime() >= lim) continue;
        const oh = odd(r.AvgH) || odd(r.B365H), od = odd(r.AvgD) || odd(r.B365D), oa = odd(r.AvgA) || odd(r.B365A); if (!oh || !od || !oa) continue;
        out.items.push({id: nid(r.Country, d, r.Home, r.Away), sport: 'soccer', lg: lgName(r.Country, r.League), t: d.toISOString(), hn: String(r.Home).slice(0, 30), an2: String(r.Away).slice(0, 30), oh, od, oa}); nadd++;
      }
      // 최근 10일 결과
      const seen = new Set(nf.map(r => r.Country).filter(c => CODE[c]));
      for (const c of Object.keys(CODE)) { if (!seen.has(c) && !['USA', 'Japan', 'Brazil', 'Sweden', 'Norway', 'Denmark', 'Switzerland', 'Austria', 'Poland', 'Romania', 'Mexico', 'Argentina'].includes(c)) continue;
        let rows = []; try { rows = csv(await get(`${BASE}new/${CODE[c]}.csv`)); } catch (e) { continue; }
        for (const g of rows.slice(-400)) { const d = parseDate(g.Date, g.Time), hg = num(g.HG), ag = num(g.AG);
          if (!d || hg == null || ag == null || d.getTime() < now.getTime() - 10 * 864e5) continue;
          out.results.push({id: nid(c, d, g.Home, g.Away), hsc: hg, asc: ag}); } }
      out.note += nadd ? ` 추가 리그 ${nadd}경기.` : '';
    } catch (e) { out.note += ' 추가 리그 못 받음.'; }
    out.items.sort((a, b) => a.t.localeCompare(b.t));
    // ---- 자동 모의 일지 ----
    const J = {updated: now.toISOString(), past: [], live: []};
    const trip = (r, ks) => { for (const k of ks) { const a = odd(r[k + 'H']), b = odd(r[k + 'D']), c = odd(r[k + 'A']); if (a && b && c) return [a, b, c]; } return null; };
    // 1) 이번 시즌 지난 경기 재현: 그 경기 전 기록 + 마감 배당
    for (const dv of Object.keys(LG)) for (const g of cur[dv] || []) {
      const d = parseDate(g.Date, g.Time), hg = num(g.FTHG), ag = num(g.FTAG);
      if (!d || hg == null || ag == null) continue;
      const st = stats(cur[dv], prev[dv] || [], g.HomeTeam, g.AwayTeam, d); if (!st) continue;
      const o = trip(g, ['AvgC', 'B365C', 'Avg', 'B365']); if (!o) continue;
      const e = {l: LG[dv], t: d.toISOString().slice(0, 16), h: g.HomeTeam, a: g.AwayTeam, o, st, r: [hg, ag]};
      const sh = trip(g, ['BFEC', 'PSC', 'BFE', 'PS']); if (sh) e.s = sh;
      J.past.push(e);
    }
    J.past.sort((a, b) => a.t.localeCompare(b.t)); J.past = J.past.slice(-3000);
    // 2) 실시간 기록: 경기 전에 저장한 값을 그대로 두고, 끝나면 점수만 붙임
    let old = [];
    try { old = JSON.parse(fs.readFileSync(JOUT, 'utf8')).live || []; } catch (e) {}
    const L = new Map(old.filter(e => e && e.i).map(e => [e.i, e]));
    for (const it of out.items) {
      if (new Date(it.t).getTime() <= now.getTime()) continue;
      const ex = L.get(it.i || it.id); if (ex && ex.r) continue;
      const e = {i: it.id, l: it.lg, t: it.t, h: it.hn, a: it.an2, o: [it.oh, it.od, it.oa], saved: now.toISOString()};
      if (it.ph) e.s = [it.ph, it.pd, it.pa]; if (it.st) e.st = it.st;
      L.set(it.id, e);
    }
    const R = new Map(out.results.map(x => [x.id, x]));
    for (const e of L.values()) if (!e.r && R.has(e.i)) e.r = [R.get(e.i).hsc, R.get(e.i).asc];
    J.live = [...L.values()].sort((a, b) => a.t.localeCompare(b.t)).slice(-5000);
    fs.writeFileSync(JOUT, JSON.stringify(J));
    console.log('journal past', J.past.length, 'live', J.live.length, 'live done', J.live.filter(e => e.r).length);
  } catch (e) { out.error = String(e && e.message || e).slice(0, 200); }
  // EPL 부상·결장 (FPL 공식, 무료·키 없음). 예측엔 안 섞고 앱에 참고로만 보여 줌
  try {
    const j = JSON.parse(await get('https://fantasy.premierleague.com/api/bootstrap-static/'));
    const NM = {'Man Utd': 'Man United', 'Spurs': 'Tottenham', 'Sheffield Utd': 'Sheffield United'};
    const MO = {Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
    const T = new Map((j.teams || []).map(t => [t.id, NM[t.name] || t.name])), inj = {};
    for (const t of T.values()) inj[t] = [];
    for (const p of (j.elements || [])) { if (!p.status || p.status === 'a' || !T.has(p.team)) continue;
      const m = String(p.news || '').match(/Expected back (\d{1,2}) ([A-Z][a-z]{2})/);
      inj[T.get(p.team)].push([String(p.web_name || '').slice(0, 24), String(p.status).slice(0, 1), p.chance_of_playing_next_round == null ? null : +p.chance_of_playing_next_round, m && MO[m[2]] ? `${MO[m[2]]}/${+m[1]}` : '']); }
    out.inj = inj; out.injAt = now.toISOString();
  } catch (e) { out.injErr = String(e && e.message || e).slice(0, 100); }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('results', out.results.length, 'items', out.items.length, 'withSharp', out.items.filter(x => x.ph).length, 'withStats', out.items.filter(x => x.st).length, out.error || '', out.note);
  if (out.error && !out.items.length) process.exitCode = 1;
})();
